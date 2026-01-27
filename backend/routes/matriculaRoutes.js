const express = require("express");
const router = express.Router();
const matriculaController = require("../controllers/matriculaController");
const upload = require("../config/multer");
const {
  Aluno,
  Usuario,
  Turma,
  Curso,
  Nota,
  Pagamento,
  Disciplina, // Faltava este
  ConfiguracaoAvaliacao, 
  sequelize,
} = require("../models");
const { Op } = require("sequelize");
const auth = require("../middleware/auth");
const somenteMatricula = (req, res, next) => {
  if (req.role !== "matricula") {
    return res.status(403).json({ erro: "Acesso restrito à direção." });
  }
  next();
};

// --- ROTAS DO ALUNO/CANDIDATO ---

// 1. Inscrição (Pública)
router.post(
  "/inscrever",
  upload.single("documento"),
  matriculaController.inscreverCandidato,
);
router.get("/cursos", matriculaController.obterCursos);

router.put("/rejeitar/:alunoId", matriculaController.rejeitarMatricula);

router.get("/busca-global", auth, somenteMatricula, matriculaController.buscaGlobal);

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
        "motivo_rejeicao",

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
router.get("/pendentes", auth, somenteMatricula, async (req, res) => {
  try {
    const pendentes = await Usuario.findAll({
      where: { role: "pendente" },
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: Aluno,
          as: "aluno",
          where: {
            status: "pendente", // 🔥 FILTRO: Só traz se o status no Aluno for 'pendente'
          },
          attributes: [
            "id",
            "documento_url",
            "nome",
            "ultima_classe",
            "status",
          ],
        },
      ],
    });
    res.json(pendentes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: "Erro ao listar pendentes" });
  }
});
// 4. Aprovar documento e alocar em turma automaticamente

router.put("/aprovar-doc/:id", auth, somenteMatricula, async (req, res) => {
  const t = await sequelize.transaction();

  try {
    // 1. Localizar o aluno e incluir o curso
    const aluno = await Aluno.findByPk(req.params.id, {
      include: [{ model: Curso, as: "curso" }], // Agora vai funcionar porque importaste o Curso
      transaction: t,
    });

    if (!aluno) {
      await t.rollback();
      return res.status(404).json({ erro: "Aluno não encontrado." });
    }

    // 2. VALIDAÇÃO NOVA: O aluno tem curso escolhido?
    if (!aluno.cursoId) {
      await t.rollback();
      return res.status(400).json({
        erro: "O aluno não selecionou um curso durante a inscrição. Edite o aluno e associe um curso antes de aprovar.",
      });
    }

    // Trava de segurança: Aluno já matriculado
    if (aluno.status === "doc_aprovado" || aluno.turmaId) {
      await t.rollback();
      return res.status(400).json({
        erro: "Este aluno já foi aprovado e alocado anteriormente.",
      });
    }

    // 3. BUSCAR TURMAS
    const turmasDoCurso = await Turma.findAll({
      where: { cursoId: aluno.cursoId }, // Agora sabemos que aluno.cursoId existe
      order: [["createdAt", "ASC"]],
      transaction: t,
    });

    if (!turmasDoCurso || turmasDoCurso.length === 0) {
      await t.rollback();
      return res
        .status(400)
        .json({ erro: "Não existem turmas criadas para o curso deste aluno." });
    }

    // 4. LÓGICA DE ALOCAÇÃO
    let turmaSelecionada = turmasDoCurso.find(
      (turma) => turma.vagas_ocupadas < turma.vagas,
    );

    if (!turmaSelecionada) {
      await t.rollback();
      return res
        .status(400)
        .json({ erro: "Todas as turmas para este curso estão cheias." });
    }

    // 5. ATUALIZAR O USUÁRIO
    const usuario = await Usuario.findByPk(aluno.usuarioId, { transaction: t });
    if (usuario) {
      usuario.role = "aluno";
      await usuario.save({ transaction: t });
    }

    // 6. EFETUAR A MATRÍCULA
    aluno.status = "doc_aprovado";
    aluno.progresso = 100;
    aluno.turmaId = turmaSelecionada.id;
    await aluno.save({ transaction: t });

    // 7. INCREMENTAR VAGA NA TURMA
    await turmaSelecionada.increment("vagas_ocupadas", {
      by: 1,
      transaction: t,
    });

    // ---------------------------------------------------------
    // 8. GERAR PROPINA (Sincronizado com a lógica de faturamento)
    // ---------------------------------------------------------
    const hoje = new Date();
    const anoAtual = hoje.getFullYear();

    // Usar a mesma lógica de formatação de mês da outra função para evitar duplicados
    const mesAtualRaw = hoje.toLocaleString("pt-PT", { month: "long" });
    const mesAtual = mesAtualRaw.charAt(0).toUpperCase() + mesAtualRaw.slice(1);

    // LÓGICA DE PREÇO BASEADA NA DURACÃO (Conforme definiste antes)
    let valorCalculado = 1000.0; // Padrão para cursos curtos
    if (aluno.curso && aluno.curso.duracao_anos === 3) {
      valorCalculado = 2500.0; // Valor para cursos de 3 anos
    }

    // Opcional: Se quiseres aplicar a lógica de Regime aqui também
    if (aluno.curso && aluno.curso.regime === "Semi-presencial") {
      // valorCalculado = ... (ajuste se necessário)
    }

    await Pagamento.create(
      {
        alunoId: aluno.id,
        mes: mesAtual,
        ano: anoAtual,
        valor_original: valorCalculado,
        valor_atual: valorCalculado,
        status: "pendente",
        tipo_mes: "lectivo",
        data_vencimento: new Date(anoAtual, hoje.getMonth(), 10),
        referencia: `MAT-${aluno.id.substring(0, 4)}-${Date.now().toString().slice(-4)}`,
      },
      { transaction: t },
    );

    await t.commit();

    res.json({
      mensagem: "Matrícula concluída e primeira propina gerada!",
      dados: {
        aluno: aluno.nome,
        turma: turmaSelecionada.nome,
        curso: aluno.curso ? aluno.curso.nome : "N/A",
      },
    });
  } catch (err) {
    if (t) await t.rollback();
    console.error("Erro na aprovação/alocação:", err);
    res.status(500).json({ erro: "Erro interno no processo de matrícula." });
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


router.get("/pesquisa-academica", auth, somenteMatricula, async (req, res) => {
  try {
    const { busca } = req.query;

    // Criamos um objeto de filtro dinâmico
    let filtroWhere = {};

    if (busca) {
      const condicoes = [
        { nome: { [Op.iLike]: `%${busca}%` } }
      ];

      // Verificamos se o que foi digitado é um formato válido de UUID
      // para evitar o erro de "operator does not exist: uuid"
      const isUUID = /^[0-9a-fA-F-]{36}$/.test(busca);
      
      if (isUUID) {
        condicoes.push({ id: busca });
      }

      filtroWhere = { [Op.or]: condicoes };
    }

    const alunos = await Aluno.findAll({
      where: filtroWhere,
      include: [
        { model: Curso, as: "curso" },
        { model: Turma, as: "turma" },
        { 
          model: Nota, 
          as: "notas",
          include: [
            { model: Disciplina, as: "disciplina" },
            { model: ConfiguracaoAvaliacao, as: "ConfiguracaoAvaliacao" }
          ]
        },
        { model: Pagamento, as: "pagamentos" }
      ],
      order: [["nome", "ASC"]]
    });

    res.json(alunos);
  } catch (error) {
    console.error("Erro na pesquisa acadêmica:", error);
    res.status(500).json({ erro: "Erro interno na busca." });
  }
});

module.exports = router;
