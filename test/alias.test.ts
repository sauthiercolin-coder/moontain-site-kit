import { describe, it, expect } from 'vitest'
import { cleEffective } from '../src/editors/alias'

describe('cleEffective', () => {
  it('prend la clé du champ quand elle est posée', () => {
    expect(cleEffective({ cta: 'Contact', button: 'Ancien' }, 'cta', 'button')).toBe('cta')
  })
  it('prend l’alias quand seule lui porte la valeur', () => {
    // La bannière de la fiduciaire : « Prendre rendez-vous » sous `button`.
    expect(cleEffective({ button: 'Prendre rendez-vous', ctaHref: '/contact' }, 'cta', 'button')).toBe('button')
    expect(cleEffective({ button: 'Prendre rendez-vous', ctaHref: '/contact' }, 'ctaHref', 'buttonHref')).toBe('ctaHref')
  })
  it('garde la clé du champ pour un contenu neuf ou sans alias', () => {
    expect(cleEffective({}, 'cta', 'button')).toBe('cta')
    expect(cleEffective(undefined, 'cta', 'button')).toBe('cta')
    expect(cleEffective({ button: 'x' }, 'cta')).toBe('cta')
  })
  it('laisse vidé là où il était un bouton vidé exprès', () => {
    expect(cleEffective({ button: '' }, 'cta', 'button')).toBe('button')
    expect(cleEffective({ cta: '', button: 'Ancien' }, 'cta', 'button')).toBe('cta')
  })
})
