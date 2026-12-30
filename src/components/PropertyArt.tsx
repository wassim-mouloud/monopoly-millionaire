import { PROPERTY_INDEXES, propertyAt } from '../engine/board.ts'
import { picture, slotFor } from './pictures.ts'
import { SCENES } from './scenes.tsx'

/** Your own photo when there is one in src/art, otherwise the property's own drawn picture. */
export function PropertyArt({ index, className = '' }: { index: number; className?: string }) {
  const photo = picture(slotFor.property(propertyAt(index).name))
  if (photo) return <img src={photo} alt="" className={`object-cover ${className}`} />

  const scene = SCENES[PROPERTY_INDEXES.indexOf(index)]
  if (!scene) return null
  const id = `scene-${index}`
  return (
    <svg viewBox="0 0 100 70" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          {scene.sky.map((color, n) => (
            <stop key={n} offset={n * 0.42} stopColor={color} />
          ))}
        </linearGradient>
        <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="1" y2="1">
          <stop offset=".3" stopColor="#fff" stopOpacity=".12" />
          <stop offset="1" stopColor="#000" stopOpacity=".28" />
        </linearGradient>
      </defs>
      <path d="M0 0h100v70H0Z" fill={`url(#${id}-sky)`} />
      <path d="M0 58h100v12H0Z" fill={scene.ground} />
      {scene.picture}
      {/* One light over everything ties the shapes together. */}
      <path d="M0 0h100v70H0Z" fill={`url(#${id}-shade)`} />
    </svg>
  )
}
