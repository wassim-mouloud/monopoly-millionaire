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

/** Layered mountains; each ridge is a path of peaks. */
const Ridge = ({ d, color, light }: { d: string; color: string; light?: string }) => (
  <>
    <path d={d} fill={color} />
    {light && <path d={light} fill="#fff" opacity=".9" />}
  </>
)

/** A square North African minaret with a lantern on top. */
const Minaret = ({ x, top, w = 9, base = 58, color = '#f3e6c8', side = '#b99c68', tile = '#2f8f7a' }: { x: number; top: number; w?: number; base?: number; color?: string; side?: string; tile?: string }) => (
  <>
    <Block x={x} w={w} top={top} color={color} side={side} depth={3} base={base} />
    <path d={`M${x + 1.5} ${top + 4}h${w - 3}v4h-${w - 3}ZM${x + 1.5} ${top + 13}h${w - 3}v9h-${w - 3}Z`} fill={tile} opacity=".85" />
    <path d={`M${x + 3} ${top + 22}v-6q${w / 2 - 3}-4 ${w - 6} 0v6Z`} fill="#3b2c22" />
    <path d={`M${x - 0.5} ${top}v-2.5h1.5v1h1.5v-1h1.5v1h1.5v-1h1.5v1h1.5v-1h1.5v2.5Z`} fill={color} />
    <path d={`M${x + w / 2 - 2} ${top - 1}v-6h4v6Z`} fill={color} />
    <path d={`M${x + w / 2 - 2.4} ${top - 7}q2.4-5 4.8 0Z`} fill={tile} />
    <path d={`M${x + w / 2} ${top - 9}v-4`} stroke="#d4af37" strokeWidth=".8" />
  </>
)

const Dome = ({ x, y, r, color, shade = '#000' }: { x: number; y: number; r: number; color: string; shade?: string }) => (
  <>
    <path d={`M${x - r} ${y}a${r} ${r} 0 0 1 ${r * 2} 0Z`} fill={color} />
    <path d={`M${x} ${y - r}a${r} ${r} 0 0 1 ${r} ${r}h-${r * 0.55}q0-${r * 0.7}-${r * 0.45}-${r}Z`} fill={shade} opacity=".18" />
  </>
)

/** Flat-roofed houses stepping up a hill. Each is [x, top, width, base]. */
const Houses = ({ all, colors, side }: { all: readonly (readonly [number, number, number, number])[]; colors: readonly string[]; side: string }) =>
  all.map(([x, top, w, base], n) => (
    <g key={n}>
      <Block x={x} w={w} top={top} color={colors[n % colors.length] ?? '#fff'} side={side} depth={2.5} base={base} />
      <path d={`M${x + w * 0.25} ${top + 3}h2v2.8h-2ZM${x + w * 0.62} ${top + 3}h2v2.8h-2Z`} fill={n % 3 === 0 ? LIT : '#33415c'} />
    </g>
  ))

const Column = ({ x, top, base = 58, color = '#f0dcae' }: { x: number; top: number; base?: number; color?: string }) => (
  <>
    <path d={`M${x} ${top}h5v${base - top}h-5Z`} fill={color} />
    <path d={`M${x + 3.2} ${top}h1.8v${base - top}h-1.8Z`} fill="#7d5f34" opacity=".45" />
    <path d={`M${x - 1.2} ${top - 2.5}h7.4v2.8h-7.4ZM${x - 1.2} ${base - 2}h7.4v2.5h-7.4Z`} fill={color} />
  </>
)

