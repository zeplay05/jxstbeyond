import crypto from 'node:crypto'
import cors from 'cors'
import express from 'express'
import { config } from './config.js'
import { hashPassword, readDb, verifyPassword, writeDb } from './db.js'
import { requireAdmin, signToken } from './middleware/auth.js'

const app = express()

app.use(cors({ origin: config.corsOrigin === '*' ? true : config.corsOrigin }))
app.use(express.json({ limit: '10mb' }))

function getRankOrder(db, role) {
  const found = (db.roles || []).find(
    (r) => r.name.toUpperCase() === String(role || '').toUpperCase()
  )
  return found ? found.rankOrder : 99
}

// --- Public API (never exposes secrets, passwords, or hashes) ---

app.get('/api/health', async (_req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() })
})

app.get('/api/site', async (_req, res) => {
  const db = await readDb()
  const { requestPassword, ...publicUi } = db.siteSettings.ui
  res.json({
    ui: {
      ...publicUi,
      hasRequestPassword: Boolean(requestPassword),
    },
    music: db.siteSettings.music,
    roles: db.roles,
    alliance: db.alliance,
  })
})

app.get('/api/roster', async (_req, res) => {
  const db = await readDb()
  const sorted = [...db.roster].sort((a, b) => {
    const rankDiff = (a.rankOrder ?? 99) - (b.rankOrder ?? 99)
    if (rankDiff !== 0) return rankDiff
    const sortDiff = (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999)
    if (sortDiff !== 0) return sortDiff
    return (a.name || '').localeCompare(b.name || '')
  })
  res.json({ members: sorted, roles: db.roles })
})

app.post('/api/requests/verify-password', async (req, res) => {
  const db = await readDb()
  const { password } = req.body || {}
  const expected = db.siteSettings.ui.requestPassword || ''
  if (!expected || password === expected) {
    return res.json({ valid: true })
  }
  return res.status(403).json({ valid: false, error: 'รหัสผ่านไม่ถูกต้อง' })
})

app.post('/api/requests', async (req, res) => {
  const db = await readDb()
  if (db.siteSettings.ui.requestEnabled === false) {
    return res.status(403).json({ error: 'ระบบส่งคำขอเข้าร่วมปิดใช้งานชั่วคราว' })
  }

  const {
    password,
    name,
    username,
    preferredRole,
    imageUrl,
    facebook,
    instagram,
    tiktok,
    kick,
    youtube,
    note,
  } = req.body || {}

  const expected = db.siteSettings.ui.requestPassword || ''
  if (expected && password !== expected) {
    return res.status(403).json({ error: 'รหัสผ่านสำหรับส่งคำขอไม่ถูกต้อง' })
  }

  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'กรุณากรอกชื่อของคุณ' })
  }

  const newRequest = {
    id: `req-${crypto.randomUUID().slice(0, 8)}`,
    name: String(name).trim(),
    username: String(username || '').trim(),
    preferredRole: String(preferredRole || 'MEMBER').trim().toUpperCase(),
    imageUrl: String(imageUrl || '').trim(),
    facebook: String(facebook || '').trim(),
    instagram: String(instagram || '').trim(),
    tiktok: String(tiktok || '').trim(),
    kick: String(kick || '').trim(),
    youtube: String(youtube || '').trim(),
    note: String(note || '').trim(),
    status: 'pending',
    createdAt: new Date().toISOString(),
  }

  db.joinRequests.unshift(newRequest)
  await writeDb(db)
  res.status(201).json({ request: newRequest })
})

// --- Admin Auth ---

app.post('/api/admin/login', async (req, res) => {
  const { username, password } = req.body || {}
  const db = await readDb()
  if (
    (username && username !== db.admin.username) ||
    !verifyPassword(password || '', db.admin.passwordHash)
  ) {
    return res.status(401).json({ error: 'รหัสผ่านไม่ถูกต้อง' })
  }
  const token = signToken(
    {
      username: db.admin.username,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    },
    db.admin.tokenSecret
  )
  res.json({ token, username: db.admin.username })
})

app.get('/api/admin/me', requireAdmin, async (req, res) => {
  res.json({ username: req.admin.username })
})

