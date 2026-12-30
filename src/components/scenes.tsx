import type { ReactNode } from 'react'

/* One original picture per property, in board order. Each is 100 x 70 with the ground at y = 58. */

export interface Scene {
  /** Sky from top to horizon. */
  sky: readonly [string, string, string]
  ground: string
  picture: ReactNode
}

const LIT = '#ffe08a'

/** A building front with a shaded side, lit from the left. */
function Block({ x, w, top, color, side, depth = 5, base = 58 }: { x: number; w: number; top: number; color: string; side: string; depth?: number; base?: number }) {
  return (
    <>
      <path d={`M${x + w} ${top}l${depth} 3V${base}h-${depth}Z`} fill={side} />
      <path d={`M${x} ${top}h${w}V${base}h-${w}Z`} fill={color} />
      <path d={`M${x} ${top}h${w * 0.35}V${base}h-${w * 0.35}Z`} fill="#fff" opacity=".1" />
    </>
  )
}

/** Rows of windows, a few of them dark. */
function Windows({ x, y, cols, rows, dx, dy, w, h, color = LIT }: { x: number; y: number; cols: number; rows: number; dx: number; dy: number; w: number; h: number; color?: string }) {
  return Array.from({ length: cols * rows }, (_, n) => (
    <rect
      key={n}
      x={x + (n % cols) * dx}
      y={y + Math.floor(n / cols) * dy}
      width={w}
      height={h}
      fill={(n * 7 + cols) % 5 === 0 ? '#2b3550' : color}
    />
  ))
}

