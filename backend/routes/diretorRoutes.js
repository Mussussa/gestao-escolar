const express = require('express');
const router = express.Router();
const diretorController = require('../controllers/diretorController');
const upload = require('../config/multer');
const auth = require('../middleware/auth');
const somenteDiretor = (req, res, next) => {
  if (req.role !== 'admin' && req.role !== 'configuracoes') { // Dono geralmente pode ver o do diretor
    return res.status(403).json({ erro: "Acesso restrito à direção." });
  }
  next();
};

// Rotas do Diretor
router.get('/cursos', auth, somenteDiretor, diretorController.obtercurso);
router.get('/turmas', auth, somenteDiretor, diretorController.obterturmas);
router.get('/professores', auth, somenteDiretor, diretorController.obterProfessores);
// O nome aqui deve ser 'bi'
router.post('/professores', auth, upload.single('bi'),  somenteDiretor, diretorController.registarProfessor);
router.post('/turmas', auth, somenteDiretor, diretorController.criarTurma);

router.delete('/professores/:id', auth, somenteDiretor, diretorController.deletarProfessor);
// Gestão de Horários
router.get('/horarios/:turmaId', auth, somenteDiretor, diretorController.obterHorarioTurma);
router.post('/horarios', auth, somenteDiretor, diretorController.salvarHorario);
router.post('/disciplinas', auth, somenteDiretor, diretorController.salvarDisciplinas);
router.get('/disciplinas', auth, somenteDiretor, diretorController.buscarDisciplinas);

// backend/routes/diretorRoutes.js
router.get("/usuarios-pendentes", auth,somenteDiretor ,diretorController.listarPendentes);
router.post("/aprovar-professor", auth,somenteDiretor ,diretorController.aprovarComoProfessor);

module.exports = router;