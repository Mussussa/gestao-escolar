const express = require('express');
const router = express.Router();
const configController = require('../controllers/configController');

// Rota para buscar as configurações
router.get('/', configController.obterConfiguracao);

// Rota para salvar/atualizar
router.post('/', configController.salvarConfiguracao);

module.exports = router;