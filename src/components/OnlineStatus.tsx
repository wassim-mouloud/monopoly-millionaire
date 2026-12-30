import { t } from '../i18n/t.ts'
import { useOnlineStore } from '../online/onlineStore.ts'

/** A word about anyone's connection, only when there's something wrong. */
export function OnlineStatus() {
  const { table, reconnecting } = useOnlineStore()
  const away = table?.seats.filter((seat) => !seat.online).map((seat) => seat.name) ?? []
  if (!reconnecting && away.length === 0) return null
  return (
    <p role="status" className="mt-2.5 text-sm leading-snug text-[#ffb4a3]">
      {reconnecting
        ? t('Connection lost. Reconnecting…')
        : t("{names} lost connection. After 30 seconds the computer takes their turns until they're back.", { names: away.join(', ') })}
    </p>
  )
}
