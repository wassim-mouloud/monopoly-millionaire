import { Emblem, Wordmark } from './Emblem.tsx'
import { picture } from './pictures.ts'

/** The board's middle: bold on a phone, a quiet backdrop where the console sits on top. */
export function BoardCenter() {
  const photo = picture('board-center')
  if (photo) {
    return <img src={photo} alt="" className="absolute inset-[15.7%] size-[68.6%] object-cover lg:opacity-25" />
  }
  return (
    <div className="absolute inset-[15.7%] grid place-content-center justify-items-center">
      <Emblem className="w-[34cqw] lg:w-[52cqw] lg:opacity-[0.09]" />
      <p className="mt-[2cqw] text-center font-display text-[6.5cqw] leading-[0.95] font-semibold text-gold-light lg:hidden">
        <Wordmark />
      </p>
    </div>
  )
}
