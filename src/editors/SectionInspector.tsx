'use client'

import { createContext, useContext, useRef, useState } from 'react'
import { CALCULS, LIBELLES_CALCULS, SECTION_TYPES } from '../section-types'
import { NOMBRE_AGENDA } from '../evenements'
import { ICONES_LIBRE, ICONES_LIEN } from '../types'
import type { SectionType } from '../types'
import type { ImagePickerComponent } from './types'
import { decrireLien, type DestinationLien } from './destinations'
import { cleEffective } from './alias'

// Inspecteur de sections structuré (blocs pliables, libellés clairs, aide
// contextuelle). Partagé par le CMS Moontain et l'espace client — même
// expérience d'édition des deux côtés. Purement présentationnel : reçoit
// type/content/onChange/ImagePicker. Les styles (classes `.insp*`) sont
// fournis par l'app hôte (voir globals.css / site-editor.css).

type Obj = Record<string, any>
type Kind = 'text' | 'textarea' | 'image' | 'date' | 'boolean' | 'imagelist' | 'nombre' | 'lien' | 'choix'

/** Les pages et modules du site, fournis par l'app hôte (voir SectionInspector).
 *  Un contexte plutôt qu'une propriété : les champs de lien sont posés à quatre
 *  profondeurs (bannière, éléments d'une liste, bloc libre, page de liens), et
 *  faire descendre la liste par chacune aurait touché tous les inspecteurs. */
const DestinationsCtx = createContext<DestinationLien[] | undefined>(undefined)

/** Le lien d'un bouton. On tape une adresse comme avant — « /contact »,
 *  « #tarifs », « https://… », « tel: » — ou on choisit une page du site dans
 *  la liste ; dessous, une ligne dit où mène l'adresse, et prévient quand elle
 *  ne mène à aucune page. Sans destinations fournies, c'est un champ texte. */
function ChampLien({ value, placeholder, onChange }: { value: any; placeholder?: string; onChange: (v: any) => void }) {
  const destinations = useContext(DestinationsCtx)
  const texte = typeof value === 'string' ? value : ''
  const champ = <input type="text" value={texte} placeholder={placeholder ?? '/contact, #tarifs ou https://…'} onChange={e => onChange(e.target.value)} style={destinations ? { flex: 1, minWidth: 0 } : undefined} />
  if (!destinations) return champ
  const pages = destinations.filter(d => d.genre !== 'module' && !d.alias)
  const modules = destinations.filter(d => d.genre === 'module' && !d.alias)
  const desc = decrireLien(texte, destinations)
  return (
    <div className="insp-lien">
      <div style={{ display: 'flex', gap: 6, alignItems: 'stretch' }}>
        {champ}
        {destinations.length > 0 && (
          // Toujours sur « Pages… » : la liste pose une adresse dans le champ,
          // elle ne garde pas d'état à elle — le champ reste la seule vérité.
          <select value="" aria-label="Choisir une page du site" title="Choisir une page du site"
            onChange={e => { if (e.target.value) onChange(e.target.value) }}
            style={{ flex: '0 0 auto', width: 'auto', maxWidth: '45%' }}>
            <option value="">Pages…</option>
            <optgroup label="Pages">
              {pages.map(d => <option key={d.href} value={d.href}>{d.label}</option>)}
            </optgroup>
            {modules.length > 0 && (
              <optgroup label="Modules">
                {modules.map(d => <option key={d.href} value={d.href}>{d.label}</option>)}
              </optgroup>
            )}
          </select>
        )}
      </div>
      {desc && (
        <p className="insp-help insp-lien-dest" data-douteux={desc.douteux || undefined}
          style={{ margin: '5px 0 0', ...(desc.douteux ? { color: 'var(--insp-attention, #c98a2e)' } : {}) }}>
          {desc.texte}
        </p>
      )}
    </div>
  )
}
interface FieldSpec {
  key: string; label: string; help?: string; kind: Kind; placeholder?: string
  /**
   * Cases à cocher uniquement : état affiché tant que le contenu ne dit rien.
   * Sert aux options « affiché par défaut » — sans lui, une section créée avant
   * l'ajout de l'option apparaîtrait décochée alors que le site l'affiche.
   */
  defaultOn?: boolean
  /** Champs nombre uniquement : bornes, appliquées dès la saisie. Le schéma
   *  refuse un nombre hors bornes ; mieux vaut ne jamais en écrire un que
   *  refuser l'enregistrement du bloc entier. */
  min?: number
  max?: number
  /** Champs « choix » uniquement : les cases proposées. La valeur est la
   *  liste des cases cochées ; toutes décochées, la clé disparaît et le rendu
   *  reprend sa valeur par défaut (toutes). */
  options?: { value: string; label: string }[]
  /** L'autre nom sous lequel la valeur peut être enregistrée (`button` pour
   *  `cta`). L'inspecteur lit et écrit là où elle vit — voir alias.ts. */
  alias?: string
}
interface GroupSpec { title: string; fields: FieldSpec[] }

export const SECTION_HELP: Partial<Record<SectionType, string>> = {
  hero: 'La grande bannière en haut de la page.',
  libre: 'Des éléments à composer vous-même : titre, texte, image, bouton.',
  liens: 'Une page de liens : logo, nom, et une pile de boutons vers vos autres adresses.',
  liste: 'Affiche une liste de données du site — biens, véhicules, références.',
  featured: 'Une réalisation mise en avant.',
  cta: "Un bloc d'appel à l'action en bas de page.",
  contact: "L'invitation à vous contacter.",
  video: 'Une vidéo intégrée à la page.',
  map: 'La localisation.',
  story: 'Un bloc image + texte pour raconter une histoire.',
  values: 'Les valeurs, une par élément.',
  features: 'Les raisons de vous choisir.',
  process: 'Les étapes du travail.',
  services: 'Les prestations.',
  testimonials: 'Les avis clients.',
  projects: 'Les réalisations.',
  beforeAfter: 'Des comparaisons avant / après.',
  posts: 'Les articles du blog.',
  stats: 'Les chiffres clés.',
  faq: 'Les questions fréquentes.',
  team: "Les membres de l'équipe.",
  logos: 'Les logos partenaires.',
  pricing: 'Les offres et tarifs.',
  gallery: "Une galerie d'images.",
  moduleBooking: 'Le formulaire de réservation, intégré dans la page.',
  moduleTickets: 'La billetterie (achat de billets), intégrée dans la page.',
  moduleGiftcard: "L'achat de bon cadeau, intégré dans la page.",
  moduleMembership: "L'adhésion (abonnement), intégrée dans la page.",
  moduleReviews: 'Le mur d\'avis en direct (avis approuvés), intégré dans la page.',
  form: 'Un formulaire (choisi parmi ceux du CMS) intégré dans la page.',
  moduleArdoise: "L'ardoise du jour du restaurant, programmée dans l'écran Carte.",
  moduleEmporter: 'La commande à emporter : plats de la carte, créneau de retrait, paiement.',
  moduleGroupe: 'La demande de repas de groupe ou de privatisation, en quelques étapes.',
  moduleHoraires: 'Les horaires d’ouverture, avec l’état en direct : ouvert, fermé, ferme bientôt.',
  moduleAgenda: 'Les prochains événements de l’agenda, saisis dans l’outil Événements.',
  moduleFidelite: 'La carte de fidélité du commerce : le client la demande, la reçoit par courriel, et la montre au comptoir.',
  moduleEmploi: 'Les postes ouverts. Chaque offre a sa page, et on postule avec son CV.',
  moduleRappel: 'Le visiteur laisse son numéro et choisit quand être rappelé, parmi vos heures d’ouverture.',
  moduleTelechargement: 'Vos documents, offerts contre une adresse. Le lien part par courriel : l’adresse doit exister.',
  moduleEcheance: 'Le visiteur choisit son échéance — un contrôle, un service, un forfait — et vous le lui rappelez le jour venu. Les types de rappel se règlent dans « Échéances ».',
  moduleDepot: 'Vos clients déposent leurs pièces ici plutôt que par courriel. Les fichiers ne sont lisibles que depuis votre écran. L’adresse d’avis et les objets proposés se règlent dans « Dépôts ».',
  modulePhoto: 'Le visiteur photographie ce qu’il veut faire réparer ou rénover, et vous le rappelez. La demande arrive dans « Demandes », avec les photos.',
  moduleEnvies: 'Votre client compose sa liste — mariage, naissance, anniversaire — et la partage. Ses proches achètent chez vous, et voient ce qui est déjà pris.',
  moduleFil: 'Une grille de visuels qui mène à votre profil Instagram. Vous la posez vous-même : elle ne dépend d’aucun jeton qui expire.',
  moduleBiens: 'Vos derniers biens à vendre ou à louer, avec un lien vers la recherche complète.',
  moduleCalcul: 'Un calcul que le visiteur fait lui-même, chiffres en main : rien n’est envoyé, rien n’est à tenir à jour.',
}

