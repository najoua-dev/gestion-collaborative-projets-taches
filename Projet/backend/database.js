const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./database.db');

db.serialize(() => {
  // Table Utilisateurs
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id_user INTEGER PRIMARY KEY AUTOINCREMENT,
    nom TEXT NOT NULL,
    prenom TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    date_naissance DATE,
    numero_telephone TEXT
  )`);

  // Table Projets
  db.run(`CREATE TABLE IF NOT EXISTS projects (
    id_projet INTEGER PRIMARY KEY AUTOINCREMENT,
    id_createur INTEGER,
    titre TEXT NOT NULL,
    description TEXT,
    date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,
    statut TEXT CHECK(statut IN ('En cours', 'Terminé', 'A faire')),
    delai DATE,
    FOREIGN KEY(id_createur) REFERENCES users(id_user)
  )`);

  // Table Tâches
  db.run(`CREATE TABLE IF NOT EXISTS tasks (
    id_tache INTEGER PRIMARY KEY AUTOINCREMENT,
    id_user INTEGER,
    id_projet INTEGER,
    titre TEXT NOT NULL,
    description TEXT,
    statut TEXT CHECK(statut IN ('A faire', 'En cours', 'Terminé')),
    FOREIGN KEY(id_user) REFERENCES users(id_user),
    FOREIGN KEY(id_projet) REFERENCES projects(id_projet)
  )`);

  // Table Membres_Projets (Table de jointure)
  db.run(`CREATE TABLE IF NOT EXISTS project_members (
    id_projet INTEGER,
    id_user INTEGER,
    PRIMARY KEY (id_projet, id_user),
    FOREIGN KEY(id_projet) REFERENCES projects(id_projet),
    FOREIGN KEY(id_user) REFERENCES users(id_user)
  )`);
});

module.exports = db;