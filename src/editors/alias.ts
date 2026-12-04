// Un champ dont la valeur peut vivre sous deux noms.
//
// Le schéma nomme les boutons tantôt `cta` / `ctaHref`, tantôt `button` /
// `buttonHref`, et des contenus existants mêlent les deux : la bannière
// d'accueil d'un site porte `button`, alors que l'inspecteur de la bannière
// édite `cta`. Les gabarits lisent les deux ; l'inspecteur ne lisait que le
// sien, et montrait vides des boutons que le site affichait.
//
// On n'écrit pas ailleurs que là où la valeur vit déjà : déplacer `button`
// vers `cta` changerait ce que lisent les gabarits qui ne connaissent que l'un
// des deux noms (la variante « prestation » du bloc Histoire d'intrio ne lit
// que `button`).

/** La clé à lire et à écrire pour un champ : la sienne si elle est posée,
 *  sinon son alias s'il l'est, sinon la sienne (un contenu neuf prend le nom
 *  du champ). Une chaîne vide compte comme posée : un bouton vidé exprès reste
 *  vidé là où il était. */
export function cleEffective(content: Record<string, unknown> | undefined, cle: string, alias?: string): string {
  if (!alias || !content) return cle
  if (content[cle] !== undefined) return cle
  if (content[alias] !== undefined) return alias
  return cle
}
