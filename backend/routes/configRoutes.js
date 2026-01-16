const express = require('express');
const router = express.Router();
const configController = require('../controllers/configController');
const auth = require('../middleware/auth');

// Middleware extra apenas para esta rota
const somenteDono = (req, res, next) => {
  if (req.role !== 'configuracoes') {
    return res.status(403).json({ erro: "Acesso restrito ao dono do sistema." });
  }
  next();
};

// Rota para buscar as configurações
router.get('/', auth, somenteDono, configController.obterConfiguracao);

// Rota para salvar/atualizar
router.post('/',auth, somenteDono, configController.salvarConfiguracao);

module.exports = router;