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
    const { vocacional } = req.query; // Filtro: CV3, CV4 ou CV5
    const usuarioId = req.usuarioId; // ID do token

    // 1. Buscar ID do Aluno
    const aluno = await Aluno.findOne({ where: { usuarioId } });
    if (!aluno) return res.status(404).json({ erro: "Aluno não encontrado." });

    // 2. Buscar Notas (de onde sempre levou) e o Resultado Final
    const [notas, resultadosFinais] = await Promise.all([
      Nota.findAll({
        where: { alunoId: aluno.id },
        include: [
          { 
            model: Disciplina, 
            as: "disciplina", 
            where: vocacional ? { vocacional } : {} 
          },
          { 
            model: ConfiguracaoAvaliacao, 
            as: "ConfiguracaoAvaliacao" 
          },
        ],
      }),
      // Pegamos também a tabela nova para ter a MF e o Status oficiais
      ResultadoFinal.findAll({
        where: { alunoId: aluno.id },
      })
    ]);

    // 3. Agrupar Notas por Disciplina e por Teste (Para o aluno saber o que é o quê)
    const disciplinasMap = {};

    notas.forEach((n) => {
      if (!n.disciplina) return;
      const dId = n.disciplinaId;

      if (!disciplinasMap[dId]) {
        disciplinasMap[dId] = {
          id: dId,
          nome: n.disciplina.nome,
          avaliacoes: {} // Agrupar por ID da configuração (Teste 1, Teste 2, etc.)
        };
      }

      const configId = n.configuracaoId;
      
      // Cria o bloco para esse teste específico, se ainda não existir
      if (!disciplinasMap[dId].avaliacoes[configId]) {
        disciplinasMap[dId].avaliacoes[configId] = {
          nome: n.ConfiguracaoAvaliacao?.nome || "Avaliação",
          normal: "-",
          r1: "-",
          r2: "-"
        };
      }

      // Preenche a nota no lugar certo (Teste Normal, R1 ou R2)
      const tipo = n.tipo || "TESTE";
      if (tipo === "TESTE") {
        disciplinasMap[dId].avaliacoes[configId].normal = `${n.valor}%`;
      } else if (tipo === "REAVALIACAO_1") {
        disciplinasMap[dId].avaliacoes[configId].r1 = `${n.valor}%`;
      } else if (tipo === "REAVALIACAO_2") {
        disciplinasMap[dId].avaliacoes[configId].r2 = `${n.valor}%`;
      }
    });

    // 4. Formatar os dados para o Frontend ler direitinho
    const pautaConsolidada = Object.values(disciplinasMap).map(d => {
      // Buscar a Média e o Status Oficial daquele aluno para aquela disciplina
      const resultadoOficial = resultadosFinais.find(r => r.disciplinaId === d.id);

      // Aqui montamos as strings que o frontend vai mostrar, ex: "Teste 1: 50% | Teste 2: 70%"
      const testesStr = Object.values(d.avaliacoes).map(a => `${a.nome}: ${a.normal}`).join("  |  ");
      const r1Str = Object.values(d.avaliacoes).map(a => `${a.nome}: ${a.r1}`).join("  |  ");
      const r2Str = Object.values(d.avaliacoes).map(a => `${a.nome}: ${a.r2}`).join("  |  ");

      return {
        disciplina: d.nome,
        testes: testesStr,
        reav1: r1Str,
        reav2: r2Str,
        // Mostra a média consolidada, ou traço se estiver pendente
        mediaFinal: resultadoOficial?.mediaFinal ? resultadoOficial.mediaFinal : "-",
        // Status oficial consolidado pelo professor
        status: resultadoOficial?.statusFinal || resultadoOficial?.situacao || "Pendente",
      };
    });

    res.json(pautaConsolidada);
  } catch (error) {
    console.error("Erro ao consolidar notas para o aluno:", error);
    res.status(500).json({ erro: "Erro ao carregar o histórico." });
  }
};

exports.obterFaltasAluno = async (req, res) => {
  try {
    // 1. Recebe o nível vocacional
    const { vocacional } = req.query; 

    const aluno = await Aluno.findOne({ where: { usuarioId: req.usuarioId } });
    
    if (!aluno) return res.status(404).json({ erro: "Aluno não encontrado." });

    // 2. Busca presenças filtrando pela Disciplina correta
    const presencas = await Presenca.findAll({
      where: { alunoId: aluno.id },
      include: [{ 
        model: Disciplina, 
        as: "disciplina", 
        attributes: ["nome", "aulas_planejadas", "vocacional"],
        // --- MUDANÇA AQUI ---
        // Filtra as presenças onde a disciplina pertence ao nível vocacional solicitado
        where: vocacional ? { vocacional: vocacional } : {}
      }]
    });

    const resumo = {};

    // 3. Agrupamos os dados
    presencas.forEach(p => {
      // Se a disciplina foi filtrada pelo 'where', p.disciplina existe.
      // Se não bater, o 'inner join' padrão do Sequelize já remove a presença da lista.
      const d = p.disciplina;
      
      if (!resumo[p.disciplinaId]) {
        resumo[p.disciplinaId] = { 
          nome: d?.nome || "Disciplina s/ nome", 
          aulas: d?.aulas_planejadas || 30, 
          f: 0, 
          fj: 0, 
          datas: [] 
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
      // Cálculo de percentagem de presença
      const perc = (((d.aulas - d.f) / d.aulas) * 100).toFixed(0);
      
      return {
        disciplina: d.nome,
        totalAusencias: d.f + d.fj,
        faltasParaReprovacao: d.f,
        justificadas: d.fj,
        percPresenca: `${perc}%`,
        // Regra de negócio: < 50% é crítico
        status: perc >= 50 ? "Regular" : "Crítico", 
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
