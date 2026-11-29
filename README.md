# EV Tunisia

Site web présentant **EV Tunisia**, une application pour trouver facilement les bornes de recharge pour voitures électriques en Tunisie.

## Contenu

- `src/App.jsx` — interfaces React/JSX publiques, de connexion et d’administration
- `src/main.jsx` — point d’entrée React
- `index.html` — point d’entrée Vite
- `vite.config.js` — configuration du build React
- `css/style.css` — styles
- `server.js` — serveur et routes d’authentification
- `package.json` — scripts npm

## Lancer le site

### Première connexion

Le projet utilise un serveur Node.js et une base SQLite locale. Au premier lancement, un compte administrateur est créé avec l’adresse `admin@evtunisia.tn` et un mot de passe aléatoire. Ces identifiants sont affichés une seule fois dans le terminal : conservez le mot de passe.

La base de données est enregistrée dans `data/ev-tunisia.sqlite` et exclue de Git. Les mots de passe sont dérivés avec scrypt; les sessions sont stockées dans SQLite. Le serveur limite les tentatives de connexion et protège l’espace `/admin`.

Pour choisir l’adresse et le mot de passe initiaux, définissez `ADMIN_EMAIL` et `ADMIN_PASSWORD` dans l’environnement avant le tout premier lancement. Le mot de passe configuré doit comporter au moins 12 caractères. Ces paramètres ne remplacent pas le compte déjà créé.

Dans `/admin`, l’administrateur peut ajouter, modifier et supprimer les stations; la carte publique lit ses données depuis SQLite. Les 12 entrées initiales sont des données de démonstration non vérifiées, signalées comme telles. Cinq emplacements répertoriés dans OpenStreetMap ont leur lien source et restent « À vérifier »; leur puissance, leurs connecteurs, leurs horaires et leurs tarifs sont inconnus tant qu’ils ne sont pas confirmés sur place ou auprès de l’opérateur. Les données OpenStreetMap sont communautaires, pas un flux de disponibilité en temps réel. Pour marquer une station comme vérifiée, une source doit être renseignée.

Si le projet est ouvert avec un serveur statique (par exemple Live Server), la carte utilise `stations.json` comme liste de secours en lecture seule. Pour voir les changements faits dans l’administration, démarrez les serveurs Node décrits ci-dessous.

### Démarrer le serveur

```bash
npm install
```

Ouvre deux terminaux Git Bash dans le dossier du projet. Dans le premier, lance le site public :

```bash
npm.cmd run preview
```

Le site s’ouvre automatiquement sur http://127.0.0.1:8000/. Dans le second terminal, lance l’administration :

```bash
npm.cmd run dev
```

L’administration écoute sur le port 8001 et ouvre la page de connexion. Tu peux aussi aller directement sur http://127.0.0.1:8001/connexion.html. Garde les deux terminaux ouverts. N’ouvre pas les fichiers HTML directement depuis le système de fichiers : l’authentification nécessite le serveur.

Sous Git Bash sur Windows, utilise `npm.cmd` comme ci-dessus. Si `npm run preview` revient immédiatement à l’invite, remplace `npm` par `npm.cmd`.

Scripts disponibles :
- `npm run preview` — site public seul (port 8000), ouverture automatique du navigateur
- `npm run dev` — administration seule (port 8001) et ouverture de la connexion
- `npm start` — démarre le site public et l’administration dans un seul processus
- `npm run serve` — démarre également les deux services

Les ports peuvent être remplacés avec `PUBLIC_PORT` et `ADMIN_PORT` (ou `PORT` pour l’ancien réglage du site public); ils doivent être différents. L’adresse d’écoute est configurable avec `HOST`. Pour utiliser d’autres ports, configure les mêmes valeurs dans les deux terminaux. En production, définissez également `NODE_ENV=production` et une variable `SESSION_SECRET` d’au moins 32 caractères, utilisez HTTPS, et configurez `TRUST_PROXY=1` si le serveur est derrière un proxy HTTPS.

L’authentification et l’espace admin nécessitent le serveur Node.js; un serveur statique tel que `python -m http.server` ne les prend pas en charge.

## Git

```bash
git init
git add .
git commit -m "Initial commit: EV Tunisia website"
```
