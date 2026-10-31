const express = require('express');
const router = express.Router();
const db = require('../database');
const authenticateToken = require('../middleware/auth.middleware');


// Récupérer toutes les tâches non terminées avec info utilisateur
router.get('/', authenticateToken, (req, res) => {
  const sql = `
    SELECT t.id_tache, t.titre, t.statut, t.id_user, u.nom, u.prenom
    FROM tasks t
    JOIN users u ON t.id_user = u.id_user
    WHERE t.statut != 'Terminé'
    ORDER BY t.id_tache DESC
  `;
  db.all(sql, [], (err, rows) => {
    if (err) return res.status(500).json({ message: "Erreur serveur" });
    res.json(rows);
  });
});

// Marquer une tâche comme terminée et mettre à jour le statut du projet
router.put('/:id/complete', authenticateToken, (req, res) => {
  const id_tache = req.params.id;
  const userId = req.user.id_user; // récupéré depuis le token

  // Vérifier que l'utilisateur est bien assigné à la tâche
  const sqlTask = "SELECT * FROM tasks WHERE id_tache = ? AND id_user = ?";
  db.get(sqlTask, [id_tache, userId], (err, task) => {
    if (err) return res.status(500).json({ message: "Erreur serveur" });
    if (!task) return res.status(403).json({ message: "Vous ne pouvez pas modifier cette tâche" });

    // Marquer la tâche comme terminée
    const updateTask = "UPDATE tasks SET statut = 'Terminé' WHERE id_tache = ?";
    db.run(updateTask, [id_tache], (err) => {
      if (err) return res.status(500).json({ message: "Impossible de mettre à jour la tâche" });

      // Vérifier l'avancement du projet
      const sqlProjectTasks = "SELECT statut FROM tasks WHERE id_projet = ?";
      db.all(sqlProjectTasks, [task.id_projet], (err, tasks) => {
        if (err) return res.status(500).json({ message: "Erreur récupération tâches du projet" });

        // Calcul du nouveau statut du projet
        let projetStatut = 'A faire';
        const total = tasks.length;
        const done = tasks.filter(t => t.statut === 'Terminé').length;

        if (total > 0 && done === total) {
          projetStatut = 'Terminé';
        } else if (done > 0) {
          projetStatut = 'En cours';
        }


        // Mettre à jour le projet
        const updateProject = "UPDATE projects SET statut = ? WHERE id_projet = ?";
        db.run(updateProject, [projetStatut, task.id_projet], (err) => {
          if (err) return res.status(500).json({ message: "Impossible de mettre à jour le projet" });

          res.json({ message: "Tâche terminée et statut du projet mis à jour", statutProjet: projetStatut });
        });
      });
    });
  });
});


// Créer une nouvelle tâche
router.post('/', authenticateToken, (req, res) => {
  const { titre, description, id_projet } = req.body;

  if (!titre || !id_projet) {
    return res.status(400).json({ message: "Champs manquants" });
  }

  const insertTaskSql = `
    INSERT INTO tasks (titre, description, statut, id_projet)
    VALUES (?, ?, 'A faire', ?)
  `;

  db.run(insertTaskSql, [titre, description || null, id_projet], function(err) {
    if (err) return res.status(500).json({ message: "Erreur création tâche" });

    // vérifier statut projet
    const updateProjectSql = `
      UPDATE projects
      SET statut = 'En cours'
      WHERE id_projet = ? AND statut = 'Terminé'
    `;

    db.run(updateProjectSql, [id_projet], (err2) => {
      if (err2) {
        console.error("Erreur MAJ statut projet", err2);
      }

      res.status(201).json({
        id_tache: this.lastID,
        titre,
        description,
        statut: 'A faire',
        id_projet
      });
    });
  });
});

