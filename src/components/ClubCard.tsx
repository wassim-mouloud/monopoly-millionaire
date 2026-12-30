import { cardText } from '../i18n/t.ts'
import type { ReactNode } from 'react'
import { getCard } from '../engine/cards.ts'
import { picture, slotFor } from './pictures.ts'

/* The football cards: an original picture for each one, topped by the badge in src/art if there is one. */

export type Side = 'BARCA' | 'MADRID'

const LOSING = new Set(['PAY', 'PAY_EACH', 'PAY_PER_BUILDING', 'GO_TO_JAIL'])

/** Good news comes from Barça and bad news from Real Madrid. */
export const sideOf = (cardId: string): Side => (LOSING.has(getCard(cardId).effect.type) ? 'MADRID' : 'BARCA')

export const SIDES: Readonly<Record<Side, { name: string; paper: string; ink: string; soft: string; line: string }>> = {
  BARCA: { name: 'Barça', paper: '#131f42', ink: '#f7efdc', soft: '#dcb765', line: '#c39a45' },
  MADRID: { name: 'Real Madrid', paper: '#fbfaf6', ink: '#262038', soft: '#65528f', line: '#b99a56' },
}

const NAVY = '#1b2d5e'
const DEEP = '#101a38'
const GARNET = '#86203f'
const GOLD = '#dcb765'
const PALE = '#f3dfa9'
const IVORY = '#f7efdc'
const VIOLET = '#65528f'
const DUSK = '#3b3059'
const LILAC = '#d5cce6'
const RED = '#b23a3a'

