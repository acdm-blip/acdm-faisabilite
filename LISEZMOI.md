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
Sauvegarde automatique : `src/etudes.js` (IndexedDB, base « acdm », liste « Mes études »).
Synchronisation facultative : `src/dossier.js` copie chaque étude dans un dossier du poste choisi par l'utilisateur (OneDrive), Chrome ou Edge sur ordinateur.

Règles d'urbanisme : 10 rubriques (voies, limites séparatives, densité et emprise, hauteur du bâtiment à l'égout ou en façade, hauteur maximale ou au faîtage, surfaces éco-aménagées, pleine terre, espaces verts, stationnement, hauteur des clôtures) cherchées dans le règlement de la zone, puis les dispositions générales, puis le plan de zonage (prescriptions du Géoportail). Elles alimentent l'onglet Faisabilité et la fiche de synthèse, avec leur page. Une rubrique non trouvée est signalée, jamais inventée. Lecture automatique à vérifier. Code : `src/regl.js`.

## Études de projet (`src/projet/`, en ligne dans `docs/projet/`)
Second logiciel : il reprend une étude d'urbanisme (terrain, règles, limites sur voie) et l'étudie selon trois modèles, immeubles collectifs, maisons groupées et mixte. `npm run build` produit aussi `ACDM-Projets.html`, version à double-cliquer (l'étude s'y ouvre par fichier).

