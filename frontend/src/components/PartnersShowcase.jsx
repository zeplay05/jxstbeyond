import React from 'react'

function getItemStyle(layout, idx) {
  const base = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: '8px 18px',
    borderRadius: 8,
    fontFamily: 'var(--font-mono)',
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: '0.16em',
    textTransform: 'uppercase',
    textDecoration: 'none',
    color: 'var(--silver-mid)',
    background: 'rgba(255, 255, 255, 0.04)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    transition: 'all 0.2s ease',
  }

  switch (layout) {
    case 'LIST HORIZONTAL':
      return { ...base, borderRadius: 6, padding: '6px 14px', background: 'transparent', border: '1px solid rgba(255,255,255,0.08)' }
    case 'CARDS ELEGANT':
      return { ...base, padding: '12px 22px', borderRadius: 12, background: 'linear-gradient(145deg, rgba(255,255,255,0.07), rgba(255,255,255,0.02))', border: '1px solid rgba(255,255,255,0.18)', boxShadow: '0 8px 20px rgba(0,0,0,0.35)' }
    case 'MINIMAL LOGOS':
      return { ...base, background: 'transparent', border: 'none', padding: '6px 12px', color: '#e2e8f0', letterSpacing: '0.24em' }
    case 'NEON BADGES':
      return { ...base, borderRadius: 999, background: 'rgba(56, 189, 248, 0.1)', border: '1px solid rgba(56, 189, 248, 0.55)', color: '#7dd3fc', boxShadow: '0 0 14px rgba(56, 189, 248, 0.25)' }
    case 'PREMIUM STRIPS':
      return { ...base, width: '100%', justifyContent: 'space-between', padding: '10px 18px', borderRadius: 8, borderLeft: '3px solid #e2e8f0', background: 'rgba(255,255,255,0.04)' }
    case 'GLASS CARDS':
      return { ...base, padding: '11px 20px', borderRadius: 14, background: 'rgba(255, 255, 255, 0.06)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', border: '1px solid rgba(255, 255, 255, 0.22)' }
    case 'FLOATING BUBBLES':
      return { ...base, borderRadius: 999, padding: '9px 22px', background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.14), rgba(255,255,255,0.03))', border: '1px solid rgba(255,255,255,0.2)' }
    case 'BENTO GRID':
      return { ...base, width: '100%', padding: '14px 18px', borderRadius: 14, gridColumn: idx === 0 ? 'span 2' : undefined, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.14)' }
    case 'LUXURY GOLD':
      return { ...base, padding: '10px 22px', borderRadius: 10, background: 'linear-gradient(135deg, rgba(251, 191, 36, 0.12), rgba(245, 158, 11, 0.04))', border: '1px solid rgba(251, 191, 36, 0.45)', color: '#fcd34d', boxShadow: '0 0 18px rgba(251, 191, 36, 0.12)' }
    case 'HEX HIVE':
      return { ...base, padding: '10px 24px', borderRadius: 0, clipPath: 'polygon(10% 0%, 90% 0%, 100% 50%, 90% 100%, 10% 100%, 0% 50%)', background: 'rgba(255,255,255,0.08)', border: 'none' }
    case 'CIRCLE ROTATOR':
      return { ...base, borderRadius: 999, padding: '10px 20px', border: '1px dashed rgba(255,255,255,0.35)', background: 'rgba(255,255,255,0.03)' }
    case 'TERMINAL CODE':
      return { ...base, borderRadius: 4, background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.4)', color: '#34d399', letterSpacing: '0.1em' }
    case 'STACKED LIST':
      return { ...base, width: '100%', justifyContent: 'space-between', padding: '10px 16px', borderRadius: 10, background: 'rgba(255,255,255,0.03)' }
    case 'POLAROID SCATTER':
      return { ...base, padding: '10px 18px 14px', borderRadius: 6, background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.2)', transform: `rotate(${idx % 2 === 0 ? '-2deg' : '2deg'})` }
    case 'CYBER GRID':
      return { ...base, borderRadius: 2, background: 'rgba(6, 182, 212, 0.08)', border: '1px solid rgba(34, 211, 238, 0.45)', color: '#67e8f9', boxShadow: 'inset 0 0 10px rgba(34, 211, 238, 0.12)' }
    case 'RETRO PIXEL':
      return { ...base, borderRadius: 0, background: '#111116', border: '2px solid rgba(255,255,255,0.4)', boxShadow: '3px 3px 0 rgba(255,255,255,0.22)' }
    case 'MAGAZINE COLUMNS':
      return { ...base, width: '100%', justifyContent: 'flex-start', borderRadius: 0, background: 'transparent', border: 'none', borderBottom: '1px solid rgba(255,255,255,0.14)', padding: '8px 4px', color: '#f1f5f9' }
    case 'SPOTLIGHT FOCUS':
      return { ...base, padding: '11px 24px', borderRadius: 12, background: 'radial-gradient(circle at center, rgba(255,255,255,0.12), rgba(255,255,255,0.02))', border: '1px solid rgba(255,255,255,0.25)', boxShadow: '0 0 24px rgba(255,255,255,0.08)' }
    case 'SOCIAL PILLS':
      return { ...base, borderRadius: 999, padding: '7px 16px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.16)' }
    case 'COMPACT GRID':
      return { ...base, padding: '5px 12px', fontSize: 10, borderRadius: 6, background: 'rgba(255,255,255,0.04)' }
    case 'MASONRY WALL':
      return { ...base, padding: idx % 2 === 0 ? '12px 20px' : '8px 16px', borderRadius: 12, background: 'rgba(255,255,255,0.05)' }
    case 'TICKET STUBS':
      return { ...base, borderRadius: 6, border: '1.5px dashed rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.03)', padding: '9px 18px' }
    case 'VINYL RECORDS':
      return { ...base, borderRadius: 999, padding: '8px 18px 8px 10px', background: 'linear-gradient(90deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02))', border: '1px solid rgba(255,255,255,0.18)' }
    case 'MODERN SLATE':
      return { ...base, borderRadius: 10, background: 'rgba(30, 41, 59, 0.7)', border: '1px solid rgba(148, 163, 184, 0.25)', color: '#e2e8f0' }
    case 'GLOWING ORBS':
      return { ...base, borderRadius: 999, padding: '9px 22px', background: 'rgba(168, 85, 247, 0.12)', border: '1px solid rgba(192, 132, 252, 0.45)', color: '#e9d5ff', boxShadow: '0 0 18px rgba(168, 85, 247, 0.25)' }
    case '3D CUBES':
      return { ...base, borderRadius: 10, background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.2)', boxShadow: '0 5px 0 rgba(255,255,255,0.14)' }
    case 'HOLOGRAM PROJECTOR':
      return { ...base, borderRadius: 10, background: 'linear-gradient(135deg, rgba(56,189,248,0.12), rgba(168,85,247,0.12), rgba(236,72,153,0.12))', border: '1px solid rgba(165, 243, 252, 0.4)', color: '#cffafe', boxShadow: '0 0 18px rgba(56,189,248,0.18)' }
    case 'VERTICAL TIMELINE':
      return { ...base, width: '100%', justifyContent: 'flex-start', borderRadius: 8, background: 'rgba(255,255,255,0.03)', padding: '9px 16px' }
    case 'SKEWED PANELS':
      return { ...base, borderRadius: 6, transform: 'skewX(-12deg)', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.2)', padding: '9px 22px' }
    case 'GRID CLASSIC':
    default:
      return base
  }
}

