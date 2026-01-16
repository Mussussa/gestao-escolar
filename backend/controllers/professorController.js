const { Horario, Turma, Aluno, Nota, Presenca, Disciplina } = require("../models");

// 1. Ver o horário do próprio professor
exports.getMeusHorarios = async (req, res) => {
  try {
    const { professorId } = req.params;
    const horarios = await Horario.findAll({
      where: { professorId },
      include: [
        { model: Turma, as: 'turma', attributes: ['nome', 'id'] },
        { model: Disciplina, as: 'disciplina', attributes: ['nome', 'id'] }
      ],
      order: [['dia_semana', 'ASC'], ['ordem_tempo', 'ASC']]
    });
    res.json(horarios);
  } catch (e) {
    res.status(400).json({ erro: e.message });
  }
};

// 2. Listar alunos de uma turma específica para lançar notas/faltas
exports.getAlunosPorTurma = async (req, res) => {
  try {
    const { turmaId } = req.params;
    const alunos = await Aluno.findAll({
      where: { turmaId },
      order: [['nome', 'ASC']]
    });
    res.json(alunos);
  } catch (e) {
    res.status(400).json({ erro: e.message });
  }
};

// 3. Lançar Notas em Massa
exports.salvarNotas = async (req, res) => {
  try {
    const { notas } = req.body; // Array de objetos: [{alunoId, valor, tipo, disciplinaId}]
    await Nota.bulkCreate(notas, { updateOnDuplicate: ["valor"] });
    res.json({ mensagem: "Notas lançadas com sucesso!" });
  } catch (e) {
    res.status(400).json({ erro: e.message });
  }
};


const XLSX = require("xlsx");

// --- REGISTO DE PRESENÇAS MANUAIS ---
// professorController.js -> Verifique se está assim:
exports.salvarPresencas = async (req, res) => {
  try {
    const { presencas } = req.body; 
    // O Sequelize vai criar ou atualizar se houver conflito de aluno/disciplina/data
    await Presenca.bulkCreate(presencas, { 
      updateOnDuplicate: ["status"] 
    });
    res.json({ mensagem: "Chamada salva com sucesso!" });
  } catch (e) {
    res.status(400).json({ erro: "Erro ao salvar presenças: " + e.message });
  }
};

// --- GERAR MODELO DE EXCEL PARA O PROFESSOR ---
exports.gerarModeloFaltas = async (req, res) => {
  try {
    const { turmaId, disciplinaId } = req.params;
    
    const alunos = await Aluno.findAll({
      where: { turmaId },
      order: [['nome', 'ASC']],
      attributes: ['id', 'nome', 'numero_chamada']
    });

    // Criamos os dados para a planilha
    const dados = alunos.map(a => ({
      "ID (Não mexer)": a.id,
      "Nº": a.numero_chamada,
      "Nome do Aluno": a.nome,
      "Presença (P ou F)": "P", // Padrão é Presente
      "Data (YYYY-MM-DD)": new Date().toISOString().split('T')[0]
    }));

    const ws = XLSX.utils.json_to_sheet(dados);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Lista de Chamada");

    // Gerar buffer para envio
    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
    
    res.setHeader('Content-Disposition', 'attachment; filename=modelo_faltas.xlsx');
    res.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);

  } catch (e) {
    res.status(400).json({ erro: "Erro ao gerar modelo" });
  }
};

// --- IMPORTAR PLANILHA PREENCHIDA ---
exports.importarFaltasPlanilha = async (req, res) => {
  try {
    if (!req.files || !req.files.planilha) {
      return res.status(400).json({ erro: "Nenhum ficheiro enviado" });
    }

    const { disciplinaId } = req.body;
    const arquivo = req.files.planilha;
    const workbook = XLSX.read(arquivo.data, { type: "buffer" });
    const nomeFolha = workbook.SheetNames[0];
    const dados = XLSX.utils.sheet_to_json(workbook.Sheets[nomeFolha]);

    // Mapeamos os dados do Excel para o formato do Banco
    const presencasParaSalvar = dados.map(linha => ({
      alunoId: linha["ID (Não mexer)"],
      disciplinaId: disciplinaId,
      status: linha["Presença (P ou F)"].toUpperCase() === "F" ? "F" : "P",
      data: linha["Data (YYYY-MM-DD)"]
    }));

    await Presenca.bulkCreate(presencasParaSalvar, { updateOnDuplicate: ["status"] });

    res.json({ mensagem: `Sucesso! ${presencasParaSalvar.length} presenças processadas.` });
  } catch (e) {
    res.status(500).json({ erro: "Erro ao processar planilha: " + e.message });
  }
};