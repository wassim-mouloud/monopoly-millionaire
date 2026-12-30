import { t } from '../i18n/t.ts'
import { FastForward, LayoutGrid, Video, Volume2, VolumeX } from 'lucide-react'
import { useState } from 'react'
import { BRAND } from '../brand.ts'
import { useLanguage } from '../i18n/language.ts'
import { useOnlineStore } from '../online/onlineStore.ts'
import { Button } from './Button.tsx'
import { OnlineStatus } from './OnlineStatus.tsx'
import { useViewStore } from './scene/viewStore.ts'

interface Props {
  fast: boolean
  muted: boolean
  onToggleSpeed: () => void
  onToggleMuted: () => void
  onQuit: () => void
}

/** The table's switches, kept to one row. */
export function RailHeader({ fast, muted, onToggleSpeed, onToggleMuted, onQuit }: Props) {
  const [leaving, setLeaving] = useState(false)
  const online = useOnlineStore((state) => state.table !== null)
  const { flat, camera, setCamera } = useViewStore()
  const { language, setLanguage } = useLanguage()
  const french = language === 'fr'
  const following = camera === 'CHASE'
  return (
    <header>
      <h1 className="sr-only">
        {BRAND.first} {BRAND.second}
      </h1>
      {leaving ? (
        <div className="flex flex-wrap gap-2 [&>button]:grow">
          <Button variant="danger" onClick={onQuit}>
            {online ? t('Leave for good') : t('End this game')}
          </Button>
          <Button onClick={() => setLeaving(false)}>{t('Keep playing')}</Button>
        </div>
      ) : (
        <div className="flex items-stretch gap-1 [&>button]:grid [&>button]:grow [&>button]:place-items-center [&>button]:px-1.5">
          <Button aria-label={t('Mute sound')} aria-pressed={muted} title={muted ? t('Sound is off') : t('Sound is on')} onClick={onToggleMuted}>
            {muted ? <VolumeX className="size-5" aria-hidden /> : <Volume2 className="size-5" aria-hidden />}
          </Button>
          <Button aria-label={t('Fast play')} title={t('Fast play')} aria-pressed={fast} variant={fast ? 'primary' : 'secondary'} onClick={onToggleSpeed}>
            <FastForward className="size-5" aria-hidden />
          </Button>
          {!flat && (
            <Button
              aria-label={following ? t('Show the whole board') : t('Follow the mover')}
              title={following ? t('Show the whole board') : t('Follow the mover')}
              variant={following ? 'primary' : 'secondary'}
              onClick={() => setCamera(following ? 'BOARD' : 'CHASE')}
            >
              {following ? <LayoutGrid className="size-5" aria-hidden /> : <Video className="size-5" aria-hidden />}
            </Button>
          )}
          <Button
            className="text-xs! font-semibold"
            aria-label={french ? 'Switch to English' : 'Passer en français'}
            title={french ? 'English' : 'Français'}
            onClick={() => setLanguage(french ? 'en' : 'fr')}
          >
            {french ? 'EN' : 'FR'}
          </Button>
          <Button className="whitespace-nowrap" onClick={() => setLeaving(true)}>
            {online ? t('Leave') : t('New game')}
          </Button>
        </div>
      )}
      <OnlineStatus />
    </header>
  )
}
