# Fléchettes

PWA statique : `public/index.html` (HTML, CSS et JS dans un seul fichier), sans build ni dépendance.

- Code, commentaires et commits en anglais ; textes de l'interface en français.
- Clés localStorage à garder compatibles : `darts-game` (état `S`), `darts-mode`, `darts-sound`, `darts-players` (prénoms retenus : tableau, le plus récent d'abord, 12 au plus, jamais « Joueur N »). Une partie en cours doit se recharger après une mise à jour.
- `S.best` (facultatif) : `{sum, who, at}`, meilleure volée de la soirée, mise à jour à « Manche suivante » et « Nouvelle partie », ignorée après 12 h ; une partie sans ce champ doit se recharger.
- Arrivée : sans partie sauvegardée valable, l'appli s'ouvre sur l'avant-partie (501, sortie double, 2 joueurs, cible prête) ; noms, couleurs et format se changent dans des feuilles `<dialog>`.
- `public/sw.js` : la page est lue sur le réseau d'abord, les autres fichiers depuis le cache. Après un changement de police, d'icône ou de manifeste, change la valeur de `CACHE`.
- Le nom `flechettes` de `wrangler.jsonc` doit rester celui du Worker, sinon le déploiement échoue.

## Vérification

`node --test tests/` (sans dépendance) teste la détection des moments, lue dans `public/index.html` entre les repères `MOMENTS:BEGIN` et `MOMENTS:END`.
Sers `public/` en local (commande du README), puis avec Playwright à 390×844, 844×390 et 1280×820 : une partie complète se joue (volée, bust, annuler, finition), la page se recharge hors ligne, la console est sans erreur.
