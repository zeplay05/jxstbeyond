import { api } from '../api'

let cachedRequests = []

export function getJoinRequests() {
  return cachedRequests
}

export async function fetchJoinRequests() {
  const res = await api.getRequests()
  cachedRequests = res.requests || []
  return cachedRequests
}

export async function acceptJoinRequest(id, _rankOrder, customRole) {
  const res = await api.approveRequest(id, customRole || 'MEMBER')
  return res.member
}

export async function rejectJoinRequest(id) {
  return api.rejectRequest(id)
}

export async function deleteJoinRequest(id) {
  return api.deleteRequest(id)
}
