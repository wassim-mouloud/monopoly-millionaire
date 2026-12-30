import { t } from '../i18n/t.ts'

interface Props {
  on: boolean
  onChange: (on: boolean) => void
}

export function JailRentSwitch({ on, onChange }: Props) {
  return (
    <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 short:mt-2">
      <span className="leading-tight font-medium">{t('Collect rent while in Kharrouba')}</span>
      <span className="flex shrink-0 items-center gap-2">
        <span aria-hidden className={on ? 'text-ivory' : 'text-mist'}>
          {on ? t('Yes') : t('No')}
        </span>
        <input type="checkbox" role="switch" checked={on} onChange={(event) => onChange(event.target.checked)} className="peer sr-only" />
        <span
          aria-hidden
          className="relative h-6 w-11 rounded-full bg-onyx-deep ring-1 ring-bone/60 transition-colors peer-checked:bg-ivory peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ivory after:absolute after:top-1 after:left-1 after:size-4 after:rounded-full after:bg-mist after:transition-transform peer-checked:after:translate-x-5 peer-checked:after:bg-ink"
        />
      </span>
    </label>
  )
}
