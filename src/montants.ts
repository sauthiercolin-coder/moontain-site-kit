// Les montants, au format de tous les sites et du CMS : « CHF 240.- »,
// « CHF 12.50 », « CHF 2 400.- ». La même fonction que montants.ts de
// moontain-sites et lib/montants.ts du CMS.
//
// Écrite à la main, sans Intl : Node et les navigateurs ne groupent pas les
// milliers avec le même caractère, et l'écart cassait l'hydratation. Les
// espaces sont insécables : un montant ne se coupe jamais en bout de ligne.

const INSECABLE = '\u00a0'

/** « 24.- », « 12.50 », « 2 400.- » : le nombre seul, sans « CHF ». */
export function montant(n: number): string {
  const centimes = Math.round(Number(n) * 100)
  if (!Number.isFinite(centimes)) return '0.-'
  const abs = Math.abs(centimes)
  const entier = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, INSECABLE)
  const reste = abs % 100
  return `${centimes < 0 ? '-' : ''}${entier}.${reste ? String(reste).padStart(2, '0') : '-'}`
}

/** « CHF 240.- » */
export const prixCHF = (n: number): string => `CHF${INSECABLE}${montant(n)}`
