import { set } from '../store/store'
/** Otwiera formularz własnej daty i ustawia kursor w polu nazwy. */
export function addDate(day: [number, number] | null = null) {
  set({ nav: 'wydarzenia', day, editEvent: null, panel: true, view: 'page' })
  setTimeout(() => { const n = document.getElementById('nazwa-daty'); n?.closest('.pb')?.scrollTo(0, 0); n?.focus({ preventScroll: true }) }, 0)
}
