const express = require('express');
const router = express.Router();
const diretorController = require('../controllers/diretorController');
const upload = require('../config/multer');

// Rotas do Diretor
router.get('/cursos', diretorController.obtercurso);
router.get('/turmas', diretorController.obterturmas);
router.get('/professores', diretorController.obterProfessores);
// O nome aqui deve ser 'bi'
router.post('/professores', upload.single('bi'), diretorController.registarProfessor);
router.post('/turmas', diretorController.criarTurma);

router.delete('/professores/:id', diretorController.deletarProfessor);

module.exports = router;