// En-tête commun aux blocs « module » (titre + texte d'intro au-dessus du widget).
const MODULE_HEADER_SPEC: GroupSpec[] = [
  { title: 'En-tête du bloc', fields: [
    { key: 'title', label: 'Titre', help: 'Affiché au-dessus du module.', kind: 'text' },
    { key: 'intro', label: "Texte d'introduction", help: 'Optionnel.', kind: 'textarea' },
  ] },
]

const SINGLETON_SPECS: Partial<Record<SectionType, GroupSpec[]>> = {
  hero: [
    { title: 'Textes', fields: [
      { key: 'kicker', label: 'Petit texte au-dessus du titre', help: 'Optionnel — une mini-accroche.', kind: 'text' },
      { key: 'headline', label: 'Titre principal', help: 'La première chose que lisent les visiteurs.', kind: 'text' },
      { key: 'subtext', label: 'Sous-titre', kind: 'textarea' },
    ] },
    { title: 'Boutons', fields: [
      { key: 'cta', alias: 'button', label: 'Bouton principal', kind: 'text' },
      { key: 'ctaHref', alias: 'buttonHref', label: 'Lien du bouton principal', help: 'Une page du site (ex. /contact) ou une adresse complète. Sans lien, certains gabarits n’affichent pas le bouton.', kind: 'lien' },
      { key: 'cta2', alias: 'button2', label: 'Bouton secondaire', kind: 'text' },
      { key: 'cta2Href', alias: 'button2Href', label: 'Lien du bouton secondaire', kind: 'lien' },
    ] },
    { title: 'Image de fond', fields: [
      { key: 'image', label: 'Image principale', help: 'Format paysage recommandé.', kind: 'image' },
      { key: 'images', label: 'Autres images', help: 'Images supplémentaires (diaporama selon le modèle).', kind: 'imagelist' },
    ] },
    { title: 'Bas de bannière', fields: [
      { key: 'footerLeft', label: 'Mot-clé 1', help: 'Trois courtes mentions en pied de bannière, sur le gabarit Intrio (ex. « Depuis 1981 »). Vides : rien.', kind: 'text' },
      { key: 'subline', label: 'Mot-clé 2', kind: 'text' },
      { key: 'footerRight', label: 'Mot-clé 3', kind: 'text' },
    ] },
    { title: 'Horaires', fields: [
      { key: 'showHours', label: 'Afficher l’état d’ouverture', help: '« Ouvert · jusqu’à 17h », tiré des horaires de l’entreprise. Dans le bas de la bannière, sur le gabarit Intrio.', kind: 'boolean' },
    ] },
  ],
  featured: [
    { title: 'Réalisation', fields: [
      { key: 'name', label: 'Nom du projet', kind: 'text' },
      { key: 'location', label: 'Lieu', kind: 'text' },
      { key: 'image', label: 'Photo', kind: 'image' },
    ] },
  ],
  cta: [
    { title: "Appel à l'action", fields: [
      { key: 'eyebrow', label: 'Petit texte au-dessus du titre', kind: 'text' },
      { key: 'title', label: 'Titre', kind: 'text' },
      { key: 'text', label: 'Texte', kind: 'textarea' },
    ] },
    { title: 'Boutons', fields: [
      { key: 'button', label: 'Libellé du bouton', kind: 'text' },
      { key: 'buttonHref', label: 'Lien du bouton', help: 'Une page du site (ex. /contact) ou une adresse complète. Sans lien, certains gabarits n’affichent pas le bouton.', kind: 'lien' },
      { key: 'button2', label: 'Second bouton (optionnel)', kind: 'text' },
      { key: 'button2Href', label: 'Lien du second bouton', kind: 'lien' },
    ] },
  ],
  contact: [
    { title: 'Contact', fields: [
      { key: 'title', label: 'Titre', kind: 'text' },
      { key: 'subtitle', label: 'Sous-titre', help: 'Le formulaire de ce bloc est celui du site (ses envois arrivent dans « Demandes »). Pour un formulaire sur mesure, posez un bloc « Formulaire » et choisissez la mise en page « Coordonnées seules ». En mise en page « Demande d’offre guidée », les questions et l’estimation se règlent dans Équiper → Formulaire intelligent.', kind: 'textarea' },
    ] },
    { title: 'Coordonnées', fields: [
      { key: 'address', label: 'Adresse', help: 'Adresse, téléphone et e-mail : laissez vide pour reprendre la fiche Entreprise (Équiper → Entreprise).', kind: 'textarea' },
      { key: 'phone', label: 'Téléphone', kind: 'text' },
      { key: 'email', label: 'E-mail', kind: 'text' },
      { key: 'hours', label: 'Horaires (texte libre)', help: 'Optionnel. Les horaires détaillés se règlent dans la fiche Entreprise.', kind: 'textarea' },
      { key: 'image', label: 'Image', help: 'Montrée à la place du formulaire en mise en page « Coordonnées seules ».', kind: 'image' },
    ] },
    { title: 'Logo', fields: [
      { key: 'logo', label: 'Logo de la société', help: 'Affiché à côté des coordonnées. Un PNG détouré, sur fond clair.', kind: 'image' },
      { key: 'logoAlt', label: 'Texte alternatif du logo', help: 'Le nom de la société, en général.', kind: 'text' },
    ] },
  ],
  video: [
    { title: 'Vidéo', fields: [
      { key: 'title', label: 'Titre', kind: 'text' },
      { key: 'videoUrl', label: 'Lien de la vidéo', help: 'URL YouTube ou Vimeo.', kind: 'text' },
      { key: 'poster', label: "Image d'aperçu", kind: 'image' },
    ] },
  ],
  map: [
    { title: 'Localisation', fields: [
      { key: 'eyebrow', label: 'Petit texte au-dessus du titre', help: 'Ex. « Bureau de Sion ». Vide : « Bureau ».', kind: 'text' },
      { key: 'title', label: 'Titre', kind: 'text' },
      { key: 'address', label: 'Adresse', kind: 'textarea' },
      { key: 'phone', label: 'Téléphone', kind: 'text' },
      { key: 'text', label: 'Texte complémentaire', help: 'Accès, parking, étage…', kind: 'textarea' },
    ] },
    { title: 'Position sur la carte', fields: [
      { key: 'lat', label: 'Latitude', help: 'Sur Google Maps : clic droit sur le lieu, le premier nombre. Sans latitude et longitude, l’adresse seule est affichée, sans carte.', kind: 'text' },
      { key: 'lng', label: 'Longitude', kind: 'text' },
    ] },
  ],
  story: [
    { title: 'Textes', fields: [
      { key: 'eyebrow', label: 'Petit texte au-dessus du titre', kind: 'text' },
      { key: 'title', label: 'Titre', kind: 'text' },
      { key: 'text', label: 'Texte', kind: 'textarea' },
    ] },
    { title: 'Image', fields: [
      { key: 'image', label: 'Image', kind: 'image' },
      { key: 'imageAlt', label: 'Texte alternatif de l’image (accessibilité)', kind: 'text' },
    ] },
    { title: 'Bouton et signature', fields: [
      { key: 'cta', alias: 'button', label: 'Bouton (optionnel)', kind: 'text' },
      { key: 'ctaHref', alias: 'buttonHref', label: 'Lien du bouton', help: 'Sans lien, certains gabarits n’affichent pas le bouton.', kind: 'lien' },
      { key: 'signature', label: 'Signature', help: 'Ex. « David Roh, directeur ». Sous le texte.', kind: 'text' },
      { key: 'signatureImage', label: 'Image de signature', kind: 'image' },
    ] },
  ],
  // Blocs « module » : simple en-tête (titre + intro) au-dessus du widget.
  // Le bloc Réservation expose en plus ce que le widget affiche ou demande.
  // Tout est optionnel et coché par défaut : ne rien toucher laisse le widget
  // exactement comme avant l'ajout de ces réglages.
  moduleBooking: [
    ...MODULE_HEADER_SPEC,
    { title: 'Ce que le widget affiche', fields: [
      { key: 'showPrice', label: 'Les tarifs', help: 'Décochez si vos prix sont sur devis.', kind: 'boolean', defaultOn: true },
      { key: 'showDuration', label: 'La durée de la prestation', kind: 'boolean', defaultOn: true },
      { key: 'showDeposit', label: "Le montant de l'acompte", kind: 'boolean', defaultOn: true },
      { key: 'showLive', label: '« Disponibilités en direct »', help: 'Le petit voyant au-dessus du calendrier.', kind: 'boolean', defaultOn: true },
      { key: 'showPolicy', label: 'Les conditions de modification', help: '« Déplaçable une fois, jusqu\'à 48 h avant. »', kind: 'boolean', defaultOn: true },
    ] },
    { title: 'Ce que le widget demande', fields: [
      { key: 'askPhone', label: 'Le téléphone du visiteur', help: 'Champ facultatif pour lui.', kind: 'boolean', defaultOn: true },
      { key: 'askNote', label: 'Un message libre', kind: 'boolean', defaultOn: true },
    ] },
  ],
  moduleTickets: MODULE_HEADER_SPEC,
  moduleGiftcard: MODULE_HEADER_SPEC,
  moduleMembership: MODULE_HEADER_SPEC,
  moduleReviews: MODULE_HEADER_SPEC,
  // Le choix du formulaire (formId) est géré par un sélecteur dédié côté CMS ;
  // ici on ne montre que l'en-tête optionnel en repli.
  form: MODULE_HEADER_SPEC,
  moduleArdoise: [
    ...MODULE_HEADER_SPEC,
    { title: 'Affichage', fields: [
      { key: 'semaine', label: 'Montrer toute la semaine', help: 'Décoché : seul le jour en cours est affiché.', kind: 'boolean' },
    ] },
  ],
  moduleEmporter: MODULE_HEADER_SPEC,
  moduleGroupe: MODULE_HEADER_SPEC,
  moduleHoraires: [
    ...MODULE_HEADER_SPEC,
    { title: 'Ce que le bloc affiche', fields: [
      { key: 'showStatus', label: 'L’état en direct', help: '« Ouvert · jusqu’à 18h », « Ferme dans 40 min ».', kind: 'boolean', defaultOn: true },
      { key: 'showWeek', label: 'La semaine', help: 'Le jour même est mis en évidence.', kind: 'boolean', defaultOn: true },
      { key: 'showSpecial', label: 'Les jours particuliers à venir', help: 'Jours fériés, vacances, horaires exceptionnels du mois.', kind: 'boolean', defaultOn: true },
    ] },
  ],
  moduleCalcul: [
    ...MODULE_HEADER_SPEC,
    { title: 'Calculs proposés', fields: [
      { key: 'calculs', label: 'Les calculs du bloc', help: 'Plusieurs : le visiteur passe de l’un à l’autre par des boutons.', kind: 'choix',
        options: CALCULS.map(c => ({ value: c, label: LIBELLES_CALCULS[c] })) },
    ] },
    { title: 'Sous le résultat', fields: [
      { key: 'lienLabel', label: 'Texte du lien', help: 'Optionnel. Ex. « En parler au premier entretien ».', kind: 'text' },
      { key: 'lienHref', label: 'Lien', help: 'Une page du site (ex. /contact).', kind: 'lien' },
    ] },
  ],
  moduleAgenda: [
    ...MODULE_HEADER_SPEC,
    { title: 'Événements affichés', fields: [
      { key: 'nombre', label: 'Nombre d’événements', help: `Les plus proches d’abord. ${NOMBRE_AGENDA.defaut} par défaut, jusqu’à ${NOMBRE_AGENDA.max}.`, kind: 'nombre', min: NOMBRE_AGENDA.min, max: NOMBRE_AGENDA.max, placeholder: String(NOMBRE_AGENDA.defaut) },
      { key: 'categorie', label: 'Catégorie', help: 'Seulement les événements de cette catégorie, écrite comme dans l’agenda. Vide : toutes.', kind: 'text' },
    ] },
  ],
}

