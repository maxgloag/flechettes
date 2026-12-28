# Fléchettes

Compteur de points pour les fléchettes (301, 501, 701), de 1 à 12 joueurs. PWA installable, utilisable hors ligne.

En ligne : https://flechettes.maxime-gloaguen.workers.dev

## Lancer en local

```
python3 -m http.server 8765 --bind 127.0.0.1 --directory public
```

Puis ouvrir http://127.0.0.1:8765. Aucune dépendance, aucune étape de build.

## Scènes animées

`public/scenes/` contient les scènes du style « Mélange » (doubles, triples, expressions, victoire, 180, « Pour la manche », passe en tête). `index.html` les charge en `defer` avec une version dans l'adresse (`?v=`) ; l'appli se joue sans elles, avec des bandes.
Après tout changement d'un fichier de `public/scenes/`, mets à jour la version dans `index.html` et `sw.js` (et `CACHE`) :

```
cat public/scenes/kit.js public/scenes/cible.js public/scenes/regie.js public/scenes/melange.js | shasum -a 256 | cut -c1-10
```

## Tests

```
node --test tests/
```

## Déploiement

Le Worker Cloudflare `flechettes` sert le dossier `public/` (`wrangler.jsonc`). Une fois le dépôt relié dans Cloudflare
(Worker > Settings > Builds, commande de build vide, commande de déploiement `npx wrangler deploy`), chaque fusion sur `main` met le site à jour.
