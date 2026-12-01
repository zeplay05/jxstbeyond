const resolvedCache = new Map()
const inFlightCache = new Map()

export function normalizeSocialUrl(type, raw) {
  const val = String(raw || '').trim()
  if (!val) return ''
  if (/^https?:\/\//i.test(val)) return val
  const clean = val.replace(/^@/, '')
  switch (type) {
    case 'facebook':
      return `https://www.facebook.com/${clean}`
    case 'instagram':
      return `https://www.instagram.com/${clean}`
    case 'tiktok':
      return `https://www.tiktok.com/@${clean}`
    case 'kick':
      return `https://kick.com/${clean}`
    case 'youtube':
      return val.startsWith('@') ? `https://www.youtube.com/${val}` : `https://www.youtube.com/@${clean}`
    default:
      return `https://${val}`
  }
}

export async function resolveMemberAvatarFromSocials(member) {
  if (!member) return ''
  const kick = String(member.kick || '').trim()
  const tiktok = String(member.tiktok || '').trim()
  const instagram = String(member.instagram || '').trim()
  const facebook = String(member.facebook || '').trim()

  if (!kick && !tiktok && !instagram && !facebook) return ''

  const key = JSON.stringify({ kick, tiktok, instagram, facebook })
  if (resolvedCache.has(key)) return resolvedCache.get(key)
  if (inFlightCache.has(key)) return inFlightCache.get(key)

  const params = new URLSearchParams()
  if (kick) params.set('kick', kick)
  if (tiktok) params.set('tiktok', tiktok)
  if (instagram) params.set('instagram', instagram)
  if (facebook) params.set('facebook', facebook)

  const reqPromise = fetch(`/api/avatar/resolve?${params.toString()}`)
    .then(async (res) => {
      if (res.ok) {
        const data = await res.json()
        if (data?.avatarUrl) {
          resolvedCache.set(key, data.avatarUrl)
          return data.avatarUrl
        }
      }
      // Browser-side Kick fallback (handles cases where server fetch is rate-limited)
      if (kick) {
        const channel = kick.replace(/^https?:\/\/(www\.)?kick\.com\//i, '').replace(/^@/, '').split(/[/?#]/)[0].trim()
        if (channel) {
          const kickRes = await fetch(`https://kick.com/api/v2/channels/${encodeURIComponent(channel)}`).catch(() => null)
          if (kickRes?.ok) {
            const kickData = await kickRes.json().catch(() => null)
            const pic = kickData?.user?.profile_pic || ''
            if (pic) {
              resolvedCache.set(key, pic)
              return pic
            }
          }
        }
      }
      resolvedCache.set(key, '')
      return ''
    })
    .catch(() => '')
    .finally(() => {
      inFlightCache.delete(key)
    })

  inFlightCache.set(key, reqPromise)
  return reqPromise
}
