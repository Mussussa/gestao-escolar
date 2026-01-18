const express = require('express');
const router = express.Router();
const matriculaController = require('../controllers/matriculaController');
const upload = require('../config/multer'); 
const { Aluno, Usuario } = require('../models');

// --- ROTAS DO ALUNO/CANDIDATO ---

// 1. Inscrição (Pública)
router.post('/inscrever', upload.single('documento'), matriculaController.inscreverCandidato);
router.get('/cursos', matriculaController.obterCursos);

// 2. Buscar status do aluno logado (Usada no Componente StatusMatricula)
router.get('/meu-status/:usuarioId', async (req, res) => {
  try {
    const { Aluno } = require('../models');
    
    const aluno = await Aluno.findOne({ 
      where: { usuarioId: req.params.usuarioId },
      // AQUI VOCÊ ESCOLHE OS CAMPOS:
      attributes: [
        'nome', 
        'progresso', 
        'status', 
        'ultima_classe', 
        'pago',
        'escola_anterior',
        'tipo_sanguineo',
        'alergias',
        'contato_nome',
        'telefone_emergencia',
        
        'createdAt'
      ] 
    });

    if (!aluno) return res.status(404).json({ erro: "Aluno não encontrado" });
    
    res.json(aluno);
  } catch (err) {
    console.error("Erro ao buscar status:", err);
    res.status(500).json({ erro: "Erro ao buscar status" });
  }
});

// --- ROTAS DO DIRETOR (GESTÃO) ---

// 3. Listar todos os pendentes (Para a tabela do Diretor)
// No React: api.get('/matricula/pendentes')
router.get('/pendentes', async (req, res) => {
  try {
    const pendentes = await Usuario.findAll({
      where: { role: 'pendente' },
      order: [['createdAt', 'DESC']],
      include: [{
        model: Aluno,
        as: 'aluno', // Use o 'alias' que está definido no seu arquivo de associações
        attributes: ['id','documento_url', 'nome', 'ultima_classe'] // Escolha os campos do aluno que quer levar
      }]
    });
    res.json(pendentes);
  } catch (err) {
    res.status(500).json({ erro: "Erro ao listar pendentes" });
  }
});

// 4. Aprovar Documento (Mudar de 25% para 50%)
router.put('/aprovar-doc/:id', async (req, res) => {
  try {
    const aluno = await Aluno.findByPk(req.params.id);
    if (!aluno) return res.status(404).json({ erro: "Aluno não encontrado" });

    aluno.status = 'doc_aprovado';
    aluno.progresso = 100;
    await aluno.save();

    res.json({ mensagem: "Documento aprovado com sucesso!" });
  } catch (err) {
    res.status(500).json({ erro: "Erro ao aprovar documento" });
  }
});

module.exports = router;