- `moteur.js` : géométrie, implantation automatique, bilan et conformité, sans affichage. Hypothèses de départ : constante `DEF`.
- `plan.js` : plan masse interactif. `docs.js` : dossier PDF A3 et DXF. `app.js` : reprise des études, écrans, sauvegarde.
- L'outil d'urbanisme n'est jamais modifié : sa base « acdm » est seulement lue. Les projets sont dans la base « acdm-projets ».
- Une règle absente n'est jamais inventée : elle est affichée « à contrôler ». Sans règle de stationnement, l'hypothèse est de 1,5 place par logement collectif et 2 par maison, modifiable et signalée.
- L'implantation automatique est une proposition de capacité, non un optimum. Reculs mesurés sur l'emprise des bâtiments, pleine terre égale aux surfaces ni bâties ni circulées.
- Pleine terre dans la marge de recul le long des voies (champ « Pleine terre dans la marge de recul le long des voies », lu dans le règlement ou saisi) : mesurée sur l'ensemble de l'opération, dans une bande égale au recul sur voie (5 m à défaut) le long de la voie publique et des voies internes, aires de retournement comprises. Bâtiments et chaussée exclus ; stationnement et chemins comptés comme surfaces sans pleine terre. Contrôlée dans le bilan, mais l'implantation automatique n'en tient pas compte. Dans un fichier projet, `e.sd` (1 ou -1) place les deux places d'une maison l'une derrière l'autre le long du pignon, et `e.vl` marque une branche réservée aux voitures (rayon de 3 m, non comptée comme retournement). `e.ga` (1 ou -1) marque une maison avec garage en saillie (corps de 6,75 x 9,24 m, garage de 3,09 x 1,08 m en saillie, une place dedans et une devant). Le recul sur la voie interne est signalé à contrôler ; la distance entre constructions non accolées se saisit dans « Règles ». Une impasse pourvue d'un retournement est tenue pour autorisée et crée la bande constructible principale.
- Critères de conception de l'agence (décembre 2026), contrôlés dans le bilan : immeubles de 35 x 16 m au plus, ou en L dans un carré de 35 x 35 m ; 16 m entre immeubles ; stationnement en vis-à-vis 5 + 5,50 + 5 m, une seule rangée à défaut ; voie bouclée, sinon aire de retournement de 18 x 18 m (une par réseau de voies) ; maisons selon le T4 R+1 type avec garage (corps de 6,75 x 9,24 m, garage en saillie de 1,08 m, 83,74 m² habitables), placé en priorité ; le T4 sans garage (5,65 x 10,15 m, 84,63 m²) complète les rangées dès qu'il fait gagner au moins un logement (réglage « Compléter avec le T4 sans garage »), accolées par 2 ou 3. Façades principales à l'est et à l'ouest en priorité (30° de tolérance), linéaire de voirie réduit au minimum (15 m admis par logement de plus, réglable ; accès direct entre deux blocs de maisons), stationnement le long des voies créées ; un seul accès sur la voie publique, maisons desservies par la voie interne avec deux places devant chacune, une de 2,50 m et une PMR de 3,30 m ; 5 % de places PMR pour les immeubles (arrondi au-dessus, au plus près des halls, sol lisse, repérées sur le plan) ; accès essayé tout le long de la façade sur voie (`genTee`), 5 m au moins entre un immeuble et une voie ; retournement par un carrefour en T (branches de 12 à 60 m) ou par une aire de 18 x 18 m, impasse de 20 m au plus sinon (réglable) ; à chaque carrefour, angle dégagé pour un rayon intérieur de 11 m avec surlargeur 15/R (arrêté du 31 janvier 1986, réglable), les places gênantes sont supprimées ; continuité de la voirie contrôlée ; cheminements piétons de 1,50 m des nappes aux halls, place supprimée à chaque traversée de rangée. Plan de masse : toits à deux pans, engazonnement, places en pavés enherbés (non comptées en pleine terre), arbres en alignement le long des voies et en bosquets (`src/projet/paysage.js`, recalculés à chaque modification, dessinés à l'identique à l'écran, en PDF et en DXF). Les surfaces au sol (voirie d'un seul tenant, seuils, cheminements arrêtés au bord de la voirie, places) sont calculées dans `src/projet/dessin.js` avec polygon-clipping. Les voies ont 5,50 m de large par défaut, comme le recul des places. Les hauteurs propres aux toits à deux pentes relevées dans le règlement complètent une règle laissée vide dans l'étude.

Coupe de principe (`src/projet/coupe.js`) : terrain naturel d'après les altitudes IGN, rez-de-chaussée calé sur l'altitude moyenne sous chaque bâtiment, talus à 1 pour 2, déblais et remblais sous les bâtiments. La ligne AA' se déplace sur le plan ; la coupe est reprise dans le PDF et le DXF.

Police des planches : `src/projet/polices.js`, sous-ensemble renommé « Acdm Plan » de TeX Gyre Adventor (GUST Font License, http://www.gust.org.pl/projects/e-foundry/licenses).

Plans d'étage de principe (`etages` dans `src/projet/moteur.js`, dessin dans `src/projet/etage.js`) : couloir central arrêté avant les pignons (1,30 m gardé pour les entrées des logements d'angle, qui reçoivent la surface au-delà). Chaque niveau est composé pour lui-même autour d'un noyau commun : escalier de 2,80 x 2,80 m contre la façade, ascenseur devant, pas de sous-sol ; au-dessus du hall, des logements. Ordre de priorité : surfaces (T2 de 38 à 42 m², T3 de 57 à 63 m², T4 de 70 à 90 m², réglables) et largeurs minimales (6,40, 8,90 et 11,40 m), puis nombre de logements et répartition visée (40, 40 et 20 %). Les longueurs d'immeuble et d'aile sont ajustées pour que les surfaces tombent juste. Au rez-de-chaussée : hall de 2,20 m au moins, local poubelles et local deux-roues. Sous un attique, l'escalier recule de 2 m avec lui. Surface habitable affichée : surface réelle entre murs moins 5 %, et 60 % de la partie sous pente en combles. Le nombre de logements, les surfaces habitables et le stationnement viennent de ces plans. Vélos : 1 place par logement jusqu'à 2 pièces principales, 2 places à partir de 3, 1,5 m² par place hors dégagement (CCH, art. L113-18 à L113-20, arrêté du 30 juin 2022). Haies : 90 cm le long des limites, 60 cm autour des jardins des maisons (`src/projet/dessin.js`).

Voie de desserte des immeubles (`genPeigne`) : voie principale droite depuis l'accès, branches d'équerre bordées de places des deux côtés, ajoutées de la plus économe à la moins économe en voirie. Dans toutes les études, un tronçon en biais par rapport aux bâtiments est compté 60 % plus cher qu'un tronçon droit (`biais`).

Toitures (`toitK`, `penteE`, `niveaux`, `fracT` dans `src/projet/moteur.js`) : tuiles à 20° sans combles habitables ; ardoises de 35 à 45°, la pente la plus forte que permet la hauteur maximale, combles comptés au-delà de 1,80 m de haut ; attique en retrait de 2 m sur toutes les façades, sous toit terrasse avec relevé de 40 cm (part du niveau inférieur affichée, 70 % visés). Les hauteurs du règlement propres aux autres formes de toiture (acrotère, sommet) sont reprises quand elles existent.

Immeubles : au plus près de 35 x 16 m. Dès qu'il y en a deux, aucun ne mesure moins de 30 m (`petitI`, réglable). Une variante avec un immeuble en L est calculée à chaque étude, en collectif et en mixte (`poseL`, `formes` dans `app.js`) ; les trois toitures se comparent à la demande dans l'onglet « Comparer ».

Topographie du plan de masse (`src/projet/topo.js`) : courbes de niveau et points de niveau du terrain naturel (NGF, relief IGN) sur tous les plans de masse, à l'écran, dans le PDF et le DXF ; niveau du rez-de-chaussée sur chaque bâtiment. Les cotes évitent bâtiments, arbres, haies et places.

Tracé des voiries : chaque maison doit avoir une voie devant ses deux places (contrôle du bilan) ; un accès n'est admis que sur une façade sur rue au moins aussi large que la voie ; arrondis de carrefour en courbe à trois centres (3 m, rayon de giration, 3 m) ; fentes de moins de 3 m entre voies et aires comblées au dessin.
Carrefours : la courbe de giration part du vrai croisement des axes. Toute place qui empiète sur une voie, une aire de retournement ou la bande balayée par un véhicule est supprimée, et le bilan refuse le plan s'il reste un obstacle (place, maison ou immeuble).
Bouts de voie : une voie en impasse se prolonge de 2 m après la dernière place (réglage « Dégagement au bout des voies en impasse »), seulement si le plan garde ses logements et sa conformité, et en laissant 1,20 m libre le long de la limite.

Orientation des séjours (David, janvier 2027) : est, sud ou ouest, jamais au nord (à moins de 60° du nord, `nordJ` et `nordC` dans `moteur.js`). Les maisons s'implantent dans les deux sens du terrain ; `equerre` cherche la capacité maximale : une voie principale droite depuis la rue, avec une ou plusieurs voies d'équerre de chaque côté, chacune bordée de maisons des deux côtés ou d'un seul. Les jardins (8 m) peuvent descendre à 5 m si cela donne au moins une maison de plus ; 3 m entre les groupes de maisons. Les immeubles à couloir central restent allongés nord-sud. L'aile est-ouest d'un L peut avoir des logements au nord : le bilan les compte.

Hauteur d'un niveau : 2,72 m de sol fini à sol fini (David, janvier 2027), immeubles, attiques et maisons, modifiable dans les hypothèses. Une étude restée à l'ancienne valeur de 3 m passe à 2,72 m à l'ouverture.

Maisons : uniquement en R+1, sans combles aménagés (`r1Ko` dans `src/projet/moteur.js`), avec un étage abaissé jusqu'à 2,70 m si c'est ce qui permet le R+1 (`heR1`). Si le PLU limite l'égout (moins de 5,40 m) ou les niveaux au rez-de-chaussée (`rdcS`), l'étude se réduit à des maisons en RDC + combles, sans collectif ni mixte. « Niveaux maximum » à 1 dans les hypothèses permet d'étudier un plain-pied.

Lecture du règlement (`src/regl.js`) : le chapitre retenu doit contenir des règles et pas seulement une présentation ; une règle écrite pour le sous-secteur l'emporte sur celle de la zone ; un secteur cité à part entière (« Uhb et Uhb1 ») ne couvre pas un autre sous-secteur (Uhba1) ; les renvois (« les règles définies pour le sous-secteur Uha1 sont applicables ») sont suivis, avec leur seuil d'emprise (hauteurs des grands bâtiments) ; les hauteurs en niveaux (R+1+couronnement) sont reprises, le dernier niveau devant alors être un couronnement ; pentes et matériaux imposés aux toits à deux pentes ; bande secondaire signalée mais non appliquée. `LV` est la version de la lecture : une étude plus ancienne est relue à l'ouverture, et le logiciel de projet demande de la relire.

Toiture proposée d'office (`src/projet/contexte.js`) : matériau dominant des toits voisins à 200 m (BD TOPO), sinon ardoises au nord de la Loire et tuiles au sud ; quand le PLU permet 3 m ou plus au-dessus de l'égout, combles ou attique pour les immeubles. Un choix fait à la main est gardé.

Planche de giration (`src/projet/giration.js`) : après chaque plan de masse, le dossier PDF montre le demi-tour d'un véhicule de service de 9,50 m sur la chaussée dessinée. Gabarit de principe, à faire valider par les secours et la collecte. Elle ne simule ni la sortie de chaque place, ni la desserte du bout de chaque voie.

Coupes et axonométrie (`coupe.js`, `axono.js`) : planchers de 22 cm, charpente et couverture des maisons de 47 cm mesurées perpendiculairement à la pente, silhouettes, coupe cotée sur une maison, vue axonométrique de chaque modèle en fin de dossier. Les 47 cm sont aussi déduits de la surface des combles des maisons (réglage « Épaisseur de toiture déduite des combles », 0 pour l'annuler).

Maisons R+1 : faux plafond à 2,50 m à l'étage, toiture relevée en conséquence (égout à 5,60 m en ardoises, 5,64 m en tuiles à 20°) ; la pente des ardoises baisse si le faîtage atteint le maximum du PLU. La vue axonométrique est une image calculée, insérée en fin de dossier.

Maisons en RDC + combles : la façade monte à 3,50 m à l'égout quand le PLU le permet, et la pente diminue pour garder à peu près la même hauteur au faîtage, sans passer sous la pente minimale du PLU. Sous 30°, la toiture devient métallique à joint debout et le bilan demande de vérifier que le PLU l'admet. Hauteur de façade et pente se règlent dans « Hypothèses ».

Combles aménagés (maisons et immeubles) : les coupes montrent un faux plafond à 2,50 m, là où la toiture le permet.

Plans types des maisons (`src/projet/maison.js`) : les deux modèles (T4 avec garage, T4 sans garage) sont décrits pièce par pièce, et cette même description sert à la planche au 1/100 (deux modèles par page, deux cotes par pièce), au panneau des plans à l'écran, au DXF, à la coupe détaillée BB' et aux menuiseries de la vue 3D. La coupe BB' passe dans l'axe d'un garage dès qu'il y en a un (profondeur, porte sectionnelle).

Surface des baies : total mesuré en tableau, porte d'entrée comprise, comparé à 1/6 de la surface habitable (arrêté du 4 août 2021, article 23). Les hauteurs de baies sont des hypothèses, les plans types ne les donnent pas.

Reculs sur limites (`src/projet/reculs.js`) : pointillés et cotes sur le plan de masse, à l'écran, en PDF et en DXF.

Immeubles en L : admis avec quelques logements au nord ; l'implantation retenue limite la façade et les logements exposés au nord (`auNord` dans `moteur.js`). Impasse avec retournement : toujours admise, et pas de bande secondaire quand la voie intérieure est conforme.
