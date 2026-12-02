import crypto from 'node:crypto'

const STATE_ID = 'main'
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'

const avatarCache = new Map()
const AVATAR_CACHE_TTL_MS = 15 * 60 * 1000

// ─── Crypto & Auth Helpers ───────────────────────────────────────────────────
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.createHmac('sha256', salt).update(String(password)).digest('hex')
  return `sha256:${salt}:${hash}`
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false
  if (storedHash.startsWith('sha256:')) {
    const [, salt, key] = storedHash.split(':')
    if (!salt || !key) return false
    const derived = crypto.createHmac('sha256', salt).update(String(password)).digest()
    const keyBuf = Buffer.from(key, 'hex')
    if (derived.length !== keyBuf.length) return false
    return crypto.timingSafeEqual(derived, keyBuf)
  }
  const [salt, key] = storedHash.split(':')
  const derived = crypto.scryptSync(password, salt, 64)
  const keyBuf = Buffer.from(key, 'hex')
  if (derived.length !== keyBuf.length) return false
  return crypto.timingSafeEqual(derived, keyBuf)
}

function signToken(payload, secret) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const sig = crypto.createHmac('sha256', secret).update(data).digest('base64url')
  return `${data}.${sig}`
}

function verifyToken(token, secret) {
  if (!token || !token.includes('.')) return null
  const [data, sig] = token.split('.')
  const expected = crypto.createHmac('sha256', secret).update(data).digest('base64url')
  const sigBuf = Buffer.from(sig)
  const expBuf = Buffer.from(expected)
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null
  }
  try {
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf-8'))
    if (payload.exp && Date.now() > payload.exp) return null
    return payload
  } catch {
    return null
  }
}

// ─── Initial Data & Defaults ─────────────────────────────────────────────────
function createInitialData(env = {}) {
  const initialAdminPwd = env.ADMIN_INITIAL_PASSWORD || crypto.randomBytes(12).toString('hex')
  return {
    admin: {
      username: 'admin',
      passwordHash: hashPassword(initialAdminPwd),
      tokenSecret: crypto.randomBytes(32).toString('hex'),
      displayPasscode: env.ADMIN_INITIAL_PASSWORD || '',
    },
    roles: [
      { name: 'OWNER', rankOrder: 1 },
      { name: 'LEADER', rankOrder: 2 },
      { name: 'BIGSUPPORT', rankOrder: 3 },
      { name: 'MEMBERS', rankOrder: 4 },
    ],
    siteSettings: {
      ui: {
        gangName: 'JXSTBEYOND 168',
        gangSlug: 'Jxstbeyond',
        subtitle: 'SILENT DOMINANCE • SILVER EDITION',
        buttonText: 'ดูรายชื่อสมาชิก',
        footerText: 'SYSTEM DESIGN BY MEWIE CONQUERS',
        hallOfFameLine1: 'HALL OF FAME — BEYOND THE LIMIT',
        hallOfFameLine2: 'ONLY THE STRONG CAN SURVIVE',
        watermarkText: 'JXSTBEYOND',
        theme: 'Obsidian Silver',
        planType: 'PREMIUM',
        gangStatus: 'Active',
        showLandingPage: true,
        bgOpacity: 25,
        bgUrl: '',
        logoUrl: '',
        menuLogoUrl: '',
        rosterLogoUrl: '',
        loginLogoUrl: '',
        loginBgUrl: '',
        requestEnabled: true,
        requestPassword: env.REQUEST_INITIAL_PASSWORD || '',
      },
      music: {
        layout: 'STANDARD',
        url: 'https://www.youtube.com/watch?v=Mx92lTYxrJQ&t=13s',
        volume: 45,
        autoplay: true,
      },
    },
    alliance: {
      subGangs: [],
      partners: [],
      partnerLayout: 'GRID CLASSIC',
    },
    firebaseConfig: {
      url: '',
      adminEmail: '',
      connected: false,
      lastSyncedAt: null,
    },
    roster: [],
    joinRequests: [],
  }
}

