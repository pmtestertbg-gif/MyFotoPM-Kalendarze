import type { CalEvent } from '../types'
import { isLeap } from './calendar'
/** Wydarzenia przypadające danego dnia. Coroczne z 29 lutego w roku nieprzestępnym trafiają na 28 lutego. */
export function eventsOn(ev: CalEvent[], y: number, m: number, d: number): CalEvent[] {
  return ev.filter(e => {
    if (!e.yearly && e.year !== y) return false
    const day = e.month === 1 && e.day === 29 && !isLeap(y) ? (e.yearly ? 28 : -1) : e.day
    return e.month === m && day === d
  })
}
/** „Urodziny Ani (30)” – gdy podano rok początkowy. */
export const eventLabel = (e: CalEvent, y: number) => e.since && y > e.since ? `${e.name} (${y - e.since})` : e.name