app.put('/api/admin/credentials', requireAdmin, async (req, res) => {
  const { currentPassword, newUsername, newPassword } = req.body || {}
  const db = await readDb()
  if (!verifyPassword(currentPassword || '', db.admin.passwordHash)) {
    return res.status(400).json({ error: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' })
  }
  if (newUsername && String(newUsername).trim()) {
    db.admin.username = String(newUsername).trim()
  }
  if (newPassword && String(newPassword).length >= 4) {
    db.admin.passwordHash = hashPassword(String(newPassword))
    db.admin.displayPasscode = String(newPassword)
  }
  await writeDb(db)
  const token = signToken(
    {
      username: db.admin.username,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    },
    db.admin.tokenSecret
  )
  res.json({ ok: true, username: db.admin.username, token })
})

// --- Admin Settings (never returns tokenSecret or passwordHash!) ---

app.get('/api/admin/settings', requireAdmin, async (_req, res) => {
  const db = await readDb()
  res.json({
    ui: db.siteSettings.ui,
    music: db.siteSettings.music,
    roles: db.roles,
    alliance: db.alliance,
    firebaseConfig: db.firebaseConfig,
    adminPasscode: db.admin.displayPasscode || '',
  })
})

app.post('/api/admin/security/reset-token', requireAdmin, async (_req, res) => {
  const db = await readDb()
  db.admin.tokenSecret = crypto.randomBytes(32).toString('hex')
  await writeDb(db)
  const token = signToken(
    {
      username: db.admin.username,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    },
    db.admin.tokenSecret
  )
  res.json({ ok: true, token })
})

app.put('/api/admin/settings/ui', requireAdmin, async (req, res) => {
  const db = await readDb()
  db.siteSettings.ui = { ...db.siteSettings.ui, ...req.body }
  await writeDb(db)
  res.json({ ui: db.siteSettings.ui })
})

app.put('/api/admin/settings/music', requireAdmin, async (req, res) => {
  const db = await readDb()
  db.siteSettings.music = { ...db.siteSettings.music, ...req.body }
  await writeDb(db)
  res.json({ music: db.siteSettings.music })
})

app.put('/api/admin/roles', requireAdmin, async (req, res) => {
  const { roles } = req.body || {}
  if (!Array.isArray(roles) || roles.length === 0) {
    return res.status(400).json({ error: 'Roles must be a non-empty array' })
  }
  const db = await readDb()
  db.roles = roles.map((r, idx) => ({
    name: String(r.name || 'MEMBER').trim().toUpperCase(),
    rankOrder: Number(r.rankOrder) || idx + 1,
  }))
  db.roster = db.roster.map((m) => ({
    ...m,
    rankOrder: getRankOrder(db, m.role),
  }))
  await writeDb(db)
  res.json({ roles: db.roles })
})

// --- Admin Alliance ---

app.post('/api/admin/alliance/subgangs', requireAdmin, async (req, res) => {
  const db = await readDb()
  if ((db.alliance.subGangs || []).length >= 4) {
    return res.status(400).json({ error: 'สร้างแก๊งย่อยได้สูงสุด 4 แก๊งเท่านั้น' })
  }
  const { name, slug } = req.body || {}
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'กรุณากรอกชื่อแก๊งย่อย' })
  }
  const cleanSlug = String(slug || name).trim().toLowerCase().replace(/[^a-z0-9-_]/g, '')
  db.alliance.subGangs.push({
    id: `sub-${crypto.randomUUID().slice(0, 8)}`,
    name: String(name).trim(),
    slug: cleanSlug || `sub-${Date.now()}`,
    createdAt: new Date().toISOString(),
  })
  await writeDb(db)
  res.status(201).json({ alliance: db.alliance })
})

app.delete('/api/admin/alliance/subgangs/:id', requireAdmin, async (req, res) => {
  const db = await readDb()
  db.alliance.subGangs = (db.alliance.subGangs || []).filter((s) => s.id !== req.params.id)
  await writeDb(db)
  res.json({ alliance: db.alliance })
})

app.post('/api/admin/alliance/partners', requireAdmin, async (req, res) => {
  const db = await readDb()
  const { name, url } = req.body || {}
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'กรุณากรอกชื่อเว็บพันธมิตร' })
  }
  db.alliance.partners.push({
    id: `prt-${crypto.randomUUID().slice(0, 8)}`,
    name: String(name).trim(),
    url: String(url || '').trim(),
  })
  await writeDb(db)
  res.status(201).json({ alliance: db.alliance })
})

