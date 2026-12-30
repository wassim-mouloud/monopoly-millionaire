/** The four families of playing pieces a player can choose from. */
export const FLEETS = ['CARS', 'MOTOS', 'BOATS', 'PLANES'] as const
export type Fleet = (typeof FLEETS)[number]

/** The family for the next computer player: one nobody has picked yet, if there is one. */
export const freshFleet = (taken: readonly Fleet[]): Fleet =>
  FLEETS.find((fleet) => !taken.includes(fleet)) ?? FLEETS[taken.length % FLEETS.length] ?? 'CARS'
