const express = require('express');
const router = express.Router();
const db = require('../database');
const authenticateToken = require('../middleware/auth.middleware');


router.get('/with-tasks', authenticateToken, (req, res) => {
  const userId = req.user.id_user;

  // Récupérer les projets de l'utilisateur
  const sqlProjects = `
    SELECT p.*
    FROM projects p
    JOIN project_members pm ON pm.id_projet = p.id_projet
    WHERE pm.id_user = ?
    ORDER BY p.date_creation DESC
  `;

  db.all(sqlProjects, [userId], (err, projects) => {
    if (err) return res.status(500).json({ message: "Erreur projets" });

    if (!projects || projects.length === 0) return res.json([]);

    const projectIds = projects.map(p => p.id_projet);
    if (projectIds.length === 0) return res.json([]);

    // Préparer les placeholders pour IN (...)
    const placeholders = projectIds.map(() => '?').join(',');

    // Récupérer les tâches avec les noms/prénoms des assignés
    const sqlTasks = `
      SELECT t.*, u.nom, u.prenom
      FROM tasks t
      LEFT JOIN users u ON u.id_user = t.id_user
      WHERE t.id_projet IN (${placeholders})
    `;

    // Récupérer les membres avec email et téléphone
    const sqlMembers = `
      SELECT u.id_user, u.nom, u.prenom, u.email, u.numero_telephone, pm.id_projet
      FROM users u
      JOIN project_members pm ON pm.id_user = u.id_user
      WHERE pm.id_projet IN (${placeholders})
    `;

    db.all(sqlTasks, projectIds, (err, tasks) => {
      if (err) return res.status(500).json({ message: "Erreur tâches" });

      db.all(sqlMembers, projectIds, (err, members) => {
        if (err) return res.status(500).json({ message: "Erreur membres" });

        // Associer tâches et membres à chaque projet
        projects.forEach(project => {
          project.taches = tasks.filter(t => t.id_projet === project.id_projet);
          project.membres = members.filter(m => m.id_projet === project.id_projet);
        });

        res.json(projects);
      });
    });
  });
});



router.post('/', authenticateToken, (req, res) => {
  const { titre, description, statut, delai } = req.body;
  const id_createur = req.user.id_user;

  if (!titre) {
    return res.status(400).json({ message: "Titre requis" });
  }
  const date_creation = new Date().toISOString();

  const query = `
    INSERT INTO projects (id_createur, titre, description, statut, delai, date_creation)
    VALUES (?, ?, ?, ?, ?,?)
  `;

 db.run(query, [id_createur, titre, description, statut || 'A faire', delai, date_creation], function(err) {
  if (err) {
    return res.status(500).json({ message: err.message });
  }

    const projectId = this.lastID;

    // Ajouter automatiquement le créateur comme membre
    db.run(
      `INSERT INTO project_members (id_projet, id_user) VALUES (?, ?)`,
      [projectId, id_createur]
    );

    res.status(201).json({
      message: "Projet créé",
      id_projet: projectId, 
      date_creation
    });
  });
});


router.post('/:id/members', authenticateToken, (req, res) => {
  const projectId = req.params.id;
  const { email } = req.body;

  if (!email) return res.status(400).json({ message: "Email requis" });

  // Vérifier si l'utilisateur existe
  db.get(`SELECT id_user, nom, prenom FROM users WHERE email = ?`, [email], (err, user) => {
    if (err) return res.status(500).json({ message: "Erreur serveur" });
    if (!user) return res.status(404).json({ message: "Utilisateur introuvable" });

    // Vérifier s'il est déjà membre
    db.get(
      `SELECT * FROM project_members WHERE id_projet = ? AND id_user = ?`,
      [projectId, user.id_user],
      (err, existing) => {
        if (existing) return res.status(400).json({ message: "Déjà membre du projet" });

        db.run(
          `INSERT INTO project_members (id_projet, id_user) VALUES (?, ?)`,
          [projectId, user.id_user],
          function(err) {
            if (err) return res.status(500).json({ message: "Erreur ajout membre" });

            res.json({
              message: "Membre ajouté",
              membre: user
            });
          }
        );
      }
    );
  });
});

router.put('/:id', authenticateToken, (req, res) => {
  const projectId = req.params.id;
  const userId = req.user.id_user;
  const { titre, description } = req.body;

  // Vérifier que l'utilisateur est le créateur
  const sql = "SELECT * FROM projects WHERE id_projet = ?";
  db.get(sql, [projectId], (err, projet) => {
    if (err) return res.status(500).json({ message: "Erreur serveur" });
    if (!projet) return res.status(404).json({ message: "Projet non trouvé" });
    if (projet.id_createur !== userId) return res.status(403).json({ message: "Seul le créateur peut modifier" });

    const update = "UPDATE projects SET titre = ?, description = ? WHERE id_projet = ?";
    db.run(update, [titre, description, projectId], (err) => {
      if (err) return res.status(500).json({ message: "Impossible de mettre à jour le projet" });
      res.json({ message: "Projet modifié avec succès" });
    });
  });
});

router.delete('/:id', authenticateToken, (req, res) => {
  const projectId = req.params.id;
  const userId = req.user.id_user;

  // Vérifier que l'utilisateur est le créateur
  db.get("SELECT * FROM projects WHERE id_projet = ?", [projectId], (err, projet) => {
    if (err) return res.status(500).json({ message: "Erreur serveur" });
    if (!projet) return res.status(404).json({ message: "Projet non trouvé" });
    if (projet.id_createur !== userId) return res.status(403).json({ message: "Seul le créateur peut supprimer" });

    // Vérifier qu’aucune tâche n’est assignée
    db.get("SELECT COUNT(*) as count FROM tasks WHERE id_projet = ? AND id_user IS NOT NULL", [projectId], (err, row) => {
      if (err) return res.status(500).json({ message: "Erreur serveur" });
      if (row.count > 0) return res.status(400).json({ message: "Impossible de supprimer, des tâches sont assignées" });

      // Supprimer le projet
      db.run("DELETE FROM projects WHERE id_projet = ?", [projectId], (err) => {
        if (err) return res.status(500).json({ message: "Impossible de supprimer le projet" });
        res.json({ message: "Projet supprimé" });
      });
    });
  });
});


module.exports = router;