app.delete('/api/admin/alliance/partners/:id', requireAdmin, async (req, res) => {
  const db = await readDb()
  db.alliance.partners = (db.alliance.partners || []).filter((p) => p.id !== req.params.id)
  await writeDb(db)
  res.json({ alliance: db.alliance })
})

app.put('/api/admin/alliance/layout', requireAdmin, async (req, res) => {
  const db = await readDb()
  db.alliance.partnerLayout = String(req.body?.partnerLayout || 'GRID CLASSIC')
  await writeDb(db)
  res.json({ alliance: db.alliance })
})

// --- Admin Firebase Config ---

app.put('/api/admin/firebase', requireAdmin, async (req, res) => {
  const db = await readDb()
  db.firebaseConfig = {
    ...db.firebaseConfig,
    url: String(req.body?.url || '').trim(),
    adminEmail: String(req.body?.adminEmail || '').trim(),
  }
  await writeDb(db)
  res.json({ firebaseConfig: db.firebaseConfig })
})

app.post('/api/admin/firebase/sync', requireAdmin, async (req, res) => {
  const db = await readDb()
  const targetUrl = String(req.body?.url || db.firebaseConfig.url || '').trim().replace(/\/+$/, '')
  if (!targetUrl) {
    return res.status(400).json({ error: 'กรุณาระบุ Firebase Realtime Database URL' })
  }
  try {
    const check = await fetch(`${targetUrl}/siteSettings.json`)
    if (!check.ok && check.status !== 401) {
      return res.status(400).json({ error: `เชื่อมต่อ Firebase ไม่สำเร็จ (HTTP ${check.status})` })
    }
    db.firebaseConfig = {
      ...db.firebaseConfig,
      url: targetUrl,
      adminEmail: String(req.body?.adminEmail || db.firebaseConfig.adminEmail || '').trim(),
      connected: true,
      lastSyncedAt: new Date().toISOString(),
    }
    await writeDb(db)
    res.json({ firebaseConfig: db.firebaseConfig })
  } catch {
    res.status(400).json({ error: 'ไม่สามารถเชื่อมต่อ URL นี้ได้ กรุณาตรวจสอบอีกครั้ง' })
  }
})

// --- Admin Roster CRUD ---

