const { Turma, Professor, Disciplina, Curso , Configuracao} = require('../models');
const fs = require('fs'); // Necessário para apagar o arquivo físico
const path = require('path');



exports.obterProfessores = async (req, res) => {
  try {
    // Busca todos os cursos cadastrados no banco
    const Professor = await Professor.findAll({
      attributes: ['id', 'nome'], // Retorna apenas o que é necessário
      order: [['nome', 'ASC']]    // Organiza por ordem alfabética
    });

    // Se não houver cursos, retorna array vazio para evitar erro no Frontend
    if (!Professor || Professor.length === 0) {
      return res.status(200).json([]);
    }

    res.json(Professor);
  } catch (e) {
    console.error("Erro ao buscar professores:", e);
    res.status(400).json({ erro: e.message });
  }
};
exports.obtercurso = async (req, res) => {
  try {
    // Busca todos os cursos cadastrados no banco
    const cursos = await Curso.findAll({
      attributes: ['id', 'nome'], // Retorna apenas o que é necessário
      order: [['nome', 'ASC']]    // Organiza por ordem alfabética
    });

    // Se não houver cursos, retorna array vazio para evitar erro no Frontend
    if (!cursos || cursos.length === 0) {
      return res.status(200).json([]);
    }

    res.json(cursos);
  } catch (e) {
    console.error("Erro ao buscar cursos:", e);
    res.status(400).json({ erro: e.message });
  }
};


// turmas
exports.obterturmas = async (req, res) => {
  try {
    // Busca todas as turmas cadastradas no banco
    const turmas = await Turma.findAll({
      attributes: ['id', 'nome'], // Retorna apenas o que é necessário
      order: [['nome', 'ASC']]    // Organiza por ordem alfabética
    });

    // Se não houver turmas, retorna array vazio para evitar erro no Frontend
    if (!turmas || turmas.length === 0) {
      return res.status(200).json([]);
    }

    res.json(turmas);
  } catch (e) {
    console.error("Erro ao buscar turmas:", e);
    res.status(400).json({ erro: e.message });
  }
};

// Buscar apenas os Professores para o Select
exports.obterProfessores = async (req, res) => {
  try {
    const professores = await Professor.findAll({
      attributes: ['id', 'nome'], // Envia apenas o UUID e o Nome
      order: [['nome', 'ASC']]
    });
    res.json(professores);
  } catch (e) {
    res.status(500).json({ erro: "Erro ao carregar professores: " + e.message });
  }
};



// ja ser consumido no frontend (post)
// 2. Registar Professor
exports.registarProfessor = async (req, res) => {
  try {
    // 1. Criamos um objeto com os dados que vieram do formulário (req.body)
    const dadosParaSalvar = { ...req.body };

    // 2. Se o Multer processou um arquivo, adicionamos o nome dele ao campo 'bi'
    // fazemos isso ANTES de criar no banco de dados
    if (req.file) {
      dadosParaSalvar.bi = req.file.filename; 
    }

    // 3. Agora sim, criamos o registro no banco com todos os dados (incluindo o PDF)
    const professor = await Professor.create(dadosParaSalvar);

    res.status(201).json({ 
      mensagem: "Professor registado com sucesso!", 
      professor 
    });

  } catch (e) { 
    // Captura erros de validação (como e-mail duplicado)
    console.error("Erro ao registrar professor:", e);
    const mensagemErro = e.errors ? e.errors[0].message : e.message;
    res.status(400).json({ erro: mensagemErro });
  }
};

// 3. Criar Turma
exports.criarTurma = async (req, res) => {
  try {
    // Importante: cursoId aqui DEVE ser o UUID que veio do banco quando criaste o curso
    const { nome, cursoId, turno, ano_lectivo, professorId } = req.body;
    
    const turma = await Turma.create({ 
      nome, 
      cursoId, // Referência UUID para Curso
      professorId, // Referência UUID para Professor (Diretor de Turma)
      turno, 
      ano_lectivo 
    });
    
    res.status(201).json(turma);
  } catch (e) { 
    res.status(400).json({ erro: e.message }); 
  }
};



exports.deletarProfessor = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Buscar o professor para saber o nome do arquivo PDF (campo bi)
    const professor = await Professor.findByPk(id);

    if (!professor) {
      return res.status(404).json({ erro: "Professor não encontrado." });
    }

    // 2. Apagar o arquivo PDF da pasta se ele existir
    if (professor.bi) {
      const caminhoArquivo = path.join(__dirname, '..', 'uploads', 'professor', professor.bi);
      if (fs.existsSync(caminhoArquivo)) {
        fs.unlinkSync(caminhoArquivo); // Remove o arquivo físico
      }
    }

    // 3. Deletar do Banco de Dados
    await professor.destroy();

    res.json({ mensagem: `Professor ${professor.nome} removido com sucesso!` });
  } catch (e) {
    res.status(400).json({ erro: "Erro ao deletar: " + e.message });
  }
};