import { useEffect, useState } from 'react'
import { BoxGeometry, MeshStandardMaterial, SRGBColorSpace, TextureLoader } from 'three'
import type { Texture } from 'three'
import { useLanguage } from '../../i18n/language.ts'
import { useMemo } from 'react'

export const Gold = ({ dull = false }: { dull?: boolean }) => (
  <meshStandardMaterial color={dull ? '#8a857a' : '#d6cfc0'} metalness={0.9} roughness={dull ? 0.5 : 0.34} />
)
/** The board's frame: matte charcoal. */
export const Slate = () => <meshStandardMaterial color="#2b2a27" metalness={0.1} roughness={0.8} />
/** Glossy molded plastic. */
export const Enamel = ({ color }: { color: string }) => (
  <meshPhysicalMaterial color={color} roughness={0.32} clearcoat={1} clearcoatRoughness={0.12} side={2} />
)
export const Ivory = () => <meshPhysicalMaterial color="#f4ecd8" roughness={0.35} clearcoat={0.7} side={2} />
export const Glass = () => <meshPhysicalMaterial color="#0c1a28" roughness={0.06} metalness={0.5} clearcoat={1} />
export const Teak = () => <meshStandardMaterial color="#8a5a30" roughness={0.6} side={2} />
export const Dark = () => <meshStandardMaterial color="#19191d" roughness={0.45} metalness={0.4} />
export const Lit = () => <meshStandardMaterial color="#ffdf9a" emissive="#ffc45a" emissiveIntensity={1.3} />

/** Loads a painted texture once per key and shares it for the rest of the visit. */
const shelf = new Map<string, Promise<Texture | null>>()

/** Anything with words on it is painted once for each language. */
const WORDED = /^(board|back|front)-/

export function usePainted(name: string | null, paint: () => Promise<Texture>): Texture | null {
  const language = useLanguage((store) => store.language)
  const key = name !== null && WORDED.test(name) ? `${name}-${language}` : name
  const [found, setFound] = useState<{ key: string; texture: Texture | null } | null>(null)
  useEffect(() => {
    if (key === null) return
    let current = true
    let texture = shelf.get(key)
    if (!texture) {
      texture = paint().catch((error: unknown) => {
        console.error('Could not paint', key, error)
        return null
      })
      shelf.set(key, texture)
    }
    void texture.then((ready) => current && setFound({ key, texture: ready }))
    return () => {
      current = false
    }
    // The key says everything about what gets painted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return found !== null && found.key === key ? found.texture : null
}

export function usePhoto(url: string | undefined): Texture | null {
  return usePainted(url ?? null, async () => {
    const texture = await new TextureLoader().loadAsync(url ?? '')
    texture.colorSpace = SRGBColorSpace
    return texture
  })
}

interface SlabProps {
  size: [number, number, number]
  top: Texture | null
  bottom?: Texture | null
  edge?: string
  glow?: number
}

/** A flat box printed on its two big faces: a card, a bill or a stack of either. */
export function Slab({ size: [w, h, d], top, bottom = null, edge = '#efe6cd', glow = 0 }: SlabProps) {
  const geometry = useMemo(() => new BoxGeometry(w, h, d), [w, h, d])
  const materials = useMemo(() => {
    const side = new MeshStandardMaterial({ color: edge, roughness: 0.8 })
    const face = (map: Texture | null) =>
      new MeshStandardMaterial({
        color: map ? '#ffffff' : edge,
        map,
        roughness: 0.5,
        ...(glow > 0 && map && { emissive: '#ffffff', emissiveMap: map, emissiveIntensity: glow }),
      })
    return [side, side, face(top), face(bottom), side, side]
  }, [top, bottom, edge, glow])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => materials.forEach((material) => material.dispose()), [materials])
  return <mesh geometry={geometry} material={materials} castShadow receiveShadow />
}
