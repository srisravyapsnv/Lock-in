import { useEffect, useRef } from 'react'

// Latch, the padlock. mood: idle | focus | rest | party | shy
const hand = (x, y) => (
  <g transform={`translate(${x} ${y})`}>
    <circle className="ink" fill="#fff" r="17" />
    <path className="line" d="M-6-13v10M3-15v11" />
  </g>
)

export default function Mascot({ mood }) {
  const ref = useRef(null)
  const open = mood === 'rest' || mood === 'party'
  const asleep = mood === 'rest'
  const shy = mood === 'shy'

  // The pupils follow the pointer.
  useEffect(() => {
    const look = (e) => {
      const svg = ref.current
      const box = svg.getBoundingClientRect()
      const dx = e.clientX - (box.left + box.width / 2)
      const dy = e.clientY - (box.top + box.height / 2)
      const reach = Math.min(1, Math.hypot(dx, dy) / 250)
      const angle = Math.atan2(dy, dx)
      svg.style.setProperty('--look-x', `${Math.cos(angle) * reach * 7}px`)
      svg.style.setProperty('--look-y', `${Math.sin(angle) * reach * 9}px`)
    }
    window.addEventListener('pointermove', look)
    return () => window.removeEventListener('pointermove', look)
  }, [])

  const armL = shy ? 'M62 205Q34 190 112 164' : mood === 'party' ? 'M62 200Q14 180 28 128' : 'M62 200Q20 205 28 248'
  const armR = shy ? 'M238 205q28-15-50-41' : mood === 'party' ? 'M238 200q48-20 34-72' : 'M238 200q42 5 34 48'

  return (
    <svg ref={ref} className={`mascot is-${mood}`} viewBox="0 0 300 330" role="img" aria-label="Latch the padlock">
      <path className="limb" d="M115 270v36M185 270v36" />
      <path className="ink" fill="#fff" d="M118 298v24H76c-2-18 18-18 24-24zM182 298v24h42c2-18-18-18-24-24z" />
      <g className="bob">
        <g className={`shackle ${open ? 'open' : ''}`}>
          <path className="shackle-edge" d="M95 140V80a55 55 0 0 1 110 0v60" />
          <path className="shackle-metal" d="M95 140V80a55 55 0 0 1 110 0v60" />
        </g>
        <rect className="ink" fill="#c8f451" x="60" y="122" width="180" height="155" rx="34" />
        <path className="shine" d="M80 172v-10q4-18 22-20" />
        {asleep ? (
          <path className="line thick" d="M100 180q17 14 34 0M166 180q17 14 34 0" />
        ) : (
          <g className="eyes">
            <ellipse className="ink" fill="#fff" cx="117" cy="177" rx="19" ry="25" />
            <ellipse className="ink" fill="#fff" cx="183" cy="177" rx="19" ry="25" />
            <g className="pupils">
              <ellipse cx="117" cy="180" rx="9" ry="13" />
              <ellipse cx="183" cy="180" rx="9" ry="13" />
              <circle cx="121" cy="174" r="4" fill="#fff" />
              <circle cx="187" cy="174" r="4" fill="#fff" />
            </g>
          </g>
        )}
        {mood === 'focus' && <path className="line thick" d="M98 141l38 11M202 141l-38 11" />}
        {asleep ? (
          <circle className="ink" fill="#3a1d00" cx="150" cy="232" r="10" />
        ) : mood === 'focus' || shy ? (
          <path className="line thick" d="M128 232q22 12 44 0" />
        ) : (
          <path className="ink" fill="#3a1d00" d="M120 218q30 10 60 0-4 38-30 38t-30-38z" />
        )}
        <path className="limb-edge" d={armL} />
        <path className="limb-fill" d={armL} />
        <path className="limb-edge" d={armR} />
        <path className="limb-fill" d={armR} />
        {hand(...(shy ? [117, 170] : mood === 'party' ? [28, 120] : [28, 254]))}
        {hand(...(shy ? [183, 170] : mood === 'party' ? [272, 120] : [272, 254]))}
      </g>
      {asleep && (
        <g className="zzz">
          <text x="236" y="84">z</text>
          <text x="256" y="58">z</text>
          <text x="276" y="32">z</text>
        </g>
      )}
    </svg>
  )
}
