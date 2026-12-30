import { t } from '../i18n/t.ts'
import type { GameState } from '../engine/types.ts'
import { Button } from './Button.tsx'
import { Modal } from './Modal.tsx'
import { PropertyArt } from './PropertyArt.tsx'
import { TitleDeed } from './TitleDeed.tsx'

interface Props {
  game: GameState
  index: number
  onClose: () => void
}

export function DeedDialog({ game, index, onClose }: Props) {
  return (
    <Modal label={t('Title deed')} width="max-w-72" onDismiss={onClose}>
      <PropertyArt index={index} className="mb-3 h-36 w-full rounded-md ring-1 ring-bone/60" />
      <TitleDeed game={game} index={index} />
      <Button variant="primary" className="mt-4 w-full" onClick={onClose}>
        {t('Close')}
      </Button>
    </Modal>
  )
}
