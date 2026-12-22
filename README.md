# Fléchettes

Compteur de points pour les fléchettes (301, 501, 701), de 1 à 4 joueurs. PWA installable, utilisable hors ligne.

En ligne : https://flechettes.maxime-gloaguen.workers.dev

## Lancer en local

```
python3 -m http.server 8765 --bind 127.0.0.1 --directory public
```

Puis ouvrir http://127.0.0.1:8765. Aucune dépendance, aucune étape de build.

## Déploiement

Le Worker Cloudflare `flechettes` sert le dossier `public/` (`wrangler.jsonc`). Une fois le dépôt relié dans Cloudflare
(Worker > Settings > Builds, commande de build vide, commande de déploiement `npx wrangler deploy`), chaque fusion sur `main` met le site à jour.