function mergeWithDefaults(parsed, env) {
  const defaults = createInitialData(env)
  return {
    ...defaults,
    ...(parsed || {}),
    admin: { ...defaults.admin, ...(parsed?.admin || {}) },
    siteSettings: {
      ui: { ...defaults.siteSettings.ui, ...(parsed?.siteSettings?.ui || {}) },
      music: { ...defaults.siteSettings.music, ...(parsed?.siteSettings?.music || {}) },
    },
    alliance: { ...defaults.alliance, ...(parsed?.alliance || {}) },
    firebaseConfig: { ...defaults.firebaseConfig, ...(parsed?.firebaseConfig || {}) },
    roster: Array.isArray(parsed?.roster) ? parsed.roster : defaults.roster,
    joinRequests: Array.isArray(parsed?.joinRequests) ? parsed.joinRequests : defaults.joinRequests,
  }
}

// ─── D1 Storage (Supports Native Binding `env.DB` + REST Fallback) ────────────
async function d1Exec(env, sql, params = []) {
  if (env.DB) {
    const stmt = env.DB.prepare(sql)
    const bound = params.length > 0 ? stmt.bind(...params) : stmt
    const res = await bound.all()
    return res?.results || []
  }

  const accountId = env.CLOUDFLARE_ACCOUNT_ID || ''
  const databaseId = env.CLOUDFLARE_D1_DATABASE_ID || ''
  const apiToken = env.CLOUDFLARE_API_TOKEN || ''
  if (!accountId || !databaseId || !apiToken) {
    throw new Error('Missing D1 binding (DB) or Cloudflare D1 credentials')
  }

  const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/d1/database/${encodeURIComponent(databaseId)}/query`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ sql, params }),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || json.success === false) {
    throw new Error(json?.errors?.[0]?.message || `D1 error (${res.status})`)
  }
  return json.result?.[0]?.results || []
}

async function ensureTable(env) {
  await d1Exec(
    env,
    'CREATE TABLE IF NOT EXISTS jxstbeyond_state (id TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT NOT NULL)'
  )
}

async function readDb(env) {
  await ensureTable(env)
  const id = env.CLOUDFLARE_STATE_ID || STATE_ID
  const rows = await d1Exec(env, 'SELECT data FROM jxstbeyond_state WHERE id = ? LIMIT 1', [id])
  if (rows[0]?.data) {
    const loaded = mergeWithDefaults(JSON.parse(rows[0].data), env)
    let dirty = false
    if ((!loaded.admin.displayPasscode || !String(loaded.admin.passwordHash || '').startsWith('sha256:')) && env.ADMIN_INITIAL_PASSWORD) {
      loaded.admin.passwordHash = hashPassword(env.ADMIN_INITIAL_PASSWORD)
      loaded.admin.displayPasscode = env.ADMIN_INITIAL_PASSWORD
      dirty = true
    }
    if (!loaded.siteSettings.ui.requestPassword && env.REQUEST_INITIAL_PASSWORD) {
      loaded.siteSettings.ui.requestPassword = env.REQUEST_INITIAL_PASSWORD
      dirty = true
    }
    if (dirty) {
      await writeDb(env, loaded)
    }
    return loaded
  }
  const initial = createInitialData(env)
  await writeDb(env, initial)
  return initial
}

async function writeDb(env, data) {
  await ensureTable(env)
  const id = env.CLOUDFLARE_STATE_ID || STATE_ID
  const normalized = mergeWithDefaults(data, env)
  await d1Exec(
    env,
    'INSERT INTO jxstbeyond_state (id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at',
    [id, JSON.stringify(normalized), new Date().toISOString()]
  )
}

// ─── Response & Auth Helpers ─────────────────────────────────────────────────
function jsonRes(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    },
  })
}

async function parseBody(request) {
  try {
    return await request.json()
  } catch {
    return {}
  }
}

async function requireAdmin(request, db) {
  const authHeader = request.headers.get('authorization') || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : ''
  const payload = verifyToken(token, db.admin.tokenSecret)
  if (!payload) return null
  return payload
}

function getRankOrder(db, role) {
  const found = (db.roles || []).find(
    (r) => r.name.toUpperCase() === String(role || '').toUpperCase()
  )
  return found ? found.rankOrder : 99
}

// ─── Avatar Resolver Helpers ─────────────────────────────────────────────────
function extractHandle(raw, domainRegex) {
  if (!raw) return ''
  let val = String(raw).trim()
  if (!val) return ''
  val = val.replace(/^https?:\/\/(www\.|m\.)?/i, '')
  if (!domainRegex.test(val) && val.includes('.')) return ''
  val = val.replace(domainRegex, '')
  val = val.replace(/^@/, '').split(/[/?#]/)[0].trim()
  if (!val || /^(login|signup|home|watch|explore|reels|share|p|reel)$/i.test(val)) return ''
  return val
}

function extractOgImage(html) {
  const m =
    html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)
  return m ? m[1].replace(/&amp;/g, '&') : ''
}

async function resolveUnavatar(provider, handle) {
  if (!handle) return ''
  try {
    const url = `https://unavatar.io/${provider}/${encodeURIComponent(handle)}?fallback=false`
    const res = await fetch(url, { method: 'GET', redirect: 'follow' })
    const ct = res.headers.get('content-type') || ''
    if (res.ok && ct.startsWith('image/')) return res.url || url
  } catch {}
  return ''
}

