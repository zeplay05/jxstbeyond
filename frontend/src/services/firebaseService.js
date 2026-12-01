import { api } from '../api'

export const DEFAULT_FIREBASE_SECRET = ''
export const DEFAULT_FIREBASE_URL = ''

export function getFirebaseConfig() {
  return { url: '', adminEmail: '' }
}

export async function fetchRosterEntries() {
  const res = await api.getRoster()
  return res.members || []
}

export async function fetchSharedMusicSettings() {
  const res = await api.getSite()
  return res.music || {}
}

export async function saveSharedMusicSettings(music) {
  return api.updateMusicSettings(music)
}

export async function fetchSharedUiSettings() {
  const res = await api.getSite()
  return res.ui || {}
}

export async function saveSharedUiSettings(ui) {
  return api.updateUiSettings(ui)
}

export async function loginFirebaseAuth(email, _password) {
  await api.saveFirebaseConfig({ adminEmail: email || '' })
  return { user: { email } }
}

export async function logoutFirebaseAuth() {
  return true
}

export function getFirebaseAuthUser() {
  return null
}