const Ball = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 10})`}>
    <circle r="10" fill={IVORY} />
    <path d="m0-4 3.800 2.800-1.450 4.500h-4.700L-3.800-1.200Z" fill={DEEP} />
    <path d="M0-4v-6M3.800-1.200l5.700-1.900M2.350 3.300l3.500 4.900M-2.350 3.300l-3.500 4.900M-3.800-1.200l-5.700-1.900" stroke={DEEP} strokeWidth="1" />
    <circle r="10" fill="none" stroke={DEEP} strokeOpacity=".35" strokeWidth=".8" />
  </g>
)

const Cup = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-15-34q-13-1-11 10 2 10 15 12M15-34q13-1 11 10-2 10-15 12" fill="none" stroke={GOLD} strokeWidth="4" />
    <path d="M-17-40h34q1 32-14 36v10h-6V-4q-15-4-14-36Z" fill={GOLD} />
    <path d="M-12-36h6q-1 19 4 28-10-6-10-28Z" fill={PALE} />
    <path d="M-10 6h20l4 9h-28Z" fill={GOLD} />
    <path d="M-17 15h34v7h-34Z" fill={DEEP} stroke={GOLD} strokeWidth="1.500" />
  </g>
)

const Confetti = ({ colors }: { colors: string[] }) =>
  Array.from({ length: 34 }, (_, n) => (
    <rect
      key={n} width="5" height="2.600" rx=".6" fill={colors[n % colors.length]}
      transform={`translate(${(n * 71) % 240} ${(n * 37) % 92}) rotate(${n * 47})`}
    />
  ))

const Coin = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="9" fill={GOLD} />
    <circle r="6.300" fill="none" stroke={PALE} strokeWidth="1.200" />
    <path d="M-3 3v-6l3 4 3-4v6" fill="none" stroke={DEEP} strokeWidth="1.500" />
  </g>
)

/** A plain shirt with its collar at the origin. */
const Shirt = ({ x, y, s, fill, children }: { x: number; y: number; s: number; fill: string; children?: ReactNode }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-10-2Q0 7 10-2L34 8l8 22-14 5-4-8v41h-48V27l-4 8-14-5 8-22Z" fill={fill} stroke={DEEP} strokeOpacity=".3" strokeWidth="1.200" />
    {children}
    <path d="M-10-2Q0 7 10-2" fill="none" stroke={GOLD} strokeWidth="3" />
  </g>
)

/** Each picture is 240 x 140, drawn over its side's backdrop. */
const SCENES: Record<string, ReactNode> = {
  // Treble Season
  ML01: (
    <>
      <Confetti colors={[GOLD, IVORY, GARNET]} />
      <Cup x={68} y={98} s={1.15} />
      <Cup x={172} y={98} s={1.15} />
      <Cup x={120} y={92} s={1.6} />
    </>
  ),
  // Socio Bonus
  ML02: (
    <>
      <g transform="rotate(-7 120 70)">
        <rect x="62" y="34" width="116" height="74" rx="8" fill={DEEP} opacity=".4" transform="translate(4 5)" />
        <rect x="62" y="34" width="116" height="74" rx="8" fill={IVORY} />
        <path d="M62 42q0-8 8-8h100q8 0 8 8v10H62Z" fill={GARNET} />
        <circle cx="86" cy="74" r="13" fill={NAVY} />
        <circle cx="86" cy="70" r="4.600" fill={PALE} />
        <path d="M77 82q9-11 18 0-9 7-18 0Z" fill={PALE} />
        <path d="M108 68h56M108 77h42M108 86h50" stroke={NAVY} strokeWidth="3.400" strokeLinecap="round" />
        <path d="M72 98h96" stroke={GOLD} strokeWidth="3" />
      </g>
      <Coin x={190} y={100} />
      <Coin x={206} y={88} />
      <Coin x={201} y={112} />
    </>
  ),
  // Camp Nou Box
  ML03: (
    <>
      <path d="M0 26h240v72H0Z" fill={DEEP} />
      {Array.from({ length: 78 }, (_, n) => (
        <circle key={n} cx={6 + (n % 26) * 9.200 + (Math.floor(n / 26) % 2) * 4} cy={38 + Math.floor(n / 26) * 11} r="3" fill={[GARNET, '#3a58a8', GOLD, IVORY][(n * 7) % 4]} opacity=".85" />
      ))}
      <path d="M0 74h240v30H0Z" fill="#3f7a4d" />
      <path d="M0 74h30v30H0ZM60 74h30v30H60ZM120 74h30v30h-30ZM180 74h30v30h-30Z" fill="#4a8958" />
      <path d="M120 74v30M96 104q0-14 24-14t24 14" fill="none" stroke={IVORY} strokeWidth="1.500" />
      <path d="M0 104h240v36H0Z" fill={GARNET} />
      <path d="M0 104h240" stroke={GOLD} strokeWidth="4" />
      {[52, 108, 164].map((x) => (
        <g key={x}>
          <path d={`M${x} 140v-22q0-8 8-8h20q8 0 8 8v22Z`} fill={NAVY} stroke={GOLD} strokeWidth="1.500" />
        </g>
      ))}
      <path d="M0 0h240v14q-20 16-40 0-20 16-40 0-20 16-40 0-20 16-40 0-20 16-40 0-20 16-40 0Z" fill={GARNET} />
      <path d="M0 14q20 16 40 0 20 16 40 0 20 16 40 0 20 16 40 0 20 16 40 0 20 16 40 0" fill="none" stroke={GOLD} strokeWidth="2" />
    </>
  ),
  // La Masia Gem
  ML04: (
    <>
      <path d="M70 118V72l50-32 50 32v46Z" fill={IVORY} />
      <path d="m60 76 60-39 60 39" fill="none" stroke={GARNET} strokeWidth="8" strokeLinejoin="round" />
      <path d="M108 118V92q12-14 24 0v26Z" fill={NAVY} />
      <path d="M82 84h14v14H82ZM144 84h14v14h-14Z" fill={GOLD} />
      <path d="M0 118h240v22H0Z" fill="#3f7a4d" />
      <Ball x={52} y={117} r={12} />
      <path d="m196 72 15 0 8 10-15.500 19L188 82Z" fill={IVORY} />
      <path d="M188 82h31l-15.500 19Z" fill="#b9cbe8" />
      <path d="m196 72 7.500 10 7.500-10M203.500 82v19" fill="none" stroke={NAVY} strokeWidth="1.200" />
      <path d="M204 54v9M182 64l6 6M226 64l-6 6" stroke={GOLD} strokeWidth="2.400" strokeLinecap="round" />
    </>
  ),
  // Shirt Designer
  ML05: (
    <>
      <path d="M52 14h136v116H52Z" fill={IVORY} />
      <path d="M52 34h136M52 54h136M52 74h136M52 94h136M52 114h136M72 14v116M92 14v116M112 14v116M132 14v116M152 14v116M172 14v116" stroke="#c9d3e8" strokeWidth=".8" />
      <Shirt x={120} y={34} s={1.2} fill={NAVY}>
        <path d="M-24 44 24 20v14L-24 58Z" fill={GARNET} />
        <path d="M-24 40 24 16M-24 62 24 38" stroke={GOLD} strokeWidth="2" />
      </Shirt>
      <g transform="rotate(38 196 92)">
        <path d="M191 54h10v56h-10Z" fill={GOLD} />
        <path d="M191 110h10l-5 13Z" fill={PALE} />
        <path d="m194 118 4 0-2 5Z" fill={DEEP} />
        <path d="M191 48h10v8h-10Z" fill={GARNET} />
      </g>
    </>
  ),
  // Tiki-Taka Royalties
  ML06: (
    <>
      <path d="M120 34q-34-16-78-6v88q44-10 78 6 34-16 78-6V28q-44-10-78 6Z" fill={IVORY} />
      <path d="M120 34v88" stroke={DEEP} strokeOpacity=".3" strokeWidth="2" />
      <path d="M42 116q44-10 78 6 34-16 78-6v7q-44-10-78 6-34-16-78-6Z" fill={GARNET} />
      <path d="M58 46h44M58 56h48M58 66h38M58 76h46M58 86h40M58 96h44" stroke={NAVY} strokeOpacity=".45" strokeWidth="2.600" strokeLinecap="round" />
      <path d="m136 98 16-34 18 26 14-40-32 14" fill="none" stroke={GARNET} strokeWidth="2.200" strokeDasharray="5 3.500" />
      {[[136, 98], [152, 64], [170, 90], [184, 50]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill={NAVY} />)}
      <Ball x={160} y={78} r={6} />
    </>
  ),
  // Clásico Party
  ML10: (
    <>
      <Confetti colors={[GOLD, IVORY, '#c04a6c', '#6f8fd6']} />
      <rect x="74" y="38" width="92" height="58" rx="5" fill={DEEP} stroke={GOLD} strokeWidth="2.500" />
      <path d="M80 44h80v46H80Z" fill="#3f7a4d" />
      <path d="M120 44v46" stroke={IVORY} strokeWidth="1.400" />
      <circle cx="120" cy="67" r="10" fill="none" stroke={IVORY} strokeWidth="1.400" />
      <Ball x={138} y={60} r={5} />
      <path d="M112 96h16v8h-16Z" fill={GOLD} />
      {[24, 58, 92, 126, 160, 194].map((x, n) => (
        <g key={x} fill={n % 2 ? GARNET : '#0c1530'}>
          <path d={`M${x + 2} 118 ${x - 7} 96M${x + 20} 118l9-22`} stroke={n % 2 ? GARNET : '#0c1530'} strokeWidth="6" strokeLinecap="round" />
          <circle cx={x + 11} cy="108" r="8.500" />
          <path d={`M${x - 3} 140q0-22 14-22t14 22Z`} />
        </g>
      ))}
    </>
  ),
  // Victory Parade
  ML12: (
    <>
      <path d="M0 112V70h20V52h26v26h22V60h18v52ZM240 112V64h-22V48h-24v30h-20v34Z" fill={DEEP} opacity=".6" />
      <Confetti colors={[GOLD, IVORY, '#c04a6c']} />
      <path d="M0 116h240v24H0Z" fill={DEEP} />
      <path d="M14 128h26M62 128h26M110 128h26M158 128h26M206 128h26" stroke={GOLD} strokeWidth="2.500" />
      {[68, 88, 108, 128, 148, 168].map((x, n) => (
        <g key={x}>
          <path d={`M${x - 5} 60v-14M${x + 5} 60l4-15`} stroke={n % 2 ? IVORY : GOLD} strokeWidth="3.500" strokeLinecap="round" />
          <circle cx={x} cy="51" r="5.500" fill={PALE} />
          <path d={`M${x - 7} 68q0-11 7-11t7 11Z`} fill={n % 2 ? IVORY : GOLD} />
        </g>
      ))}
      <path d="M50 64h136q8 0 9 10l3 40H50Z" fill={GARNET} />
      <path d="M50 64h136q8 0 9 7H50Z" fill={GOLD} />
      <path d="M58 82h24v16H58ZM88 82h24v16H88ZM118 82h24v16h-24ZM148 82h24v16h-24ZM178 82h17l1 16h-18Z" fill="#b9cbe8" />
      <path d="M50 105h147" stroke={GOLD} strokeWidth="2" />
      {[80, 168].map((x) => (
        <g key={x}>
          <circle cx={x} cy="115" r="11" fill="#08080a" />
          <circle cx={x} cy="115" r="5" fill={GOLD} />
        </g>
      ))}
    </>
  ),
  // Culé Lawyer
  ML13: (
    <>
      <path d="M120 26v84" stroke={GOLD} strokeWidth="6" strokeLinecap="round" />
      <path d="M62 44q58-16 116 0" fill="none" stroke={GOLD} strokeWidth="5" strokeLinecap="round" />
      <circle cx="120" cy="26" r="7" fill={PALE} />
      <path d="M92 118h56l6 10H86Z" fill={GOLD} />
      <path d="M62 44 42 84h40ZM178 44l-20 40h40Z" fill="none" stroke={PALE} strokeWidth="1.600" />
      <path d="M38 84h48q-6 18-24 18T38 84ZM154 84h48q-6 18-24 18t-24-18Z" fill={GOLD} />
      <Ball x={62} y={73} r={11} />
      <g fill="none" stroke={IVORY} strokeWidth="4.500">
        <circle cx="170" cy="74" r="8" />
        <path d="M178 74h18M190 74v7M195 74v6" />
      </g>
    </>
  ),
  // Bernabéu Season Ticket
  ML07: (
    <>
      <g transform="rotate(-9 90 70)">
        <path d="M36 42h72l-5 9 6 9-6 9 6 9-6 9 5 9H36V79a9 9 0 0 0 0-18Z" fill="#fff" stroke={VIOLET} strokeWidth="2" />
        <path d="M46 52h46v8H46Z" fill={VIOLET} />
        <path d="M46 70h40M46 78h32M46 86h38" stroke={LILAC} strokeWidth="3.200" strokeLinecap="round" />
      </g>
      <g transform="rotate(12 166 78)">
        <path d="M130 46h72v19a9 9 0 0 0 0 18v17h-72l-5-9 6-9-6-9 6-9-6-9Z" fill="#fff" stroke={VIOLET} strokeWidth="2" />
        <path d="M146 56h40v34h-40Z" fill={LILAC} />
        <path d="M152 84V68h8v16M164 84V62h8v22" stroke={VIOLET} strokeWidth="4" />
      </g>
      <g transform="rotate(-14 122 74)">
        <rect x="72" y="60" width="100" height="27" rx="4" fill="#fbfaf6" stroke={RED} strokeWidth="3.500" />
        <path d="M82 73.500h80M88 67v13M100 67v13M112 67v13M124 67v13M136 67v13M148 67v13" stroke={RED} strokeWidth="3.500" />
      </g>
    </>
  ),
  // Real Madrid Shares
  ML08: (
    <>
      <path d="M34 20v96h178" fill="none" stroke={DUSK} strokeWidth="3" />
      <path d="M34 44h178M34 68h178M34 92h178" stroke={LILAC} strokeWidth="1.400" />
      {[[48, 40], [74, 34], [100, 52], [126, 66], [152, 84], [178, 101]].map(([x = 0, y = 0]) => (
        <path key={x} d={`M${x} ${y}h15v${114 - y}H${x}Z`} fill={VIOLET} opacity=".38" />
      ))}
      <path d="m42 42 38-14 24 22 26 8 22 26 46 26" fill="none" stroke={RED} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="m206 116-20-2 11-18Z" fill={RED} />
      <g transform="rotate(22 176 44)">
        <circle cx="176" cy="44" r="19" fill={GOLD} />
        <circle cx="176" cy="44" r="14" fill="none" stroke="#fff" strokeWidth="1.600" />
        <path d="m170 24 8 13-7 8 9 7-4 13" fill="none" stroke={DUSK} strokeWidth="3" />
      </g>
    </>
  ),
  // Boxes of White Shirts
  ML09: (
    <>
      <path d="M0 118h240v22H0Z" fill={LILAC} />
      {[[24, 78], [152, 78], [166, 38]].map(([x = 0, y = 0]) => (
        <g key={x}>
          <path d={`M${x} ${y}h62v40H${x}Z`} fill="#c79b63" />
          <path d={`M${x} ${y}h62v9H${x}Z`} fill="#dcb47e" />
          <path d={`M${x + 26} ${y}h10v17h-10Z`} fill="#f1dcb4" />
        </g>
      ))}
      <path d="M78 76h84l-8 50H86Z" fill="#c79b63" />
      <path d="m78 76-18-12 12-6 24 18ZM162 76l18-12-12-6-24 18Z" fill="#dcb47e" />
      <Shirt x={104} y={28} s={0.72} fill="#fff" />
      <Shirt x={136} y={24} s={0.72} fill="#fff" />
      <path d="M78 76h84l-8 50H86Z" fill="#c79b63" />
      <path d="M100 90h40v20h-40Z" fill="#fff" />
      <path d="M106 97h28M106 103h18" stroke={RED} strokeWidth="2.600" />
      <path d="M36 66q6-10 0-18M48 66q6-10 0-18M60 66q6-10 0-18" fill="none" stroke={VIOLET} strokeOpacity=".5" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  // Lost Clásico Bet
  ML11: (
    <>
      <g transform="rotate(-6 100 70)">
        <path d="M58 14h76v106l-8-6-8 6-7-6-8 6-8-6-7 6-8-6-8 6-7-6-7 6Z" fill="#fff" stroke={VIOLET} strokeWidth="2" />
        <path d="M68 26h56v11H68Z" fill={VIOLET} />
        <path d="M68 50h34M68 62h40M68 74h30" stroke={LILAC} strokeWidth="3.500" strokeLinecap="round" />
        <path d="m112 46 9 9m0-9-9 9M112 60l9 9m0-9-9 9M112 74l9 9m0-9-9 9" stroke={RED} strokeWidth="3" strokeLinecap="round" />
        <path d="M68 96h56" stroke={DUSK} strokeWidth="3" />
      </g>
      <path d="M152 74h52q6 0 6 6v34q0 6-6 6h-52q-6 0-6-6V80q0-6 6-6Z" fill="#8a5a3a" />
      <path d="M146 86h64v-6q0-6-6-6h-52q-6 0-6 6Z" fill="#a8744e" />
      <path d="M190 92h20v14h-20q-6-7 0-14Z" fill="#6d4329" />
      <circle cx="196" cy="99" r="2.600" fill={GOLD} />
      <path d="m170 66-9-14M180 62V46M190 66l9-14" stroke={VIOLET} strokeWidth="2.600" strokeLinecap="round" />
    </>
  ),
  // Wrong Stand
  ML14: (
    <>
      {Array.from({ length: 27 }, (_, n) => {
        const [col, row] = [n % 9, Math.floor(n / 9)]
        const [x, y] = [10 + col * 26 + (row % 2) * 6, 34 + row * 36]
        const lost = n === 13
        return (
          <g key={n}>
            <path d={`M${x - 11} ${y + 32}q0-22 11-22t11 22Z`} fill={lost ? '#fff' : n % 2 ? GARNET : NAVY} stroke={lost ? VIOLET : 'none'} strokeWidth="2" />
            <circle cx={x} cy={y} r="8.500" fill={['#d9a67c', '#8a5a3a', '#f0c9a4', '#b57a50'][(n * 5) % 4]} />
            {lost
              ? <path d={`M${x - 3.500} ${y - 1}v.1M${x + 3.500} ${y - 1}v.1M${x - 2} ${y + 4}h4`} stroke={DUSK} strokeWidth="2" strokeLinecap="round" />
              : <path d={`M${x - 5.500} ${y - 3}l4 1.500M${x + 5.500} ${y - 3}l-4 1.500`} stroke={DEEP} strokeWidth="1.600" strokeLinecap="round" />}
          </g>
        )
      })}
      <path d="M22 0v140M62 0v140M102 0v140M142 0v140M182 0v140M222 0v140" stroke={DUSK} strokeOpacity=".88" strokeWidth="5" />
      <path d="M0 8h240M0 134h240" stroke={DUSK} strokeWidth="6" />
    </>
  ),
}

export function ClubArt({ cardId, className = '' }: { cardId: string; className?: string }) {
  const side = sideOf(cardId)
  return (
    <svg viewBox="0 0 240 140" className={className} aria-hidden>
      {side === 'BARCA' ? (
        <>
          <path d="M0 0h240v140H0Z" fill={NAVY} />
          {/* Broad garnet beams fanning up from the bottom edge. */}
          {[-3, -2, -1, 0, 1, 2, 3].map((n) => (
            <path key={n} d={`M120 170 ${120 + n * 74 - 17} -10h34Z`} fill={GARNET} opacity=".8" />
          ))}
        </>
      ) : (
        <>
          <path d="M0 0h240v140H0Z" fill="#efebf6" />
          {/* A steady drizzle. */}
          {Array.from({ length: 40 }, (_, n) => (
            <path key={n} d={`m${(n * 53) % 244} ${(n * 31) % 136}-4 11`} stroke={LILAC} strokeWidth="1.600" strokeLinecap="round" />
          ))}
        </>
      )}
      {SCENES[cardId]}
    </svg>
  )
}

/** Keeps the three amounts together when the text wraps. */
export const oneLine = (text: string) => text.replaceAll(' / ', '\u00a0/\u00a0')

/** The printed face: club name, picture, title and what happens. */
export function ClubFront({ cardId, className }: { cardId: string; className: string }) {
  const { title, text } = cardText(getCard(cardId))
  const side = sideOf(cardId)
  const { name, paper, ink, soft, line } = SIDES[side]
  const badge = picture(slotFor.badge(side))
  return (
    <div
      className={`${className} relative overflow-hidden p-0! shadow-[0_1px_0_#e0d3b0,0_2px_0_#cdbd94,0_3px_0_#a8966c,0_7px_12px_rgb(0_0_0/0.55)]`}
      style={{ background: paper, color: ink }}
    >
      <span aria-hidden className="pointer-events-none absolute inset-1.5 rounded border" style={{ borderColor: line }} />
      <p className={`flex items-center justify-center gap-2 font-semibold ${badge ? 'mt-2.5 text-sm' : 'mt-3 text-xs'}`} style={{ color: soft }}>
        {badge && <img src={badge} alt="" className="h-9 w-auto" />}
        {name}
      </p>
      <ClubArt cardId={cardId} className="mt-1.5 block w-[calc(100%-13px)]" />
      <span aria-hidden className="h-[3px] w-[calc(100%-13px)]" style={{ background: line }} />
      <h3 className="mt-2 px-3 font-display text-[17px] leading-tight font-semibold">{title}</h3>
      <p className="mt-1 px-3.5 pb-4 text-[13px] leading-snug">{oneLine(text)}</p>
    </div>
  )
}
