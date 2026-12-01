import React, { useMemo } from 'react'

export default function SnowParticles({ count = 30, zIndex = 1 }) {
  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: `${(i * 3.2 + 2) % 97}%`,
        size: i % 3 === 0 ? 4.5 : i % 2 === 0 ? 3.5 : 2.5,
        duration: `${10 + (i % 6) * 2.2}s`,
        delay: `-${(i * 1.4) % 12}s`,
      })),
    [count]
  )

  return (
    <>
      {particles.map((p) => (
        <span
          key={p.id}
          className="silver-dust"
          style={{
            left: p.left,
            width: p.size,
            height: p.size,
            zIndex,
            animationDuration: p.duration,
            animationDelay: p.delay,
          }}
        />
      ))}
    </>
  )
}
