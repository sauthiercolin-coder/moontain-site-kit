// Les destinations d'un lien : ce que l'éditeur propose quand on règle le lien
// d'un bouton, et ce qu'il dit d'une adresse saisie.
//
// Un lien de bouton se tapait à la main — « /contact », « #tarifs »,
// « https://… » — sans que rien ne dise où il menait, ni qu'une page avait
// changé d'adresse. L'app hôte fournit la liste des pages et des modules du
// site ; le kit ne sait pas les lire, et n'a pas à le savoir. Sans liste, le
// champ reste un champ texte, comme avant.

export interface DestinationLien {
  /** L'adresse telle qu'on l'écrit dans un lien : « / », « /contact ». */
  href: string
  /** Ce que la personne reconnaît : le titre de la page, le nom du module. */
  label: string
  genre?: 'page' | 'module'
  /** Une autre écriture d'une adresse déjà proposée — la même page préfixée
   *  de son univers, par exemple. Reconnue quand on la tape, pas proposée dans
   *  la liste, où elle ferait doublon. */
  alias?: boolean
}

export type GenreLien =
  | 'page' | 'module' | 'fiche' | 'ancre' | 'externe' | 'telephone' | 'courriel' | 'fichier'
  | 'introuvable' | 'incomplet'

export interface DescriptionLien {
  genre: GenreLien
  texte: string
  /** Un lien qui mène probablement nulle part : à signaler, sans bloquer. */
  douteux?: boolean
}

/** « /Contact/ » → « /contact » ; « / » reste « / ». */
function normaliser(chemin: string): string {
  const sans = chemin.replace(/\/+$/, '')
  return (sans || '/').toLowerCase()
}

/** Ce que l'éditeur dit d'une adresse de lien, au vu des destinations du
 *  site. Nul pour un champ vide. */
export function decrireLien(href: string, destinations: DestinationLien[]): DescriptionLien | null {
  const h = (href ?? '').trim()
  if (!h) return null

  if (h.startsWith('#')) return { genre: 'ancre', texte: `Ancre « ${h.slice(1)} » sur cette page` }
  if (/^tel:/i.test(h)) return { genre: 'telephone', texte: `Appel au ${h.slice(4).trim()}` }
  if (/^mailto:/i.test(h)) return { genre: 'courriel', texte: `Courriel à ${h.slice(7).split('?')[0].trim()}` }
  if (/^(https?:)?\/\//i.test(h)) {
    const hote = h.replace(/^(https?:)?\/\//i, '').split(/[/?#]/)[0]
    return { genre: 'externe', texte: `Adresse externe${hote ? ` (${hote})` : ''}` }
  }
  if (!h.startsWith('/')) {
    return { genre: 'incomplet', douteux: true, texte: 'Adresse incomplète : une page du site commence par « / », une adresse externe par « https:// ».' }
  }

  const [avantAncre, ancre] = h.split('#')
  const chemin = normaliser(avantAncre.split('?')[0])
  const suffixe = ancre ? `, ancre « ${ancre} »` : ''

  if (/\.[a-z0-9]{2,5}$/i.test(chemin)) return { genre: 'fichier', texte: `Fichier ${chemin.split('/').pop()}` }

  const exacte = destinations.find(d => normaliser(d.href) === chemin)
  if (exacte) {
    return exacte.genre === 'module'
      ? { genre: 'module', texte: `Module ${exacte.label}${suffixe}` }
      : { genre: 'page', texte: `Page ${exacte.label}${suffixe}` }
  }
  // Une fiche sous un module : « /prestations/comptabilite » quand
  // « /prestations » est le module des prestations.
  const parent = destinations
    .filter(d => d.genre === 'module' && normaliser(d.href) !== '/' && chemin.startsWith(`${normaliser(d.href)}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]
  if (parent) return { genre: 'fiche', texte: `Fiche du module ${parent.label}${suffixe}` }

  return {
    genre: 'introuvable', douteux: true,
    texte: `Aucune page du site à l’adresse « ${chemin} » : vérifiez-la.`,
  }
}
