import { describe, it, expect } from 'vitest'
import { decrireLien, type DestinationLien } from '../src/editors/destinations'

const SITE: DestinationLien[] = [
  { href: '/', label: 'Accueil', genre: 'page' },
  { href: '/contact', label: 'Contact', genre: 'page' },
  { href: '/prestations', label: 'Prestations', genre: 'module' },
  { href: '/fiscalite', label: 'Fiscalité', genre: 'page' },
]

describe('decrireLien', () => {
  it('ne dit rien d’un champ vide', () => {
    expect(decrireLien('', SITE)).toBeNull()
    expect(decrireLien('   ', SITE)).toBeNull()
  })

  it('reconnaît une page du site, sans tenir compte de la casse ni de la barre finale', () => {
    expect(decrireLien('/contact', SITE)).toEqual({ genre: 'page', texte: 'Page Contact' })
    expect(decrireLien('/Contact/', SITE)?.texte).toBe('Page Contact')
    expect(decrireLien('/', SITE)?.texte).toBe('Page Accueil')
  })

  it('dit l’ancre d’une page', () => {
    expect(decrireLien('/fiscalite#tarifs', SITE)?.texte).toBe('Page Fiscalité, ancre « tarifs »')
    expect(decrireLien('#tarifs', SITE)).toEqual({ genre: 'ancre', texte: 'Ancre « tarifs » sur cette page' })
  })

  it('reconnaît un module et une fiche sous lui', () => {
    expect(decrireLien('/prestations', SITE)?.genre).toBe('module')
    expect(decrireLien('/prestations/comptabilite', SITE)).toEqual({ genre: 'fiche', texte: 'Fiche du module Prestations' })
  })

  it('reconnaît les adresses externes, les téléphones, les courriels et les fichiers', () => {
    expect(decrireLien('https://www.exemple.ch/page', SITE)).toEqual({ genre: 'externe', texte: 'Adresse externe (www.exemple.ch)' })
    expect(decrireLien('tel:+41 27 322 62 72', SITE)?.texte).toBe('Appel au +41 27 322 62 72')
    expect(decrireLien('mailto:bonjour@exemple.ch?subject=Devis', SITE)?.texte).toBe('Courriel à bonjour@exemple.ch')
    expect(decrireLien('/fichiers/tarifs-2027.pdf', SITE)?.genre).toBe('fichier')
  })

  it('reconnaît un alias sans le proposer', () => {
    const avecAlias: DestinationLien[] = [...SITE, { href: '/studio/contact', label: 'Contact', genre: 'page', alias: true }]
    expect(decrireLien('/studio/contact', avecAlias)?.texte).toBe('Page Contact')
  })

  it('signale une page introuvable et une adresse incomplète, sans les refuser', () => {
    const introuvable = decrireLien('/conctact', SITE)
    expect(introuvable?.genre).toBe('introuvable')
    expect(introuvable?.douteux).toBe(true)
    expect(decrireLien('contact', SITE)).toMatchObject({ genre: 'incomplet', douteux: true })
  })
})
