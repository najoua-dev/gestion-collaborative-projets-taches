const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = 3000;

// Middlewares globaux
app.use(cors());
app.use(bodyParser.json());

// Base de données
const db = require('./database');

// Routes
const authRoutes = require('./routes/auth.routes');
const tasksRoutes = require('./routes/tasks.routes');
const projectRoutes = require('./routes/projects.routes');
const authenticateToken = require('./middleware/auth.middleware');

// Routes publiques (login / register)
app.use('/api/auth', authRoutes);

app.use('/api/tasks', authenticateToken, tasksRoutes);

app.use('/api/projects', projectRoutes);


// Lancement serveur
app.listen(PORT, () => {
    console.log(`Serveur démarré sur : http://localhost:${PORT}`);
});
