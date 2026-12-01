import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { config } from './config.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DATA_DIR = path.join(__dirname, '..', 'data')
const DB_PATH = path.join(DATA_DIR, 'db.json')

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false
  const [salt, key] = storedHash.split(':')
  const derived = crypto.scryptSync(password, salt, 64)
  const keyBuf = Buffer.from(key, 'hex')
  if (derived.length !== keyBuf.length) return false
  return crypto.timingSafeEqual(derived, keyBuf)
}

function createInitialData() {
  const initialAdminPwd = config.adminInitialPassword || crypto.randomBytes(12).toString('hex')
  if (!config.adminInitialPassword && !fs.existsSync(DB_PATH) && !useCloudflareD1()) {
    console.log(`[INIT] Generated one-time admin password (set ADMIN_INITIAL_PASSWORD in .env to override): ${initialAdminPwd}`)
  }

  return {
    admin: {
      username: 'admin',
      passwordHash: hashPassword(initialAdminPwd),
      tokenSecret: crypto.randomBytes(32).toString('hex'),
      displayPasscode: config.adminInitialPassword || '',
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
        buttonText: 'ดูสมาชิก',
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
        requestPassword: config.requestInitialPassword || '',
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

function mergeWithDefaults(parsed) {
  const defaults = createInitialData()
  return {
    ...defaults,
    ...(parsed || {}),
    admin: {
      ...defaults.admin,
      ...(parsed?.admin || {}),
    },
    siteSettings: {
      ui: { ...defaults.siteSettings.ui, ...(parsed?.siteSettings?.ui || {}) },
      music: { ...defaults.siteSettings.music, ...(parsed?.siteSettings?.music || {}) },
    },
    alliance: {
      ...defaults.alliance,
      ...(parsed?.alliance || {}),
    },
    firebaseConfig: {
      ...defaults.firebaseConfig,
      ...(parsed?.firebaseConfig || {}),
    },
    roster: Array.isArray(parsed?.roster) ? parsed.roster : defaults.roster,
    joinRequests: Array.isArray(parsed?.joinRequests) ? parsed.joinRequests : defaults.joinRequests,
  }
}

export function useCloudflareD1() {
  return Boolean(config.cfAccountId && config.cfD1DatabaseId && config.cfApiToken)
}

let d1TableEnsured = false

async function d1Query(sql, params = []) {
  const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(config.cfAccountId)}/d1/database/${encodeURIComponent(config.cfD1DatabaseId)}/query`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.cfApiToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ sql, params }),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || json.success === false) {
    const msg = json?.errors?.[0]?.message || `Cloudflare D1 error (${res.status})`
    throw new Error(msg)
  }
  return json.result?.[0]?.results || []
}

async function ensureD1Table() {
  if (d1TableEnsured) return
  await d1Query(
    'CREATE TABLE IF NOT EXISTS jxstbeyond_state (id TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT NOT NULL)'
  )
  d1TableEnsured = true
}

function readLocalSeed() {
  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf-8')
      return mergeWithDefaults(JSON.parse(raw))
    } catch {
      // fall through to defaults
    }
  }
  return createInitialData()
}

export async function readDb() {
  if (useCloudflareD1()) {
    await ensureD1Table()
    const rows = await d1Query('SELECT data FROM jxstbeyond_state WHERE id = ? LIMIT 1', [config.cfStateId])
    if (rows[0]?.data) {
      return mergeWithDefaults(JSON.parse(rows[0].data))
    }
    const initial = readLocalSeed()
    await writeDb(initial)
    return initial
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialData()
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf-8')
    return initial
  }
  const raw = fs.readFileSync(DB_PATH, 'utf-8')
  return mergeWithDefaults(JSON.parse(raw))
}

export async function writeDb(data) {
  const normalized = mergeWithDefaults(data)
  if (useCloudflareD1()) {
    await ensureD1Table()
    await d1Query(
      'INSERT INTO jxstbeyond_state (id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at',
      [config.cfStateId, JSON.stringify(normalized), new Date().toISOString()]
    )
    return
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }
  const tmpPath = `${DB_PATH}.tmp`
  fs.writeFileSync(tmpPath, JSON.stringify(normalized, null, 2), 'utf-8')
  fs.renameSync(tmpPath, DB_PATH)
}
