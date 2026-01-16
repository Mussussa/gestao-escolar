const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Rota principal de login: http://localhost:5000/api/auth/login
router.post('/login', authController.login);
router.post('/register', authController.register);

module.exports = router;