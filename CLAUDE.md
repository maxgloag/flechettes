# Fléchettes

PWA statique : `public/index.html` (HTML, CSS et JS de l'appli dans un seul fichier) et `public/scenes/` (scènes animées), sans build ni dépendance.

- Code, commentaires et commits en anglais ; textes de l'interface en français.
- Clés localStorage à garder compatibles : `darts-game` (état `S`), `darts-mode`, `darts-sound`, `darts-players` (prénoms retenus : tableau, le plus récent d'abord, 12 au plus, jamais « Joueur N »). Une partie en cours doit se recharger après une mise à jour.
- `S.best` (facultatif) : `{sum, who, at}`, meilleure volée de la soirée, mise à jour à « Manche suivante » et « Nouvelle partie », ignorée après 12 h ; une partie sans ce champ doit se recharger.
- Arrivée : sans partie sauvegardée valable, l'appli s'ouvre sur l'avant-partie (501, sortie double, 2 joueurs, cible prête) ; noms, couleurs et format se changent dans des feuilles `<dialog>`.
- `public/sw.js` : la page est lue sur le réseau d'abord, les autres fichiers depuis le cache. Après un changement de police, d'icône ou de manifeste, change la valeur de `CACHE`.
- `public/scenes/` : le style « Mélange » (`kit.js` le moteur et son contrat en tête de fichier, `cible.js`, `regie.js`, `melange.js` les scènes). Chargées par `index.html` en `<script defer src="/scenes/x.js?v=XXXXXXXXXX">`, jamais attendues : la page lit `window.Kit` et `window.PACKS` au moment de jouer, jamais au chargement. Sans elles, ou si une scène lève une erreur ou ne finit pas, les bandes de base jouent et la suite (« À Léa », chute des fléchettes) arrive toujours. Un dessin ou une durée de scène ne se change qu'à la demande de Maxime.
- **Version des scènes** : après tout changement d'un des quatre fichiers de `public/scenes/`, remplace `XXXXXXXXXX` (10 premiers caractères du sha256 des quatre fichiers mis bout à bout : `cat public/scenes/kit.js public/scenes/cible.js public/scenes/regie.js public/scenes/melange.js | shasum -a 256 | cut -c1-10`) dans les quatre `<script>` de `index.html` et dans `FILES` de `sw.js`, et change `CACHE`. Sans cela, une page neuve jouerait de vieilles scènes. `tests/scenes.test.mjs` échoue en donnant la valeur attendue.
- Le nom `flechettes` de `wrangler.jsonc` doit rester celui du Worker, sinon le déploiement échoue.

## Vérification

`node --test tests/` (sans dépendance) teste la détection des moments, lue dans `public/index.html` entre les repères `MOMENTS:BEGIN` et `MOMENTS:END` (`moments.test.mjs`), la force des doubles et triples, les expressions, le choix du paquet de scènes et la version commune de la page, de `sw.js` et des scènes (`scenes.test.mjs`, parties préparées dans `tests/helpers/situations.mjs`).
Sers `public/` en local (commande du README), puis avec Playwright à 390×844, 844×390 et 1280×820 : une partie complète se joue (volée, bust, annuler, finition), la page se recharge hors ligne, la console est sans erreur. Pour les scènes : un double, un triple, une victoire et un 180 se jouent avec leur scène, une scène bloquée (404) laisse la partie jouable avec les bandes, et « Annuler » ou « Manche suivante » pendant une scène la coupe sans rien laisser à l'écran. Chromium sans interface seulement.
