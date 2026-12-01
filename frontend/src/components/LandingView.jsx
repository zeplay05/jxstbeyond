import React, { useMemo, useState } from 'react'
import { ArrowRight, KeyRound } from 'lucide-react'
import defaultLogo from '../assets/logo-jx.png'
import PartnersShowcase from './PartnersShowcase'

function LogoSlot({ logoUrl, gangName }) {
  const [err, setErr] = useState(false)
  const title = gangName || 'JXSTBEYOND'
  const src = logoUrl && !err ? logoUrl : defaultLogo

  return (
    <div
      className="animate-float-emblem landing-hero-logo"
      style={{
        width: 'min(580px, 90vw)',
        height: 260,
        margin: '10px auto 12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        userSelect: 'none',
        overflow: 'visible',
      }}
    >
      <img
        src={src}
        alt={title}
        onError={() => {
          if (logoUrl && !err) setErr(true)
        }}
        style={{
          maxWidth: '100%',
          maxHeight: '100%',
          objectFit: 'contain',
          transform: 'scale(1.38)',
          filter: 'drop-shadow(0 16px 32px rgba(255, 255, 255, 0.14))',
        }}
      />
    </div>
  )
}

export default function LandingView({
  ui,
  members = [],
  partners = [],
  partnerLayout = 'GRID CLASSIC',
  onEnterRoster,
  onOpenRequest,
  onOpenAdmin,
}) {
  const bgOpacity = typeof ui.bgOpacity === 'number' ? ui.bgOpacity / 100 : 0.25

  const dustParticles = useMemo(
    () =>
      Array.from({ length: 32 }, (_, i) => ({
        id: i,
        left: `${(i * 3.1 + 2) % 97}%`,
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
        justifyContent: 'space-between',
        alignItems: 'center',
        overflow: 'hidden',
      }}
    >
      {ui.bgUrl && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundImage: `url(${ui.bgUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            opacity: bgOpacity,
            filter: 'grayscale(100%) contrast(1.06)',
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />
      )}

      {/* Subtle Silver Dust Particles */}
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

      {/* Minimal Top Right Action */}
      <div
        style={{
          position: 'fixed',
          top: 24,
          right: 28,
          zIndex: 20,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        {ui.requestEnabled !== false && (
          <button
            type="button"
            onClick={onOpenRequest}
            className="btn-ghost"
            style={{ padding: '7px 14px', fontSize: 12, fontWeight: 500 }}
          >
            <KeyRound size={12} />
            Request
          </button>
        )}
      </div>

      {/* Centered Luxury Hero */}
      <main
        className="animate-fade-in"
        style={{
          position: 'relative',
          zIndex: 10,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: '24px',
          width: '100%',
          maxWidth: 680,
          margin: '0 auto',
        }}
      >
        <div
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 15,
            fontWeight: 500,
            letterSpacing: '0.38em',
            paddingLeft: '0.38em',
            color: 'var(--silver-muted)',
            textTransform: 'uppercase',
            marginBottom: 12,
          }}
        >
          WELCOME TO
        </div>

        <div
          className="text-silver-gradient"
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 'clamp(18px, 2.5vw, 24px)',
            fontWeight: 700,
            letterSpacing: '0.32em',
            paddingLeft: '0.32em',
            textTransform: 'uppercase',
          }}
        >
          {ui.gangName || 'JXSTBEYOND'}
        </div>

        <LogoSlot logoUrl={ui.logoUrl} gangName={ui.gangName} />

        {/* Primary CTA */}
        <div style={{ marginTop: 12 }}>
          <button
            type="button"
            onClick={onEnterRoster}
            className="btn-silver"
            style={{
              padding: '13px 34px',
              fontSize: 14,
              letterSpacing: '0.06em',
            }}
          >
            <span>{ui.buttonText || 'ดูสมาชิก'}</span>
            <ArrowRight size={16} />
          </button>
        </div>

        {/* Clean Bottom Directory Strip */}
        <div
          style={{
            marginTop: 42,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
            color: 'var(--silver-muted)',
            fontFamily: 'var(--font-mono)',
            fontSize: 13,
            letterSpacing: '0.28em',
            textTransform: 'uppercase',
          }}
        >
          <span style={{ width: 38, height: 1, background: 'rgba(255,255,255,0.18)' }} />
          <span style={{ paddingLeft: '0.28em' }}>PARTNER</span>
          <span style={{ width: 38, height: 1, background: 'rgba(255,255,255,0.18)' }} />
        </div>

        <PartnersShowcase partners={partners} layout={partnerLayout} />
      </main>

      {/* Clean Footer */}
      <footer
        className="landing-footer"
        style={{
          position: 'fixed',
          bottom: 24,
          left: 0,
          right: 0,
          zIndex: 10,
          textAlign: 'center',
          padding: '0 24px',
          fontSize: 12,
          fontFamily: 'var(--font-mono)',
          letterSpacing: '0.22em',
          paddingLeft: 'calc(24px + 0.22em)',
          color: 'var(--silver-dim)',
          textTransform: 'uppercase',
        }}
      >
        {ui.footerText || 'SYSTEM DESIGN BY MEWIE CONQUERS'}
      </footer>
    </div>
  )
}