router.put('/:id/assign', authenticateToken, (req, res) => {
  const id_tache = req.params.id;
  const { id_user } = req.body;
  const currentUserId = req.user.id_user;

  // Récupérer la tâche
  db.get(`SELECT * FROM tasks WHERE id_tache = ?`, [id_tache], (err, task) => {
    if (err) return res.status(500).json({ message: "Erreur serveur" });
    if (!task) return res.status(404).json({ message: "Tâche introuvable" });

    // Vérifier que la tâche n'est PAS déjà assignée
    if (task.id_user) {
      return res.status(400).json({ message: "Tâche déjà assignée" });
    }

    // Vérifier que celui qui assigne est membre du projet
    db.get(
      `SELECT * FROM project_members WHERE id_projet = ? AND id_user = ?`,
      [task.id_projet, currentUserId],
      (err, member) => {
        if (err) return res.status(500).json({ message: "Erreur serveur" });
        if (!member) return res.status(403).json({ message: "Vous n'êtes pas membre du projet" });

        // Vérifier que l'utilisateur choisi est membre du projet
        db.get(
          `SELECT * FROM project_members WHERE id_projet = ? AND id_user = ?`,
          [task.id_projet, id_user],
          (err, validUser) => {
            if (err) return res.status(500).json({ message: "Erreur serveur" });
            if (!validUser) return res.status(400).json({ message: "Utilisateur non membre du projet" });

            // Assigner la tâche
            db.run(
              `UPDATE tasks SET id_user = ? WHERE id_tache = ?`,
              [id_user, id_tache],
              function(err) {
                if (err) return res.status(500).json({ message: "Impossible d'assigner" });

                // 🔥 Récupérer la tâche mise à jour AVEC nom/prénom
                const sql = `
                  SELECT t.*, u.nom, u.prenom
                  FROM tasks t
                  LEFT JOIN users u ON u.id_user = t.id_user
                  WHERE t.id_tache = ?
                `;

                db.get(sql, [id_tache], (err, updatedTask) => {
                  if (err) return res.status(500).json({ message: "Erreur récupération tâche" });

                  res.json(updatedTask);
                });
              }
            );

          }
        );
      }
    );
  });
});

router.put('/:id/unassign', authenticateToken, (req, res) => {
  const id_tache = req.params.id;
  const currentUserId = req.user.id_user;

  const sql = `
    SELECT t.id_tache, t.statut, p.id_createur
    FROM tasks t
    JOIN projects p ON p.id_projet = t.id_projet
    WHERE t.id_tache = ?
  `;

  db.get(sql, [id_tache], (err, task) => {
    if (err) return res.status(500).json({ message: "Erreur serveur" });
    if (!task) return res.status(404).json({ message: "Tâche non trouvée" });

    //Seul le créateur du projet peut désassigner
    if (task.id_createur !== currentUserId) {
      return res.status(403).json({ message: "Seul le créateur du projet peut désassigner" });
    }

    if (task.statut === 'Terminé') {
      return res.status(400).json({ message: "Tâche déjà terminée" });
    }

    const update = `UPDATE tasks SET id_user = NULL WHERE id_tache = ?`;

    db.run(update, [id_tache], (err) => {
      if (err) return res.status(500).json({ message: "Erreur mise à jour" });
      res.json({ message: "Tâche désassignée par le créateur" });
    });
  });
});

router.delete('/:id', authenticateToken, (req, res) => {
  const taskId = req.params.id;

  db.get("SELECT * FROM tasks WHERE id_tache = ?", [taskId], (err, tache) => {
    if (err) return res.status(500).json({ message: "Erreur serveur" });
    if (!tache) return res.status(404).json({ message: "Tâche non trouvée" });
    if (tache.id_user || tache.statut === 'Terminé') {
      return res.status(400).json({ message: "Impossible de supprimer une tâche assignée ou terminée" });
    }

    db.run("DELETE FROM tasks WHERE id_tache = ?", [taskId], (err) => {
      if (err) return res.status(500).json({ message: "Impossible de supprimer la tâche" });
      res.json({ message: "Tâche supprimée" });
    });
  });
});

module.exports = router;
