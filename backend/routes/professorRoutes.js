const express = require("express");
const router = express.Router();
const professorController = require("../controllers/professorController");

const authMiddleware = require("../middleware/auth"); // Importa o segurança

// Todas as rotas abaixo agora exigem o Token
router.use(authMiddleware);

// Rota para o professor ver sua grade de aulas semanal
router.get("/horarios/:professorId", professorController.getMeusHorarios);

// Rota para listar alunos de uma turma específica
router.get("/turma/:turmaId/alunos", professorController.getAlunosPorTurma);

// Rota para salvar notas (ACS/ACP)
router.post("/notas", professorController.salvarNotas);

// Rota para salvar faltas (Chamada diária)
router.post("/presencas", professorController.salvarPresencas);

// Rota para exportar modelo de planilha de faltas (Excel)
router.get("/turma/:turmaId/disciplina/:disciplinaId/modelo-faltas", professorController.gerarModeloFaltas);

// Rota para importar a planilha preenchida
router.post("/importar-faltas", professorController.importarFaltasPlanilha);

module.exports = router;