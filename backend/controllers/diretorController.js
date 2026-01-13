const { Turma, Professor, Disciplina, Curso } = require('../models');

// 1. Criar Curso
exports.criarCurso = async (req, res) => {
  try {
    // O ID será gerado automaticamente como UUID pelo Model
    const curso = await Curso.create(req.body);
    res.status(201).json(curso);
  } catch (e) { 
    res.status(400).json({ erro: e.message }); 
  }
};

// 2. Registar Professor
exports.registarProfessor = async (req, res) => {
  try {
    // O ID do professor será um UUID único
    const professor = await Professor.create(req.body);
    res.status(201).json({ mensagem: "Professor registado!", professor });
  } catch (e) { 
    res.status(400).json({ erro: e.message }); 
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