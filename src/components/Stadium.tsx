import type { ReactNode } from 'react'
import { memo } from 'react'
const Ground = memo(function Ground() {
  return (
    <svg aria-hidden="true" className="ground" viewBox="0 0 800 300" preserveAspectRatio="none">
      <defs>
        <radialGradient id="sky" cy=".72" r=".73">
          <stop stopColor="#257598" />
          <stop offset=".56" stopColor="#1c4775" />
          <stop offset="1" stopColor="#11233e" />
        </radialGradient>
        <linearGradient id="beam" x2="0" y2="1">
          <stop stopColor="#acf5ff" stopOpacity=".35" />
          <stop offset="1" stopColor="#7cdffd" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="glow">
          <stop stopColor="#c4faff" stopOpacity=".8" />
          <stop offset="1" stopColor="#6ae4ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="grass" x2="0" y2="1">
          <stop stopColor="#217972" />
          <stop offset="1" stopColor="#133b4c" />
        </linearGradient>
        <pattern id="lamp" width="9" height="8" patternUnits="userSpaceOnUse">
          <rect width="7" height="6" fill="#ecffff" rx="1" />
        </pattern>
        <pattern id="crowd" width="94" height="21" patternUnits="userSpaceOnUse">
          {Array.from({ length: 35 }, (_, i) => (
            <circle
              key={i}
              cx={(i * 37) % 94}
              cy={(i * i * 11) % 21}
              r={i % 5 === 0 ? 1.6 : 1}
              fill={['#478bbb', '#69c4e1', '#fff', '#7e92da', '#ffcb6c'][i % 5]}
            />
          ))}
        </pattern>
        <g id="lights">
          <path d="M72 140L85 45 93 49 82 140" fill="#112842" />
          <path d="M39 39L115 59 456 250H125Z" fill="url(#beam)" />
          <ellipse cx="83" cy="48" rx="105" ry="70" fill="url(#glow)" />
          <g transform="translate(44 23) rotate(15)">
            <rect width="90" height="32" rx="3" fill="url(#lamp)" />
          </g>
        </g>
      </defs>
      <path fill="url(#sky)" d="M0 0H800V300H0Z" />
      {Array.from({ length: 42 }, (_, i) => (
        <circle
          key={i}
          cx={(i * i * 41) % 787}
          cy={(i * 31) % 134}
          fill="#b3d9ff"
          opacity=".6"
          r={i % 4 === 1 ? 1.6 : 0.8}
        />
      ))}
      <use href="#lights" />
      <use href="#lights" transform="translate(800) scale(-1 1)" />
      <path d="M0 103 Q400 230 800 103V300H0Z" fill="#10284a" stroke="#477eb0" strokeWidth="6" />
      <path d="M0 113 Q400 240 800 113V260H0Z" fill="url(#crowd)" opacity=".65" />
      <path
        d="M0 152Q400 261 800 152M0 198Q400 275 800 198"
        fill="none"
        stroke="#0c2344"
        strokeWidth="10"
      />
      <path
        d="M0 155Q400 264 800 155M0 201Q400 278 800 201"
        fill="none"
        stroke="#43a4c5"
        strokeWidth="2"
      />
      <path d="M0 232Q400 270 800 232V300H0Z" fill="url(#grass)" stroke="#55bfc0" strokeWidth="3" />
      {Array.from({ length: 9 }, (_, i) => (
        <path
          key={i}
          d={`M${i * 94} 251h45l${(i - 4) * 41} 50h-86Z`}
          fill="#51e394"
          opacity=".08"
        />
      ))}
      <g fill="none" stroke="#a9f7ec" opacity=".37" strokeWidth="2">
        <ellipse cx="400" cy="276" rx="136" ry="16" />
        <path d="M400 252V300M0 276H800" />
      </g>
    </svg>
  )
})
export function Stadium({ children }: { children: ReactNode }) {
  return (
    <div className="stadium">
      <Ground />
      <div className="on-field">{children}</div>
    </div>
  )
}
