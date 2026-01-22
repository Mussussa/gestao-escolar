const {
  Aluno,
  Turma,
  Curso,
  Disciplina,
  Horario,
  Professor,
  Nota,
  Presenca,
  Aviso,
  Pagamento,
  Sequelize,
} = require("../models");

// Importação segura do Op caso o seu models/index.js não o forneça
const { Op } = require("sequelize");
exports.obterPainelAcademico = async (req, res) => {
  try {
    const usuarioId = req.usuarioId;

    const aluno = await Aluno.findOne({
      where: { usuarioId },
      include: [
        {
          model: Turma,
          as: "turma",
          include: [
            { model: Curso, as: "curso", attributes: ["nome", "duracao_anos"] },
            {
              model: Horario,
              as: "horarios",
              include: [
                { model: Disciplina, as: "disciplina", attributes: ["nome"] },
              ],
            },
          ],
        },
      ],
      // Garante que o JSON venha ordenado por dia e tempo
      order: [
        [
          { model: Turma, as: "turma" },
          { model: Horario, as: "horarios" },
          "dia_semana",
          "ASC",
        ],
        [
          { model: Turma, as: "turma" },
          { model: Horario, as: "horarios" },
          "ordem_tempo",
          "ASC",
        ],
      ],
    });

    if (!aluno)
      return res.status(404).json({ erro: "Perfil de aluno não encontrado." });
    if (!aluno.turmaId)
      return res
        .status(403)
        .json({ erro: "Aluno ainda não vinculado a uma turma." });

    res.json(aluno);
  } catch (error) {
    console.error("Erro no Painel Aluno:", error);
    res.status(500).json({ erro: "Erro ao carregar dados acadêmicos." });
  }
};

exports.obterNotasAluno = async (req, res) => {
  try {
    // 1. Localiza o aluno vinculado ao usuário logado
    const aluno = await Aluno.findOne({ where: { usuarioId: req.usuarioId } });

    if (!aluno) {
      return res.status(404).json({ erro: "Aluno não encontrado." });
    }

    // 2. Captura o ano dos query parameters (ex: /notas?ano=2025)
    const { ano } = req.query;

    // 3. Define o filtro base
    let filtro = { alunoId: aluno.id };

    // 4. Se o ano for fornecido, filtramos pelo intervalo de 01/01 a 31/12 daquele ano
    if (ano) {
      filtro.createdAt = {
        [Op.gte]: new Date(`${ano}-01-01T00:00:00.000Z`),
        [Op.lte]: new Date(`${ano}-12-31T23:59:59.999Z`),
      };
    }

    const notas = await Nota.findAll({
      where: filtro,
      include: [
        {
          model: Disciplina,
          as: "disciplina",
          attributes: ["nome"],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    res.json(notas);
  } catch (error) {
    console.error("Erro no Controller de Notas:", error);
    res.status(500).json({ erro: "Erro ao buscar notas." });
  }
};

exports.obterFaltasAluno = async (req, res) => {
  try {
    const aluno = await Aluno.findOne({ where: { usuarioId: req.usuarioId } });
    if (!aluno) return res.status(404).json({ erro: "Aluno não encontrado." });

    const { ano } = req.query;
    let filtro = { alunoId: aluno.id, status: "F" };

    if (ano) {
      // Dica: Use o campo 'data' diretamente se ele for DATEONLY no banco
      filtro.data = {
        [Op.gte]: `${ano}-01-01`,
        [Op.lte]: `${ano}-12-31`,
      };
    }

    const resumoFaltas = await Presenca.findAll({
      where: filtro,
      attributes: [
        "disciplinaId",
        [Sequelize.fn("COUNT", Sequelize.col("Presenca.id")), "totalFaltas"],
        // ARRAY_AGG cria uma lista com todas as datas das faltas daquela disciplina
        [Sequelize.fn("ARRAY_AGG", Sequelize.col("Presenca.data")), "datasFaltas"],
      ],
      include: [
        { 
          model: Disciplina, 
          as: "disciplina", 
          attributes: ["nome"] 
        }
      ],
      // Importante: No PostgreSQL, campos incluídos devem estar no Group By
      group: ["Presenca.disciplinaId", "disciplina.id", "disciplina.nome"],
    });

    res.json(resumoFaltas);
  } catch (error) {
    console.error("Erro ao buscar faltas:", error);
    res.status(500).json({ erro: "Erro ao carregar resumo de faltas." });
  }
};

exports.obterAvisosAluno = async (req, res) => {
  try {
    const aluno = await Aluno.findOne({ where: { usuarioId: req.usuarioId } });

    if (!aluno) return res.status(404).json({ erro: "Aluno não encontrado." });

    const avisos = await Aviso.findAll({
      where: {
        [Sequelize.Op.or]: [
          { cursoId: null, turmaId: null }, // Avisos para toda a escola
          { cursoId: aluno.cursoId }, // Avisos do curso dele
          { turmaId: aluno.turmaId }, // Avisos da turma dele
        ],
      },
      order: [["createdAt", "DESC"]],
      limit: 10, // Mostrar apenas os 10 mais recentes
    });

    res.json(avisos);
  } catch (error) {
    console.error("Erro ao buscar avisos:", error);
    res.status(500).json({ erro: "Erro ao carregar avisos." });
  }
};

// Adicione esta função ao seu arquivo alunoController.js

exports.obterHistoricoPagamentos = async (req, res) => {
  try {
    // 1. Localiza o aluno vinculado ao usuário
    const aluno = await Aluno.findOne({ where: { usuarioId: req.usuarioId } });

    if (!aluno) {
      return res.status(404).json({ erro: "Perfil de aluno não encontrado." });
    }

    // 2. Atualiza multas antes de mostrar (opcional, mas garante precisão)
    // Se a função aplicarMultasProgressivas estiver no mesmo arquivo, chame-a
    // await aplicarMultasProgressivas();

    // 3. Busca todos os pagamentos
    const pagamentos = await Pagamento.findAll({
      where: { alunoId: aluno.id },
      order: [
        ["ano", "DESC"],
        ["data_vencimento", "DESC"],
      ],
      attributes: [
        "id",
        "mes",
        "ano",
        "valor_original",
        "valor_atual",
        "valor_pago",
        "status",
        "data_vencimento",
        "data_confirmacao",
        "referencia",
        "talao_url",
      ],
    });

    res.json(pagamentos);
  } catch (error) {
    console.error("Erro ao buscar histórico de pagamentos:", error);
    res.status(500).json({ erro: "Erro ao carregar histórico financeiro." });
  }
};
