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
  Op,
  Sequelize,
} = require("../models");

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
              include: [{ model: Disciplina, as: "disciplina", attributes: ["nome"] }]
            }
          ]
        }
      ],
      // Garante que o JSON venha ordenado por dia e tempo
      order: [
        [{ model: Turma, as: 'turma' }, { model: Horario, as: 'horarios' }, 'dia_semana', 'ASC'],
        [{ model: Turma, as: 'turma' }, { model: Horario, as: 'horarios' }, 'ordem_tempo', 'ASC']
      ]
    });

    if (!aluno) return res.status(404).json({ erro: "Perfil de aluno não encontrado." });
    if (!aluno.turmaId) return res.status(403).json({ erro: "Aluno ainda não vinculado a uma turma." });

    res.json(aluno);
  } catch (error) {
    console.error("Erro no Painel Aluno:", error);
    res.status(500).json({ erro: "Erro ao carregar dados acadêmicos." });
  }
};

exports.obterNotasAluno = async (req, res) => {
  try {
    const aluno = await Aluno.findOne({ where: { usuarioId: req.usuarioId } });

    const notas = await Nota.findAll({
      where: { alunoId: aluno.id },
      include: [{ model: Disciplina, as: "disciplina", attributes: ["nome"] }],
      order: [["createdAt", "DESC"]],
    });

    res.json(notas);
  } catch (error) {
    res.status(500).json({ erro: "Erro ao buscar notas." });
  }
};

exports.obterFaltasAluno = async (req, res) => {
  try {
    const aluno = await Aluno.findOne({ where: { usuarioId: req.usuarioId } });

    if (!aluno) return res.status(404).json({ erro: "Aluno não encontrado." });

    const resumoFaltas = await Presenca.findAll({
      where: {
        alunoId: aluno.id,
        status: "F",
      },
      attributes: [
        "disciplinaId",
        // MUDANÇA AQUI: Usamos o nome da tabela no COUNT para evitar ambiguidade
        [Sequelize.fn("COUNT", Sequelize.col("Presenca.id")), "totalFaltas"],
      ],
      include: [
        {
          model: Disciplina,
          as: "disciplina",
          attributes: ["nome"],
        },
      ],
      // MUDANÇA AQUI: Garantimos que o Group By use o caminho completo
      group: ["Presenca.disciplinaId", "disciplina.id"],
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