function normalizePartnerUrl(raw) {
  const val = String(raw || '').trim()
  if (!val) return ''
  return /^https?:\/\//i.test(val) ? val : `https://${val}`
}

export default function PartnersShowcase({ partners = [], layout = 'GRID CLASSIC' }) {
  if (!partners || partners.length === 0) return null

  const activeLayout = String(layout || 'GRID CLASSIC').toUpperCase()

  if (activeLayout === 'INFINITE MARQUEE') {
    const loopItems = [...partners, ...partners]
    return (
      <div
        style={{
          marginTop: 16,
          width: '100%',
          maxWidth: 560,
          overflow: 'hidden',
          maskImage: 'linear-gradient(to right, transparent, black 12%, black 88%, transparent)',
          WebkitMaskImage: 'linear-gradient(to right, transparent, black 12%, black 88%, transparent)',
        }}
      >
        <div
          className="partners-marquee-track"
          style={{ display: 'flex', gap: 12, width: 'max-content' }}
        >
          {loopItems.map((p, idx) => {
            const href = normalizePartnerUrl(p.url)
            const Tag = href ? 'a' : 'div'
            return (
              <Tag
                key={`${p.id}-${idx}`}
                {...(href ? { href, target: '_blank', rel: 'noopener noreferrer' } : {})}
                style={{
                  ...getItemStyle('SOCIAL PILLS', idx),
                  cursor: href ? 'pointer' : 'default',
                }}
              >
                {p.name}
              </Tag>
            )
          })}
        </div>
      </div>
    )
  }

  const isVerticalStack =
    activeLayout === 'PREMIUM STRIPS' ||
    activeLayout === 'STACKED LIST' ||
    activeLayout === 'VERTICAL TIMELINE'

  const isTwoColGrid =
    activeLayout === 'BENTO GRID' ||
    activeLayout === 'MAGAZINE COLUMNS'

  const containerStyle = isVerticalStack
    ? {
        marginTop: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        width: '100%',
        maxWidth: 380,
        marginLeft: 'auto',
        marginRight: 'auto',
        borderLeft: activeLayout === 'VERTICAL TIMELINE' ? '2px solid rgba(255,255,255,0.16)' : undefined,
        paddingLeft: activeLayout === 'VERTICAL TIMELINE' ? 14 : undefined,
      }
    : isTwoColGrid
      ? {
          marginTop: 16,
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: 10,
          width: '100%',
          maxWidth: 460,
          marginLeft: 'auto',
          marginRight: 'auto',
        }
      : {
          marginTop: 16,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: activeLayout === 'COMPACT GRID' ? 7 : 10,
        }

  return (
    <div style={containerStyle}>
      {partners.map((p, idx) => {
        const style = getItemStyle(activeLayout, idx)
        const href = normalizePartnerUrl(p.url)
        const Tag = href ? 'a' : 'div'
        return (
          <Tag
            key={p.id}
            {...(href ? { href, target: '_blank', rel: 'noopener noreferrer' } : {})}
            className="surface-card"
            style={{
              ...style,
              cursor: href ? 'pointer' : 'default',
            }}
          >
            {activeLayout === 'TERMINAL CODE' && (
              <span style={{ opacity: 0.7 }}>&gt;_</span>
            )}
            {activeLayout === 'SOCIAL PILLS' && (
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e' }} />
            )}
            {activeLayout === 'VINYL RECORDS' && (
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: '50%',
                  border: '3px solid rgba(255,255,255,0.6)',
                  background: '#050507',
                }}
              />
            )}
            {activeLayout === 'STACKED LIST' && (
              <span style={{ opacity: 0.45, fontSize: 10 }}>
                {String(idx + 1).padStart(2, '0')}
              </span>
            )}
            <span style={activeLayout === 'SKEWED PANELS' ? { transform: 'skewX(12deg)', display: 'inline-block' } : undefined}>
              {p.name}
            </span>
            {href && (activeLayout === 'PREMIUM STRIPS' || activeLayout === 'CARDS ELEGANT') && (
              <span style={{ opacity: 0.5, fontSize: 11 }}>↗</span>
            )}
          </Tag>
        )
      })}
    </div>
  )
}
