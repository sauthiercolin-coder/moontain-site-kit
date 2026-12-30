import { describe, expect, it } from 'vitest'
import { montant, prixCHF } from '../src/montants'

describe('montants', () => {
  it('écrit les francs ronds avec « .- », les centimes en chiffres', () => {
    expect(prixCHF(240)).toBe('CHF\u00a0240.-')
    expect(prixCHF(12.5)).toBe('CHF\u00a012.50')
    expect(montant(24)).toBe('24.-')
  })
  it('groupe les milliers avec une espace insécable', () => {
    expect(prixCHF(2400)).toBe('CHF\u00a02\u00a0400.-')
    expect(prixCHF(1200000)).toBe('CHF\u00a01\u00a0200\u00a0000.-')
  })
  it('garde le signe et refuse ce qui n’est pas un nombre', () => {
    expect(montant(-12)).toBe('-12.-')
    expect(montant(Number.NaN)).toBe('0.-')
  })
})
