import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, KeyRound, Search, X, ZoomIn } from 'lucide-react'
import defaultLogo from '../assets/logo-jx.png'
import MemberProfileModal from './MemberProfileModal'
import { SocialIcon } from './SocialIcons'
import { normalizeSocialUrl, resolveMemberAvatarFromSocials } from '../utils/avatarResolver'

const SOCIAL_BUTTON_STYLES = {
  facebook: {
    border: 'rgba(59, 130, 246, 0.45)',
    bg: 'rgba(59, 130, 246, 0.1)',
    color: '#60a5fa',
    label: 'Facebook',
  },
  instagram: {
    border: 'rgba(192, 132, 252, 0.45)',
    bg: 'rgba(192, 132, 252, 0.1)',
    color: '#e879f9',
    label: 'Instagram',
  },
  tiktok: {
    border: 'rgba(45, 212, 191, 0.45)',
    bg: 'rgba(45, 212, 191, 0.1)',
    color: '#2dd4bf',
    label: 'TikTok',
  },
  kick: {
    border: 'rgba(83, 252, 24, 0.45)',
    bg: 'rgba(83, 252, 24, 0.1)',
    color: '#53fc18',
    label: 'Kick',
  },
}

function getRoleAccentColor(role, rankOrder) {
  const r = String(role || '').toUpperCase()
  if (r === 'OWNER' || rankOrder === 1) return '#ef4444'
  if (r === 'LEADER' || rankOrder === 2) return '#f97316'
  if (r === 'BIGSUPPORT' || r === 'SUPPORTER' || rankOrder === 3) return '#22c55e'
  return '#cbd5e1'
}

function MemberAvatar({ member, fallbackLogo, size = 60 }) {
  const [resolvedUrl, setResolvedUrl] = useState('')
  const [err, setErr] = useState(false)
  const [hovered, setHovered] = useState(false)

  const directUrl = String(member?.imageUrl || member?.avatar || '').trim()

  useEffect(() => {
    setErr(false)
    setResolvedUrl('')
    if (directUrl) return
    let cancelled = false
    resolveMemberAvatarFromSocials(member).then((url) => {
      if (!cancelled && url) setResolvedUrl(url)
    })
    return () => {
      cancelled = true
    }
  }, [member?.id, directUrl, member?.kick, member?.tiktok, member?.instagram, member?.facebook])

  const activeImageUrl = !err ? (directUrl || resolvedUrl) : ''
  const src = activeImageUrl || fallbackLogo || defaultLogo
  const hasPhoto = Boolean(activeImageUrl)

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: 'relative',
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: '50%',
        cursor: 'pointer',
      }}
    >
      <img
        src={src}
        alt={member?.name || 'Member'}
        referrerPolicy="no-referrer"
        onError={() => {
          if (hasPhoto && !err) setErr(true)
        }}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          objectFit: hasPhoto ? 'cover' : 'contain',
          padding: hasPhoto ? 0 : 7,
          border: '1.5px solid rgba(255, 255, 255, 0.24)',
          background: '#121218',
          display: 'block',
          filter: hovered ? 'blur(1.5px) brightness(0.7)' : 'none',
          transition: 'filter 0.2s ease',
        }}
      />

      {hovered && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            pointerEvents: 'none',
          }}
        >
          <ZoomIn size={20} strokeWidth={2.2} />
        </div>
      )}

      {/* Always-visible green online dot */}
      <span
        style={{
          position: 'absolute',
          bottom: 1,
          right: 1,
          width: 11,
          height: 11,
          borderRadius: '50%',
          background: '#22c55e',
          border: '2px solid #0e0f14',
          boxShadow: '0 0 8px rgba(34, 197, 94, 0.75)',
          pointerEvents: 'none',
        }}
      />
    </div>
  )
}

