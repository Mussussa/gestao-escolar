const express = require('express');
const router = express.Router();
const diretorController = require('../controllers/diretorController');

// Rotas do Diretor
router.post('/cursos', diretorController.criarCurso);
router.post('/professores', diretorController.registarProfessor);
router.post('/turmas', diretorController.criarTurma);

module.exports = router;