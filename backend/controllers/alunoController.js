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
  ConfiguracaoAvaliacao,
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
            { model: Curso, as: "curso", attributes: ["nome", "duracao_anos" , "regime"] },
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

// Importe o utilitário de cálculo no topo do arquivo

// Função de cálculo (caso não queira importar, pode colar esta lógica no topo do arquivo)
const calcularMediaFinal = (notas, exame, rec) => {
  const mf = notas.reduce((acc, n) => acc + n.valor * (n.peso / 100), 0);

  let mediaFinal = mf;
  let situacao = "";

  if (mf < 10) {
    situacao = "Excluído";
  } else {
    // Se tem exame
    const notaExame = Number(exame) || 0;
    const notaRec = Number(rec) || 0;

    mediaFinal = (mf + Math.max(notaExame, notaRec)) / 2;

    if (mediaFinal >= 10) {
      situacao = "Alcançou";
    } else if (notaExame < 10 && notaRec === 0) {
      situacao = "Admitido a Rec.";
    } else {
      situacao = "Não Alcançou";
    }
  }

  return {
    mf: mf.toFixed(1),
    mediaFinal: mediaFinal.toFixed(1),
    situacao,
  };
};

exports.obterNotasAlunoConsolidado = async (req, res) => {
  try {
    const aluno = await Aluno.findOne({
      where: { usuarioId: req.usuarioId },
      include: [
        {
          model: Nota,
          as: "notas",
          include: [
            { model: Disciplina, as: "disciplina" },
            { model: ConfiguracaoAvaliacao, as: "ConfiguracaoAvaliacao" },
          ],
        },
      ],
    });

    if (!aluno) return res.status(404).json({ erro: "Aluno não encontrado." });

    // 1. Agrupar notas por disciplina
    const disciplinasMap = {};

    aluno.notas.forEach((n) => {
      const dId = n.disciplinaId;
      if (!disciplinasMap[dId]) {
        disciplinasMap[dId] = {
          nome: n.disciplina?.nome,
          avaliacoes: [],
        };
      }
      disciplinasMap[dId].avaliacoes.push({
        nome: n.ConfiguracaoAvaliacao?.nome,
        valor: Number(n.valor),
        peso: Number(n.ConfiguracaoAvaliacao?.peso || 0),
      });
    });

    // 2. Gerar resultado consolidado baseado em percentagem
    const resultado = Object.values(disciplinasMap).map((d) => {
      // Cálculo da Média Final (MF) ponderada
      // MF = SOMA(nota * peso) / 100
      const mf = d.avaliacoes.reduce((acc, curr) => {
        return acc + curr.valor * (curr.peso / 100);
      }, 0);

      const status = mf >= 80 ? "Alcançou" : "Não Alcançou";

      return {
        disciplina: d.nome,
        // Lista os valores das notas para exibição ex: "80 | 45 | 60"
        testes: d.avaliacoes.map((a) => `${a.valor}%`).join(" | "),
        mediaFinal: mf.toFixed(2),
        status: status,
        detalhes: d.avaliacoes, // Envia os pesos se o front precisar mostrar
      };
    });

    res.json(resultado);
  } catch (error) {
    console.error("Erro ao consolidar notas:", error);
    res.status(500).json({ erro: error.message });
  }
};

exports.obterFaltasAluno = async (req, res) => {
  try {
    // 1. Busca o aluno apenas para pegar o ID dele
    const aluno = await Aluno.findOne({ where: { usuarioId: req.usuarioId } });
    
    if (!aluno) return res.status(404).json({ erro: "Aluno não encontrado." });

    // 2. Busca todas as presenças/faltas desse aluno (Removemos o include do Aluno)
    const presencas = await Presenca.findAll({
      where: { alunoId: aluno.id },
      include: [{ 
        model: Disciplina, 
        as: "disciplina", 
        attributes: ["nome", "aulas_planejadas"] 
      }]
    });

    const resumo = {};

    // 3. Agrupamos os dados
    presencas.forEach(p => {
      const d = p.disciplina;
      if (!resumo[p.disciplinaId]) {
        resumo[p.disciplinaId] = { 
          nome: d?.nome || "Disciplina s/ nome", 
          aulas: d?.aulas_planejadas || 30, 
          f: 0, fj: 0, datas: [] 
        };
      }
      
      if (p.status === "F") {
        resumo[p.disciplinaId].f++;
        resumo[p.disciplinaId].datas.push(p.data);
      } else if (p.status === "FJ") {
        resumo[p.disciplinaId].fj++;
      }
    });

    // 4. Calculamos a porcentagem final
const resultado = Object.values(resumo).map(d => {
  // Aqui, d.fj NÃO entra na conta, logo, a presença fica maior.
  const perc = (((d.aulas - d.f) / d.aulas) * 100).toFixed(0);
  
  return {
    disciplina: d.nome,
    totalAusencias: d.f + d.fj, // Total de vezes que não foi à aula
    faltasParaReprovacao: d.f,   // Apenas as que contam para o limite legal
    justificadas: d.fj,
    percPresenca: `${perc}%`,
    status: perc >= 75 ? "Regular" : "Crítico", // Geralmente o limite é 75%
    datas: d.datas
  };
});

    res.json(resultado);
  } catch (error) {
    console.error("Erro no controller de faltas:", error);
    res.status(500).json({ erro: "Erro ao processar faltas." });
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
