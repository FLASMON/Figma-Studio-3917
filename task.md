## Plan approuvé
- Application web reproduisant l’éditeur Figma sombre des dix captures.
- GestCom par défaut ; bascule vers AYE-AYE-SHOP.
- Canevas : zoom, déplacement, sélection, formes, textes, images, duplication, suppression, historique.
- Panneaux : pages/calques, propriétés éditables, palette personnalisée/bibliothèque, prototype.
- Enregistrement local immédiat et sauvegarde explicite en base ; export JSON/SVG/PNG.
- Assets : recadrages des captures fournies, pas de fausses pages générées.
- Code : packages/web uniquement ; API documents oRPC, table editor_documents.

## Vérification
- Compilation et lint : réussis, 0 erreur. Avertissement non bloquant de taille de bundle Vite.
- Chrome : dessin, champs dimensions, palette et bibliothèque, déplacement, duplication, suppression, undo/redo, texte, sauvegarde serveur, persistance après reload, projets, renommage, JSON, présentation, recherche vérifiés.
- Tests supplémentaires : zoom, plume, étoile, SVG/PNG, import image, poignées, menus et bascule des panneaux réussis.
- Console et pageerror : aucune erreur pendant les tests.
- Comparaison visuelle à 1920×1080 et contrôles 1440/1024/768 : réalisés ; canevas et panneaux fidèles à la référence, proportions shop corrigées à 1920×7331.
- Limite : les pages fournies sont des captures raster réduites ; leurs contenus internes ne sont pas des calques Figma originaux.
- Limites explicites dans l’interface : pas de collaboration temps réel, agents externes, plugins Figma ni connexions prototype avancées. Mise en page automatique simplifiée pour les objets individuels.
## Suite — 10 références supplémentaires
- Conserver le projet et les données existants, sans nouveau scaffold.
- Ajouter : Stylo/Crayon, texte sur tracé, remplissage exportable, tracé paramétrable, 8 effets, grille de mise en page.
- Ajouter : aperçu intégré et présentation, profil local Ezechiel, partage par instantané à lien aléatoire (lecture seule, révocable), écran Dev Mode avec inspection locale.
- Ajouter : sous-menu Fichier fidèle, versions restaurables, copie locale et branche, export PDF.
- Référence rapprochée GestCom : réutiliser le crop haute résolution au zoom rapproché, sans remplacer les données originales.
- Ne pas simuler la facturation Figma, MCP distant, invitations email ou collaboration.
- Vérification finale : build et lint réussis (0 erreur), suites Chrome complète et régression réussies, aucune erreur console/pageerror.
- Testés : Stylo à ancres et Crayon, texte sur tracé, ombre/bruit, tracé, grille, profil, aperçu/présentation, inspection CSS, versions/restauration, PDF, partage dans un navigateur indépendant et révocation, persistance.
- Résolutions 1920/1440/1024/768 vérifiées sans débordement horizontal ; capture 768 relue visuellement. Les huit effets sont disponibles mais seuls ombre/bruit ont été testés individuellement ; certains effets et exports sont simplifiés.

## Suite — menus Modifier / Voir / Texte / Organiser
- Dix nouvelles captures relues ; menus en cascade à trois niveaux, raccourcis, séparateurs, états cochés et commandes externes désactivées.
- Sélection multiple Shift+clic, copier/coller/remplacement de calques, copie texte/CSS/SVG/PNG, propriétés copiables, styles par défaut de session, sélection par propriétés communes.
- Recherche de calques, palette d’actions et recherche/remplacement des noms et textes déverrouillés.
- Texte : gras/italique/souligné/barré, listes, casse, alignements horizontal/vertical, direction, ajustement approximatif de dimensions ; styles conservés dans le rendu et l’export SVG/CSS.
- Voir : règles, grille de pixels au zoom rapproché, guides/commentaires/tranches/annotations, contours, masques/frames, aperçus pixels, panneaux, navigation et zoom ; préférences locales persistantes.
- Organiser : aligner, arrondir, espacer, disposer horizontalement/verticalement ; déplacement multiple et verrouillage respectés.
- Nouveau fichier Design et branche désormais indépendants et retrouvables dans Fichiers récents ; original préservé. Export des frames réellement multipage PDF.
- Tests Chrome menus-test.py : sélection multiple, alignement/undo, espacement, presse-papiers texte/CSS/SVG/PNG, remplacement, styles texte, panneaux/règles/contours, persistance, PDF deux pages, branches/fichiers indépendants, raccourcis et verrouillage réussis.
- Suites existantes regression-suite.py et suite-test.py réussies après les changements ; aucune erreur console/pageerror. Menus contrôlés aux quatre résolutions et captures 1440/768 relues.
- Limites : menus des produits externes Figma/Sketch, instances/variantes et collaboration non connectés. Textes dans les images inchangés. Ajustement automatique du texte et mise en ordre simplifiés.

