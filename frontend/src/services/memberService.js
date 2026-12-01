import { api } from '../api'

export const FIXED_HEAD_NAMES = []

let cachedMembers = []

export function getAllMembers() {
  return cachedMembers
}

export async function fetchAllMembers() {
  const res = await api.getRoster()
  cachedMembers = res.members || []
  return cachedMembers
}

export async function saveRosterMembers(_rosterId, members) {
  const res = await api.replaceRoster(members || [])
  cachedMembers = res.members || []
  return cachedMembers
}

export async function saveAllMembers(members) {
  const res = await api.replaceRoster(members || [])
  cachedMembers = res.members || []
  return cachedMembers
}

export function subscribeToRosterChanges(callback) {
  let active = true
  fetchAllMembers()
    .then((list) => {
      if (active && typeof callback === 'function') callback(list)
    })
    .catch(() => {})
  return () => {
    active = false
  }
}