const Tree = ({ x, y = 58, s = 1, color = '#3f7d3a' }: { x: number; y?: number; s?: number; color?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-.8 0 -.5-8h1l.3 8Z" fill="#4a2f1b" />
    <circle cy="-11" r="5.5" fill={color} />
    <circle cx="-3.5" cy="-8.5" r="3.8" fill={color} />
    <circle cx="3.5" cy="-8.5" r="3.8" fill="#000" opacity=".25" />
    <circle cx="3.5" cy="-8.5" r="3.5" fill={color} opacity=".8" />
    <circle cx="-2" cy="-13" r="2.5" fill="#fff" opacity=".22" />
  </g>
)

const Palm = ({ x, y = 58, s = 1 }: { x: number; y?: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" strokeLinecap="round">
    <path d="M0 0q2-10 0-20" stroke="#6d4526" strokeWidth="1.8" />
    <path d="M0-20q-6-5-11 1M0-20q6-5 11 1M0-20q-4-8-9-7M0-20q4-8 9-7M0-20q-2 5-6 8M0-20q3 4 6 8" stroke="#2c7a48" strokeWidth="2" />
  </g>
)

const Lamp = ({ x }: { x: number }) => (
  <>
    <circle cx={x} cy="43" r="5" fill={LIT} opacity=".3" />
    <path d={`M${x} 60V45`} stroke="#1c1a1e" strokeWidth="1" />
    <circle cx={x} cy="43.5" r="1.7" fill="#fff3c4" />
  </>
)

const Sea = ({ y, color, shine }: { y: number; color: string; shine: string }) => (
  <>
    <path d={`M0 ${y}h100V70H0Z`} fill={color} />
    <path d={`M8 ${y + 3}h14M34 ${y + 2}h10M58 ${y + 4}h16M82 ${y + 2}h12M20 ${y + 7}h18M50 ${y + 8}h12M74 ${y + 9}h18`} stroke={shine} strokeWidth=".8" strokeLinecap="round" opacity=".7" />
  </>
)

const Sun = ({ x, y, r, color }: { x: number; y: number; r: number; color: string }) => (
  <>
    <circle cx={x} cy={y} r={r * 2.2} fill={color} opacity=".2" />
    <circle cx={x} cy={y} r={r * 1.5} fill={color} opacity=".3" />
    <circle cx={x} cy={y} r={r} fill={color} />
  </>
)

const Awning = ({ x, y, w, color }: { x: number; y: number; w: number; color: string }) => (
  <>
    <path d={`M${x + 1} ${y}h${w - 2}l1 5h-${w}Z`} fill={color} />
    {[0.2, 0.5, 0.8].map((at) => (
      <path key={at} d={`M${x + w * at - 1} ${y}h2v5h-2Z`} fill="#fff" opacity=".85" />
    ))}
  </>
)

export const SCENES: readonly Scene[] = [
  // Copper Lane: a workshop with a copper roof and its doors open.
  {
    sky: ['#4b6f94', '#a9c3cf', '#f0d9b0'],
    ground: '#7a6a5c',
    picture: (
      <>
        <Block x={4} w={16} top={34} color="#a4775a" side="#6b4a38" />
        <Block x={76} w={18} top={30} color="#8f6a58" side="#5b4238" />
        <Block x={25} w={46} top={32} color="#b5532f" side="#6f2f1b" depth={6} />
        <path d="M22 33 35 18h27l12 15Z" fill="#4fa08a" />
        <path d="m22 33 13-15h9L36 33Z" fill="#7cc7b0" />
        <path d="M60 22v-9h5v12Z" fill="#6f2f1b" />
        <path d="M63 11q4-4 1-8" stroke="#fff" strokeWidth="2" opacity=".5" fill="none" />
        <path d="M32 58V42q0-4 4-4h12q4 0 4 4v16Z" fill="#2a1a12" />
        <path d="M35 58V44h14v14Z" fill="#ffb347" />
        <path d="M37 58v-5h10v5M42 53v-5l4 2" stroke="#3a2216" strokeWidth="1.5" fill="none" />
        <Windows x={56} y={40} cols={2} rows={2} dx={6.5} dy={7} w={4.5} h={4.5} />
        <Tree x={88} s={0.9} />
      </>
    ),
  },
  // Bargain Row: market stalls under striped awnings.
  {
    sky: ['#58a3d6', '#a8d7ec', '#fdf0cf'],
    ground: '#b59f7d',
    picture: (
      <>
        <Block x={2} w={28} top={18} color="#d9a066" side="#936236" />
        <Block x={36} w={26} top={24} color="#c86f56" side="#85402f" />
        <Block x={68} w={26} top={16} color="#dfc48b" side="#9c8350" />
        <Windows x={6} y={23} cols={3} rows={2} dx={8} dy={8} w={4} h={5} color="#eaf6fb" />
        <Windows x={40} y={28} cols={3} rows={1} dx={7} dy={8} w={4} h={5} color="#eaf6fb" />
        <Windows x={72} y={21} cols={3} rows={2} dx={7} dy={8} w={4} h={5} color="#eaf6fb" />
        {([[3, '#d8393b'], [36, '#2f8f5b'], [68, '#e08a1e']] as const).map(([x, color]) => (
          <g key={x}>
            <path d={`M${x + 1} 45v15M${x + 27} 45v15`} stroke="#5b3d22" strokeWidth="1" />
            <Awning x={x} y={41} w={28} color={color} />
            <path d={`M${x + 1} 54h26v7h-26Z`} fill="#7b532e" />
            {[0, 1, 2, 3, 4].map((n) => (
              <circle key={n} cx={x + 4 + n * 5} cy="53" r="2.3" fill={['#e2412f', '#f4b62b', '#77b843'][(n + x) % 3]} />
            ))}
          </g>
        ))}
      </>
    ),
  },
  // Harbor Walk: a striped lighthouse on the breakwater.
  {
    sky: ['#2f79b5', '#8cc7e6', '#fbe9c8'],
    ground: '#2d7396',
    picture: (
      <>
        <Sun x={82} y={18} r={5} color="#fff2b8" />
        <Sea y={46} color="#2d7fa8" shine="#d8f3ff" />
        <path d="M0 58q14-13 34-11 14 2 20 11v12H0Z" fill="#77695c" />
        <path d="M0 58q14-13 34-11-16 2-22 23H0Z" fill="#9b8b7a" />
        <path d="M21 50 24 18h9l3 32Z" fill="#fbf5ea" />
        <path d="m23.2 26 .7-7h9.3l.7 7ZM22 40l.7-7h12l.7 7Z" fill="#d43a35" />
        <path d="M31 18h2l3 32h-4Z" fill="#000" opacity=".18" />
        <path d="M23 18v-6h11v6Z" fill={LIT} />
        <path d="m22 12 6.5-6L35 12Z" fill="#a8292a" />
        <path d="M34 14 70 6v14Z" fill="#fff6c9" opacity=".45" />
        <path d="M66 52h22l-4 6H70Z" fill="#c2412f" />
        <path d="M74 52v-6h8v6Z" fill="#fff" />
        <path d="M78 46v-8" stroke="#333" />
        <path d="M58 24q2-2 4 0 2-2 4 0M68 30q2-2 4 0 2-2 4 0" stroke="#fff" fill="none" />
      </>
    ),
  },
  // Breeze Street: a sailing boat off a row of beach huts.
  {
    sky: ['#3d9bd6', '#9adcf0', '#e9f8f3'],
    ground: '#efd9a4',
    picture: (
      <>
        <Sea y={36} color="#2fa3bd" shine="#e2fbff" />
        <path d="M60 9v28M61 11l17 24H61ZM58 14 46 35h12Z" fill="#fff" stroke="#c9d6dc" strokeWidth=".6" />
        <path d="M61 11 78 35H69Z" fill="#e4572e" />
        <path d="M44 37h36l-6 6H50Z" fill="#8c4a24" />
        <path d="M0 52q40-7 100-1v19H0Z" fill="#f2dca8" />
        {(['#ee6055', '#ffd15c', '#4f9dde'] as const).map((color, n) => (
          <g key={color} transform={`translate(${4 + n * 14} 0)`}>
            <path d="M0 58V45h11v13Z" fill={color} />
            <path d="M-1 45.5 5.5 38 12 45.5Z" fill="#fff" />
            <path d="M3.5 58V49h4v9Z" fill="#fff" opacity=".85" />
          </g>
        ))}
        <path d="M80 62V51M71 53q9-9 18 0Z" fill="#ee6055" stroke="#fff" strokeWidth=".7" />
      </>
    ),
  },
  // Lagoon Lane: villas on stilts over clear water.
  {
    sky: ['#1f8fc4', '#7fd8e6', '#fff0c9'],
    ground: '#27b3b6',
    picture: (
      <>
        <path d="M0 44q18-18 38-6 16-14 34 0 14-8 28 4v6H0Z" fill="#4c9a7a" />
        <Sea y={45} color="#25b0ba" shine="#e6ffff" />
        {([[8, 1], [44, 1.15]] as const).map(([x, s]) => (
          <g key={x} transform={`translate(${x} ${58 - 34 * s}) scale(${s})`}>
            <path d="M4 26v10M12 26v11M20 26v11M28 26v10" stroke="#5d3b20" strokeWidth="1.5" />
            <path d="M3 14h26v12H3Z" fill="#c98d52" />
            <path d="M-1 15 8 3h16l9 12Z" fill="#8a6234" />
            <path d="M-1 15 8 3h6L9 15Z" fill="#b98a4e" />
            <path d="M8 26v-8h6v8ZM18 18h7v5h-7Z" fill={LIT} />
            <path d="M-3 26h38v1.8H-3Z" fill="#7b5029" />
          </g>
        ))}
        <Palm x={91} s={1.35} />
      </>
    ),
  },
  // Gallery Street: a white modern gallery with paintings in its windows.
  {
    sky: ['#56408c', '#c47fb4', '#ffd3b0'],
    ground: '#8c8490',
    picture: (
      <>
        <Block x={8} w={48} top={26} color="#f4eff2" side="#b0a4b2" depth={7} />
        <Block x={52} w={36} top={16} color="#fdfafc" side="#b9adbb" depth={7} />
        <path d="M12 34h38v18H12ZM57 24h26v28H57Z" fill="#fff0b8" />
        <path d="M16 37h9v11h-9Z" fill="#e4486b" />
        <path d="M29 37h7v11h-7Z" fill="#2b78c2" />
        <path d="M40 37h7v11h-7Z" fill="#f2a31b" />
        <circle cx="20.5" cy="42.5" r="3" fill="#ffe08a" />
        <path d="M29 48 33 41l3 7Z" fill="#8fe0c4" />
        <path d="M61 29h18v14H61Z" fill="#2c2350" />
        <path d="M61 43q5-12 9-6t9-5v11Z" fill="#ef6a9a" />
        <circle cx="74" cy="33" r="2" fill="#ffe08a" />
        <path d="M27 62q-4-7 3-7t2-7q6 6 2 9t2 5Z" fill="#d43f86" />
        <Tree x={94} color="#8a5aa0" />
      </>
    ),
  },
  // Blossom Avenue: town houses behind cherry trees in flower.
  {
    sky: ['#7fb8e6', '#cfe5f5', '#ffe6ee'],
    ground: '#a5a09a',
    picture: (
      <>
        {([[6, '#e8d3c1', '#a48c7c'], [30, '#c97b6b', '#874a3f'], [54, '#f0e4cf', '#ab9d86'], [78, '#a9b9b2', '#6d7f78']] as const).map(([x, color, side], n) => (
          <g key={x}>
            <Block x={x} w={19} top={22 + (n % 2) * 3} color={color} side={side} depth={4} />
            <path d={`M${x - 1} ${22 + (n % 2) * 3}l10.5-8 10.5 8Z`} fill="#5c4a52" />
            <Windows x={x + 3} y={28 + (n % 2) * 3} cols={2} rows={2} dx={8} dy={9} w={5} h={6} color="#eef8ff" />
            <path d={`M${x + 7} 58v-9h5v9Z`} fill="#53302c" />
          </g>
        ))}
        <Tree x={16} y={62} s={1.35} color="#f49ac1" />
        <Tree x={50} y={63} s={1.5} color="#f7adcd" />
        <Tree x={86} y={62} s={1.35} color="#f08ab6" />
        {[8, 24, 38, 61, 72, 93].map((x, n) => (
          <circle key={x} cx={x} cy={61 + (n % 3) * 3} r="1" fill="#ffc7dd" />
        ))}
      </>
    ),
  },
  // Couture Court: a fashion house with gowns in the windows.
  {
    sky: ['#2c1f45', '#8a4a86', '#f3a9a5'],
    ground: '#5a4b5c',
    picture: (
      <>
        <Block x={12} w={70} top={14} color="#f3dfe3" side="#a78793" depth={7} />
        <path d="M10 14h74l-4-6H14Z" fill="#54405c" />
        <Windows x={18} y={18} cols={6} rows={1} dx={11} dy={9} w={5} h={8} />
        <path d="M12 30h70v2H12Z" fill="#d4af37" />
        <path d="M16 38h24v20H16ZM56 38h24v20H56Z" fill="#fff0c0" />
        <path d="M43 38h10v20H43Z" fill="#3a2440" />
        <path d="m28 41 2 6 5 10H21l5-10Z" fill="#d6336c" />
        <circle cx="28" cy="40" r="1.5" fill="#54405c" />
        <path d="m68 41 2 6 5 10H61l5-10Z" fill="#1f5fa8" />
        <circle cx="68" cy="40" r="1.5" fill="#54405c" />
        <Awning x={14} y={33} w={28} color="#c2255c" />
        <Awning x={54} y={33} w={28} color="#c2255c" />
        <path d="M43 60h10l3 8H40Z" fill="#c2255c" />
        <Lamp x={92} />
        <Lamp x={6} />
      </>
    ),
  },
  // Vineyard Way: vines running up to a stone farmhouse.
  {
    sky: ['#e2803a', '#ffbf6b', '#ffe9b5'],
    ground: '#7c8f3a',
    picture: (
      <>
        <Sun x={24} y={24} r={6} color="#fff0b0" />
        <path d="M0 42q22-16 48-5 24-14 52 0v12H0Z" fill="#b5793f" />
        <path d="M0 50q30-12 60-4 22-4 40 2v22H0Z" fill="#8a9c3e" />
        <Block x={58} w={22} top={30} color="#ecd3a4" side="#a98553" base={46} />
        <path d="M55 30.5 62 23h16l7 7.5Z" fill="#b34a2b" />
        <Block x={80} w={7} top={20} color="#e3c592" side="#9a784a" depth={3} base={46} />
        <path d="m79 20 5-6 6 6Z" fill="#b34a2b" />
        <Windows x={61} y={34} cols={3} rows={1} dx={6.5} dy={8} w={3.5} h={5} color="#5b3a22" />
        {[-34, -20, -6, 8, 22, 36].map((x) => (
          <path key={x} d={`M${50 + x * 0.5} 49 ${50 + x * 1.7} 70`} stroke="#3f5f24" strokeWidth="3.5" strokeDasharray="3 1" />
        ))}
        <circle cx="13" cy="64" r="1.5" fill="#6b2f7d" />
        <circle cx="15" cy="65.5" r="1.5" fill="#6b2f7d" />
        <circle cx="12.5" cy="66.5" r="1.5" fill="#8a49a0" />
      </>
    ),
  },
  // Sunset Terrace: a hillside terrace above the evening sea.
  {
    sky: ['#5a2a6e', '#ef5f4c', '#ffc255'],
    ground: '#8c4a30',
    picture: (
      <>
        <Sun x={50} y={38} r={9} color="#ffe27a" />
        <Sea y={40} color="#a43f56" shine="#ffd98a" />
        <path d="M42 42h16l3 12H39Z" fill="#ffd56b" opacity=".55" />
        <path d="M0 55h100v15H0Z" fill="#c9855a" />
        <path d="M0 55h100M0 60h100M0 65h100" stroke="#8c4a30" strokeWidth=".7" />
        <path d="M2 46h96v2H2Z" fill="#fff1dc" />
        {Array.from({ length: 13 }, (_, n) => (
          <path key={n} d={`M${4 + n * 7.5} 48h2l.6 7h-3.2Z`} fill="#fff1dc" />
        ))}
        <path d="M60 60h16M68 60v7M62 67v-9h-3M74 67v-9h3" stroke="#3a1f2a" strokeWidth="1.2" fill="none" />
        <path d="M66 60v-4M65 56h2.5" stroke="#fff" strokeWidth="1" />
        <Palm x={14} y={66} s={1.9} />
        <Palm x={92} y={66} s={1.5} />
      </>
    ),
  },
  // Marina Drive: yachts moored below a curved white hotel.
  {
    sky: ['#2f6fa8', '#f0a868', '#ffe3b0'],
    ground: '#24647f',
    picture: (
      <>
        <path d="M46 50V16q24-4 48 4v30Z" fill="#fbf3e4" />
        {[21, 27, 33, 39].map((y) => (
          <path key={y} d={`M46 ${y}q24-4 48 4v2.5q-24-8-48-4Z`} fill="#4b7f9c" />
        ))}
        <path d="M46 50V16q6-1 10-1v35Z" fill="#fff" opacity=".6" />
        <Sea y={49} color="#2a7391" shine="#ffe6bd" />
        <path d="M4 52h38l-6 8H9Z" fill="#fff" />
        <path d="M10 52v-6h20l4 6ZM14 46v-5h11l3 5Z" fill="#f1ece2" />
        <path d="M12 48h17l1.5 2H12ZM16 42.5h8l1 2h-9Z" fill="#20384a" />
        <path d="M4 53h38l-1 1.5H5Z" fill="#e8862b" />
        <path d="M54 56h30l-5 7H58Z" fill="#1d3f63" />
        <path d="M60 56v-5h12l4 5Z" fill="#fff" />
        <path d="M66 51V32M67 34l11 15H67Z" fill="#fff" stroke="#ddd" strokeWidth=".5" />
        <Palm x={43} y={50} s={0.9} />
      </>
    ),
  },
  // Style Square: boutiques around a fountain.
  {
    sky: ['#2f7fc0', '#a7d4ee', '#ffeedd'],
    ground: '#c9b8a2',
    picture: (
      <>
        <Block x={2} w={24} top={16} color="#e9dcc5" side="#a08f74" />
        <Block x={68} w={26} top={14} color="#d9a49a" side="#93625a" />
        <Block x={31} w={32} top={24} color="#b93a44" side="#76222a" />
        <Windows x={6} y={21} cols={3} rows={2} dx={6.5} dy={9} w={4} h={6} color="#d8eefa" />
        <Windows x={72} y={19} cols={3} rows={2} dx={7} dy={9} w={4} h={6} color="#d8eefa" />
        <path d="M35 30h24v10H35Z" fill="#fff0c0" />
        <Awning x={2} y={42} w={24} color="#8c1f2f" />
        <Awning x={68} y={42} w={26} color="#8c1f2f" />
        <path d="M5 48h18v10H5ZM71 48h20v10H71Z" fill="#ffeab0" />
        <ellipse cx="47" cy="62" rx="18" ry="5" fill="#8f8576" />
        <ellipse cx="47" cy="61" rx="16" ry="3.7" fill="#69c3e0" />
        <path d="M45.5 61V50h3v11Z" fill="#a89c8a" />
        <ellipse cx="47" cy="50" rx="7" ry="2" fill="#bdb19e" />
        <path d="M47 49q-9-12-13 11M47 49q9-12 13 11M47 49V40" stroke="#e8fbff" strokeWidth="1.2" fill="none" />
      </>
    ),
  },
  // Party Plaza: fireworks over a crowd and a stage.
  {
    sky: ['#0d0f2e', '#3b1b5e', '#a12d63'],
    ground: '#2a1430',
    picture: (
      <>
        {([[22, 17, '#ffd45e'], [54, 12, '#ff6b81'], [82, 20, '#72e0ff']] as const).map(([x, y, color]) => (
          <g key={x} stroke={color} strokeWidth="1.1" strokeLinecap="round">
            {Array.from({ length: 12 }, (_, n) => {
              const [c, s] = [Math.cos((n * Math.PI) / 6), Math.sin((n * Math.PI) / 6)]
              return <path key={n} d={`M${x + c * 3} ${y + s * 3} ${x + c * 9} ${y + s * 9}`} />
            })}
            <circle cx={x} cy={y} r="1" fill="#fff" />
          </g>
        ))}
        <path d="M24 58V32h52v26Z" fill="#1a0f28" />
        <path d="M20 32h60v-3H20Z" fill="#d4af37" />
        <path d="M34 32 22 58h16ZM50 32 42 58h16ZM66 32 62 58h16Z" fill="#ff8ad0" opacity=".45" />
        <path d="M30 52h40v6H30Z" fill="#c2255c" />
        <path d="M49 52v-7l-3-4M50 45l5-3" stroke="#fff" strokeWidth="1.5" />
        <circle cx="50" cy="43" r="1.8" fill="#fff" />
        {Array.from({ length: 14 }, (_, n) => (
          <g key={n} fill="#0b0712">
            <circle cx={3 + n * 7.3} cy={62 + (n % 3)} r="2.6" />
            <path d={`M${-1 + n * 7.3} 70q4-9 8 0Z`} />
            {n % 3 === 0 && <path d={`M${1 + n * 7.3} 66l-2-9`} stroke="#0b0712" strokeWidth="1.5" />}
          </g>
        ))}
      </>
    ),
  },
  // Showtime Boulevard: a theatre front blazing with bulbs.
  {
    sky: ['#0b1030', '#40205c', '#d0474f'],
    ground: '#33202c',
    picture: (
      <>
        <Block x={0} w={18} top={26} color="#3a2a4a" side="#241a30" />
        <Block x={78} w={18} top={22} color="#3a2a4a" side="#241a30" />
        <Windows x={3} y={30} cols={2} rows={3} dx={7} dy={8} w={4} h={5} />
        <Windows x={81} y={27} cols={2} rows={3} dx={7} dy={8} w={4} h={5} />
        <Block x={22} w={52} top={18} color="#8f1f30" side="#54101c" />
        <path d="M43 6h10v32H43Z" fill="#d4af37" />
        <path d="M45 8h6v28h-6Z" fill="#fff2c0" />
        {[12, 18, 24, 30].map((y) => (
          <path key={y} d={`m48 ${y - 2.5} .8 1.7 1.8.2-1.3 1.3.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.3 1.8-.2Z`} fill="#c2203a" />
        ))}
        <path d="M18 38h60v9H18Z" fill="#fff6d8" />
        <path d="M22 42.5h18M56 42.5h18" stroke="#c2203a" strokeWidth="2" strokeDasharray="4 1.5" />
        <path d="M19 38.5h58M19 46.5h58" stroke="#ffb52e" strokeWidth="1.8" strokeDasharray=".1 3" strokeLinecap="round" />
        <path d="M26 58V48h44v10Z" fill="#ffd98a" />
        <path d="M36 48v10M48 48v10M60 48v10" stroke="#54101c" strokeWidth="1.5" />
        <path d="M38 58h20l8 12H30Z" fill="#c2203a" />
      </>
    ),
  },
  // Champagne Circle: a crescent of terraces and two glasses raised.
  {
    sky: ['#c98a2f', '#f6c768', '#fff3cf'],
    ground: '#c7a35a',
    picture: (
      <>
        <path d="M4 58V24q46-14 92 0v34Z" fill="#f7ead0" />
        <path d="M4 24q46-14 92 0v-4Q50 6 4 20Z" fill="#b08a3e" />
        {Array.from({ length: 11 }, (_, n) => (
          <path key={n} d={`M${8 + n * 8} 30h4v8h-4ZM${8 + n * 8} 43h4v9h-4Z`} fill="#7fa3b8" />
        ))}
        <path d="M4 40q46-8 92 0" stroke="#d4af37" strokeWidth="1" fill="none" />
        {([[38, 12], [62, -12]] as const).map(([x, lean]) => (
          <g key={x} transform={`translate(${x} 66) rotate(${lean})`}>
            <path d="M-4.5-36h9l-1 15q-3.5 5-7 0Z" fill="#fff" opacity=".55" />
            <path d="m-4.2-31 .7 10q3.5 5 7 0l.7-10Z" fill="#ffc83d" />
            <path d="M0-18V-3M-5-2q5-2.5 10 0" stroke="#fff" strokeWidth="1.5" fill="none" />
            <circle cx="-1" cy="-24" r=".8" fill="#fff" />
            <circle cx="1.5" cy="-28" r=".7" fill="#fff" />
          </g>
        ))}
        <path d="m50 20 1.2 5 5 1.2-5 1.2L50 33l-1.2-5.6-5-1.2 5-1.2Z" fill="#fff" />
      </>
    ),
  },
  // Golden Mile: domed towers along a palm-lined road at dusk.
  {
    sky: ['#364a86', '#e79a5a', '#ffe0a0'],
    ground: '#50443f',
    picture: (
      <>
        <Block x={8} w={18} top={26} color="#e9b949" side="#94701f" />
        <Block x={72} w={18} top={26} color="#e9b949" side="#94701f" />
        <Block x={32} w={34} top={32} color="#f3cd66" side="#a27d28" />
        <path d="M34 32a15 15 0 0 1 30 0Z" fill="#ffdf85" />
        <path d="M34 32a15 15 0 0 1 9-13.7Q38 25 40 32Z" fill="#fff6cf" />
        <path d="M49 17v-9" stroke="#fff6cf" strokeWidth="1.5" />
        <path d="M9 26a8 8 0 0 1 16 0ZM73 26a8 8 0 0 1 16 0Z" fill="#ffd564" />
        <Windows x={11} y={31} cols={2} rows={3} dx={7} dy={8} w={4} h={5} color="#fff6cf" />
        <Windows x={75} y={31} cols={2} rows={3} dx={7} dy={8} w={4} h={5} color="#fff6cf" />
        <path d="M44 58V46q5-6 10 0v12ZM35 38h6v7h-6ZM57 38h6v7h-6Z" fill="#7a4d14" />
        <path d="M42 58h14l22 12H20Z" fill="#2c2a30" />
        <path d="M49 59v11" stroke="#ffe08a" strokeWidth="1.2" strokeDasharray="2.5 2" />
        <Palm x={28} y={63} s={1.1} />
        <Palm x={71} y={63} s={1.1} />
      </>
    ),
  },
  // Opera Square: a columned opera house lit from within.
  {
    sky: ['#101a44', '#4a3f86', '#e8a35c'],
    ground: '#8f7f6c',
    picture: (
      <>
        <circle cx="84" cy="12" r="5" fill="#fff6dc" />
        <path d="M32 24a18 12 0 0 1 36 0Z" fill="#4fa08a" />
        <path d="M32 24a18 12 0 0 1 11-11q-5 5-5 11Z" fill="#86cdb6" />
        <path d="M50 12V6" stroke="#ffdf85" strokeWidth="1.5" />
        <path d="M16 24h68v6H16Z" fill="#fff3d9" />
        <path d="M18 30h64v26H18Z" fill="#8f5a24" />
        <path d="M22 34h56v22H22Z" fill="#ffd275" />
        {Array.from({ length: 8 }, (_, n) => (
          <g key={n}>
            <path d={`M${18 + n * 8.4} 30h5v26h-5Z`} fill="#fff6e2" />
            <path d={`M${21.5 + n * 8.4} 30h1.5v26h-1.5Z`} fill="#c2a878" />
          </g>
        ))}
        <path d="M12 56h76v3H12ZM8 59h84v3H8ZM4 62h92v3H4Z" fill="#efe0c2" />
        <path d="M12 58.5h76M8 61.5h84M4 64.5h92" stroke="#b79f76" strokeWidth=".7" />
        <path d="M44 56h12l4 14H40Z" fill="#b3202f" />
        <Lamp x={7} />
        <Lamp x={93} />
      </>
    ),
  },
  // Skyline Avenue: glass towers in morning light.
  {
    sky: ['#2f78b8', '#96d0ea', '#f3fbe9'],
    ground: '#6f7d78',
    picture: (
      <>
        <Block x={2} w={14} top={30} color="#7aa7a8" side="#466c70" />
        <Block x={82} w={13} top={26} color="#7aa7a8" side="#466c70" />
        <Block x={20} w={16} top={16} color="#5fb39a" side="#2d6b59" />
        <Block x={62} w={16} top={20} color="#8bc4d8" side="#467a90" />
        <Block x={41} w={16} top={8} color="#3f9d84" side="#1d5a4a" />
        <path d="m41 8 8-6 8 6Z" fill="#a9ecd6" />
        <Windows x={43} y={12} cols={4} rows={9} dx={3.4} dy={5} w={2.3} h={3.2} color="#d9fff2" />
        <Windows x={22} y={20} cols={4} rows={7} dx={3.4} dy={5} w={2.3} h={3.2} color="#e4fff5" />
        <Windows x={64} y={24} cols={4} rows={6} dx={3.4} dy={5} w={2.3} h={3.2} color="#f0fcff" />
        <path d="M24 16 36 28V16ZM44 58V30l13-14v42Z" fill="#fff" opacity=".16" />
        <path d="M0 62h100v8H0Z" fill="#39434a" />
        <path d="M0 66h100" stroke="#fff" strokeWidth=".9" strokeDasharray="5 4" />
        <path d="M20 65v-3q1-3 4-3h5q3 0 4 3v3Z" fill="#f2c230" />
        <Tree x={39} s={0.7} />
        <Tree x={60} s={0.7} />
        <Tree x={80} s={0.7} />
      </>
    ),
  },
  // Penthouse Place: a rooftop pool high over the city.
  {
    sky: ['#0d1b3d', '#28527a', '#7ec4a8'],
    ground: '#8f8478',
    picture: (
      <>
        {[2, 14, 25, 64, 76, 88].map((x, n) => (
          <g key={x}>
            <path d={`M${x} 58V${30 + ((n * 5) % 13)}h10v28Z`} fill="#14253f" />
            <Windows x={x + 1.5} y={33 + ((n * 5) % 13)} cols={2} rows={3} dx={4} dy={4} w={2} h={2} />
          </g>
        ))}
        <circle cx="16" cy="13" r="5" fill="#fff6dc" />
        <path d="M46 48V20h48v28Z" fill="#f2ede4" />
        <path d="M43 17h54v4H43Z" fill="#fff" />
        <path d="M49 24h42v22H49Z" fill="#ffd98a" />
        <path d="M59 24v22M70 24v22M80 24v22" stroke="#f2ede4" strokeWidth="1.2" />
        <path d="M61 46v-6h8v6ZM84 46V34" stroke="#7b5029" fill="#b5532f" />
        <path d="M0 48h100v22H0Z" fill="#cdbfa9" />
        <path d="M8 53h56l8 12H2Z" fill="#1aa3b8" />
        <path d="M8 53h56l1.5 2H7Z" fill="#8ff0f2" />
        <path d="M14 59h12M34 61h14M52 58h9" stroke="#d6ffff" strokeWidth=".9" />
        <path d="M76 60h15l4-5M78 60v4M90 60v4" stroke="#fff" strokeWidth="1.5" fill="none" />
        <Tree x={96} y={52} s={0.9} />
      </>
    ),
  },
  // Emerald Heights: a glasshouse in hillside gardens.
  {
    sky: ['#4aa3c7', '#bfe6d8', '#fdf7d2'],
    ground: '#4d9150',
    picture: (
      <>
        <path d="M0 46q26-24 54-8 22-14 46 4v28H0Z" fill="#74b06a" />
        <path d="M0 54q36-12 100-2v18H0Z" fill="#4d9150" />
        <path d="M24 54V36h52v18Z" fill="#c9f2e2" />
        <path d="M32 36a18 18 0 0 1 36 0Z" fill="#e2fff4" />
        <path d="M24 36h52M24 45h52M32 36v18M41 36v18M50 18v36M59 36v18M68 36v18M50 18q-10 6-10 18M50 18q10 6 10 18" stroke="#2f7d5a" strokeWidth="1.1" fill="none" />
        <path d="M50 18v-6" stroke="#d4af37" strokeWidth="1.5" />
        <path d="M46 54v-8h8v8Z" fill="#2f7d5a" />
        <path d="M47 54h6l10 16H37Z" fill="#efe0b8" />
        <Tree x={11} y={60} s={1.4} color="#2f7a3f" />
        <Tree x={89} y={60} s={1.4} color="#2f7a3f" />
        {[24, 29, 34, 66, 71, 76].map((x, n) => (
          <circle key={x} cx={x} cy={62 + (n % 2) * 3} r="1.7" fill={n % 2 ? '#ffd15c' : '#ee5f7a'} />
        ))}
      </>
    ),
  },
  // Platinum Point: a glass villa on a headland by moonlight.
  {
    sky: ['#0a1436', '#27488c', '#9fc0ee'],
    ground: '#1d3a66',
    picture: (
      <>
        <circle cx="18" cy="15" r="6" fill="#fdfaf0" />
        <circle cx="18" cy="15" r="11" fill="#fdfaf0" opacity=".18" />
        <Sea y={48} color="#1f4a86" shine="#dbe9ff" />
        <path d="M30 70q4-20 20-24h50v24Z" fill="#46506a" />
        <path d="M30 70q4-20 20-24h14q-18 6-20 24Z" fill="#6b7692" />
        <path d="M54 46V34h42v12Z" fill="#ffdf95" />
        <path d="M50 31h50v4H50ZM50 45h50v3H50Z" fill="#f3f6fc" />
        <path d="M64 31V22h30v9Z" fill="#ffe9b5" />
        <path d="M60 19h38v3.5H60Z" fill="#fff" />
        <path d="M64 35v10M74 35v10M84 35v10M74 22v9M84 22v9" stroke="#8a93b5" strokeWidth="1.1" />
        <path d="M8 57h16l-3 4H11ZM15 57V46l7 10Z" fill="#fff" />
      </>
    ),
  },
  // Diamond Ridge: a grand mansion with gardens under snowy peaks.
  {
    sky: ['#1c3f8f', '#7da7e8', '#ffe6d0'],
    ground: '#3f7d4d',
    picture: (
      <>
        <path d="M0 44 20 16l14 18L54 6l22 26 10-12 14 20v18H0Z" fill="#6f86b8" />
        <path d="m20 16 7 9-5-1-4 4-4-3ZM54 6l11 13-6-2-5 5-5-5-4 2ZM86 20l7 9-6-1-5 2-2-3Z" fill="#fff" />
        <path d="M0 52q50-14 100 0v18H0Z" fill="#4f9159" />
        <Block x={20} w={60} top={34} color="#fbf6ea" side="#b7b0a0" depth={4} />
        <path d="M17 34.5 24 27h52l8 7.5Z" fill="#39507f" />
        <path d="M38 34 50 23l12 11Z" fill="#fff" />
        <path d="M39 34h22v3H39Z" fill="#e7dfcc" />
        <path d="M41 37h3v21h-3ZM47 37h2v21h-2ZM52 37h2v21h-2ZM57 37h3v21h-3Z" fill="#fff" stroke="#c9c0aa" strokeWidth=".4" />
        <path d="M48.5 58V47h4v11Z" fill="#7a4d14" />
        <Windows x={23} y={39} cols={3} rows={2} dx={5.5} dy={9} w={3} h={6} />
        <Windows x={64} y={39} cols={3} rows={2} dx={5.5} dy={9} w={3} h={6} />
        <path d="M46 58h10q-2 6 12 12H32q14-6 14-12Z" fill="#efe0b8" />
        {[14, 28, 72, 88].map((x) => (
          <path key={x} d={`M${x - 3} 63q3-22 6 0Z`} fill="#245c37" />
        ))}
      </>
    ),
  },
]