## Suite — bibliothèque Variables couleur
- Fenêtre sombre basée sur image_Rd4OEr.png : Collections, Groupes, recherche, tableau Nom/Valeur et création de variable ; déplacement, redimensionnement, agrandissement et adaptation responsive.
- Collection 1 contient 15 couleurs ; Miami contient 11 couleurs. Les six visibles sont reproduites exactement : Primary #F7AA04, Primary-dark #C98707, Primary-light #FEC75D, Secondary #00757E, Secondary-dark #0B565C, Secondary-light #06929D. Les cinq couleurs non visibles sont des valeurs complémentaires par défaut, non extraites de la capture.
- Collections/groupes/variables éditables, recherche, duplication/suppression et validation hexadécimale. Bibliothèque partagée avec le sélecteur couleur.
- Liaison des variables au remplissage et au contour ; modification propagée aux calques liés, détachement lors d’une modification directe et conservation de la dernière couleur lors d’une suppression. Persistance dans le document existant ; GestCom et AYE-AYE-SHOP conservés.
- Build et lint réussis après les dernières modifications. variables-test.py réussi : couleurs/comptages, édition/validation, liaisons fill/stroke, groupes/collections, duplication/suppression/détachement/undo, persistance, déplacement/agrandissement et cinq résolutions ; aucune erreur console/pageerror.
- Suites regression-suite.py, suite-test.py et menus-test.py réussies après intégration. Captures de la fenêtre et du format 768 relues visuellement.

## Suite — remplissages et création de grilles (27 octobre)
- Neuf captures relues. Panneaux flottants gris avec types actifs, champs, damier et icônes proches des références ; les clics ne renvoient plus artificiellement vers la bibliothèque.
- Couleur unie : vraie saturation/luminosité HSV, teinte, hex et opacité indépendante du calque. Visibilité et retrait du remplissage n’affectent plus le contour.
- Dégradés linéaire/radial/angulaire/diamant, points modifiables/ajoutables/supprimables, inversion et angle. Rendu et export partagés ; angulaire/diamant utilisent une texture raster dans les exports SVG.
- Image locale avec remplir/ajuster/recadrer/répéter, rotation et réglages. Motif avec source, répétition droite/décalée, échelle, espacements et alignements. Bruit procédural ; vidéo locale importable et lue sans son. Modes de fusion fonctionnels sur le conteneur du calque.
- Guide de mise en page : bouton + « Créer une grille », popover Grille/Colonnes/Lignes, taille/compte, couleur/opacité, disposition, dimension, marge et gouttière ; guides multiples visibles/masquables/supprimables, conservés au rechargement et exclus des exports.
- Limites affichées : génération IA Figma non connectée (bouton Créer une image désactivé), température/surlignements/ombres approximatifs, vidéo absente des exports statiques. Import limité à 2 Mo avec contrôle du stockage disponible ; aucun service externe ni dépense ajoutés.
- Build et lint réussis. paint-test.py réussi : opacité, quatre dégradés, points/inversion/SVG, import image et vidéo, rejet des fichiers trop lourds, contraste/ajustement/réinitialisation, motif et bruit, fusion, grilles/colonnes/lignes multiples, visibilité, persistance et quatre largeurs. Vérification raster des huit types de remplissage réussie avec pixels non transparents. Aucune erreur console/pageerror.
- Suites variables-test.py, suite-test.py, regression-suite.py et menus-test.py réussies après les derniers changements. Captures couleur unie/dégradé/image/motif et grilles/colonnes, ainsi que la vue 768, relues visuellement. GestCom et AYE-AYE-SHOP préservés.

