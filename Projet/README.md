# Gestion collaborative de projets et de tâches

Application web permettant aux utilisateurs de s’inscrire et de se connecter, de créer des projets, d’y inviter des membres, de gérer des tâches et de suivre leur avancement.

## Fonctionnalités

- Inscription et connexion avec authentification par jeton JWT.
- Tableau de bord des projets auxquels l’utilisateur participe.
- Création et modification de projets, avec date d’échéance et statut.
- Ajout de membres à un projet par adresse e-mail.
- Création, assignation et suivi des tâches.
- Calcul de l’avancement d’un projet à partir des tâches terminées.

## Technologies

- **Frontend :** Angular 18, TypeScript et RxJS.
- **Backend :** Node.js, Express et API REST.
- **Base de données :** SQLite.
- **Configuration backend :** dotenv pour charger les variables de `backend/.env`.

## Prérequis

- Node.js et npm installés.

## Installation et lancement

Ouvre deux terminaux depuis le dossier racine du projet.

### Backend

Dans le premier terminal :

```bash
cd backend
npm install
```

Crée le fichier `backend/.env` et ajoute-y la ligne suivante. Remplace la valeur d’exemple par une clé aléatoire longue :

```env
JWT_SECRET=remplacer_par_une_cle_aleatoire
```

Pour générer une clé, exécute cette commande depuis le dossier `backend/`, puis copie le résultat dans `.env` après `JWT_SECRET=` :

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Démarre ensuite le serveur :

```bash
node server.js
```

L’API démarre par défaut sur <http://localhost:3000>.

### Frontend

Dans le second terminal :

```bash
cd frontend
npm install
npm start
```

L’application Angular est disponible par défaut sur <http://localhost:4200>.

Le frontend utilise l’URL de l’API définie dans `frontend/src/environment/environment.ts`.

## Base de données

Le schéma de la base de données est défini dans `backend/database.js`. Le backend crée les tables au démarrage. Lance le serveur depuis le dossier `backend/` pour que la base SQLite soit créée à cet emplacement.

## Sécurité et fichiers à ne pas publier

Ne publie jamais `backend/.env` ni la valeur de `JWT_SECRET`. Le fichier `backend/.env` et les dossiers `node_modules` doivent être exclus du dépôt. Le fichier `.gitignore` à la racine contient ces exclusions.