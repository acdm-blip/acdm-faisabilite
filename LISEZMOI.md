# ACDM Architecture – Études de faisabilité

`ACDM-Faisabilite.html` : le logiciel complet. Double-cliquer pour l'ouvrir dans Chrome, Edge, Firefox ou Safari récent. Connexion Internet requise.

## Modifier le logiciel
Sources dans `src/`. Reconstruire : `npm install` puis `npm run build` (Node.js).

## Sources de données
Géocodage, cadastre (Parcellaire Express), BD TOPO, Plan IGN, BD ORTHO, LiDAR HD / RGE ALTI : data.geopf.fr ·
PLU et servitudes : apicarto.ign.fr et Géoportail de l'urbanisme · Risques : georisques.gouv.fr ·
Photos : Google Street View Static API (clé requise) et Panoramax.

## Version en ligne
`npm run build` met à jour `docs/`, le site complet. GitHub Pages : Settings > Pages > Deploy from a branch > `main` / `docs`.
Aucune étude, photo ni clé n'est stockée dans ce dépôt : tout reste dans le navigateur de l'utilisateur.

Règles d'urbanisme : l'onglet Faisabilité lit le règlement PDF du Géoportail et remplit les valeurs principales de la zone (emprise, hauteur, reculs, pleine terre, stationnement) avec leur page. Lecture automatique à vérifier. Code : `src/regl.js`.
