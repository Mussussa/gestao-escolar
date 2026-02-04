const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const auth = require('../middleware/auth');

// Rota principal de login: http://localhost:5000/api/auth/login
router.post('/login', authController.login);
router.post('/register', authController.register);
router.post("/alterar-senha-obrigatoria", auth, authController.alterarSenhaObrigatoria);
//router.post('/alterar-senha', auth, authController.alterarSenhaVoluntaria);
module.exports = router;