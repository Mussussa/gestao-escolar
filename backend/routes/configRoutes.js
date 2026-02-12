const express = require('express');
const router = express.Router();
const configController = require('../controllers/configController');
const auth = require('../middleware/auth');

// Middleware corrigido para acessar req.user ou req.usuario (depende do seu auth.js)
const somenteDono = (req, res, next) => {
  // Ajuste 'req.user' se o seu middleware auth salvar em 'req.usuario'
  const usuario = req.usuarioId || req.role !== 'configuracoes'; 
  
  if (!usuario || usuario.role !== 'configuracoes') {
    return res.status(403).json({ erro: "Acesso restrito ao dono do sistema." });
  }
  next();
};

router.get('/', auth, somenteDono, configController.obterConfiguracao);
router.post('/', auth, somenteDono, configController.salvarConfiguracao);

module.exports = router;