function MemberCard({ member, isLead, fallbackLogo, onClick }) {
  const roleColor = getRoleAccentColor(member.role, member.rankOrder)
  const socialLinks = ['facebook', 'instagram', 'tiktok', 'kick']
    .map((key) => ({
      key,
      url: normalizeSocialUrl(key, member[key]),
      style: SOCIAL_BUTTON_STYLES[key],
    }))
    .filter((item) => item.url)

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClick()
        }
      }}
      className="roster-card"
      style={{
        padding: '13px 16px',
        borderRadius: 16,
        maxWidth: 330,
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 14,
      }}
    >
      <MemberAvatar
        member={member}
        fallbackLogo={fallbackLogo}
        size={52}
      />

      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: '0.96rem',
            fontWeight: 700,
            color: '#ffffff',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            lineHeight: 1.2,
          }}
        >
          {member.name}
        </div>

        <div
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.1em',
            color: roleColor,
            marginTop: 2,
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {member.role}
        </div>

        {socialLinks.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 7, flexWrap: 'wrap' }}>
            {socialLinks.map(({ key, url, style }) => (
              <a
                key={key}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                title={style.label}
                aria-label={style.label}
                onClick={(e) => e.stopPropagation()}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: style.bg,
                  border: `1px solid ${style.border}`,
                  color: style.color,
                  transition: 'transform 0.15s ease, filter 0.15s ease',
                }}
              >
                <SocialIcon type={key} size={13} />
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function RosterView({
  ui,
  members,
  roles,
  onGoHome,
  onOpenRequest,
  onOpenAdmin,
}) {
  const [query, setQuery] = useState('')
  const [selectedRole, setSelectedRole] = useState('ALL')
  const [rankMenuOpen, setRankMenuOpen] = useState(false)
  const [activeMemberId, setActiveMemberId] = useState(null)
  const [logoErr, setLogoErr] = useState(false)
  const dropdownRef = useRef(null)

  const rosterLogo = ui.rosterLogoUrl || ''

  useEffect(() => {
    setLogoErr(false)
  }, [rosterLogo])

  useEffect(() => {
    const onDocClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setRankMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const roleOrderMap = useMemo(() => {
    const map = new Map()
    ;(roles || []).forEach((r) => {
      map.set(r.name.toUpperCase(), r.rankOrder)
    })
    return map
  }, [roles])

  const statsRow = useMemo(() => {
    const counts = new Map()
    members.forEach((m) => {
      const r = (m.role || 'MEMBER').toUpperCase()
      counts.set(r, (counts.get(r) || 0) + 1)
    })
    const orderedRoles =
      roles && roles.length > 0
        ? [...roles].sort((a, b) => a.rankOrder - b.rankOrder).map((r) => r.name.toUpperCase())
        : Array.from(counts.keys())

    const rolePalette = [
      { color: '#ef4444', glow: 'rgba(239, 68, 68, 0.35)' },
      { color: '#f97316', glow: 'rgba(249, 115, 22, 0.35)' },
      { color: '#22c55e', glow: 'rgba(34, 197, 94, 0.35)' },
      { color: '#ffffff', glow: 'rgba(255, 255, 255, 0.25)' },
    ]
    const items = orderedRoles.map((name, idx) => {
      const palette = rolePalette[idx] || { color: '#ffffff', glow: 'rgba(255, 255, 255, 0.25)' }
      return {
        label: name,
        count: counts.get(name) || 0,
        color: palette.color,
        glow: palette.glow,
      }
    })
    items.push({ label: 'TOTAL', count: members.length, color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.35)' })
    return items
  }, [members, roles])

  const filteredMembers = useMemo(() => {
    const q = query.trim().toLowerCase()
    return members.filter((m) => {
      const mRole = (m.role || 'MEMBER').toUpperCase()
      if (selectedRole !== 'ALL' && mRole !== selectedRole) return false
      if (!q) return true
      return (
        (m.name || '').toLowerCase().includes(q) ||
        (m.username || '').toLowerCase().includes(q) ||
        mRole.toLowerCase().includes(q)
      )
    })
  }, [members, query, selectedRole])

  const groupedSections = useMemo(() => {
    const groups = new Map()
    filteredMembers.forEach((m) => {
      const roleKey = (m.role || 'MEMBER').toUpperCase()
      if (!groups.has(roleKey)) groups.set(roleKey, [])
      groups.get(roleKey).push(m)
    })

    return Array.from(groups.entries())
      .sort(([roleA, listA], [roleB, listB]) => {
        const orderA = roleOrderMap.get(roleA) ?? listA[0]?.rankOrder ?? 99
        const orderB = roleOrderMap.get(roleB) ?? listB[0]?.rankOrder ?? 99
        return orderA - orderB
      })
      .map(([role, list]) => ({
        role,
        rankOrder: roleOrderMap.get(role) ?? list[0]?.rankOrder ?? 99,
        list,
      }))
  }, [filteredMembers, roleOrderMap])

  const flatOrderedMembers = useMemo(
    () => groupedSections.flatMap((s) => s.list),
    [groupedSections]
  )

  const activeIdx = flatOrderedMembers.findIndex((m) => m.id === activeMemberId)
  const activeMember = activeIdx >= 0 ? flatOrderedMembers[activeIdx] : null
  const bgOpacity = typeof ui.bgOpacity === 'number' ? ui.bgOpacity / 100 : 0.25

  const dustParticles = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => ({
        id: i,
        left: `${(i * 3.3 + 2) % 97}%`,
        size: i % 3 === 0 ? 4.5 : i % 2 === 0 ? 3.5 : 2.5,
        duration: `${10 + (i % 6) * 2.2}s`,
        delay: `-${(i * 1.4) % 12}s`,
      })),
    []
  )

  return (
    <div
      className="obsidian-canvas"
      style={{
        position: 'relative',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {dustParticles.map((p) => (
        <span
          key={p.id}
          className="silver-dust"
          style={{
            left: p.left,
            width: p.size,
            height: p.size,
            animationDuration: p.duration,
            animationDelay: p.delay,
          }}
        />
      ))}
      {ui.bgUrl && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundImage: `url(${ui.bgUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            opacity: bgOpacity * 0.45,
            filter: 'grayscale(100%) contrast(1.06)',
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />
      )}

      {/* Minimal Sticky Topbar */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 30,
          height: 82,
          backdropFilter: 'blur(16px)',
          background: 'rgba(7, 7, 9, 0.82)',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <div
          className="roster-topbar"
          style={{
            maxWidth: 1120,
            width: '100%',
            margin: '0 auto',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          {/* Left Spacer */}
          <div />

          {/* Right Topnav + Pill Search + Rank Dropdown */}
          <nav style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <button type="button" onClick={onGoHome} className="topnav-link">
              HOME
            </button>
            <button type="button" className="topnav-link active">
              PEOPLE
            </button>

            {/* Search Pill */}
            <div style={{ position: 'relative', width: 155 }}>
              <Search
                size={12}
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--silver-dim)',
                  pointerEvents: 'none',
                }}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ค้นหาชื่อ..."
                style={{
                  width: '100%',
                  borderRadius: 999,
                  background: '#131418',
                  border: '1px solid rgba(255,255,255,0.18)',
                  padding: '8px 26px 8px 30px',
                  fontSize: 11,
                  fontWeight: 500,
                  color: 'var(--silver-bright)',
                  outline: 'none',
                }}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--silver-dim)',
                    cursor: 'pointer',
                    display: 'flex',
                  }}
                >
                  <X size={11} />
                </button>
              )}
            </div>

            {/* Rank Filter Dropdown */}
            <div ref={dropdownRef} style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setRankMenuOpen((o) => !o)}
                style={{
                  borderRadius: 999,
                  background: '#131418',
                  border: '1px solid rgba(255,255,255,0.18)',
                  padding: '8px 14px',
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'var(--silver-bright)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span>{selectedRole === 'ALL' ? 'ยศ' : selectedRole}</span>
                <ChevronDown size={12} />
              </button>

              {rankMenuOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 8px)',
                    right: 0,
                    width: 155,
                    borderRadius: 12,
                    background: '#121318',
                    border: '1px solid rgba(255,255,255,0.18)',
                    boxShadow: '0 16px 35px rgba(0,0,0,0.65)',
                    padding: 6,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                    zIndex: 50,
                  }}
                >
                  {['ALL', ...(roles || []).map((r) => r.name.toUpperCase())].map((rName) => (
                    <button
                      key={rName}
                      type="button"
                      onClick={() => {
                        setSelectedRole(rName)
                        setRankMenuOpen(false)
                      }}
                      style={{
                        textAlign: 'left',
                        padding: '7px 10px',
                        borderRadius: 8,
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: 11,
                        fontWeight: 600,
                        letterSpacing: '0.06em',
                        background:
                          selectedRole === rName ? 'rgba(255,255,255,0.12)' : 'transparent',
                        color: selectedRole === rName ? '#ffffff' : 'var(--silver-muted)',
                      }}
                    >
                      {rName === 'ALL' ? 'ทั้งหมด (ALL)' : rName}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </nav>
        </div>
      </header>

      {/* Main Centered Roster Shell */}
      <main
        className="animate-fade-in"
        style={{
          position: 'relative',
          zIndex: 10,
          maxWidth: 920,
          width: '100%',
          margin: '0 auto',
          padding: '44px 20px 84px',
          flex: 1,
        }}
      >
        {/* Centered Logo + Subtitle + Boxless Stats Row */}
        <div style={{ textAlign: 'center', marginBottom: 48 }}>
          <div
            className="animate-float-emblem roster-hero-logo"
            style={{
              width: 'min(480px, 88vw)',
              height: 220,
              margin: '0 auto 10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <img
              src={rosterLogo && !logoErr ? rosterLogo : defaultLogo}
              alt={ui.gangName || 'JXSTBEYOND'}
              onError={() => {
                if (rosterLogo && !logoErr) setLogoErr(true)
              }}
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                objectFit: 'contain',
                transform: 'scale(1.3)',
                filter: 'drop-shadow(0 16px 34px rgba(255,255,255,0.14))',
              }}
            />
          </div>

          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              letterSpacing: '0.26em',
              paddingLeft: '0.26em',
              color: 'var(--silver-dim)',
              textTransform: 'uppercase',
            }}
          >
            {ui.subtitle || 'JXSTBEYOND 168'}
          </div>

          {/* Boxless Inline Stats Row */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '18px clamp(18px, 4vw, 44px)',
              margin: '32px auto 0',
            }}
          >
            {statsRow.map((item) => (
              <div key={item.label} style={{ textAlign: 'center', minWidth: 64 }}>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 30,
                    fontWeight: 700,
                    color: item.color,
                    textShadow: `0 0 18px ${item.glow}`,
                    lineHeight: 1.1,
                  }}
                >
                  {item.count}
                </div>
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11,
                    fontWeight: 600,
                    letterSpacing: '0.14em',
                    color: item.color,
                    textShadow: `0 0 10px ${item.glow}`,
                    marginTop: 6,
                    textTransform: 'uppercase',
                  }}
                >
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Member Grid */}
        {groupedSections.length === 0 ? (
          <div
            style={{
              padding: '42px 24px',
              textAlign: 'center',
              color: 'var(--silver-dim)',
              fontSize: 13,
            }}
          >
            ยังไม่มีสมาชิกในหมวดนี้
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 36 }}>
            {groupedSections.map(({ role, rankOrder, list }) => {
              const isLead = rankOrder <= 2
              return (
                <section key={role}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 14,
                      paddingBottom: 8,
                      borderBottom: '1px solid var(--border-subtle)',
                    }}
                  >
                    <h2
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: '0.2em',
                        color: isLead ? '#ffffff' : 'var(--silver-muted)',
                      }}
                    >
                      {role}
                    </h2>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 11,
                        color: 'var(--silver-dim)',
                      }}
                    >
                      {list.length}
                    </span>
                  </div>

                  <div className={isLead ? 'roster-grid-lead' : 'roster-grid-standard'}>
                    {list.map((member) => (
                      <MemberCard
                        key={member.id}
                        member={member}
                        isLead={isLead}
                        fallbackLogo={ui.logoUrl || defaultLogo}
                        onClick={() => setActiveMemberId(member.id)}
                      />
                    ))}
                  </div>
                </section>
              )
            })}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer
        style={{
          position: 'relative',
          zIndex: 10,
          textAlign: 'center',
          padding: '24px',
          fontSize: 10,
          fontFamily: 'var(--font-mono)',
          letterSpacing: '0.22em',
          color: 'var(--silver-dim)',
          borderTop: '1px solid var(--border-subtle)',
          textTransform: 'uppercase',
        }}
      >
        {ui.footerText || 'SYSTEM DESIGN BY MEWIE CONQUERS'}
      </footer>

      <MemberProfileModal
        member={activeMember}
        onClose={() => setActiveMemberId(null)}
        hasPrev={activeIdx > 0}
        hasNext={activeIdx >= 0 && activeIdx < flatOrderedMembers.length - 1}
        onPrev={() => {
          if (activeIdx > 0) setActiveMemberId(flatOrderedMembers[activeIdx - 1].id)
        }}
        onNext={() => {
          if (activeIdx < flatOrderedMembers.length - 1) {
            setActiveMemberId(flatOrderedMembers[activeIdx + 1].id)
          }
        }}
      />
    </div>
  )
}