app.put('/api/admin/roster', requireAdmin, async (req, res) => {
  const items = Array.isArray(req.body?.members) ? req.body.members : Array.isArray(req.body) ? req.body : null
  if (!items) {
    return res.status(400).json({ error: 'members must be an array' })
  }
  const db = await readDb()
  const now = new Date().toISOString()
  db.roster = items.map((item, idx) => {
    const role = String(item.role || 'MEMBER').trim().toUpperCase()
    return {
      id: item.id || `mem-${crypto.randomUUID().slice(0, 8)}`,
      name: String(item.name || '').trim(),
      username: String(item.username || '').trim(),
      role,
      rankOrder: Number(item.rankOrder) || getRankOrder(db, role),
      sortOrder: idx + 1,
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
  await writeDb(db)
  res.json({ members: db.roster })
})

app.post('/api/admin/roster', requireAdmin, async (req, res) => {
  const db = await readDb()
  const body = req.body || {}
  if (!body.name || !String(body.name).trim()) {
    return res.status(400).json({ error: 'กรุณากรอกชื่อสมาชิก' })
  }
  const role = String(body.role || 'MEMBER').trim().toUpperCase()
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
  await writeDb(db)
  res.status(201).json({ member: newMember })
})

app.put('/api/admin/roster/:id', requireAdmin, async (req, res) => {
  const db = await readDb()
  const idx = db.roster.findIndex((m) => m.id === req.params.id)
  if (idx === -1) {
    return res.status(404).json({ error: 'ไม่พบสมาชิกที่ต้องการแก้ไข' })
  }
  const body = req.body || {}
  const role = body.role ? String(body.role).trim().toUpperCase() : db.roster[idx].role
  db.roster[idx] = {
    ...db.roster[idx],
    ...body,
    role,
    rankOrder: body.rankOrder ? Number(body.rankOrder) : getRankOrder(db, role),
  }
  await writeDb(db)
  res.json({ member: db.roster[idx] })
})

app.post('/api/admin/roster/reorder', requireAdmin, async (req, res) => {
  const { id, direction } = req.body || {}
  const db = await readDb()
  const sorted = [...db.roster].sort((a, b) => {
    const rankDiff = (a.rankOrder ?? 99) - (b.rankOrder ?? 99)
    if (rankDiff !== 0) return rankDiff
    return (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999)
  })
  const idx = sorted.findIndex((m) => m.id === id)
  if (idx === -1) return res.status(404).json({ error: 'ไม่พบสมาชิก' })
  const swapIdx = direction === 'up' ? idx - 1 : idx + 1
  if (swapIdx >= 0 && swapIdx < sorted.length) {
    const temp = sorted[idx]
    sorted[idx] = sorted[swapIdx]
    sorted[swapIdx] = temp
  }
  db.roster = sorted.map((m, i) => ({ ...m, sortOrder: i + 1 }))
  await writeDb(db)
  res.json({ members: db.roster })
})

app.post('/api/admin/roster/import', requireAdmin, async (req, res) => {
  const items = Array.isArray(req.body?.members) ? req.body.members : Array.isArray(req.body) ? req.body : null
  if (!items) {
    return res.status(400).json({ error: 'รูปแบบข้อมูล JSON ไม่ถูกต้อง (ต้องเป็น Array)' })
  }
  const db = await readDb()
  const now = new Date().toISOString()
  let added = 0
  items.forEach((item, idx) => {
    if (!item || !item.name) return
    const role = String(item.role || 'MEMBER').trim().toUpperCase()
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
  await writeDb(db)
  res.json({ added, total: db.roster.length })
})

app.get('/api/admin/roster/export', requireAdmin, async (_req, res) => {
  const db = await readDb()
  res.json({ members: db.roster })
})

app.delete('/api/admin/roster/:id', requireAdmin, async (req, res) => {
  const db = await readDb()
  const prevLen = db.roster.length
  db.roster = db.roster.filter((m) => m.id !== req.params.id)
  if (db.roster.length === prevLen) {
    return res.status(404).json({ error: 'ไม่พบสมาชิก' })
  }
  await writeDb(db)
  res.json({ ok: true })
})

// --- Admin Join Requests ---

app.get('/api/admin/requests', requireAdmin, async (_req, res) => {
  const db = await readDb()
  res.json({ requests: db.joinRequests })
})

app.post('/api/admin/requests/:id/approve', requireAdmin, async (req, res) => {
  const db = await readDb()
  const reqItem = db.joinRequests.find((r) => r.id === req.params.id)
  if (!reqItem) {
    return res.status(404).json({ error: 'ไม่พบคำขอเข้าร่วม' })
  }
  const assignedRole = String(req.body?.role || reqItem.preferredRole || 'MEMBER')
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
  await writeDb(db)
  res.json({ request: reqItem, member: newMember })
})

app.post('/api/admin/requests/:id/reject', requireAdmin, async (req, res) => {
  const db = await readDb()
  const reqItem = db.joinRequests.find((r) => r.id === req.params.id)
  if (!reqItem) {
    return res.status(404).json({ error: 'ไม่พบคำขอเข้าร่วม' })
  }
  reqItem.status = 'rejected'
  reqItem.reviewedAt = new Date().toISOString()
  await writeDb(db)
  res.json({ request: reqItem })
})

app.delete('/api/admin/requests/:id', requireAdmin, async (req, res) => {
  const db = await readDb()
  db.joinRequests = db.joinRequests.filter((r) => r.id !== req.params.id)
  await writeDb(db)
  res.json({ ok: true })
})

// ─── Avatar Resolver across Kick, TikTok, Instagram, Facebook ────────────────
const avatarCache = new Map()
const AVATAR_CACHE_TTL_MS = 15 * 60 * 1000
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'

function extractHandle(raw, domainRegex) {
  if (!raw) return ''
  let val = String(raw).trim()
  if (!val) return ''
  val = val.replace(/^https?:\/\/(www\.|m\.)?/i, '')
  if (!domainRegex.test(val) && val.includes('.')) {
    return ''
  }
  val = val.replace(domainRegex, '')
  val = val.replace(/^@/, '').split(/[/?#]/)[0].trim()
  if (!val || /^(login|signup|home|watch|explore|reels|share|p|reel)$/i.test(val)) {
    return ''
  }
  return val
}

async function resolveUnavatar(provider, handle) {
  if (!handle) return ''
  try {
    const url = `https://unavatar.io/${provider}/${encodeURIComponent(handle)}?fallback=false`
    const res = await fetchWithTimeout(url, { method: 'GET', redirect: 'follow' }, 4500)
    const ct = res.headers.get('content-type') || ''
    if (res.ok && ct.startsWith('image/')) {
      return res.url || url
    }
  } catch {
    // ignore
  }
  return ''
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 5500) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

function extractOgImage(html) {
  const m =
    html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)
  return m ? m[1].replace(/&amp;/g, '&') : ''
}

async function resolveKickAvatar(raw) {
  const channel = extractHandle(raw, /^kick\.com\//i)
  if (!channel) return ''
  try {
    const res = await fetchWithTimeout(`https://kick.com/api/v2/channels/${encodeURIComponent(channel)}`, {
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
    const res = await fetchWithTimeout(`https://www.tiktok.com/@${encodeURIComponent(handle)}`, {
      headers: { 'User-Agent': BROWSER_UA, 'Accept-Language': 'en-US,en;q=0.9' },
    })
    if (res.ok) {
      const html = await res.text()
      const m =
        html.match(/"avatarLarger":"([^"]+)"/) ||
        html.match(/"avatarMedium":"([^"]+)"/)
      if (m?.[1]) {
        return m[1].replace(/\\u002F/g, '/').replace(/\\u0026/g, '&')
      }
      const og = extractOgImage(html)
      if (og && !og.includes('tiktok_logo')) return og
    }
  } catch {
    // ignore and try fallback
  }
  return resolveUnavatar('tiktok', handle)
}

async function resolveInstagramAvatar(raw) {
  const handle = extractHandle(raw, /^instagram\.com\//i)
  if (!handle) return ''
  try {
    const res = await fetchWithTimeout(
      `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(handle)}`,
      {
        headers: {
          'User-Agent': BROWSER_UA,
          'x-ig-app-id': '936619743392459',
          Accept: 'application/json',
        },
      }
    )
    if (res.ok) {
      const data = await res.json()
      const pic = data?.data?.user?.profile_pic_url_hd || data?.data?.user?.profile_pic_url
      if (pic) return pic
    }
  } catch {
    // try HTML og:image
  }
  try {
    const res = await fetchWithTimeout(`https://www.instagram.com/${encodeURIComponent(handle)}/`, {
      headers: { 'User-Agent': BROWSER_UA },
    })
    if (res.ok) {
      const html = await res.text()
      const og = extractOgImage(html)
      if (og && !og.includes('instagram.com/static')) return og
    }
  } catch {
    // ignore
  }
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
    const res = await fetchWithTimeout(
      `https://graph.facebook.com/${encodeURIComponent(target)}/picture?type=large&redirect=false`,
      { headers: { 'User-Agent': BROWSER_UA } }
    )
    if (res.ok) {
      const json = await res.json()
      if (json?.data?.url && !json?.data?.is_silhouette) {
        return json.data.url
      }
    }
  } catch {
    // ignore
  }

  try {
    const pageUrl = rawStr.startsWith('http') ? rawStr : `https://www.facebook.com/${encodeURIComponent(target)}`
    const res = await fetchWithTimeout(pageUrl, { headers: { 'User-Agent': BROWSER_UA } })
    if (res.ok) {
      const html = await res.text()
      const og = extractOgImage(html)
      if (og && !og.includes('fb_icon')) return og
    }
  } catch {
    // ignore
  }
  return resolveUnavatar('facebook', target)
}

app.get('/api/avatar/resolve', async (req, res) => {
  const kick = String(req.query.kick || '').trim()
  const tiktok = String(req.query.tiktok || '').trim()
  const instagram = String(req.query.instagram || '').trim()
  const facebook = String(req.query.facebook || '').trim()

  const cacheKey = JSON.stringify({ kick, tiktok, instagram, facebook })
  const cached = avatarCache.get(cacheKey)
  if (cached && Date.now() - cached.ts < AVATAR_CACHE_TTL_MS) {
    return res.json(cached.data)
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
  res.json(payload)
})

app.use((err, _req, res, _next) => {
  console.error('API Error:', err)
  res.status(500).json({ error: err?.message || 'Internal server error' })
})

if (!process.env.VERCEL) {
  app.listen(config.port, () => {
    console.log(`JXSTBEYOND Backend API running on http://localhost:${config.port}`)
  })
}

export default app