// Formats d'image proposés (recadrage uniforme d'une section, non destructif).
const IMAGE_RATIOS: { value: string; label: string }[] = [
  { value: 'auto', label: "Automatique (format d'origine)" },
  { value: '1:1', label: 'Carré · 1:1' },
  { value: '4:3', label: 'Paysage · 4:3' },
  { value: '3:2', label: 'Paysage · 3:2' },
  { value: '16:9', label: 'Large · 16:9' },
  { value: '2:3', label: 'Portrait · 2:3' },
  { value: '3:4', label: 'Portrait · 3:4' },
]

// En-tête d'un bloc répétable (chiffres, prestations, équipe…) : sur-titre,
// titre et texte au-dessus des éléments. Les gabarits les lisent depuis
// longtemps (`c.eyebrow`, `c.title`, `c.text`) ; ils n'étaient posés que par
// script, et un bloc ajouté dans le CMS arrivait sans titre.
const REPEAT_HEADER_SPEC: GroupSpec = {
  title: 'En-tête du bloc', fields: [
    { key: 'eyebrow', label: 'Petit texte au-dessus du titre', help: 'Optionnel.', kind: 'text' },
    { key: 'title', label: 'Titre', help: 'Vide : le bloc commence directement par ses éléments.', kind: 'text' },
    { key: 'text', label: 'Texte d’introduction', help: 'Optionnel.', kind: 'textarea' },
  ],
}

// Réglages d'un bloc répétable au-delà de son en-tête, propres à un type.
// La carte des réalisations se déduit du lieu de chacune : rien d'autre à
// saisir que de l'allumer.
const REPEAT_EXTRA_SPECS: Partial<Record<SectionType, GroupSpec[]>> = {
  projects: [
    { title: 'Carte des lieux', fields: [
      { key: 'carte', label: 'Montrer la carte sous les réalisations', help: 'Un repère par réalisation, posé d’après son lieu (« Chalais », « Val d’Anniviers »). Un lieu introuvable n’a pas de repère. Sur le gabarit Conseil.', kind: 'boolean' },
      { key: 'carteTitre', label: 'Titre de la carte', help: 'Vide : « Carte des mandats ».', kind: 'text' },
      { key: 'carteTexte', label: 'Texte à côté de la carte', help: 'Optionnel. Un paragraphe par ligne.', kind: 'textarea' },
    ] },
  ],
}

const REPEAT_NOUN: Partial<Record<SectionType, string>> = {
  values: 'une valeur', features: 'un atout', process: 'une étape', services: 'un service',
  testimonials: 'un avis', projects: 'une réalisation', beforeAfter: 'une comparaison',
  posts: 'un article', stats: 'un chiffre', faq: 'une question', team: 'un membre',
  logos: 'un logo', pricing: 'une offre', gallery: 'une image',
}

const Caret = () => (
  <svg className="caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
)

/** Un nombre saisi, ramené dans ses bornes. Le champ vidé rend undefined : la
 *  clé disparaît du contenu, et le rendu reprend sa valeur par défaut. */
function bornerNombre(v: string, min?: number, max?: number): number | undefined {
  if (!v.trim()) return undefined
  const n = Math.round(Number(v))
  if (!Number.isFinite(n)) return undefined
  return Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n))
}

function FieldInput({ kind, value, placeholder, defaultOn, min, max, options, onChange, ImagePicker }: {
  kind: Kind; value: any; placeholder?: string; defaultOn?: boolean; min?: number; max?: number
  options?: { value: string; label: string }[]
  onChange: (v: any) => void; ImagePicker?: ImagePickerComponent
}) {
  if (kind === 'choix') {
    const choisis: string[] = Array.isArray(value) ? value : []
    // Rien de coché vaut « tout » : on l'affiche coché, comme le site le montre.
    const coche = (v: string) => choisis.length === 0 || choisis.includes(v)
    return (
      <div className="stack" style={{ gap: 6 }}>
        {(options ?? []).map(o => (
          <label key={o.value} className="insp-check">
            <input type="checkbox" checked={coche(o.value)} onChange={e => {
              const avant = choisis.length ? choisis : (options ?? []).map(x => x.value)
              const apres = e.target.checked ? [...avant, o.value] : avant.filter(x => x !== o.value)
              const ordre = (options ?? []).map(x => x.value).filter(x => apres.includes(x))
              onChange(ordre.length && ordre.length < (options ?? []).length ? ordre : undefined)
            }} /> {o.label}
          </label>
        ))}
      </div>
    )
  }
  if (kind === 'nombre') return (
    <input type="number" inputMode="numeric" step={1} min={min} max={max} value={value ?? ''} placeholder={placeholder}
      onChange={e => onChange(bornerNombre(e.target.value, min, max))} />
  )
  if (kind === 'textarea') return <textarea rows={3} value={value ?? ''} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
  if (kind === 'boolean') return (
    <label className="insp-check"><input type="checkbox" checked={value ?? defaultOn ?? false} onChange={e => onChange(e.target.checked)} /> Oui</label>
  )
  if (kind === 'image') return ImagePicker
    ? <ImagePicker value={value} onChange={onChange} />
    : <input value={value ?? ''} placeholder="URL de l'image" onChange={e => onChange(e.target.value)} />
  if (kind === 'imagelist') return <ImageList value={value} onChange={onChange} ImagePicker={ImagePicker} />
  if (kind === 'lien') return <ChampLien value={value} placeholder={placeholder} onChange={onChange} />
  return <input type="text" value={value ?? ''} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
}

function Field({ spec, value, onChange, ImagePicker }: {
  spec: FieldSpec; value: any; onChange: (v: any) => void; ImagePicker?: ImagePickerComponent
}) {
  return (
    <div className="insp-field">
      <label>{spec.label}</label>
      {spec.help && <p className="insp-help">{spec.help}</p>}
      <FieldInput kind={spec.kind} value={value} placeholder={spec.placeholder} defaultOn={spec.defaultOn} min={spec.min} max={spec.max} options={spec.options} onChange={onChange} ImagePicker={ImagePicker} />
    </div>
  )
}

