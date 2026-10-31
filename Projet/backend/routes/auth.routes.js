require('dotenv').config();

const express = require('express');
const router = express.Router();
const db = require('../database');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const SECRET_KEY = process.env.JWT_SECRET;


router.post('/register', async (req, res) => {
    const { nom, prenom, email, password, date_naissance, numero_telephone } = req.body;

    if (!nom || !prenom || !email || !password) {
        return res.status(400).json({ message: "Champs obligatoires manquants" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const sql = `INSERT INTO users (nom, prenom, email, password, date_naissance, numero_telephone)
                 VALUES (?, ?, ?, ?, ?, ?)`;

    db.run(sql, [nom, prenom, email, hashedPassword, date_naissance, numero_telephone], function(err) {
        if (err) {
            return res.status(500).json({ message: "Email déjà utilisé ou erreur serveur" });
        }
        res.status(201).json({ message: "Utilisateur créé avec succès" });
    });
});


router.post('/login', (req, res) => {
    const { email, password } = req.body;

    const sql = `SELECT * FROM users WHERE email = ?`;

    db.get(sql, [email], async (err, user) => {
        if (err || !user) {
            return res.status(400).json({ message: "Utilisateur non trouvé" });
        }

        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ message: "Mot de passe incorrect" });
        }

        const token = jwt.sign(
            { id_user: user.id_user, email: user.email ,numero_telephone: user.numero_telephone,},
            SECRET_KEY,
            { expiresIn: "2h" }
        );

        res.json({
            message: "Connexion réussie",
            token,
            user: {
                id_user: user.id_user,
                nom: user.nom,
                prenom: user.prenom,
                email: user.email,numero_telephone: user.numero_telephone
            }
        });
    });
});

module.exports = router;
