import React, { useEffect, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Image as ImageIcon, Link2, X } from 'lucide-react'
import defaultLogo from '../assets/logo-jx.png'
import { SocialIcon } from './SocialIcons'
import { normalizeSocialUrl, resolveMemberAvatarFromSocials } from '../utils/avatarResolver'

function getRoleColor(role, rankOrder) {
  const r = String(role || '').toUpperCase()
  if (r === 'OWNER' || rankOrder === 1) return '#ef4444'
  if (r === 'LEADER' || rankOrder === 2) return '#f97316'
  if (r === 'BIGSUPPORT' || r === 'SUPPORTER' || rankOrder === 3) return '#22c55e'
  return '#cbd5e1'
}

const MODAL_SOCIAL_CONFIG = [
  { key: 'facebook', label: 'เฟสบุ๊ค', color: '#60a5fa', border: 'rgba(59, 130, 246, 0.45)', bg: 'rgba(59, 130, 246, 0.14)' },
  { key: 'instagram', label: 'ไอจี', color: '#e879f9', border: 'rgba(192, 132, 252, 0.45)', bg: 'rgba(192, 132, 252, 0.14)' },
  { key: 'tiktok', label: 'TikTok', color: '#2dd4bf', border: 'rgba(45, 212, 191, 0.45)', bg: 'rgba(45, 212, 191, 0.14)' },
  { key: 'kick', label: 'Kick', color: '#53fc18', border: 'rgba(83, 252, 24, 0.45)', bg: 'rgba(83, 252, 24, 0.14)' },
]

export default function MemberProfileModal({
  member,
  onClose,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
}) {
  const [imgErr, setImgErr] = useState(false)
  const [resolvedUrl, setResolvedUrl] = useState('')
  const [copied, setCopied] = useState(false)

  const directUrl = String(member?.imageUrl || member?.avatar || '').trim()

  useEffect(() => {
    setImgErr(false)
    setResolvedUrl('')
    setCopied(false)
    if (!member || directUrl) return
    let cancelled = false
    resolveMemberAvatarFromSocials(member).then((url) => {
      if (!cancelled && url) setResolvedUrl(url)
    })
    return () => {
      cancelled = true
    }
  }, [member?.id, directUrl, member?.kick, member?.tiktok, member?.instagram, member?.facebook])

  useEffect(() => {
    if (!member) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft' && hasPrev) onPrev()
      if (e.key === 'ArrowRight' && hasNext) onNext()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [member, onClose, onPrev, onNext, hasPrev, hasNext])

  if (!member) return null

  const activeAvatarUrl = !imgErr ? (directUrl || resolvedUrl) : ''
  const displaySrc = activeAvatarUrl || defaultLogo
  const hasPhoto = Boolean(activeAvatarUrl)
  const roleColor = getRoleColor(member.role, member.rankOrder)

  const socials = MODAL_SOCIAL_CONFIG
    .map((cfg) => ({
      ...cfg,
      url: normalizeSocialUrl(cfg.key, member[cfg.key]),
    }))
    .filter((item) => item.url)

  const handleCopy = () => {
    const target = socials[0]?.url || window.location.href
    navigator.clipboard?.writeText(target).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }).catch(() => {})
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        background: 'rgba(5, 6, 10, 0.9)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '28px 24px 34px',
      }}
      onClick={onClose}
    >
      {/* Top Header */}
      <div
        style={{
          width: 'min(920px, 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#ffffff', lineHeight: 1.2 }}>
            {member.name}
          </div>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: '0.12em',
              color: roleColor,
              textTransform: 'uppercase',
              marginTop: 4,
            }}
          >
            {member.role}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          style={{
            width: 42,
            height: 42,
            borderRadius: '50%',
            background: 'rgba(255, 255, 255, 0.08)',
            border: '1px solid rgba(255, 255, 255, 0.16)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={18} />
        </button>
      </div>

      {/* Center Circular Avatar */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 24,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {hasPrev && (
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous member"
            style={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.07)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              color: '#e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <ChevronLeft size={18} />
          </button>
        )}

        <div
          className="animate-fade-in"
          style={{
            position: 'relative',
            width: 'min(300px, 68vw)',
            height: 'min(300px, 68vw)',
            borderRadius: '50%',
            padding: 4,
            background: 'linear-gradient(135deg, rgba(255,255,255,0.85), rgba(148,163,184,0.35))',
            boxShadow: '0 0 50px rgba(255, 255, 255, 0.15)',
          }}
        >
          <img
            src={displaySrc}
            alt={member.name}
            referrerPolicy="no-referrer"
            onError={() => {
              if (hasPhoto && !imgErr) setImgErr(true)
            }}
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              objectFit: hasPhoto ? 'cover' : 'contain',
              padding: hasPhoto ? 0 : 28,
              background: '#0c0d12',
              display: 'block',
            }}
          />

          {/* Always-visible green dot */}
          <span
            style={{
              position: 'absolute',
              bottom: 14,
              right: 18,
              width: 24,
              height: 24,
              borderRadius: '50%',
              background: '#22c55e',
              border: '4px solid #08090d',
              boxShadow: '0 0 14px rgba(34, 197, 94, 0.8)',
            }}
          />
        </div>

        {hasNext && (
          <button
            type="button"
            onClick={onNext}
            aria-label="Next member"
            style={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.07)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              color: '#e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <ChevronRight size={18} />
          </button>
        )}
      </div>

      {/* Bottom Action Dock */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: 18,
          padding: '14px 24px',
          borderRadius: 20,
          background: 'rgba(18, 20, 26, 0.88)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          boxShadow: '0 16px 40px rgba(0, 0, 0, 0.5)',
        }}
      >
        {socials.map((item) => (
          <a
            key={item.key}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 6,
              color: '#cbd5e1',
              textDecoration: 'none',
            }}
          >
            <span
              style={{
                width: 42,
                height: 42,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: item.bg,
                border: `1px solid ${item.border}`,
                color: item.color,
              }}
            >
              <SocialIcon type={item.key} size={17} />
            </span>
            <span style={{ fontSize: 11, fontWeight: 600 }}>{item.label}</span>
          </a>
        ))}

        <button
          type="button"
          onClick={handleCopy}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
            background: 'transparent',
            border: 'none',
            color: copied ? '#22c55e' : '#cbd5e1',
            cursor: 'pointer',
            padding: 0,
          }}
        >
          <span
            style={{
              width: 42,
              height: 42,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.16)',
            }}
          >
            {copied ? <Check size={17} /> : <Link2 size={17} />}
          </span>
          <span style={{ fontSize: 11, fontWeight: 600 }}>{copied ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}</span>
        </button>

        {hasPhoto && (
          <a
            href={activeAvatarUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 6,
              color: '#cbd5e1',
              textDecoration: 'none',
            }}
          >
            <span
              style={{
                width: 42,
                height: 42,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(56, 189, 248, 0.12)',
                border: '1px solid rgba(56, 189, 248, 0.4)',
                color: '#38bdf8',
              }}
            >
              <ImageIcon size={17} />
            </span>
            <span style={{ fontSize: 11, fontWeight: 600 }}>ภาพต้นฉบับ</span>
          </a>
        )}
      </div>
    </div>
  )
}
