# Figma — reproduction des références

Éditeur web desktop, sans réinterprétation du design. Capture GestCom principale, AYE-AYE-SHOP alternative.

## Géométrie
Écran plein, barre utilitaire 32px, rail gauche 64px, panneau calques 240px, propriétés 248px. Canevas gris #1e1e1e, panneaux #2c2c2c, séparateurs #414141. Toolbar flottante centrée en bas, hauteur 48px, rayon 14px, ombre noire. Aux résolutions plus étroites les panneaux se réduisent légèrement sans déformer le canevas.

## Typographie et couleurs
Arial/sans-serif, comme l’interface des captures. Texte 11–12px, labels 10px, poids 400/600. Texte #f1f1f1, secondaire #aaa. Sélection #0d99ff, calque sélectionné #3b4665. Inputs #383838, survol #444. Avatar rose.

## Assets
Recadrages exacts des pages à partir des captures utilisateur sous public/reference. Les pages raster restent images, les nouveaux objets deviennent calques éditables. Bordure bleue 1px et poignées blanches lors de sélection, étiquette dimensions bleue sous l’objet.

## Comportements
Menus sombres ancrés aux outils, raccourcis V/H/K/F/R/O/T/L, canevas pan/zoom, historique, édition propriétés, sauvegarde locale et serveur explicite, export. Aucun faux indicateur de collaboration ou partage distant.

## Suite de référence
Menus Stylo/Crayon et Texte/Texte sur le tracé : panneaux #222, rayon 13px, lignes 33px avec choix #0d99ff et raccourcis à droite. Sous-menu Fichier juxtaposé au menu principal. Popover profil Ezechiel (Vous), avatar E rose. Partage compact 480px et tooltip bleu à gauche. Dev Mode : masque sombre et carte centrale 390px, accent vert #198e57, illustration inspection. Les effets et contours suivent les petits champs gris du panneau droit. Vue rapprochée : zoom 71%, crop GestCom haute résolution positionné en tête du frame, proportions inchangées.

## Menus en cascade — nouvelles captures
Menu principal 230px ; Modifier 295px, Voir 245px, Texte 215px et Organiser 265px. Panneaux sombres #222, lignes compactes 24px, séparateurs fins et raccourcis gris alignés à droite. Sous-menus de troisième niveau ancrés au choix survolé, choix bleu ; repositionnement dans le viewport et défilement sur petit écran. Sélection multiple via Shift+clic, commandes portant sur les objets sélectionnés. Les fonctions liées aux produits Figma externes restent désactivées avec une explication, jamais simulées.

## Fenêtre Variables — capture image_Rd4OEr
Reproduire la fenêtre et non une grille de pastilles : carte flottante #2c2c2c de 972×576px, rayon 18px, en-tête 58px, séparation verticale à 362px. À gauche Collections, Collection 1 (15), Miami (11), puis Groupes et Tout sur fond bleu désaturé. À droite recherche en haut, tableau Nom / Valeur, lignes de 62px, icône palette et pastille avec code hex sans #. Six couleurs visibles exactes : F7AA04, C98707, FEC75D, 00757E, 0B565C, 06929D. Les cinq couleurs non visibles seront des couleurs complémentaires modifiables, pas présentées comme extraites de l’image. Footer Créer une variable ; boutons panneau, filtre, agrandir et fermer. Fenêtre déplaçable, mode agrandi, redimensionnement responsive. Bibliothèque sauvegardée dans le document existant, variables applicables et liées aux remplissages/tracés ; pas de service externe ajouté.

## Remplissages et guides — captures du 27 octobre
Panneau flottant 260px, gris #2c2c2c, rayon 12px, en-tête Personnalisé/Bibliothèque et icônes de type avec contour bleu actif. Couleur unie : carré saturation/luminosité, teinte, transparence et Hex. Dégradés : type, inversion, angle et points éditables. Image : damier, import local, ajustements ; aucune génération IA Figma simulée. Motif : source locale, répétition, échelle, espacement et neuf alignements. Vidéo locale et bruit procédural. Guide : popover Grille/Colonnes/Lignes, taille ou compte, couleur/opacité, étirement ou dimensions, marge et gouttière. Guides superposés à la frame, éditables et non exportés. Préserver les anciens documents et la bibliothèque de variables ; options sans intégration propriétaire annoncées explicitement.

## Stylo vectoriel — vidéo Figma_4mwIKU.mp4
Vidéo de 13,12 s examinée à intervalles de 0,5 s : frame blanche, quatre sommets posés au Stylo, fermeture au premier point, ajout via + Remplissage en gris D9D9D9, ouverture du sélecteur et édition des points. Reproduire cette interaction, pas remplacer les projets par le site visible dans la vidéo. Barre vectorielle flottante compacte juste au-dessus des outils : Déplacer, Lasso, Peinture, Courber, Couper, Effacer, Plus d’options, Fermer. Sommets circulaires blancs/bleus de 5–6px écran, segments fins et poignées de Bézier. Panneau droit Vecteur compact : coordonnées, synchronisation, rayon, remplissage et contour. Stylo au clic distinct du Crayon libre ; fermeture explicite, couleur indépendante du contour et exports de vrais chemins SVG.

## Position, mise en page automatique et remplissages superposés
Les deux captures `image_lUCBTZ.png` et `image_ToS5G-.png` guident le panneau droit : groupes d’icônes, champs X/Y bordés, grille d’alignement 3×3, réglages de flux et de redimensionnement. Les remplissages se lisent de haut en bas (image devant la couleur), chaque ligne a son opacité, sa visibilité et sa suppression. Aucun changement imposé aux maquettes enregistrées ; les valeurs des captures restent réglables.

## Palette d’interface Zinc
Cette palette remplace les anciens gris de l’interface, sans modifier les maquettes : `zinc-900` pour le fond de l’éditeur et le canevas, `zinc-800` pour les panneaux, barres, menus et fenêtres, `zinc-700` pour les champs et séparateurs. Les bordures de champs restent un peu plus claires pour rester visibles ; les états de survol sont dérivés du zinc. Accents bleus, indicateurs colorés et couleurs des calques inchangés. Les rôles sont centralisés au début de `packages/web/src/web/styles.css`.

Survol : `zinc-700` sur les panneaux et menus, `zinc-800` sur les commandes déjà en `zinc-700`. `zinc-900` reste réservé au fond. La sélection bleue reste distincte du survol.

## Calques créés à la Plume — `image_EEwpSb.png`
Dès le premier point, afficher le nouveau calque `Vector` en haut de la liste, sélectionné. Utiliser un numéro si le nom est déjà pris et ne pas renommer les calques enregistrés. Remplacer l’icône d’outil par une miniature grise du tracé (point, segment, courbe ou contour fermé) et laisser l’emplacement du chevron vide : le vecteur n’a pas d’enfants. Garder la palette Zinc et la sélection bleue.

## Animation des panneaux latéraux
Replier ou déplier les panneaux séparément depuis la barre supérieure, ou ensemble via la commande existante. Sur environ 250 ms, chaque panneau glisse vers son bord et son contenu s’estompe légèrement sans se recomposer ; le canevas récupère la largeur en continu. Garder la palette Zinc et les largeurs responsives. Avec « Réduire les animations », appliquer l’état immédiatement.