async function resolveKickAvatar(raw) {
  const channel = extractHandle(raw, /^kick\.com\//i)
  if (!channel) return ''
  try {
    const res = await fetch(`https://kick.com/api/v2/channels/${encodeURIComponent(channel)}`, {
      headers: { Accept: 'application/json', 'User-Agent': BROWSER_UA },
    })
    if (!res.ok) return ''
    const data = await res.json()
    return data?.user?.profile_pic || ''
  } catch {
    return ''
  }
}

async function resolveTikTokAvatar(raw) {
  const handle = extractHandle(raw, /^tiktok\.com\/@?/i)
  if (!handle) return ''
  try {
    const res = await fetch(`https://www.tiktok.com/@${encodeURIComponent(handle)}`, {
      headers: { 'User-Agent': BROWSER_UA, 'Accept-Language': 'en-US,en;q=0.9' },
    })
    if (res.ok) {
      const html = await res.text()
      const m = html.match(/"avatarLarger":"([^"]+)"/) || html.match(/"avatarMedium":"([^"]+)"/)
      if (m?.[1]) return m[1].replace(/\\u002F/g, '/').replace(/\\u0026/g, '&')
      const og = extractOgImage(html)
      if (og && !og.includes('tiktok_logo')) return og
    }
  } catch {}
  return resolveUnavatar('tiktok', handle)
}

async function resolveInstagramAvatar(raw) {
  const handle = extractHandle(raw, /^instagram\.com\//i)
  if (!handle) return ''
  try {
    const res = await fetch(
      `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(handle)}`,
      { headers: { 'User-Agent': BROWSER_UA, 'x-ig-app-id': '936619743392459', Accept: 'application/json' } }
    )
    if (res.ok) {
      const data = await res.json()
      const pic = data?.data?.user?.profile_pic_url_hd || data?.data?.user?.profile_pic_url
      if (pic) return pic
    }
  } catch {}
  try {
    const res = await fetch(`https://www.instagram.com/${encodeURIComponent(handle)}/`, {
      headers: { 'User-Agent': BROWSER_UA },
    })
    if (res.ok) {
      const og = extractOgImage(await res.text())
      if (og && !og.includes('instagram.com/static')) return og
    }
  } catch {}
  return resolveUnavatar('instagram', handle)
}

async function resolveFacebookAvatar(raw) {
  const rawStr = String(raw || '').trim()
  if (!rawStr) return ''
  let target = extractHandle(rawStr, /^facebook\.com\//i)
  const idMatch = rawStr.match(/[?&]id=(\d+)/)
  if (idMatch?.[1]) target = idMatch[1]
  if (!target) return ''

  try {
    const res = await fetch(
      `https://graph.facebook.com/${encodeURIComponent(target)}/picture?type=large&redirect=false`,
      { headers: { 'User-Agent': BROWSER_UA } }
    )
    if (res.ok) {
      const json = await res.json()
      if (json?.data?.url && !json?.data?.is_silhouette) return json.data.url
    }
  } catch {}
  try {
    const pageUrl = rawStr.startsWith('http') ? rawStr : `https://www.facebook.com/${encodeURIComponent(target)}`
    const res = await fetch(pageUrl, { headers: { 'User-Agent': BROWSER_UA } })
    if (res.ok) {
      const og = extractOgImage(await res.text())
      if (og && !og.includes('fb_icon')) return og
    }
  } catch {}
  return resolveUnavatar('facebook', target)
}

// ─── Main Cloudflare Pages Function Router ───────────────────────────────────
export async function onRequest(context) {
  const { request, env } = context
  const method = request.method.toUpperCase()

  if (method === 'OPTIONS') {
    return jsonRes({ ok: true }, 204)
  }

  try {
    const url = new URL(request.url)
    const pathname = url.pathname

    // Public: Health
    if (method === 'GET' && pathname === '/api/health') {
      return jsonRes({ ok: true, platform: 'cloudflare-pages', timestamp: new Date().toISOString() })
    }

    // Public: Avatar resolver
    if (method === 'GET' && pathname === '/api/avatar/resolve') {
      const kick = String(url.searchParams.get('kick') || '').trim()
      const tiktok = String(url.searchParams.get('tiktok') || '').trim()
      const instagram = String(url.searchParams.get('instagram') || '').trim()
      const facebook = String(url.searchParams.get('facebook') || '').trim()
      const cacheKey = JSON.stringify({ kick, tiktok, instagram, facebook })
      const cached = avatarCache.get(cacheKey)
      if (cached && Date.now() - cached.ts < AVATAR_CACHE_TTL_MS) {
        return jsonRes(cached.data)
      }
      const attempts = [
        { source: 'kick', fn: () => resolveKickAvatar(kick), enabled: Boolean(kick) },
        { source: 'tiktok', fn: () => resolveTikTokAvatar(tiktok), enabled: Boolean(tiktok) },
        { source: 'instagram', fn: () => resolveInstagramAvatar(instagram), enabled: Boolean(instagram) },
        { source: 'facebook', fn: () => resolveFacebookAvatar(facebook), enabled: Boolean(facebook) },
      ]
      let avatarUrl = ''
      let source = ''
      for (const item of attempts) {
        if (!item.enabled) continue
        const found = await item.fn()
        if (found) {
          avatarUrl = found
          source = item.source
          break
        }
      }
      const payload = { avatarUrl, source }
      avatarCache.set(cacheKey, { ts: Date.now(), data: payload })
      return jsonRes(payload)
    }

    const db = await readDb(env)

    // Public: Site
    if (method === 'GET' && pathname === '/api/site') {
      const { requestPassword, ...publicUi } = db.siteSettings.ui
      return jsonRes({
        ui: { ...publicUi, hasRequestPassword: Boolean(requestPassword) },
        music: db.siteSettings.music,
        roles: db.roles,
        alliance: db.alliance,
      })
    }

    // Public: Roster
    if (method === 'GET' && pathname === '/api/roster') {
      const sorted = [...db.roster].sort((a, b) => {
        const rankDiff = (a.rankOrder ?? 99) - (b.rankOrder ?? 99)
        if (rankDiff !== 0) return rankDiff
        const sortDiff = (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999)
        if (sortDiff !== 0) return sortDiff
        return (a.name || '').localeCompare(b.name || '')
      })
      return jsonRes({ members: sorted })
    }

    // Public: Verify join request password
    if (method === 'POST' && pathname === '/api/requests/verify-password') {
      const body = await parseBody(request)
      const expected = db.siteSettings.ui.requestPassword || ''
      if (!expected) return jsonRes({ valid: true })
      const valid = String(body.password || '') === String(expected)
      if (!valid) return jsonRes({ valid: false, error: 'รหัสผ่านไม่ถูกต้อง' }, 401)
      return jsonRes({ valid: true })
    }

    // Public: Submit join request
    if (method === 'POST' && pathname === '/api/requests') {
      if (!db.siteSettings.ui.requestEnabled) {
        return jsonRes({ error: 'ระบบปิดรับคำขอเข้าร่วมชั่วคราว' }, 403)
      }
      const body = await parseBody(request)
      const expected = db.siteSettings.ui.requestPassword || ''
      if (expected && String(body.password || '') !== String(expected)) {
        return jsonRes({ error: 'รหัสผ่านสำหรับส่งคำขอไม่ถูกต้อง' }, 401)
      }
      if (!body.name || !String(body.name).trim()) {
        return jsonRes({ error: 'กรุณากรอกชื่อของคุณ' }, 400)
      }
      const entry = {
        id: `req-${crypto.randomUUID().slice(0, 8)}`,
        name: String(body.name).trim(),
        username: String(body.username || '').trim(),
        preferredRole: String(body.preferredRole || 'MEMBER').trim(),
        imageUrl: String(body.imageUrl || '').trim(),
        facebook: String(body.facebook || '').trim(),
        instagram: String(body.instagram || '').trim(),
        tiktok: String(body.tiktok || '').trim(),
        kick: String(body.kick || '').trim(),
        youtube: String(body.youtube || '').trim(),
        note: String(body.note || '').trim(),
        status: 'pending',
        createdAt: new Date().toISOString(),
      }
      db.joinRequests.unshift(entry)
      await writeDb(env, db)
      return jsonRes({ request: entry }, 201)
    }

    // Admin Login
    if (method === 'POST' && pathname === '/api/admin/login') {
      const body = await parseBody(request)
      const usernameMatch = String(body.username || '').trim() === db.admin.username
      const passMatch = verifyPassword(String(body.password || ''), db.admin.passwordHash)
      if (!usernameMatch || !passMatch) {
        return jsonRes({ error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' }, 401)
      }
      const token = signToken(
        { username: db.admin.username, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 },
        db.admin.tokenSecret
      )
      return jsonRes({ token, user: { username: db.admin.username } })
    }

    // ─── All /api/admin/* routes require admin auth ──────────────────────────
    if (pathname.startsWith('/api/admin')) {
      const adminUser = await requireAdmin(request, db)
      if (!adminUser) {
        return jsonRes({ error: 'Unauthorized: invalid or expired session' }, 401)
      }

      if (method === 'GET' && pathname === '/api/admin/me') {
        return jsonRes({ user: { username: adminUser.username } })
      }

      if (method === 'PUT' && pathname === '/api/admin/credentials') {
        const { currentPassword, newUsername, newPassword } = await parseBody(request)
        if (!verifyPassword(currentPassword || '', db.admin.passwordHash)) {
          return jsonRes({ error: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' }, 400)
        }
        if (newUsername && String(newUsername).trim()) {
          db.admin.username = String(newUsername).trim()
        }
        if (newPassword && String(newPassword).length >= 4) {
          db.admin.passwordHash = hashPassword(String(newPassword))
          db.admin.displayPasscode = String(newPassword)
        }
        await writeDb(env, db)
        const token = signToken(
          { username: db.admin.username, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 },
          db.admin.tokenSecret
        )
        return jsonRes({ ok: true, token, user: { username: db.admin.username } })
      }

      if (method === 'GET' && pathname === '/api/admin/settings') {
        return jsonRes({
          ui: db.siteSettings.ui,
          music: db.siteSettings.music,
          roles: db.roles,
          alliance: db.alliance,
          firebaseConfig: db.firebaseConfig,
          adminPasscode: db.admin.displayPasscode || '',
        })
      }

      if (method === 'POST' && pathname === '/api/admin/security/reset-token') {
        db.admin.tokenSecret = crypto.randomBytes(32).toString('hex')
        await writeDb(env, db)
        const token = signToken(
          { username: db.admin.username, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 },
          db.admin.tokenSecret
        )
        return jsonRes({ ok: true, token })
      }

      if (method === 'PUT' && pathname === '/api/admin/settings/ui') {
        const body = await parseBody(request)
        db.siteSettings.ui = { ...db.siteSettings.ui, ...body }
        await writeDb(env, db)
        return jsonRes({ ui: db.siteSettings.ui })
      }

      if (method === 'PUT' && pathname === '/api/admin/settings/music') {
        const body = await parseBody(request)
        db.siteSettings.music = { ...db.siteSettings.music, ...body }
        await writeDb(env, db)
        return jsonRes({ music: db.siteSettings.music })
      }

      if (method === 'PUT' && pathname === '/api/admin/roles') {
        const { roles } = await parseBody(request)
        if (!Array.isArray(roles) || roles.length === 0) {
          return jsonRes({ error: 'Invalid roles payload' }, 400)
        }
        db.roles = roles.map((r, i) => ({
          name: String(r.name || `ROLE_${i + 1}`).trim().toUpperCase(),
          rankOrder: Number(r.rankOrder) || i + 1,
        }))
        db.roster = db.roster.map((m) => ({ ...m, rankOrder: getRankOrder(db, m.role) }))
        await writeDb(env, db)
        return jsonRes({ roles: db.roles })
      }

      // Alliance
      if (method === 'POST' && pathname === '/api/admin/alliance/subgangs') {
        if ((db.alliance.subGangs || []).length >= 4) {
          return jsonRes({ error: 'สร้าง Sub-Gang ได้สูงสุด 4 แก๊ง' }, 400)
        }
        const { name, slug, motto, logoUrl } = await parseBody(request)
        if (!name || !String(name).trim()) {
          return jsonRes({ error: 'กรุณาระบุชื่อ Sub-Gang' }, 400)
        }
        db.alliance.subGangs.push({
          id: `sub-${crypto.randomUUID().slice(0, 8)}`,
          name: String(name).trim(),
          slug: String(slug || name).trim().toLowerCase().replace(/[^a-z0-9-]/g, '-'),
          motto: String(motto || '').trim(),
          logoUrl: String(logoUrl || '').trim(),
          createdAt: new Date().toISOString(),
        })
        await writeDb(env, db)
        return jsonRes({ alliance: db.alliance }, 201)
      }

      const subMatch = pathname.match(/^\/api\/admin\/alliance\/subgangs\/([^/]+)$/)
      if (method === 'DELETE' && subMatch) {
        const id = decodeURIComponent(subMatch[1])
        db.alliance.subGangs = (db.alliance.subGangs || []).filter((s) => s.id !== id)
        await writeDb(env, db)
        return jsonRes({ alliance: db.alliance })
      }

      if (method === 'POST' && pathname === '/api/admin/alliance/partners') {
        const { name, url: partnerUrl } = await parseBody(request)
        if (!name || !String(name).trim()) {
          return jsonRes({ error: 'กรุณากรอกชื่อเว็บพันธมิตร' }, 400)
        }
        db.alliance.partners.push({
          id: `prt-${crypto.randomUUID().slice(0, 8)}`,
          name: String(name).trim(),
          url: String(partnerUrl || '').trim(),
        })
        await writeDb(env, db)
        return jsonRes({ alliance: db.alliance }, 201)
      }

      const partnerMatch = pathname.match(/^\/api\/admin\/alliance\/partners\/([^/]+)$/)
      if (method === 'DELETE' && partnerMatch) {
        const id = decodeURIComponent(partnerMatch[1])
        db.alliance.partners = (db.alliance.partners || []).filter((p) => p.id !== id)
        await writeDb(env, db)
        return jsonRes({ alliance: db.alliance })
      }

      if (method === 'PUT' && pathname === '/api/admin/alliance/layout') {
        const body = await parseBody(request)
        db.alliance.partnerLayout = String(body?.partnerLayout || 'GRID CLASSIC')
        await writeDb(env, db)
        return jsonRes({ alliance: db.alliance })
      }

      // Firebase config
      if (method === 'PUT' && pathname === '/api/admin/firebase') {
        const body = await parseBody(request)
        db.firebaseConfig = {
          ...db.firebaseConfig,
          url: String(body.url || '').trim(),
          adminEmail: String(body.adminEmail || '').trim(),
          connected: Boolean(body.url),
        }
        await writeDb(env, db)
        return jsonRes({ firebaseConfig: db.firebaseConfig })
      }

      if (method === 'POST' && pathname === '/api/admin/firebase/sync') {
        const targetUrl = String(db.firebaseConfig?.url || '').trim().replace(/\/$/, '')
        if (!targetUrl) {
          return jsonRes({ error: 'กรุณาบันทึก Firebase Realtime Database URL ก่อน' }, 400)
        }
        const payload = {
          siteSettings: {
            ui: { ...db.siteSettings.ui, requestPassword: '' },
            music: db.siteSettings.music,
          },
          roles: db.roles,
          alliance: db.alliance,
          roster: db.roster,
          syncedAt: new Date().toISOString(),
        }
        const fbRes = await fetch(`${targetUrl}/jxstbeyond.json`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        if (!fbRes.ok) {
          const text = await fbRes.text()
          return jsonRes({ error: `Firebase ตอบกลับ ${fbRes.status}: ${text}` }, 502)
        }
        db.firebaseConfig.connected = true
        db.firebaseConfig.lastSyncedAt = payload.syncedAt
        await writeDb(env, db)
        return jsonRes({ ok: true, firebaseConfig: db.firebaseConfig })
      }

      // Roster
      if (method === 'PUT' && pathname === '/api/admin/roster') {
        const { members } = await parseBody(request)
        if (!Array.isArray(members)) {
          return jsonRes({ error: 'Invalid members payload' }, 400)
        }
        const now = new Date().toISOString()
        db.roster = members
          .filter((item) => item && item.name)
          .map((item, idx) => {
            const role = String(item.role || 'MEMBERS').trim().toUpperCase()
            const rankOrder = Number(item.rankOrder) || getRankOrder(db, role)
            return {
              id: item.id ? String(item.id) : `mem-${crypto.randomUUID().slice(0, 8)}`,
              name: String(item.name).trim(),
              username: String(item.username || '').trim(),
              role,
              rankOrder,
              sortOrder: Number(item.sortOrder) || idx + 1,
              imageUrl: String(item.imageUrl || item.avatar || '').trim(),
              facebook: String(item.facebook || '').trim(),
              instagram: String(item.instagram || '').trim(),
              tiktok: String(item.tiktok || '').trim(),
              kick: String(item.kick || '').trim(),
              youtube: String(item.youtube || '').trim(),
              socialLink: String(item.socialLink || '').trim(),
              profileEmail: String(item.profileEmail || '').trim(),
              createdAt: item.createdAt || now,
            }
          })
        await writeDb(env, db)
        return jsonRes({ members: db.roster })
      }

      if (method === 'POST' && pathname === '/api/admin/roster') {
        const body = await parseBody(request)
        if (!body.name || !String(body.name).trim()) {
          return jsonRes({ error: 'กรุณากรอกชื่อสมาชิก' }, 400)
        }
        const role = String(body.role || 'MEMBERS').trim().toUpperCase()
        const newMember = {
          id: `mem-${crypto.randomUUID().slice(0, 8)}`,
          name: String(body.name).trim(),
          username: String(body.username || '').trim(),
          role,
          rankOrder: Number(body.rankOrder) || getRankOrder(db, role),
          sortOrder: db.roster.length + 1,
          imageUrl: String(body.imageUrl || '').trim(),
          facebook: String(body.facebook || '').trim(),
          instagram: String(body.instagram || '').trim(),
          tiktok: String(body.tiktok || '').trim(),
          kick: String(body.kick || '').trim(),
          youtube: String(body.youtube || '').trim(),
          socialLink: String(body.socialLink || '').trim(),
          profileEmail: String(body.profileEmail || '').trim(),
          createdAt: new Date().toISOString(),
        }
        db.roster.push(newMember)
        await writeDb(env, db)
        return jsonRes({ member: newMember }, 201)
      }

      if (method === 'POST' && pathname === '/api/admin/roster/reorder') {
        const { orderedIds } = await parseBody(request)
        if (!Array.isArray(orderedIds)) {
          return jsonRes({ error: 'Invalid orderedIds' }, 400)
        }
        const orderMap = new Map(orderedIds.map((id, index) => [id, index + 1]))
        db.roster = db.roster.map((m) => ({
          ...m,
          sortOrder: orderMap.get(m.id) ?? m.sortOrder ?? 9999,
        }))
        await writeDb(env, db)
        return jsonRes({ ok: true })
      }

      if (method === 'POST' && pathname === '/api/admin/roster/import') {
        const body = await parseBody(request)
        const items = Array.isArray(body) ? body : body.members
        if (!Array.isArray(items)) {
          return jsonRes({ error: 'Invalid JSON array for import' }, 400)
        }
        const now = new Date().toISOString()
        let added = 0
        items.forEach((item, idx) => {
          if (!item || !item.name) return
          const role = String(item.role || 'MEMBERS').trim().toUpperCase()
          db.roster.push({
            id: item.id || `mem-${crypto.randomUUID().slice(0, 8)}`,
            name: String(item.name).trim(),
            username: String(item.username || '').trim(),
            role,
            rankOrder: Number(item.rankOrder) || getRankOrder(db, role),
            sortOrder: db.roster.length + idx + 1,
            imageUrl: String(item.imageUrl || item.avatar || '').trim(),
            facebook: String(item.facebook || '').trim(),
            instagram: String(item.instagram || '').trim(),
            tiktok: String(item.tiktok || '').trim(),
            kick: String(item.kick || '').trim(),
            youtube: String(item.youtube || '').trim(),
            socialLink: String(item.socialLink || '').trim(),
            profileEmail: String(item.profileEmail || '').trim(),
            createdAt: item.createdAt || now,
          })
          added += 1
        })
        await writeDb(env, db)
        return jsonRes({ added, total: db.roster.length })
      }

      if (method === 'GET' && pathname === '/api/admin/roster/export') {
        return jsonRes({ members: db.roster })
      }

      const rosterIdMatch = pathname.match(/^\/api\/admin\/roster\/([^/]+)$/)
      if (rosterIdMatch) {
        const id = decodeURIComponent(rosterIdMatch[1])
        if (method === 'PUT') {
          const idx = db.roster.findIndex((m) => m.id === id)
          if (idx === -1) return jsonRes({ error: 'ไม่พบสมาชิก' }, 404)
          const body = await parseBody(request)
          const current = db.roster[idx]
          const nextRole =
            body.role !== undefined ? String(body.role).trim().toUpperCase() : current.role
          db.roster[idx] = {
            ...current,
            ...body,
            id: current.id,
            role: nextRole,
            rankOrder:
              body.rankOrder !== undefined ? Number(body.rankOrder) : getRankOrder(db, nextRole),
          }
          await writeDb(env, db)
          return jsonRes({ member: db.roster[idx] })
        }
        if (method === 'DELETE') {
          db.roster = db.roster.filter((m) => m.id !== id)
          await writeDb(env, db)
          return jsonRes({ ok: true })
        }
      }

      // Join Requests
      if (method === 'GET' && pathname === '/api/admin/requests') {
        return jsonRes({ requests: db.joinRequests })
      }

      const approveMatch = pathname.match(/^\/api\/admin\/requests\/([^/]+)\/approve$/)
      if (method === 'POST' && approveMatch) {
        const id = decodeURIComponent(approveMatch[1])
        const reqItem = db.joinRequests.find((r) => r.id === id)
        if (!reqItem) return jsonRes({ error: 'ไม่พบคำขอเข้าร่วม' }, 404)
        const body = await parseBody(request)
        const assignedRole = String(body?.role || reqItem.preferredRole || 'MEMBERS')
          .trim()
          .toUpperCase()
        reqItem.status = 'approved'
        reqItem.reviewedAt = new Date().toISOString()
        const newMember = {
          id: `mem-${crypto.randomUUID().slice(0, 8)}`,
          name: reqItem.name,
          username: reqItem.username || '',
          role: assignedRole,
          rankOrder: getRankOrder(db, assignedRole),
          sortOrder: db.roster.length + 1,
          imageUrl: reqItem.imageUrl || '',
          facebook: reqItem.facebook || '',
          instagram: reqItem.instagram || '',
          tiktok: reqItem.tiktok || '',
          kick: reqItem.kick || '',
          youtube: reqItem.youtube || '',
          socialLink: '',
          profileEmail: '',
          createdAt: new Date().toISOString(),
        }
        db.roster.push(newMember)
        await writeDb(env, db)
        return jsonRes({ request: reqItem, member: newMember })
      }

      const rejectMatch = pathname.match(/^\/api\/admin\/requests\/([^/]+)\/reject$/)
      if (method === 'POST' && rejectMatch) {
        const id = decodeURIComponent(rejectMatch[1])
        const reqItem = db.joinRequests.find((r) => r.id === id)
        if (!reqItem) return jsonRes({ error: 'ไม่พบคำขอเข้าร่วม' }, 404)
        reqItem.status = 'rejected'
        reqItem.reviewedAt = new Date().toISOString()
        await writeDb(env, db)
        return jsonRes({ request: reqItem })
      }

      const deleteReqMatch = pathname.match(/^\/api\/admin\/requests\/([^/]+)$/)
      if (method === 'DELETE' && deleteReqMatch) {
        const id = decodeURIComponent(deleteReqMatch[1])
        db.joinRequests = db.joinRequests.filter((r) => r.id !== id)
        await writeDb(env, db)
        return jsonRes({ ok: true })
      }
    }

    return jsonRes({ error: 'Not found' }, 404)
  } catch (err) {
    return jsonRes({ error: err?.message || 'Internal server error' }, 500)
  }
}