## Suite — tracé vectoriel d’après Figma_4mwIKU.mp4
- Le Stylo pose les ancres, crée des poignées Bézier par glisser et ferme le tracé au clic sur le premier point. Le panneau Vecteur et sa barre flottante restent visibles pendant la modification ; « + » ajoute le gris `#D9D9D9` sans modifier le tracé noir centré de 1 px. Le clic sur la pastille ouvre le sélecteur.
- Déplacement et sélection multiple, lasso, peinture, courbure, coupe et effacement des points. Coupe d’un tracé ouvert annulable en une seule opération. Stockage dans le document existant ; SVG vectoriel et PNG.
- Vérifié : `bun run build`, `bun run lint` (0 avertissement lint, 0 erreur), serveur 4200 (HTTP 200), `vector-test.py` et les cinq suites de régression existantes. Le nouveau test vérifie aussi l’alignement, le rayon, la synchronisation, la réouverture, les exports, le rechargement et le débordement aux quatre largeurs jusqu’à 390 px. Captures avant/après remplissage relues.
- Portée : parcours Stylo reproduit, sans importer la maquette de voyage de la vidéo. Les projets d’origine restent disponibles. Les points des vecteurs retournés ou pivotés sont modifiables après réinitialisation de leur transformation.

## Suite — Position, mise en page automatique et remplissages empilés
- Les panneaux sombres reprennent les contrôles des deux captures : alignements, position, rotation et retournements ; flux, dimensions, alignement 3 × 3 et espacement ; miniature, opacité, visibilité, suppression et export par pile de remplissages.
- Le `+` ajoute `#FFCD00` sous un remplissage existant ; le premier remplissage reste `#D9D9D9`. Les valeurs des captures sont éditables et n’ont pas été imposées aux maquettes d’origine.
- Le bouton bleu crée un cadre à partir de calques sélectionnés et applique le flux. Cadres non imbriqués ; le masquage du débordement ne coupe pas les enfants dans le modèle plat. Le mode de remplissage d’une dimension est calculé sur l’axe transversal des flux linéaires.
- Vérifié : `bun run build`, `bun run lint`, les six suites existantes, HTTP 200 et `layout-stack-test.py` (pixels de la pile sur le canevas et en PNG, ordre et opacité SVG, exclusion de l’export, visibilité, édition, suppression et annulation, rechargement, création/repositionnement des calques dans le cadre, changement de flux et format 768). Captures finales des deux panneaux relues.

## Suite — Calques créés à la Plume (`image_EEwpSb.png`)
- La Plume crée `Vector` dès le premier point, puis `Vector 2`, etc. La miniature reprend le tracé réel, sans chevron pour le vecteur. Les noms enregistrés et les références restent inchangés.
- Vérifié : build et lint, test Chromium du panneau (création, sélection, point, tracés ouverts/fermés et Bézier, numérotation, recherche, persistance et expansion de la référence), plus tests Zinc et mise en page automatique. Capture `vector-layers.png` relue.

## Suite — Ouverture et repli des panneaux latéraux
- Glissement et fondu réversibles en 250 ms. Les boutons de la barre supérieure commandent chaque côté ou les deux ; les menus existants restent actifs. Le canevas s’élargit en continu et l’état des panneaux est préservé. Les animations sont désactivées si le système le demande.
- Vérifié : build, lint et tests Chromium (deux côtés, repli simultané, progression, inversion rapide, zoom conservé, redimensionnement sans débordement et mouvements réduits). La suite de régression réussit.
