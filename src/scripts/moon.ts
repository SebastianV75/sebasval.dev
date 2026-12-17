const SYNODIC_MONTH = 29.530588853;
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);

/** Position in the lunar cycle: 0 is new moon, 0.5 is full moon. */
export function moonCycle(date: Date): number {
  const days = (date.getTime() - KNOWN_NEW_MOON) / 86_400_000;
  const turns = days / SYNODIC_MONTH;
  return turns - Math.floor(turns);
}