function ImageList({ value, onChange, ImagePicker }: { value: any; onChange: (v: string[]) => void; ImagePicker?: ImagePickerComponent }) {
  const arr: string[] = Array.isArray(value) ? value : []
  return (
    <div className="stack" style={{ gap: 8 }}>
      {arr.map((url, i) => (
        <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            {ImagePicker
              ? <ImagePicker value={url} onChange={v => onChange(arr.map((x, j) => j === i ? v : x))} />
              : <input value={url} placeholder="URL" onChange={e => onChange(arr.map((x, j) => j === i ? e.target.value : x))} />}
          </div>
          <button type="button" className="insp-iconbtn" title="Retirer" onClick={() => onChange(arr.filter((_, j) => j !== i))}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>
      ))}
      <button type="button" className="insp-add" onClick={() => onChange([...arr, ''])}>+ Ajouter une image</button>
    </div>
  )
}

function SingletonInspector({ type, content, onChange, ImagePicker }: {
  type: SectionType; content: Obj; onChange: (c: Obj) => void; ImagePicker?: ImagePickerComponent
}) {
  const groups = SINGLETON_SPECS[type] ?? [{ title: 'Contenu', fields: Object.keys(content ?? {}).map((k): FieldSpec => ({ key: k, label: k, kind: 'text' })) }]
  const set = (key: string, v: any) => onChange({ ...content, [key]: v })
  const hasImages = groups.some(g => g.fields.some(f => f.kind === 'image' || f.kind === 'imagelist'))
  const ratio = (content.ratio as string | undefined) ?? 'auto'
  return (
    <div className="stack" style={{ gap: 0 }}>
      {groups.map(g => (
        <details key={g.title} className="insp-group" open>
          <summary><span className="insp-summary-title">{g.title}</span><Caret /></summary>
          <div className="insp-fields">
            {g.fields.map(f => {
              const cle = cleEffective(content, f.key, f.alias)
              return <Field key={f.key} spec={f} value={content?.[cle]} onChange={v => set(cle, v)} ImagePicker={ImagePicker} />
            })}
          </div>
        </details>
      ))}
      {hasImages && (
        <div className="insp-field" style={{ marginTop: 4 }}>
          <label>Format des images</label>
          <p className="insp-help">Recadrage uniforme des images de cette section (l’original n’est pas modifié).</p>
          <select value={ratio} onChange={e => onChange({ ...content, ratio: e.target.value })}>
            {IMAGE_RATIOS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </div>
      )}
    </div>
  )
}

function RepeatableInspector({ type, content, onChange, ImagePicker }: {
  type: SectionType; content: Obj; onChange: (c: Obj) => void; ImagePicker?: ImagePickerComponent
}) {
  const def = SECTION_TYPES[type]
  if (def.kind !== 'repeatable') return null
  const fields = def.fields
  const items: Obj[] = Array.isArray(content?.items) ? content.items : []
  const commit = (next: Obj[]) => onChange({ ...content, items: next })
  const hasImages = fields.some(f => f.kind === 'image')
  const ratio = (content.ratio as string | undefined) ?? 'auto'
  const setRatio = (r: string) => onChange({ ...content, items, ratio: r })

  const noun = REPEAT_NOUN[type] ?? 'un élément'
  const nounCap = noun.replace(/^(un|une)\s+/, '').replace(/^./, c => c.toUpperCase())
  const summary = (item: Obj, i: number) => {
    const first = fields.find(f => (f.kind === 'text' || f.kind === 'textarea') && item[f.key])
    return (first ? String(item[first.key]) : '') || `${nounCap} ${i + 1}`
  }
  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= items.length) return
    const next = items.slice(); [next[i], next[j]] = [next[j], next[i]]; commit(next)
  }

  const setChamp = (key: string, v: any) => onChange({ ...content, items, [key]: v })
  return (
    <div className="stack" style={{ gap: 0 }}>
      <details className="insp-group" open={!!(content.eyebrow || content.title || content.text)}>
        <summary><span className="insp-summary-title">{REPEAT_HEADER_SPEC.title}</span><Caret /></summary>
        <div className="insp-fields">
          {REPEAT_HEADER_SPEC.fields.map(f => <Field key={f.key} spec={f} value={content?.[f.key]} onChange={v => setChamp(f.key, v)} ImagePicker={ImagePicker} />)}
        </div>
      </details>
      {(REPEAT_EXTRA_SPECS[type] ?? []).map(g => (
        <details key={g.title} className="insp-group" open={g.fields.some(f => content?.[f.key])}>
          <summary><span className="insp-summary-title">{g.title}</span><Caret /></summary>
          <div className="insp-fields">
            {g.fields.map(f => <Field key={f.key} spec={f} value={content?.[f.key]} onChange={v => setChamp(f.key, v)} ImagePicker={ImagePicker} />)}
          </div>
        </details>
      ))}
      {items.length === 0 && <p className="muted" style={{ fontSize: 13, marginBottom: 12 }}>Aucun élément pour l’instant.</p>}
      {items.map((item, i) => (
        <details key={i} className="insp-item" open={items.length <= 3}>
          <summary>
            <span className="insp-summary-title">{summary(item, i)}</span>
            <span className="insp-itembar">
              <button type="button" className="insp-iconbtn" title="Monter" disabled={i === 0} onClick={e => { e.preventDefault(); move(i, -1) }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m18 15-6-6-6 6" /></svg>
              </button>
              <button type="button" className="insp-iconbtn" title="Descendre" disabled={i === items.length - 1} onClick={e => { e.preventDefault(); move(i, 1) }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
              </button>
              <button type="button" className="insp-iconbtn" title="Supprimer" onClick={e => { e.preventDefault(); commit(items.filter((_, j) => j !== i)) }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m-9 0v14a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V6" /></svg>
              </button>
            </span>
            <Caret />
          </summary>
          <div className="insp-fields">
            {fields.map(f => (
              <Field key={f.key} spec={{ key: f.key, label: f.label, kind: f.kind as Kind }}
                value={item[f.key]} ImagePicker={ImagePicker}
                onChange={v => commit(items.map((x, j) => j === i ? { ...x, [f.key]: v } : x))} />
            ))}
          </div>
        </details>
      ))}
      <button type="button" className="insp-add" style={{ marginTop: 4 }} onClick={() => commit([...items, {}])}>+ Ajouter {noun}</button>
      {hasImages && (
        <div className="insp-field" style={{ marginTop: 16 }}>
          <label>Format des images</label>
          <p className="insp-help">Toutes les images de cette section adoptent ce format (l’original n’est pas modifié).</p>
          <select value={ratio} onChange={e => setRatio(e.target.value)}>
            {IMAGE_RATIOS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </div>
      )}
    </div>
  )
}

// ── Bloc libre ───────────────────────────────────────────────────────────────
// Ni « singleton » ni « répétable » du point de vue de l'édition : une suite
// d'éléments qui n'ont PAS les mêmes champs. RepeatableInspector affiche les
// mêmes champs pour tous — sur un trait horizontal, ça donnerait six champs
// vides — et SingletonInspector, faute de grille de champs pour ce type, ne
// rendait tout simplement rien : le bloc s'ajoutait mais restait inéditable.

const NATURES: { type: string; label: string; studio?: boolean }[] = [
  { type: 'titre', label: 'Titre' },
  { type: 'texte', label: 'Paragraphe' },
  { type: 'image', label: 'Image' },
  { type: 'bouton', label: 'Bouton' },
  { type: 'trait', label: 'Trait' },
  { type: 'espace', label: 'Espace' },
  { type: 'icone', label: 'Icône + texte' },
  { type: 'video', label: 'Vidéo' },
  { type: 'galerie', label: 'Galerie' },
  { type: 'compte', label: 'Compte à rebours' },
  { type: 'carte', label: 'Carte' },
  { type: 'reseaux', label: 'Réseaux' },
  // Réservé au studio : un client pourrait y coller un traceur, ce qui
  // ruinerait l'argument « aucun cookie, aucun bandeau ».
  { type: 'html', label: 'HTML', studio: true },
]
const NATURE_LABEL: Record<string, string> =
  Object.fromEntries(NATURES.map(n => [n.type, n.label]))

// Contenu d'amorce : un élément posé doit se voir tout de suite dans l'aperçu.
// Sans texte de départ, on ajoute un titre, rien ne bouge, et on croit que le
// bouton n'a pas marché.
const AMORCE: Record<string, Obj> = {
  titre:  { type: 'titre', texte: 'Un titre', niveau: 'h2' },
  texte:  { type: 'texte', texte: 'Votre texte ici.' },
  bouton: { type: 'bouton', texte: 'En savoir plus', href: '/contact', apparence: 'plein' },
  espace: { type: 'espace', taille: 'moyen' },
  icone:  { type: 'icone', icone: 'check', texte: 'Un argument en une ligne.' },
  compte: { type: 'compte', texte: 'Plus que', apres: 'C’est parti !' },
  galerie: { type: 'galerie', images: [{}, {}, {}] },
  reseaux: { type: 'reseaux', reseaux: [{ nom: 'Instagram', href: '' }] },
}

function Choix({ label, value, options, onChange }: {
  label: string; value: string; options: [string, string][]; onChange: (v: string) => void
}) {
  return (
    <div className="insp-field">
      <label>{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  )
}

function LibreInspector({ content, onChange, ImagePicker, studio, business }: {
  content: Obj; onChange: (c: Obj) => void; ImagePicker?: ImagePickerComponent
  /** Le studio voit des natures que le client ne voit pas (HTML brut). */
  studio?: boolean
  /** Coordonnées de l'organisation, pour recopier ses réseaux d'un clic. */
  business?: Obj
}) {
  const items: Obj[] = Array.isArray(content?.items) ? content.items : []
  const commit = (next: Obj[]) => onChange({ ...content, items: next })
  const set = (i: number, cle: string, v: any) => commit(items.map((x, j) => j === i ? { ...x, [cle]: v } : x))
  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= items.length) return
    const next = items.slice(); [next[i], next[j]] = [next[j], next[i]]; commit(next)
  }

  // Une liste DANS un élément : la galerie a plusieurs images, les réseaux
  // plusieurs comptes. Volontairement sans volets pliables — on est déjà dans
  // le volet d'un élément, et emboîter deux niveaux de pliage rendrait le
  // panneau illisible.
  const sousListe = (i: number, cle: string, liste: Obj[], rendu: (l: Obj, j: number, maj: (c: string, v: any) => void) => any, libelleAjout: string) => (
    <div className="stack" style={{ gap: 8 }}>
      {liste.map((l, j) => (
        <div key={j} style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            {rendu(l, j, (c, v) => set(i, cle, liste.map((x, k) => k === j ? { ...x, [c]: v } : x)))}
          </div>
          <button type="button" className="insp-iconbtn" title="Retirer"
            onClick={e => { e.preventDefault(); set(i, cle, liste.filter((_, k) => k !== j)) }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>
      ))}
      <button type="button" className="insp-add" style={{ marginTop: 0 }}
        onClick={() => set(i, cle, [...liste, {}])}>+ {libelleAjout}</button>
    </div>
  )

  const resume = (el: Obj, i: number) => {
    const t = (el.texte ?? '').toString().trim()
    return t || `${NATURE_LABEL[el.type] ?? el.type} ${i + 1}`
  }

  const champs = (el: Obj, i: number) => {
    switch (el.type) {
      case 'titre': return (
        <>
          <Field spec={{ key: 'texte', label: 'Titre', kind: 'text' }} value={el.texte} onChange={v => set(i, 'texte', v)} />
          {/* Pas de h1 : il appartient à la bannière de la page, et deux h1 se
              disputent le sujet aux yeux des moteurs. */}
          <Choix label="Niveau" value={el.niveau ?? 'h2'} onChange={v => set(i, 'niveau', v)}
            options={[['h2', 'Titre principal'], ['h3', 'Sous-titre']]} />
        </>
      )
      case 'texte': return (
        <Field spec={{ key: 'texte', label: 'Texte', kind: 'textarea' }} value={el.texte} onChange={v => set(i, 'texte', v)} />
      )
      case 'image': return (
        <>
          <Field spec={{ key: 'image', label: 'Image', kind: 'image' }} value={el.image} onChange={v => set(i, 'image', v)} ImagePicker={ImagePicker} />
          <Field spec={{ key: 'alt', label: 'Texte alternatif', kind: 'text',
            help: 'Ce que montre l’image. Sert aux moteurs et aux lecteurs d’écran.' }}
            value={el.alt} onChange={v => set(i, 'alt', v)} />
          <Choix label="Taille" value={el.taille ?? 'pleine'} onChange={v => set(i, 'taille', v)}
            options={[['pleine', 'Pleine largeur'], ['moyenne', 'Moyenne, centrée'], ['petite', 'Petite, centrée (logo)']]} />
        </>
      )
      case 'bouton': return (
        <>
          <Field spec={{ key: 'texte', label: 'Libellé', kind: 'text' }} value={el.texte} onChange={v => set(i, 'texte', v)} />
          <Field spec={{ key: 'href', label: 'Destination', kind: 'lien', placeholder: '/contact, #tarifs ou https://…' }}
            value={el.href} onChange={v => set(i, 'href', v)} />
          <Choix label="Apparence" value={el.apparence ?? 'plein'} onChange={v => set(i, 'apparence', v)}
            options={[['plein', 'Plein'], ['contour', 'Contour']]} />
        </>
      )
      case 'espace': return (
        <Choix label="Hauteur" value={el.taille ?? 'moyen'} onChange={v => set(i, 'taille', v)}
          options={[['petit', 'Petite'], ['moyen', 'Moyenne'], ['grand', 'Grande']]} />
      )
      case 'icone': return (
        <>
          <div className="insp-field">
            <label>Icône</label>
            {/* Les douze en grille plutôt qu'en liste déroulante : on choisit
                une icône en la voyant, pas en lisant son nom. */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 4 }}>
              {ICONES_LIBRE.map(ic => (
                <button key={ic.cle} type="button" title={ic.label}
                  className="insp-iconbtn"
                  style={{ aspectRatio: '1', width: '100%', height: 'auto',
                    background: (el.icone ?? 'check') === ic.cle ? 'var(--accent, #4756A0)' : undefined,
                    color: (el.icone ?? 'check') === ic.cle ? '#fff' : undefined }}
                  onClick={e => { e.preventDefault(); set(i, 'icone', ic.cle) }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ic.d} /></svg>
                </button>
              ))}
            </div>
          </div>
          <Field spec={{ key: 'texte', label: 'Texte', kind: 'textarea' }} value={el.texte} onChange={v => set(i, 'texte', v)} />
        </>
      )
      case 'video': return (
        <>
          <Field spec={{ key: 'videoUrl', label: 'Adresse de la vidéo', kind: 'text',
            placeholder: 'YouTube, Vimeo, ou un fichier .mp4',
            help: 'Une adresse YouTube ou Vimeo est intégrée ; un fichier est lu directement.' }}
            value={el.videoUrl} onChange={v => set(i, 'videoUrl', v)} />
          <Field spec={{ key: 'poster', label: 'Image d’attente', kind: 'image',
            help: 'Affichée avant la lecture. Sans elle, le lecteur démarre sur du noir.' }}
            value={el.poster} onChange={v => set(i, 'poster', v)} ImagePicker={ImagePicker} />
        </>
      )
      case 'galerie': {
        const imgs: Obj[] = Array.isArray(el.images) ? el.images : []
        return (
          <div className="insp-field">
            <label>Images</label>
            <p className="insp-help">Une galerie simple. Pour une vraie mosaïque légendée, le bloc « Galerie » fait mieux.</p>
            {sousListe(i, 'images', imgs, (l, j, maj) => (
              <>
                <Field spec={{ key: `im${j}`, label: `Image ${j + 1}`, kind: 'image' }} value={l.image} onChange={v => maj('image', v)} ImagePicker={ImagePicker} />
                <Field spec={{ key: `al${j}`, label: 'Texte alternatif', kind: 'text' }} value={l.alt} onChange={v => maj('alt', v)} />
              </>
            ), 'Ajouter une image')}
          </div>
        )
      }
      case 'compte': return (
        <>
          <Field spec={{ key: 'date', label: 'Échéance', kind: 'date' }} value={el.date} onChange={v => set(i, 'date', v)} />
          <Field spec={{ key: 'texte', label: 'Avant le décompte', kind: 'text', placeholder: 'Plus que' }} value={el.texte} onChange={v => set(i, 'texte', v)} />
          <Field spec={{ key: 'apres', label: 'Une fois la date passée', kind: 'text', placeholder: 'C’est parti !',
            help: 'Ce qui s’affiche à la place du décompte. Sans ça, un compte à rebours périmé reste à zéro pour toujours.' }}
            value={el.apres} onChange={v => set(i, 'apres', v)} />
        </>
      )
      case 'carte': return (
        <Field spec={{ key: 'adresse', label: 'Adresse', kind: 'text', placeholder: 'Rue Exemple 1, 1950 Sion',
          help: 'Affichée sur une carte. Le bloc « Carte / localisation » ajoute un titre et un texte.' }}
          value={el.adresse} onChange={v => set(i, 'adresse', v)} />
      )
      case 'reseaux': {
        const rs: Obj[] = Array.isArray(el.reseaux) ? el.reseaux : []
        const duSite = Object.entries((business?.social as Obj) ?? {})
          .filter(([, v]) => typeof v === 'string' && (v as string).trim())
          .map(([nom, href]) => ({ nom: nom.charAt(0).toUpperCase() + nom.slice(1), href: href as string }))
        return (
          <div className="insp-field">
            <label>Comptes</label>
            {duSite.length > 0 && (
              <>
                <p className="insp-help">Les comptes de l’entreprise sont déjà saisis dans les coordonnées.</p>
                <button type="button" className="insp-add" style={{ marginTop: 0, marginBottom: 8 }}
                  onClick={() => set(i, 'reseaux', duSite)}>
                  Reprendre ceux de l’entreprise ({duSite.length})
                </button>
              </>
            )}
            {sousListe(i, 'reseaux', rs, (l, j, maj) => (
              <>
                <Field spec={{ key: `rn${j}`, label: 'Nom', kind: 'text', placeholder: 'Instagram' }} value={l.nom} onChange={v => maj('nom', v)} />
                <Field spec={{ key: `rh${j}`, label: 'Adresse', kind: 'text', placeholder: 'https://…' }} value={l.href} onChange={v => maj('href', v)} />
              </>
            ), 'Ajouter un compte')}
          </div>
        )
      }
      case 'html': return (
        <div className="insp-field">
          <label>HTML</label>
          <p className="insp-help">
            Collé tel quel dans la page. Réservé au studio : un script posé ici peut casser la mise
            en page, ou déposer un cookie — et faire tomber l’argument « aucun bandeau ».
          </p>
          <textarea rows={6} spellCheck={false} style={{ fontFamily: 'ui-monospace, monospace', fontSize: 12.5 }}
            value={el.html ?? ''} onChange={e => set(i, 'html', e.target.value)} />
        </div>
      )
      // Le dire vaut mieux qu'un volet vide, qui laisserait croire que quelque
      // chose n'a pas fini de charger.
      case 'trait': return <p className="insp-help">Une ligne de séparation. Rien à régler.</p>
      default: return null
    }
  }

  return (
    <div className="stack" style={{ gap: 0 }}>
      {items.length === 0 && (
        <p className="muted" style={{ fontSize: 13, marginBottom: 12 }}>
          Aucun élément pour l’instant. Ajoutez-en un ci-dessous.
        </p>
      )}
      {items.map((el, i) => (
        <details key={i} className="insp-item" open={items.length <= 3}>
          <summary>
            <span className="insp-summary-title">{resume(el, i)}</span>
            <span className="insp-itembar">
              <button type="button" className="insp-iconbtn" title="Monter" disabled={i === 0} onClick={e => { e.preventDefault(); move(i, -1) }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m18 15-6-6-6 6" /></svg>
              </button>
              <button type="button" className="insp-iconbtn" title="Descendre" disabled={i === items.length - 1} onClick={e => { e.preventDefault(); move(i, 1) }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
              </button>
              <button type="button" className="insp-iconbtn" title="Supprimer" onClick={e => { e.preventDefault(); commit(items.filter((_, j) => j !== i)) }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m-9 0v14a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V6" /></svg>
              </button>
            </span>
            <Caret />
          </summary>
          <div className="insp-fields">{champs(el, i)}</div>
        </details>
      ))}

      {/* Les six natures en clair plutôt qu'une liste déroulante : on ajoute
          d'un seul geste, et la palette visible dit ce que le bloc sait faire. */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
        {NATURES.filter(n => !n.studio || studio).map(n => (
          <button key={n.type} type="button" className="insp-add" style={{ flex: '0 0 auto', marginTop: 0 }}
            onClick={() => commit([...items, AMORCE[n.type] ?? { type: n.type }])}>
            + {n.label}
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Bloc « liste » ───────────────────────────────────────────────────────────
// Il ne saisit pas de données : il désigne une liste et dit quels champs
// occupent quels rôles dans la carte. Les listes disponibles viennent de l'app
// hôte — le kit ne sait pas les lire, et n'a pas à le savoir.

export interface ListeDisponible { cle: string; nom: string; champs: { cle: string; label: string; type: string }[] }

function ListeInspector({ content, onChange, listes }: {
  content: Obj; onChange: (c: Obj) => void; listes: ListeDisponible[]
}) {
  const set = (k: string, v: unknown) => onChange({ ...content, [k]: v })
  const choisie = listes.find(l => l.cle === content.listeCle)

  // Un champ vide = « aucun » : tous les rôles ne servent pas à toutes les
  // listes, et forcer un choix produirait des cartes avec un sous-titre vide.
  const selecteurChamp = (cle: string, label: string, aide?: string, filtre?: (t: string) => boolean) => (
    <div className="insp-field">
      <label>{label}</label>
      {aide && <p className="insp-help">{aide}</p>}
      <select value={(content[cle] as string) ?? ''} onChange={e => set(cle, e.target.value)} disabled={!choisie}>
        <option value="">Aucun</option>
        {(choisie?.champs ?? []).filter(c => !filtre || filtre(c.type)).map(c => (
          <option key={c.cle} value={c.cle}>{c.label}</option>
        ))}
      </select>
    </div>
  )

  return (
    <div className="stack" style={{ gap: 0 }}>
      <div className="insp-field">
        <label>Liste à afficher</label>
        {listes.length === 0 && (
          <p className="insp-help">
            Aucune liste sur ce site. Créez-en une dans l’outil « Listes » du rail, puis revenez ici.
          </p>
        )}
        <select value={(content.listeCle as string) ?? ''} onChange={e => set('listeCle', e.target.value)}>
          <option value="">Choisir…</option>
          {listes.map(l => <option key={l.cle} value={l.cle}>{l.nom}</option>)}
        </select>
      </div>

      <Field spec={{ key: 'titre', label: 'Titre du bloc', kind: 'text',
        help: 'Affiché au-dessus de la liste. Laissez vide pour n’en afficher aucun.' }}
        value={content.titre} onChange={v => set('titre', v)} />

      {/* Quels champs occupent quels rôles. Une liste peut avoir douze
          colonnes ; en montrer douze sur une carte donne un tableau. */}
      {selecteurChamp('champTitre', 'Titre de chaque carte')}
      {selecteurChamp('champSousTitre', 'Sous-titre')}
      {selecteurChamp('champImage', 'Image', undefined, t => t === 'image')}
      {selecteurChamp('champTexte', 'Texte', undefined, t => t === 'texte' || t === 'long')}

      {/* Le tri vit sur le bloc : la même liste peut être montrée par prix ici
          et par date là. */}
      {selecteurChamp('tri', 'Trier par', 'Laissez vide pour garder l’ordre de saisie.')}
      {content.tri ? (
        <div className="insp-field">
          <label>Sens</label>
          <select value={(content.ordre as string) ?? 'croissant'} onChange={e => set('ordre', e.target.value)}>
            <option value="croissant">Croissant</option>
            <option value="decroissant">Décroissant</option>
          </select>
        </div>
      ) : null}

      <div className="insp-field">
        <label>Nombre maximum</label>
        <p className="insp-help">0 = toutes les entrées.</p>
        <input type="number" min={0} value={Number(content.limite ?? 0)}
          onChange={e => set('limite', Number(e.target.value) || 0)} />
      </div>
    </div>
  )
}

/** Couleur libre, avec la possibilité de n'en choisir aucune.
 *
 *  Le champ vide n'est pas une couleur manquante : il veut dire « celle du
 *  site ». C'est le bon défaut — une page de liens qui ne ressemble pas au
 *  reste du site trahit la marque qu'elle sert — et c'est pour ça que le
 *  bouton de remise à zéro est aussi visible que le sélecteur. */
function ChampCouleur({ label, help, value, defaut, onChange }: {
  label: string; help?: string; value?: string; defaut: string; onChange: (v: string) => void
}) {
  const pose = (value ?? '').trim()
  return (
    <div className="insp-field">
      <label>{label}</label>
      {help && <p className="insp-help">{help}</p>}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input type="color" value={pose || defaut} onChange={e => onChange(e.target.value)}
          style={{ width: 44, height: 34, padding: 2, flex: 'none' }} />
        <input type="text" value={pose} placeholder="Couleur du site" style={{ flex: 1, minWidth: 0 }}
          onChange={e => onChange(e.target.value)} />
        {pose && (
          <button type="button" className="insp-iconbtn" title="Reprendre la couleur du site"
            onClick={e => { e.preventDefault(); onChange('') }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7M3 4v4h4" /></svg>
          </button>
        )}
      </div>
    </div>
  )
}

/** Grille d'icônes — on choisit une icône en la voyant, pas en lisant son nom.
 *  `aucune` est une case comme les autres : sans elle, une icône posée par
 *  erreur ne se retire plus. */
function GrilleIcones({ value, onChange }: { value?: string; onChange: (v: string) => void }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 4 }}>
      <button type="button" title="Aucune icône" className="insp-iconbtn"
        style={{ aspectRatio: '1', width: '100%', height: 'auto',
          background: !value ? 'var(--accent, #4756A0)' : undefined, color: !value ? '#fff' : undefined }}
        onClick={e => { e.preventDefault(); onChange('') }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
      </button>
      {ICONES_LIEN.map(ic => (
        <button key={ic.cle} type="button" title={ic.label} className="insp-iconbtn"
          style={{ aspectRatio: '1', width: '100%', height: 'auto',
            background: value === ic.cle ? 'var(--accent, #4756A0)' : undefined,
            color: value === ic.cle ? '#fff' : undefined }}
          onClick={e => { e.preventDefault(); onChange(ic.cle) }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ic.d} /></svg>
        </button>
      ))}
    </div>
  )
}

/** Inspecteur de la page de liens.
 *
 *  Pourquoi un inspecteur à lui plutôt que la liste répétable générique : un
 *  lien n'est pas qu'une ligne de champs. On veut le masquer sans le perdre,
 *  le mettre en avant, lui poser une icône choisie à l'œil — et voir d'un coup
 *  d'œil, dans le repli, lequel est éteint. La liste générique ne sait rien de
 *  tout ça, et l'y apprendre l'alourdirait pour les vingt autres blocs. */
/** Un vrai sélecteur de date, propre à la programmation des liens.
 *
 *  Le `kind: 'date'` commun rend un champ texte, et il est partagé avec le
 *  compte à rebours — qui stocke une heure en plus du jour — et avec la date
 *  d'un article, souvent écrite à la main (« juin 2026 »). Lui poser un
 *  `<input type="date">` viderait l'un et tronquerait l'autre : ces valeurs ne
 *  sont pas toutes des dates au sens du navigateur. Ici on sait que si. */
function ChampDate({ label, help, value, onChange }: {
  label: string; help?: string; value?: string; onChange: (v: string) => void
}) {
  return (
    <div className="insp-field">
      <label>{label}</label>
      {help && <p className="insp-help">{help}</p>}
      <input type="date" value={(value ?? '').trim()} onChange={e => onChange(e.target.value)} />
    </div>
  )
}

/** Ce qu'un lien programmé affiche dans son repli : « à partir du 12.06 »,
 *  « terminé ». Sans ça, un lien invisible sur la page a l'air d'un bug — on
 *  ne voit pas ses dates tant qu'on ne l'a pas déplié. */
function etatLien(el: Obj): string {
  const debut = (el.debut ?? '').toString().trim()
  const fin = (el.fin ?? '').toString().trim()
  if (!debut && !fin) return ''
  // Comparaison de chaînes AAAA-MM-JJ : l'ordre lexical est l'ordre
  // chronologique, et ça évite un fuseau horaire dans un panneau d'édition.
  const jour = new Date().toLocaleDateString('sv-SE')
  const joli = (d: string) => d.split('-').reverse().slice(0, 2).join('.')
  if (fin && jour > fin) return ' — terminé'
  if (debut && jour < debut) return ` — à partir du ${joli(debut)}`
  if (fin) return ` — jusqu’au ${joli(fin)}`
  return ''
}

function LiensInspector({ content, onChange, ImagePicker, business }: {
  content: Obj; onChange: (c: Obj) => void; ImagePicker?: ImagePickerComponent; business?: Obj
}) {
  const items: Obj[] = Array.isArray(content?.items) ? content.items : []
  const set = (cle: string, v: any) => onChange({ ...content, [cle]: v })
  const commit = (next: Obj[]) => onChange({ ...content, items: next })
  const setItem = (i: number, cle: string, v: any) => commit(items.map((x, j) => j === i ? { ...x, [cle]: v } : x))
  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= items.length) return
    const next = items.slice(); [next[i], next[j]] = [next[j], next[i]]; commit(next)
  }

  // Glisser-déposer pour réordonner. L'ordre des boutons EST le contenu d'une
  // page de liens — ce qu'on veut faire cliquer se met en haut — et le régler
  // à coups de flèches, un cran à la fois, sur huit liens, revient à compter
  // au lieu de composer.
  //
  // Les flèches restent : le glisser-déposer n'existe pas au clavier, et une
  // liste qu'on ne peut réordonner qu'à la souris est une liste que certains
  // ne peuvent pas réordonner. Même geste que les pages du CMS.
  const glisse = useRef<number | null>(null)
  const [survol, setSurvol] = useState<number | null>(null)
  const deposer = (vers: number) => {
    const de = glisse.current
    glisse.current = null; setSurvol(null)
    if (de === null || de === vers) return
    const next = items.slice()
    const [x] = next.splice(de, 1)
    next.splice(vers, 0, x)
    commit(next)
  }

  const epingle: Obj = (content?.epingle && typeof content.epingle === 'object') ? content.epingle : {}
  const setEpingle = (cle: string, v: any) => set('epingle', { ...epingle, [cle]: v })

  const reseaux: Obj[] = Array.isArray(content?.reseaux) ? content.reseaux : []
  const setReseau = (j: number, cle: string, v: any) => set('reseaux', reseaux.map((x, k) => k === j ? { ...x, [cle]: v } : x))
  // Les comptes de l'entreprise sont déjà saisis dans les coordonnées : les
  // redemander ici, c'est deux endroits à corriger le jour d'un changement.
  // La clé sert d'icône quand elle en désigne une (`instagram`, `facebook`…).
  const duSite = Object.entries((business?.social as Obj) ?? {})
    .filter(([, v]) => typeof v === 'string' && (v as string).trim())
    .map(([nom, href]) => ({
      nom: nom.charAt(0).toUpperCase() + nom.slice(1), href: href as string,
      icone: ICONES_LIEN.some(ic => ic.cle === nom.toLowerCase()) ? nom.toLowerCase() : 'site',
    }))

  // Un lien mis en avant se voit parce que les autres ne le sont pas. Au-delà
  // de deux, la page redevient plate — on le dit plutôt que de l'interdire :
  // c'est un jugement, pas une règle, et le refuser serait présomptueux.
  const vedettes = items.filter(x => x.vedette).length

  return (
    <div className="stack" style={{ gap: 0 }}>
      <details className="insp-group" open>
        <summary><span className="insp-summary-title">En-tête</span><Caret /></summary>
        <div className="insp-fields">
          <Field spec={{ key: 'avatar', label: 'Image', kind: 'image',
            help: 'Logo ou portrait, affiché en rond. Une image carrée donne le meilleur résultat.' }}
            value={content.avatar} onChange={v => set('avatar', v)} ImagePicker={ImagePicker} />
          <Field spec={{ key: 'nom', label: 'Nom', kind: 'text', placeholder: 'Moontain' }}
            value={content.nom} onChange={v => set('nom', v)} />
          <Field spec={{ key: 'baseline', label: 'Sous-titre', kind: 'text', placeholder: 'Photo · Vidéo · Web — Valais' }}
            value={content.baseline} onChange={v => set('baseline', v)} />
        </div>
      </details>

      <details className="insp-group">
        <summary><span className="insp-summary-title">Épingle (en tête)</span><Caret /></summary>
        <div className="insp-fields">
          <p className="insp-help">
            Une carte au-dessus des boutons, pour la seule chose qui compte en ce moment.
            Sur une pile de boutons tout a le même poids : c’est le format différent qui la fait voir.
            Laissez vide pour n’en afficher aucune.
          </p>
          <Field spec={{ key: 'ep-image', label: 'Image', kind: 'image' }}
            value={epingle.image} onChange={v => setEpingle('image', v)} ImagePicker={ImagePicker} />
          <Field spec={{ key: 'ep-titre', label: 'Titre', kind: 'text', placeholder: 'Exposition en cours' }}
            value={epingle.titre} onChange={v => setEpingle('titre', v)} />
          <Field spec={{ key: 'ep-texte', label: 'Texte', kind: 'textarea' }}
            value={epingle.texte} onChange={v => setEpingle('texte', v)} />
          <Field spec={{ key: 'ep-href', label: 'Destination', kind: 'text', placeholder: 'https://… ou /contact' }}
            value={epingle.href} onChange={v => setEpingle('href', v)} />
          <Field spec={{ key: 'ep-bouton', label: 'Libellé du bouton', kind: 'text',
            help: 'Vide : la carte entière reste cliquable si une destination est indiquée.' }}
            value={epingle.bouton} onChange={v => setEpingle('bouton', v)} />
        </div>
      </details>

      <details className="insp-group" open>
        <summary><span className="insp-summary-title">Liens</span><Caret /></summary>
        <div className="insp-fields">
          {items.length === 0 && <p className="muted" style={{ fontSize: 13 }}>Aucun lien pour l’instant.</p>}
          {items.map((el, i) => (
            <details key={i} className="insp-item" open={items.length <= 3}
              style={survol === i ? { borderTop: '2px solid var(--accent, #4756A0)' } : undefined}>
              <summary
                draggable
                onDragStart={() => { glisse.current = i }}
                onDragOver={e => { e.preventDefault(); if (glisse.current !== null && glisse.current !== i) setSurvol(i) }}
                onDrop={e => { e.preventDefault(); deposer(i) }}
                onDragEnd={() => { glisse.current = null; setSurvol(null) }}>
                {/* La poignée ne porte pas le geste — c'est le résumé entier qui
                    est saisissable — mais elle le montre. Sans elle, personne
                    n'essaie de glisser une ligne. */}
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                  aria-hidden="true" style={{ flex: 'none', opacity: .45, cursor: 'grab', marginRight: 2 }}>
                  <path d="M9 5h.01M9 12h.01M9 19h.01M15 5h.01M15 12h.01M15 19h.01" />
                </svg>
                <span className="insp-summary-title" style={{ opacity: el.masque || etatLien(el) ? 0.5 : 1 }}>
                  {(el.libelle ?? '').toString().trim() || `Lien ${i + 1}`}
                  {el.masque ? ' — masqué' : etatLien(el)}
                </span>
                <span className="insp-itembar">
                  <button type="button" className="insp-iconbtn" title="Monter" disabled={i === 0} onClick={e => { e.preventDefault(); move(i, -1) }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m18 15-6-6-6 6" /></svg>
                  </button>
                  <button type="button" className="insp-iconbtn" title="Descendre" disabled={i === items.length - 1} onClick={e => { e.preventDefault(); move(i, 1) }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                  </button>
                  <button type="button" className="insp-iconbtn" title="Supprimer" onClick={e => { e.preventDefault(); commit(items.filter((_, j) => j !== i)) }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m-9 0v14a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V6" /></svg>
                  </button>
                </span>
                <Caret />
              </summary>
              <div className="insp-fields">
                <Field spec={{ key: 'libelle', label: 'Libellé', kind: 'text', placeholder: 'Prendre rendez-vous' }}
                  value={el.libelle} onChange={v => setItem(i, 'libelle', v)} />
                <Field spec={{ key: 'sousTitre', label: 'Deuxième ligne', kind: 'text',
                  help: 'Optionnelle — ce qu’on trouve derrière, quand le libellé ne suffit pas.' }}
                  value={el.sousTitre} onChange={v => setItem(i, 'sousTitre', v)} />
                <Choix label="Nature" value={(el.nature as string) ?? 'lien'} onChange={v => setItem(i, 'nature', v)}
                  options={[['lien', 'Un lien'], ['vcard', 'Enregistrer mon contact']]} />
                {el.nature === 'vcard' ? (
                  <p className="insp-help">
                    Ce bouton range vos coordonnées dans le téléphone du visiteur. La fiche est
                    construite à partir de celles déjà saisies dans « Entreprise » — rien à remplir ici,
                    et rien à corriger deux fois le jour où votre numéro change.
                  </p>
                ) : (
                  <Field spec={{ key: 'href', label: 'Destination', kind: 'lien',
                    placeholder: 'https://… , /contact, mailto:… ou tel:…' }}
                    value={el.href} onChange={v => setItem(i, 'href', v)} />
                )}
                <div className="insp-field">
                  <label>Icône</label>
                  <GrilleIcones value={el.icone as string | undefined} onChange={v => setItem(i, 'icone', v)} />
                </div>
                <Field spec={{ key: 'vedette', label: 'Mettre en avant', kind: 'boolean',
                  help: vedettes > 2 ? 'Trois liens ou plus sont mis en avant : plus rien ne ressort.' : 'Le bouton prend la couleur pleine, les autres restent en contour.' }}
                  value={el.vedette} onChange={v => setItem(i, 'vedette', v)} />
                <Field spec={{ key: 'masque', label: 'Masquer', kind: 'boolean',
                  help: 'Retiré de la page, gardé ici — avec son libellé et ses statistiques.' }}
                  value={el.masque} onChange={v => setItem(i, 'masque', v)} />
                {/* Deux dates plutôt qu'un rappel dans l'agenda : le lien de la
                    saison apparaît et disparaît seul, et c'est précisément le
                    jour du retrait qu'on oublie. Bornes comprises. */}
                <ChampDate label="Afficher à partir du" help="Vide : dès maintenant."
                  value={el.debut as string | undefined} onChange={v => setItem(i, 'debut', v)} />
                <ChampDate label="Jusqu’au" help="Vide : sans fin. Le jour indiqué est inclus."
                  value={el.fin as string | undefined} onChange={v => setItem(i, 'fin', v)} />
              </div>
            </details>
          ))}
          <button type="button" className="insp-add" onClick={() => commit([...items, {}])}>+ Ajouter un lien</button>
        </div>
      </details>

      <details className="insp-group">
        <summary><span className="insp-summary-title">Réseaux (bas de page)</span><Caret /></summary>
        <div className="insp-fields">
          <p className="insp-help">De petites icônes sous les boutons. Ce qui compte vraiment mérite un bouton.</p>
          {duSite.length > 0 && (
            <button type="button" className="insp-add" style={{ marginTop: 0, marginBottom: 8 }}
              onClick={e => { e.preventDefault(); set('reseaux', duSite) }}>
              Reprendre ceux de l’entreprise ({duSite.length})
            </button>
          )}
          {reseaux.map((r, j) => (
            <div key={j} style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginBottom: 8 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <Field spec={{ key: `rh${j}`, label: 'Adresse', kind: 'text', placeholder: 'https://…' }}
                  value={r.href} onChange={v => setReseau(j, 'href', v)} />
                <Field spec={{ key: `rn${j}`, label: 'Nom', kind: 'text', placeholder: 'Instagram',
                  help: 'Lu par les lecteurs d’écran — une icône seule ne dit rien.' }}
                  value={r.nom} onChange={v => setReseau(j, 'nom', v)} />
                <div className="insp-field">
                  <label>Icône</label>
                  <GrilleIcones value={r.icone as string | undefined} onChange={v => setReseau(j, 'icone', v)} />
                </div>
              </div>
              <button type="button" className="insp-iconbtn" title="Retirer"
                onClick={e => { e.preventDefault(); set('reseaux', reseaux.filter((_, k) => k !== j)) }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
              </button>
            </div>
          ))}
          <button type="button" className="insp-add" onClick={() => set('reseaux', [...reseaux, {}])}>+ Ajouter un réseau</button>
        </div>
      </details>

      <details className="insp-group">
        <summary><span className="insp-summary-title">Apparence</span><Caret /></summary>
        <div className="insp-fields">
          <ChampCouleur label="Fond" defaut="#111111" value={content.fond as string | undefined}
            help="Vide = la couleur du site. Une page de liens qui ne lui ressemble pas trahit la marque qu’elle sert."
            onChange={v => set('fond', v)} />
          <Field spec={{ key: 'fondImage', label: 'Image de fond', kind: 'image',
            help: 'Posée par-dessus la couleur, assombrie pour que le texte reste lisible.' }}
            value={content.fondImage} onChange={v => set('fondImage', v)} ImagePicker={ImagePicker} />
          <Choix label="Couleur du texte" value={(content.encre as string) ?? 'auto'} onChange={v => set('encre', v)}
            options={[['auto', 'Automatique'], ['clair', 'Clair'], ['sombre', 'Sombre']]} />
          <Choix label="Boutons" value={(content.bouton as string) ?? 'plein'} onChange={v => set('bouton', v)}
            options={[['plein', 'Pleins'], ['contour', 'Contour'], ['verre', 'Verre dépoli']]} />
          <Choix label="Coins" value={(content.forme as string) ?? 'pilule'} onChange={v => set('forme', v)}
            options={[['pilule', 'Arrondis complets'], ['arrondi', 'Légèrement arrondis'], ['droit', 'Droits']]} />
          <Field spec={{ key: 'pied', label: 'Mention en bas', kind: 'text', placeholder: '© Moontain' }}
            value={content.pied} onChange={v => set('pied', v)} />
        </div>
      </details>
    </div>
  )
}

/** Inspecteur d'une section — remplace le formulaire brut (SectionEditorForm)
 * par une présentation regroupée, relibellée et pliable. Mêmes props. */
export function SectionInspector({ type, content, onChange, ImagePicker, studio, business, listes, destinations }: {
  type: SectionType; content: unknown; onChange: (content: unknown) => void; ImagePicker?: ImagePickerComponent
  /** Vrai dans le CMS du studio, absent dans l'éditeur client. Ouvre les
   *  natures d'élément qu'un client ne doit pas pouvoir poser. */
  studio?: boolean
  /** Coordonnées de l'organisation (draft.business), pour proposer de recopier
   *  ses réseaux au lieu de les redemander. */
  business?: Record<string, unknown>
  /** Listes de données du site, pour le bloc « liste ». Fournies par l'app
   *  hôte : le kit ne sait pas les lire, et n'a pas à le savoir. */
  listes?: ListeDisponible[]
  /** Pages et modules du site, pour les champs de lien : on y choisit une
   *  page, et l'éditeur dit où mène l'adresse saisie. Facultatif : sans liste,
   *  un lien reste un champ texte, comme avant. */
  destinations?: DestinationLien[]
}) {
  const c = (content as Obj) ?? {}
  return (
    <DestinationsCtx.Provider value={destinations}>
    <div className="insp">
      {type === 'liste'
        ? <ListeInspector content={c} onChange={onChange} listes={listes ?? []} />
        : type === 'liens'
        ? <LiensInspector content={c} onChange={onChange} ImagePicker={ImagePicker} business={business as Obj | undefined} />
        : type === 'libre'
        ? <LibreInspector content={c} onChange={onChange} ImagePicker={ImagePicker} studio={studio} business={business as Obj | undefined} />
        : SECTION_TYPES[type].kind === 'repeatable'
          ? <RepeatableInspector type={type} content={c} onChange={onChange} ImagePicker={ImagePicker} />
          : <SingletonInspector type={type} content={c} onChange={onChange} ImagePicker={ImagePicker} />}
    </div>
    </DestinationsCtx.Provider>
  )
}
