const express = require("express");
const router = express.Router();
const matriculaController = require("../controllers/matriculaController");
const upload = require("../config/multer");
const { Aluno, Usuario, Turma, sequelize } = require("../models");

// --- ROTAS DO ALUNO/CANDIDATO ---

// 1. Inscrição (Pública)
router.post(
  "/inscrever",
  upload.single("documento"),
  matriculaController.inscreverCandidato
);
router.get("/cursos", matriculaController.obterCursos);

// 2. Buscar status do aluno logado (Usada no Componente StatusMatricula)
router.get("/meu-status/:usuarioId", async (req, res) => {
  try {
    const { Aluno } = require("../models");

    const aluno = await Aluno.findOne({
      where: { usuarioId: req.params.usuarioId },
      // AQUI VOCÊ ESCOLHE OS CAMPOS:
      attributes: [
        "nome",
        "progresso",
        "status",
        "ultima_classe",
        "pago",
        "escola_anterior",
        "tipo_sanguineo",
        "alergias",
        "contato_nome",
        "telefone_emergencia",

        "createdAt",
      ],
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
router.get("/pendentes", async (req, res) => {
  try {
    const pendentes = await Usuario.findAll({
      where: { role: "pendente" },
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: Aluno,
          as: "aluno", // Use o 'alias' que está definido no seu arquivo de associações
          attributes: ["id", "documento_url", "nome", "ultima_classe"], // Escolha os campos do aluno que quer levar
        },
      ],
    });
    res.json(pendentes);
  } catch (err) {
    res.status(500).json({ erro: "Erro ao listar pendentes" });
  }
});
// 4. Aprovar documento e alocar em turma automaticamente





router.put("/aprovar-doc/:id", async (req, res) => {
  const t = await sequelize.transaction();

  try {
    // 1. Localizar o aluno e garantir que temos o cursoId e turno
    const aluno = await Aluno.findByPk(req.params.id, { transaction: t });

//     // ADICIONE ESTE LOG AQUI:
// console.log("--- DEBUG ALUNO ---");
// console.log("ID pesquisado:", req.params.id);
// console.log("Aluno encontrado:", aluno ? "SIM" : "NÃO");
// if (aluno) {
//   console.log("Dados brutos (JSON):", aluno.toJSON());
//   console.log("cursoId:", aluno.cursoId);
//   console.log("turno:", aluno.turno);
// }
// console.log("-------------------");
    
    if (!aluno) {
      await t.rollback();
      return res.status(404).json({ erro: "Aluno não encontrado." });
    }

    // Trava de segurança: Aluno já alocado
    if (aluno.status === "doc_aprovado" || aluno.turmaId) {
      await t.rollback();
      return res.status(400).json({ 
        mensagem: "Aluno já alocado no sistema!",
        erro: "Este aluno já foi aprovado e alocado anteriormente." 
      });
    }

    // 2. BUSCAR TODAS AS TURMAS do curso do aluno no turno escolhido
    // Ordenamos pela criação para preencher a "Turma A" antes da "Turma B"
    const turmasDoCurso = await Turma.findAll({
      where: {
        cursoId: aluno.cursoId,
        //turno: aluno.turno || 'Manhã'
      },
      order: [["createdAt", "ASC"]],
      transaction: t,
    });

    // 3. VERIFICAÇÃO DE EXISTÊNCIA
    if (!turmasDoCurso || turmasDoCurso.length === 0) {
      await t.rollback();
      return res.status(400).json({
        erro: "Configuração Incompleta",
        detalhes: `Não existem turmas cadastradas para o curso ID ${aluno.cursoId} no turno .`
      });
    }

    // 4. LÓGICA DE ALOCAÇÃO (Encontrar a primeira com vaga)
    let turmaSelecionada = null;

    for (const turma of turmasDoCurso) {
      if (turma.vagas_ocupadas < turma.vagas) {
        turmaSelecionada = turma;
        break; // Encontrou uma vaga, para o loop
      }
    }

    // 5. SE NENHUMA TURMA TIVER VAGA
    if (!turmaSelecionada) {
      await t.rollback();
      return res.status(400).json({
        erro: "Curso Lotado",
        detalhes: `Todas as turmas para este curso estão lotadas (${turmasDoCurso.length} turmas analisadas).`
      });
    }

    // 6. EFETUAR A ALOCAÇÃO
    aluno.status = "doc_aprovado";
    aluno.progresso = 100;
    aluno.turmaId = turmaSelecionada.id; 
    await aluno.save({ transaction: t });

    // Incrementa a vaga na turma selecionada
    await turmaSelecionada.increment("vagas_ocupadas", {
      by: 1,
      transaction: t,
    });

    await t.commit();

    res.json({
      mensagem: "Documento aprovado e aluno alocado com sucesso!",
      dados: {
        aluno: aluno.nome,
        curso_id: aluno.cursoId,
        turma_alocada: turmaSelecionada.nome,
        turno: turmaSelecionada.turno,
        vagas_restantes_na_turma: turmaSelecionada.vagas - (turmaSelecionada.vagas_ocupadas + 1),
      },
    });

  } catch (err) {
    if (t) await t.rollback();
    console.error("Erro na alocação:", err);
    res.status(500).json({ erro: "Erro interno no processo de alocação." });
  }
});

// backend/routes/matriculaRoutes.js

router.get("/turmas-alocadas", async (req, res) => {
  try {
    const turmas = await Turma.findAll({
      include: [
        {
          model: Aluno,
          as: "alunos", // Certifique-se que o alias está correto no seu Model de Turma
          where: { status: "doc_aprovado" },
          required: false, // Para mostrar a turma mesmo que ela esteja vazia
        },
      ],
      order: [["nome", "ASC"]],
    });
    res.json(turmas);
  } catch (error) {
    console.error("Erro ao buscar alunos por turma:", error);
    res.status(500).json({ erro: "Erro ao buscar alunos por turma" });
  }
});

module.exports = router;