const Rose = ({ x, y, s = 1, color = '#e0315f' }: { x: number; y: number; s?: number; color?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 2q-1 5 0 10M0 8q-5-1-5-4 4 0 5 4M0 6q5-1 5-4-4 0-5 4" stroke="#2f7a3c" fill="#3f9a4c" strokeWidth=".9" />
    <circle r="4.6" fill={color} />
    <path d="M-4 1q0-5 5-5M-2.5 2q0-4 4-3.5 2 2-.5 3.5M3.8-1q1 4-3 4.8" stroke="#7d1232" strokeWidth=".8" fill="none" strokeLinecap="round" />
    <circle cx="-1.5" cy="-2" r="1.2" fill="#fff" opacity=".35" />
  </g>
)

export const SCENES: readonly Scene[] = [
  // Tamanrasset: the dark needles of the Hoggar and a camel on the sand.
  {
    sky: ['#3c2a63', '#e0633f', '#ffcf7a'],
    ground: '#d08a45',
    picture: (
      <>
        <Sun x={70} y={34} r={8} color="#ffe9a0" />
        <Ridge color="#8a4a4a" d="M0 50 8 34l5 4 6-18 7 3 4 16 8-7 7 11 10-9 9 4 8-14 6 2 5 15 8-6 9 12v14H0Z" />
        <Ridge color="#5a2c38" d="M0 56V44l10 4 7-12 5-20 6-2 5 19 6 11 14 5 12-3 8-10 6-13 6 1 4 15 11 9v12H0Z" />
        <path d="m22 16 6-2-2 24-6 12ZM79 25l6 1-1 14-6 6Z" fill="#fff" opacity=".12" />
        <path d="M0 55q26-9 52-1t48-3v19H0Z" fill="#e0a255" />
        <path d="M0 62q30-8 60 0t40-2v10H0Z" fill="#c8823c" />
        <g transform="translate(44 45)" fill="#6b3a1e">
          <path d="M0 9q2-6 5-4 2-6 5-5 3 0 4 5 4-1 5 3l1 3q2-1 2-7l-1-2q3-3 6-1l1 1.5-4 1q1 10-5 11L4 14Z" />
          <path d="M3 12 2 23M7 13v10M15 13l1 10M18 12l2 11" stroke="#6b3a1e" strokeWidth="1.5" />
          <path d="M6 3h8l1 6H5Z" fill="#c8352f" /><path d="M6 6h8.5" stroke="#ffd15c" />
        </g>
      </>
    ),
  },
  // Timimoun: a red ksar above the palm grove.
  {
    sky: ['#2f86c4', '#9bd3e6', '#ffe2b0'],
    ground: '#c9602f',
    picture: (
      <>
        <path d="M0 48q22-14 46-6t54-6v26H0Z" fill="#e9a65a" />
        <Block x={8} w={78} top={34} color="#c4522b" side="#7d2d18" depth={6} />
        {[6, 30, 54, 78].map((x, n) => (
          <g key={x}>
            <path d={`M${x} 58 ${x + 2} ${n % 3 ? 20 : 25}h9l2 ${n % 3 ? 38 : 33}Z`} fill="#d9653a" />
            <path d={`M${x + 8} ${n % 3 ? 20 : 25}h3l2 ${n % 3 ? 38 : 33}h-4Z`} fill="#7d2d18" opacity=".55" />
            {[0, 3.4, 6.8].map((at) => <path key={at} d={`M${x + 2 + at} ${n % 3 ? 20 : 25}l1.1-4 1.1 4Z`} fill="#d9653a" />)}
            <path d={`M${x + 4} ${n % 3 ? 28 : 33}h1.5v3h-1.5ZM${x + 7} ${n % 3 ? 28 : 33}h1.5v3H${x + 7}Z`} fill="#4c160c" />
          </g>
        ))}
        <path d="M41 58V47q5-8 10 0v11Z" fill="#4c160c" /><path d="M43 58V48q3-5 6 0v10Z" fill="#ffb861" />
        <path d="m21 40 2-3 2 3-2 3ZM70 40l2-3 2 3-2 3Z" fill="#ffd9a0" />
        <Palm x={24} y={64} s={1.3} /><Palm x={70} y={65} s={1.45} /><Palm x={93} y={62} s={1.1} />
      </>
    ),
  },
  // Skikda: a bay of arcaded white buildings between green capes.
  {
    sky: ['#2b8fd0', '#97dbf0', '#fff1cf'],
    ground: '#efd7a0',
    picture: (
      <>
        <path d="M0 40Q14 16 34 30l12 12H0ZM100 40Q84 22 68 34l-8 8h40Z" fill="#3f8a5c" />
        <path d="M0 40q12-18 26-10-14 0-22 12H0Z" fill="#fff" opacity=".18" />
        <Sea y={40} color="#1f93b8" shine="#defaff" />
        <Block x={4} w={44} top={26} color="#fdf6e8" side="#b8a98d" />
        <Windows x={8} y={30} cols={6} rows={2} dx={6.6} dy={7} w={3} h={4} color="#5fa9c4" />
        {[6, 14, 22, 30, 38].map((x) => <path key={x} d={`M${x} 58v-9q3.5-5 7 0v9Z`} fill="#8c7a63" />)}
        <path d="M3 25h47v2H3Z" fill="#d86a3d" />
        <path d="M54 54q24-6 46-2v18H40Z" fill="#f5e0ad" />
        <path d="M66 46h20l-4 5H70Z" fill="#d8413a" /><path d="M75 46V31M76 32l9 12h-9Z" stroke="#fff" fill="#fff" />
        {[62, 80].map((x, n) => <path key={x} d={`M${x} 65V54M${x - 8} 56q8-9 16 0Z`} fill={n ? '#2f7fc0' : '#f2a03b'} stroke="#fff" strokeWidth=".7" />)}
      </>
    ),
  },
  // Mostaganem: a white hillside kouba and fishing boats at sunset.
  {
    sky: ['#4b4f9a', '#f08a6a', '#ffdf9d'],
    ground: '#2f6f8c',
    picture: (
      <>
        <Sun x={78} y={33} r={7} color="#fff0b5" />
        <Sea y={42} color="#3b7f9d" shine="#ffe3b0" />
        <path d="M0 60V34q20-10 40 0 12 8 18 26Z" fill="#8d7a4a" /><path d="M0 34q20-10 40 0-18-3-40 8Z" fill="#c2ac68" />
        <Houses colors={['#fff8ec', '#f5e3c6']} side="#b79f7c" all={[[2, 40, 11, 52], [36, 42, 9, 54], [6, 49, 12, 60], [40, 50, 9, 60]]} />
        <Block x={16} w={18} top={30} color="#fffaf0" side="#bfae93" depth={4} base={50} /><Dome x={25} y={30} r={7.5} color="#ffffff" />
        <path d="M25 22v-4" stroke="#d4af37" /><path d="M22 50v-9q3-4 6 0v9Z" fill="#2b6f8d" />
        {([[60, 55, '#2f6fb5'], [78, 61, '#c93f35']] as const).map(([x, y, color]) => (
          <g key={x}><path d={`M${x - 2} ${y}q10 3 21-1l-4 6h-13Z`} fill={color} /><path d={`M${x} ${y + 1.5}h16`} stroke="#fff" /><path d={`M${x + 7} ${y}V${y - 13}M${x + 7} ${y - 12}l7 10`} stroke="#3a2a20" strokeWidth=".9" fill="none" /></g>
        ))}
      </>
    ),
  },
  // Jijel: a stone lighthouse on the rocks of the corniche.
  {
    sky: ['#1677b4', '#6fcbe0', '#e9fbf0'],
    ground: '#1a8f9e',
    picture: (
      <>
        <Ridge color="#5f9a86" d="M0 44V26l16-10 14 10 16-8 18 14 18-8 18 14v12H0Z" />
        <Ridge color="#2f7350" d="M50 48q10-16 24-14t26-10v26H50Z" />
        <Sea y={44} color="#1596a6" shine="#e4fffb" />
        <path d="M0 62 6 47l12-5 12 4 9-2 12 9 5 9Z" fill="#6c5f58" /><path d="m0 62 6-15 12-5 4 8-9 4-3 8Z" fill="#a3948a" />
        <path d="M20 47 22 20h10l2 27Z" fill="#f0e2c6" /><path d="M29 20h3l2 27h-4Z" fill="#8b7655" opacity=".5" />
        <path d="M21.3 29h11.3l.4 4H21Z" fill="#c9372f" /><path d="M20 17h14v3.5H20Z" fill="#3c4a55" /><path d="M23 10h8v7h-8Z" fill={LIT} /><path d="m21.5 10 5.5-5 5.5 5Z" fill="#c9372f" />
        <path d="M31 12 74 4v15Z" fill="#fff8cf" opacity=".4" />
        <path d="M2 63q4-4 8 0t8 0 8 0 8 0 8 0 8 0" stroke="#fff" strokeWidth="1.5" fill="none" opacity=".8" />
        <path d="M66 54h20l-4 5H70Z" fill="#fff" /><path d="M76 53V37l10 14H76Z" fill="#f2a63a" />
      </>
    ),
  },
  // Médéa: old arches and vineyards on the high Titteri plateau.
  {
    sky: ['#5b8fc9', '#bcd9ec', '#fbe6c5'],
    ground: '#7f9a45',
    picture: (
      <>
        <Ridge color="#8aa3b8" light="m18 25 6-7 7 7-4 2-3-2-3 3Z" d="M0 46 24 18l16 18 16-12 22 18 22-12v22H0Z" />
        <path d="M0 46q30-10 58-2t42-5v30H0Z" fill="#6f9450" />
        <path d="M0 30h72v5H0Z" fill="#e4c591" />
        {[0, 14, 28, 42, 56].map((x) => (
          <g key={x}><path d={`M${x} 34h4v25h-4Z`} fill="#d7b27b" /><path d={`M${x + 3} 34h11v5q-5.5-6-11 0Z`} fill="#c79e64" /><path d={`M${x + 3} 34h1.5v25h-1.5Z`} fill="#80602f" opacity=".5" /></g>
        ))}
        <path d="M70 30h4v29h-4Z" fill="#d7b27b" />
        <Minaret x={82} top={26} color="#fbf1dc" side="#b8a27b" />
        {[60, 66].map((y) => <path key={y} d={`M2 ${y}h96`} stroke="#3f6426" strokeWidth="3.5" strokeDasharray="5 2" />)}
        {[10, 34, 57, 80].map((x) => <circle key={x} cx={x} cy="66" r="1.5" fill="#6d2f7f" />)}
      </>
    ),
  },
  // Tlemcen: the split tower of Mansourah behind cherry blossom.
  {
    sky: ['#6b4a9a', '#eb9a8b', '#ffe0b3'],
    ground: '#a48a5c',
    picture: (
      <>
        <Ridge color="#8d6a92" d="M0 46q20-14 44-6t56-8v26H0Z" />
        <path d="M0 48h34v12H0ZM66 48h34v12H66Z" fill="#b98455" />
        {[0, 8, 16, 24, 68, 76, 84, 92].map((x) => <path key={x} d={`M${x} 48v-3h4v3Z`} fill="#b98455" />)}
        <path d="M37 58V13l4-3 3 2 4-3 5 3 5-2 4 4v44Z" fill="#e3a765" /><path d="M56 11l6 3v44h-8Z" fill="#8f5b30" opacity=".6" />
        <path d="M42 58V44q7.5-10 15 0v14Z" fill="#5a3420" /><path d="M44.5 58V46q5-7 10 0v12Z" fill="#f7c98a" />
        <path d="M43 36v-6q3-4 6 0v6ZM51 36v-6q3-4 6 0v6Z" fill="#5a3420" /><path d="M42 20h15v5H42Z" fill="#2f8f8a" opacity=".85" /><path d="m44 20 2.5 5 2.5-5 2.5 5 2.5-5" stroke="#f7e0b5" fill="none" strokeWidth=".8" />
        <Tree x={16} y={64} s={1.5} color="#f7a9c6" /><Tree x={84} y={64} s={1.6} color="#f48fb5" />
        {[6, 28, 72, 95].map((x) => <circle key={x} cx={x} cy="65" r="1" fill="#ffd2e2" />)}
      </>
    ),
  },
  // Blida: the city of roses, with a bandstand under snowy Chréa.
  {
    sky: ['#4f9fdc', '#bfe4f5', '#fff0f2'],
    ground: '#6fa650',
    picture: (
      <>
        <Ridge color="#5f86a8" light="m22 22 10-11 11 11-5 1-3-3-4 4-3-3ZM62 25l9-9 10 9-5 1-4-3-4 3Z" d="M0 46 32 11l18 21 21-16 29 26v14H0Z" />
        <path d="M0 46q14-9 26-4t24-4 24 4 26-3v22H0Z" fill="#2f6d49" />
        {[4, 11, 19, 78, 86, 94].map((x) => <path key={x} d={`m${x} 47 3.5-11 3.5 11Z`} fill="#1f5438" />)}
        <path d="M33 34h34L50 22Z" fill="#c33a4c" /><path d="M50 22v12h17Z" fill="#7f1f31" opacity=".6" /><path d="M50 22v-5" stroke="#d4af37" /><circle cx="50" cy="16.5" r="1.3" fill="#d4af37" />
        <path d="M34 34h32v2.5H34Z" fill="#fff" />{[35, 42.5, 50, 57.5, 63.5].map((x) => <path key={x} d={`M${x} 36.5h1.6V55h-1.6Z`} fill="#fff" />)}
        <path d="M33 47h34v1H33ZM31 54h38v4H31Z" fill="#fff" /><path d="M31 56h38v2H31Z" fill="#b9b3ae" />
        {[8, 20, 32, 44, 56, 68, 80, 92].map((x, n) => <Rose key={x} x={x} y={58 + (n % 2) * 3} s={1.05} color={['#e0315f', '#ff7f9f', '#c91f3f'][n % 3]} />)}
      </>
    ),
  },
  // Biskra: date palms heavy with fruit around a spring.
  {
    sky: ['#f08a3c', '#ffc873', '#fff0c4'],
    ground: '#dba35a',
    picture: (
      <>
        <Sun x={50} y={26} r={8} color="#fff7cf" />
        <Ridge color="#c27a4e" d="M0 46 14 36l10 5 14-10 12 9 16-11 14 10 20-7v24H0Z" />
        <path d="M0 47h100v23H0Z" fill="#e6b468" /><Houses colors={['#e8bd80', '#d9a463']} side="#94653a" all={[[34, 39, 11, 50], [47, 36, 12, 50], [60, 40, 9, 50]]} />
        <ellipse cx="50" cy="61" rx="27" ry="6" fill="#2e9fae" /><path d="M32 60h16M50 63h18" stroke="#d9fbff" strokeWidth=".9" opacity=".8" />
        {([[14, 64, 2.1], [86, 65, 2.2], [31, 55, 1.2], [70, 55, 1.2]] as const).map(([x, y, s]) => (
          <g key={x}><Palm x={x} y={y} s={s} />{[-2.5, 2.5].map((d) => <path key={d} d={`M${x + d * s * 0.5} ${y - 18 * s}q${d * 0.5} ${2 * s} 0 ${4.5 * s}`} stroke="#a8541c" strokeWidth={1.7 * s} strokeLinecap="round" fill="none" />)}</g>
        ))}
      </>
    ),
  },
  // El Oued: the city of a thousand domes among the dunes.
  {
    sky: ['#2a78bd', '#a3d8ea', '#ffeec2'],
    ground: '#e5b566',
    picture: (
      <>
        <path d="M0 44q20-20 44-6 22-18 56-2v26H0Z" fill="#f0c67a" /><path d="M44 38q22-18 56-2-24-2-40 14Z" fill="#c98f46" opacity=".6" />
        <Minaret x={45} top={16} color="#fffaf0" side="#bcab8d" tile="#3a8fb0" />
        {([[2, 44, 14], [18, 40, 13], [33, 44, 12], [57, 41, 14], [73, 44, 12], [87, 41, 13]] as const).map(([x, top, w]) => (
          <g key={x}><Block x={x} w={w} top={top} color="#fff6e3" side="#bfa679" depth={2} /><Dome x={x + w / 2} y={top} r={w * 0.42} color="#fffdf6" shade="#8a6a35" /><path d={`M${x + w / 2 - 2} 58v-7q2-3 4 0v7Z`} fill="#2f7690" /></g>
        ))}
        <path d="M0 60q30-6 56 1t44-2v11H0Z" fill="#edc071" /><path d="M6 65q16-4 32 0M58 66q16-3 30 0" stroke="#c28a42" fill="none" />
      </>
    ),
  },
  // Ghardaïa: pastel houses climbing to the minaret.
  {
    sky: ['#3a7fc0', '#b5dcea', '#ffe5bd'],
    ground: '#c99a5b',
    picture: (
      <>
        <path d="M0 42q20-8 40-2t60-4v24H0Z" fill="#d8a96a" /><path d="M6 60Q26 22 50 20t44 40Z" fill="#c08c50" />
        <path d="m46 24 1.5-19h6L55 24Z" fill="#e8c28a" /><path d="M51.5 5h2L55 24h-3Z" fill="#8c6231" opacity=".55" />{[46.8, 49.4, 52].map((x) => <path key={x} d={`m${x} 5 1-3.5 1 3.5Z`} fill="#e8c28a" />)}
        <path d="M49 10h1v2h-1ZM51.5 10h1v2h-1ZM49 15h1v2h-1ZM51.5 15h1v2h-1Z" fill="#5a3b1c" />
        <Houses side="#9a7547" colors={['#f6e2bd', '#8fc3d8', '#f0c89a', '#e9d3a6', '#b8d8dc']} all={[[36, 24, 10, 34], [54, 25, 10, 34], [28, 31, 11, 42], [41, 30, 10, 42], [53, 32, 10, 42], [65, 31, 9, 42], [19, 39, 11, 50], [32, 38, 11, 50], [45, 40, 11, 50], [58, 38, 11, 50], [71, 40, 10, 50], [11, 47, 11, 60], [24, 47, 12, 60], [38, 48, 11, 60], [51, 47, 12, 60], [65, 48, 11, 60], [78, 47, 10, 60]]} />
        <Palm x={6} y={66} s={1.3} /><Palm x={95} y={66} s={1.3} />
      </>
    ),
  },
  // Batna: the great Roman arch of nearby Timgad under the Aurès.
  {
    sky: ['#3e6fae', '#f0b58a', '#ffe7ba'],
    ground: '#b99a62',
    picture: (
      <>
        <Ridge color="#7d6f95" light="m14 26 7-7 8 7-4 1-3-2-4 3Z" d="M0 46 21 19l18 18 18-10 20 12 23-14v32H0Z" />
        <path d="M0 48q50-8 100 0v14H0Z" fill="#c8ab70" />
        <Block x={26} w={48} top={18} color="#efd19a" side="#9c7542" depth={6} /><path d="M23 15h57v4H23ZM25 27h55v2H25Z" fill="#f8e2b4" />
        <path d="M42 58V38q8-11 16 0v20Z" fill="#5d4326" /><path d="M44.5 58V39q5.5-8 11 0v19Z" fill="#ffd9a0" />
        <path d="M30 58V46q3.5-5 7 0v12ZM63 58V46q3.5-5 7 0v12Z" fill="#5d4326" /><path d="M30.5 39v-6h6v6ZM63.5 39v-6h6v6Z" fill="#a67f49" />
        {[25.5, 37.5, 57.5, 70].map((x) => <Column key={x} x={x} top={30} color="#fbe7bd" />)}
        <Column x={6} top={36} /><Column x={90} top={44} /><path d="M10 62h9v3h-9ZM84 63h12v3H84Z" fill="#e5c78f" />
      </>
    ),
  },
  // Sétif: a flowing fountain on the main square, with the tram passing.
  {
    sky: ['#4aa0dd', '#bfe5f5', '#fff3d6'],
    ground: '#b7aca0',
    picture: (
      <>
        <Block x={0} w={28} top={18} color="#f4e4c8" side="#ad9670" /><Block x={34} w={30} top={14} color="#fff3de" side="#b7a27e" /><Block x={70} w={27} top={19} color="#ecd3b0" side="#a4875f" />
        <Windows x={4} y={23} cols={4} rows={2} dx={6} dy={9} w={3} h={5} color="#6d9fba" /><Windows x={38} y={19} cols={4} rows={2} dx={6.5} dy={9} w={3} h={5} color="#6d9fba" /><Windows x={73} y={24} cols={4} rows={2} dx={6} dy={9} w={3} h={5} color="#6d9fba" />
        <path d="M0 43h100v11H0Z" fill="#8d8379" opacity=".5" /><path d="M58 40h42v14H60q-4-6-2-14Z" fill="#2f8f66" /><path d="M62 43h7v6h-7ZM72 43h7v6h-7ZM82 43h7v6h-7ZM92 43h8v6h-8Z" fill="#d9f2fb" /><path d="M59 51h41" stroke="#fff" />
        <path d="M22 40h12l2 18H20Z" fill="#e9dfd0" /><path d="M24 40q4-10 8 0Z" fill="#fff" /><path d="M20 38.5h16v2.5H20Z" fill="#fff" />
        <path d="M22 46q-8 0-9 14M34 46q8 0 9 14M26 47q-4 4-4 13M30 47q4 4 4 13" stroke="#8fdcf2" strokeWidth="1.5" fill="none" /><ellipse cx="28" cy="61" rx="22" ry="5" fill="#d8cdbd" /><ellipse cx="28" cy="60" rx="19" ry="3.5" fill="#48b3cf" />
      </>
    ),
  },
  // Tipaza: Roman columns above the sea, below Mount Chenoua.
  {
    sky: ['#3f5fae', '#f59a7a', '#ffe2a6'],
    ground: '#b58a4f',
    picture: (
      <>
        <Sun x={30} y={36} r={6.5} color="#fff3bf" /><path d="M44 44Q62 16 78 24t22 14v8H44Z" fill="#5a5f92" /><path d="M44 44Q62 16 78 24q-14 2-20 20Z" fill="#fff" opacity=".12" />
        <Sea y={42} color="#2f7fae" shine="#ffe1b4" />
        <path d="M0 56q28-9 54-3t46-4v21H0Z" fill="#c59b5c" />
        <Column x={12} top={22} /><Column x={26} top={22} /><path d="M9 16h26v4H9Z" fill="#f8e6bd" /><path d="M9 18.5h26V20H9Z" fill="#a07a42" />
        <Column x={42} top={30} /><Column x={78} top={36} /><Column x={62} top={45} base={60} />
        <path d="m84 62 11-3 1.5 4-11 3Z" fill="#f0dcae" /><Tree x={94} y={56} s={0.9} color="#5f7d3e" />
        {[4, 38, 56, 72].map((x) => <path key={x} d={`M${x} 64q1-4 2-4t2 4Z`} fill="#6d8a3f" />)}
      </>
    ),
  },
  // Tiaret: a horse galloping across the high plains.
  {
    sky: ['#4a93d0', '#c8e4ee', '#fff2c8'],
    ground: '#c9ad52',
    picture: (
      <>
        <Sun x={80} y={18} r={5.5} color="#fff6c4" /><path d="M0 44q26-12 52-4t48-5v22H0Z" fill="#9aa85a" /><path d="M0 51q30-8 62-2t38-2v23H0Z" fill="#d6bb5e" />
        <Block x={2} w={24} top={36} color="#fdf3df" side="#b39f7c" depth={3} base={49} /><path d="m0 36 14-7 14 7Z" fill="#b8472f" /><path d="M10 49v-7q3-4 6 0v7Z" fill="#6d3a22" />
        <g transform="translate(33 26)" fill="#5f2f1a">
          <path d="M6 16q8-5 20-2 6-9 12-10l1-3 2 3 5 5-2 3-5-1q-3 9-7 12-12 4-24 1Q2 21 6 16Z" />
          <path d="M10 22 2 27l-1 6M13 23l-1 8-5 4M29 22l8 4 4-3M27 23l3 8 6 1" stroke="#5f2f1a" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M37 3q-8 1-12 10l-2-2q4-9 13-10ZM7 16Q-1 11-6 18q6-2 11 3Z" fill="#2a130b" /><circle cx="42" cy="6.5" r=".7" fill="#fff" />
        </g>
        <path d="M22 62q6-4 12 0M70 63q7-4 14 0" stroke="#f3dc96" strokeWidth="2" fill="none" opacity=".8" />
        {[6, 16, 52, 62, 92].map((x) => <path key={x} d={`M${x} 68v-5m-1.5 1 1.5-2 1.5 2`} stroke="#8f7426" fill="none" />)}
      </>
    ),
  },
  // Sidi Bel Abbès: golden wheat running up to the town.
  {
    sky: ['#3f8ccc', '#a9d8ee', '#fff0bd'],
    ground: '#e3b53c',
    picture: (
      <>
        <Ridge color="#7fa0b0" d="M0 42q22-14 46-6t54-6v20H0Z" />
        <Block x={16} w={18} top={30} color="#f3dcb4" side="#ab8a59" base={48} /><Block x={56} w={26} top={27} color="#fff0d6" side="#b69b70" base={48} /><path d="M14 30h22l-4-5H18ZM54 27h33l-5-5H59Z" fill="#c05a35" />
        <Windows x={19} y={33} cols={3} rows={2} dx={5} dy={6} w={2.5} h={3.5} color="#54809a" /><Windows x={60} y={31} cols={4} rows={2} dx={5.5} dy={7} w={2.5} h={4} color="#54809a" />
        <Minaret x={40} top={19} base={48} tile="#c98a2b" />
        <Tree x={8} y={48} s={0.9} /><Tree x={94} y={48} s={0.9} /><path d="M0 47q50-5 100 0v23H0Z" fill="#ecc24a" /><path d="M46 47h7l14 23H34Z" fill="#cf9f63" />
        {Array.from({ length: 18 }, (_, n) => (n < 9 ? n * 4 : 64 + (n - 9) * 4.2)).map((x, n) => (
          <g key={x} transform={`translate(${x + 1} ${66 - (n % 3) * 3})`}><path d="M0 4v-9" stroke="#a87a1c" /><path d="M0-12q3 4 0 8-3-4 0-8Z" fill="#ffe07a" stroke="#c4922a" strokeWidth=".5" /></g>
        ))}
      </>
    ),
  },
  // Annaba: the hilltop basilica with its twin towers above the bay.
  {
    sky: ['#2f6fb8', '#f6b98c', '#fff0c6'],
    ground: '#3f7f4e',
    picture: (
      <>
        <Sea y={44} color="#2c86ae" shine="#ffeccb" /><path d="M8 62Q24 36 50 36t44 26v8H4Z" fill="#4f9a5a" /><path d="M8 62Q24 36 50 36 32 42 24 62Z" fill="#fff" opacity=".15" />
        <Block x={30} w={40} top={27} color="#fbe9cb" side="#b08d5c" depth={5} base={48} /><path d="M28 27h44l-5-5H33Z" fill="#cf6f43" />
        <Block x={45} w={12} top={17} color="#fff3db" side="#b08d5c" depth={2} base={24} /><Dome x={51} y={17} r={7.5} color="#dd7a4c" /><path d="M51 9.5V4" stroke="#d4af37" strokeWidth="1" />
        {[25, 65].map((x) => <g key={x}><Block x={x} w={9} top={16} color="#fff3db" side="#b08d5c" depth={3} base={49} /><path d={`m${x - 1} 16 5.5-8 5.5 8Z`} fill="#cf6f43" /><path d={`M${x + 3} 25v-4q1.5-2 3 0v4Z`} fill="#4b3a2a" /></g>)}
        <circle cx="50" cy="32" r="2.6" fill="#3f7fae" /><path d="M46 48v-8q4-5 8 0v8Z" fill="#5b3a22" /><path d="M38 44v-6q1.5-2 3 0v6ZM59 44v-6q1.5-2 3 0v6Z" fill="#3f7fae" />
        <path d="M45 49h10l7 21H36Z" fill="#ead9b8" /><Tree x={16} y={64} s={1.2} color="#2f7a45" /><Tree x={86} y={64} s={1.2} color="#2f7a45" />
      </>
    ),
  },
  // Béjaïa: the harbour beneath the cliffs of Gouraya.
  {
    sky: ['#1f7fc0', '#8fd6ea', '#eefaf0'],
    ground: '#1f7f9c',
    picture: (
      <>
        <path d="M0 48 14 26 30 10l12 6 8 14 16 8 14 12H0Z" fill="#4d8a63" /><path d="m30 10 12 6 8 14-8-3-4-8-8-3Z" fill="#e4e0d2" /><path d="M0 48 14 26 30 10q-6 18-14 38Z" fill="#fff" opacity=".16" /><path d="M28 10V6h5v5Z" fill="#fff3d8" />
        <Houses side="#a48d6d" colors={['#fff6e6', '#f2cfa3', '#e9e2d4']} all={[[4, 40, 9, 50], [14, 37, 9, 50], [24, 39, 10, 50], [35, 41, 9, 50], [45, 43, 9, 50]]} />
        <Sea y={49} color="#1d8bab" shine="#ddfaff" />
        <path d="M54 50h38l-5 9H60Z" fill="#c63c34" /><path d="M56 53h34" stroke="#fff" /><path d="M60 50v-6h22l4 6Z" fill="#fff" /><path d="M64 44v-5h13l3 5Z" fill="#e7eef0" /><path d="M69 39v-7h6v7Z" fill="#c63c34" /><path d="M63 47h17" stroke="#28485a" strokeWidth="1.5" strokeDasharray="2 1.5" />
        <path d="M8 60h20l-4 5H12Z" fill="#2f5fa8" /><path d="M17 60V47l9 12h-9Z" fill="#fff" /><path d="M46 14q2-2 4 0 2-2 4 0M58 21q2-2 4 0 2-2 4 0" stroke="#fff" fill="none" />
      </>
    ),
  },
  // Tizi-Ouzou: Kabyle villages on the ridges below the Djurdjura.
  {
    sky: ['#3b7fc6', '#b3dcf2', '#ffeccb'],
    ground: '#4c8a43',
    picture: (
      <>
        <Ridge color="#6f86ad" light="m10 25 10-12 6 6 8-13 10 15-5 2-4-5-5 6-5-5-5 5ZM58 22l8-10 6 5 7-9 11 15-6 1-5-5-5 5-6-4Z" d="M0 46 20 13l6 6 8-13 20 23 12-17 6 5 7-9 21 28v16H0Z" />
        <path d="M0 48q18-16 40-8t60-10v34H0Z" fill="#3c7a48" /><path d="M0 48q18-16 40-8-20 0-30 20H0Z" fill="#fff" opacity=".12" />
        {([[40, 38], [52, 35], [64, 33], [76, 31], [46, 46], [59, 44], [72, 42], [85, 39]] as const).map(([x, y]) => (
          <g key={`${x}${y}`}><Block x={x} w={10} top={y} color="#f6e6cb" side="#a98c65" depth={2} base={y + 9} /><path d={`m${x - 1.5} ${y + 0.5} 6.5-5 6.5 5Z`} fill="#c4532f" /><path d={`M${x + 4} ${y + 9}v-5h2.5v5Z`} fill="#5b3420" /></g>
        ))}
        <path d="M0 60q30-10 60-3t40-4v17H0Z" fill="#5f9f4a" />{[8, 22, 90].map((x, n) => <Tree key={x} x={x} y={63 - n * 2} s={1.3} color={n === 1 ? '#8aa05a' : '#5e8748'} />)}
        {[34, 40, 46, 54, 62, 70, 78].map((x, n) => <g key={x}><path d={`M${x} 69q-1-4 0-8`} stroke="#3a7030" /><circle cx={x} cy={60.5 + (n % 2)} r="1.8" fill="#ffd735" /></g>)}
      </>
    ),
  },
  // Constantine: a suspension bridge across the gorge.
  {
    sky: ['#34599a', '#eaa07f', '#ffe3ae'],
    ground: '#6d4b3a',
    picture: (
      <>
        <Sun x={50} y={30} r={7} color="#fff0b4" />
        <path d="M0 34h30l4 10-3 12 4 14H0ZM100 34H70l-4 10 3 12-4 14h35Z" fill="#a8704a" /><path d="M22 34h8l4 10-3 12 4 14H24l-4-16ZM70 34h7l-3 18 4 18H65l4-14-3-12Z" fill="#6f4229" /><path d="M31 56q19 8 38 0l-4 14H35Z" fill="#35302f" /><path d="M36 66q14-4 28 0" stroke="#7fc6d6" strokeWidth="2" fill="none" />
        <Houses side="#a08560" colors={['#fff1d8', '#eec596', '#e6dcc9']} all={[[0, 20, 8, 34], [9, 16, 8, 34], [82, 17, 8, 34], [91, 21, 8, 34]]} />
        <path d="M0 33.5h100v3H0Z" fill="#3c3b45" /><path d="M0 33.5h100" stroke="#fff3d4" />
        {[24, 72].map((x) => <g key={x}><path d={`M${x} 42V10h4v32Z`} fill="#fbead0" /><path d={`M${x + 2.5} 10H${x + 4}v32h-1.5Z`} fill="#9b8056" /><path d={`M${x - 1} 8h6v2.5h-6Z`} fill="#fbead0" /></g>)}
        <path d="M0 30 26 10q24 40 48 0l26 20" stroke="#2d2b35" strokeWidth="1.2" fill="none" />{[30, 34, 38, 42, 46, 50, 54, 58, 62, 66, 70].map((x) => <path key={x} d={`M${x} ${(30 - 20 * ((x - 50) / 24) ** 2).toFixed(1)}V34`} stroke="#2d2b35" strokeWidth=".6" />)}
      </>
    ),
  },
  // Oran: the hilltop fort and chapel over the waterfront.
  {
    sky: ['#27437f', '#ee7f63', '#ffd98f'],
    ground: '#2a5a80',
    picture: (
      <>
        <Sun x={76} y={34} r={8} color="#fff0b0" /><path d="M0 50V34L16 18l20-4 10 10 14 14 10 12Z" fill="#7a5a55" /><path d="M0 50V34l16-16 6-1q-2 16-10 33Z" fill="#fff" opacity=".13" />
        <path d="M14 18v-6h2v2h2v-2h2v2h2v-2h2v2h2v-2h2v2h2v-2h2v5Z" fill="#d9b483" /><path d="M42 30V16h6v14Z" fill="#fff4de" /><path d="m41 16 4-6 4 6Z" fill="#fff" /><path d="M36 24h7v6h-7Z" fill="#fff4de" /><path d="M26 32q12-6 26-3l10 12H22Z" fill="#6b4d4a" />
        <Sea y={49} color="#2f6d94" shine="#ffdca0" />
        {([[2, 38, 13], [17, 34, 12], [31, 39, 13], [46, 36, 12], [60, 40, 13]] as const).map(([x, top, w], n) => <g key={x}><Block x={x} w={w} top={top} color={['#fff3dc', '#f4cda0', '#fbe6c6'][n % 3] ?? '#fff'} side="#a58560" depth={2.5} base={56} /><Windows x={x + 2} y={top + 3} cols={3} rows={2} dx={3.8} dy={6} w={1.8} h={3.2} /></g>)}
        <path d="M0 55h100v4H0Z" fill="#f0dfbf" /><path d="M0 57.5h100V59H0Z" fill="#a98d63" /><Palm x={10} y={58} s={0.9} /><Palm x={44} y={58} s={0.9} /><Palm x={80} y={58} s={1.15} /><Palm x={92} y={58} s={1} />
      </>
    ),
  },
  // Alger: the three great palms of the monument above the white city and its bay.
  {
    sky: ['#1f5fae', '#8fcdec', '#fff3d2'],
    ground: '#2a7fa6',
    picture: (
      <>
        <path d="M0 52q18-22 50-24t50 20v14H0Z" fill="#4c8d58" />
        <path d="M49 5q-1 20-13 35h5q9-13 10-28ZM53 5q1 20 13 35h-5q-9-13-10-28ZM49.5 6h3L53 40h-4Z" fill="#eef1f0" /><path d="M53 5q1 20 13 35h-3Q53 24 53 5Z" fill="#8d9aa0" /><path d="M46 21h10l-1.5 4h-7Z" fill="#c9d2d3" /><path d="M51 2v6" stroke="#fff" /><path d="M33 40h36v2.5H33Z" fill="#d8dcd8" />
        <Houses side="#a9b0b5" colors={['#ffffff', '#f4f2ea', '#e9eef0']} all={[[4, 40, 9, 50], [15, 37, 9, 50], [26, 41, 8, 50], [70, 40, 9, 50], [81, 37, 8, 50], [90, 42, 8, 50], [0, 47, 10, 58], [11, 46, 10, 58], [22, 48, 11, 58], [34, 46, 10, 58], [45, 47, 11, 58], [57, 46, 10, 58], [68, 48, 10, 58], [79, 46, 10, 58], [90, 48, 9, 58]]} />
        <path d="M0 57h100v2.5H0Z" fill="#f3ead2" />{[3, 11, 19, 27, 35, 43, 51, 59, 67, 75, 83, 91].map((x) => <path key={x} d={`M${x} 62.5v-2q2-2 4 0v2Z`} fill="#8b7d63" />)}
        <Sea y={62} color="#2486b0" shine="#e2faff" /><path d="M66 64h16l-3 4H69Z" fill="#fff" /><path d="M74 64V54l7 9h-7Z" fill="#f1ede1" />
      </>
    ),
  },
]
