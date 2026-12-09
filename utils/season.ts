/**
 * Temporadas visuales — la identidad cambia sola según la fecha.
 *
 *   Octubre        → Halloween
 *   1 dic – 6 ene  → Navidad (portal del trabajador, igual que la app Android)
 *   El resto       → diseño normal
 *
 * Nadie tiene que acordarse de revertirlo: el 1 de noviembre y el 7 de enero
 * la web vuelve sola al diseño de siempre porque se calcula por fecha.
 */
export type Season = 'normal' | 'halloween' | 'navidad'

export function getSeason(date: Date = new Date()): Season {
  const mes = date.getMonth() // 0 = enero
  if (mes === 9) return 'halloween'
  if (mes === 11 || (mes === 0 && date.getDate() <= 6)) return 'navidad'
  return 'normal'
}

export function isHalloween(date: Date = new Date()): boolean {
  return getSeason(date) === 'halloween'
}

export function isNavidad(date: Date = new Date()): boolean {
  return getSeason(date) === 'navidad'
}
