const { Turma, Professor, Disciplina, Curso , Configuracao  , Horario , Usuario , Aviso} = require('../models');
const fs = require('fs'); // Necessário para apagar o arquivo físico
const path = require('path');
const sequelize = require('../config/database');
const { gerarHoraInicio } = require('../utils/calculadoraHorario');



// exports.obterProfessores = async (req, res) => {
//   try {
//     // Busca todos os cursos cadastrados no banco
//     const professores = await Professor.findAll({
//       attributes: ['id', 'nome'], // Retorna apenas o que é necessário
//       order: [['nome', 'ASC']]    // Organiza por ordem alfabética
//     });

//     // Se não houver cursos, retorna array vazio para evitar erro no Frontend
//     if (!professores || professores.length === 0) {
//       return res.status(200).json([]);
//     }

//     res.json(professores);
//   } catch (e) {
//     console.error("Erro ao buscar professores:", e);
//     res.status(400).json({ erro: e.message });
//   }
// };
exports.obtercurso = async (req, res) => {
  try {
    // Busca todos os cursos cadastrados no banco
    const cursos = await Curso.findAll({
      attributes: ['id', 'nome' , 'regime'], // Retorna apenas o que é necessário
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
// Alteração na função obterturmas
exports.obterturmas = async (req, res) => {
  try {
    const turmas = await Turma.findAll({
      attributes: ['id', 'nome', 'turno', 'cursoId'],
      // ADICIONE ISTO: Incluir o Curso para saber o REGIME
      include: [
        { model: Curso, as: 'curso', attributes: ['nome', 'regime'] }
      ],
      order: [['nome', 'ASC']]
    });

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
      attributes: ['id', 'nome' , 'email'], // Envia apenas o UUID e o Nome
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
  const t = await sequelize.transaction(); // Inicia a transação
  try {

    const { nome, email, telefone, especialidade, nivel_academico } = req.body;

    const professorExistente = await Professor.findOne({ where: { email } });
    
    if (professorExistente) {
      return res.status(400).json({ 
        erro: "Este email já está cadastrado para um professor." 
      });
    }
    
    // 1. Verificar se o arquivo BI foi enviado
    if (!req.file) {
      return res.status(400).json({ erro: "O arquivo BI é obrigatório." });
    }

    // 2. Gerar dados de Login Automático
    const senhaPadrao = "teacher_2026";
    // O username será o primeiro nome + os últimos 4 dígitos do telefone
    const usernameGerado = `${nome.split(' ')[0].toLowerCase()}${telefone.slice(-4)}`;

    // 3. Criar o registro do Professor Primeiro
    const novoProfessor = await Professor.create({
      nome,
      email: email,
      telefone,
      especialidade,
      nivel_academico,
      bi: req.file.filename
    }, { transaction: t });

    // 4. Criar o Usuário de Login vinculado ao Professor
    // Nota: O hook 'beforeCreate' no seu model cuidará do hash da senha automaticamente
    const novoUsuario = await Usuario.create({
      username: usernameGerado,
      email: email,
      senha: senhaPadrao, // O model vai criptografar isso!
      role: 'professor',
      professorId: novoProfessor.id,
      deve_alterar_senha: true // Obriga a troca no primeiro login
    }, { transaction: t });

    await t.commit();

    // 5. Retornar sucesso com as credenciais para o Diretor anotar
    res.status(201).json({ 
      mensagem: "Professor e Login criados com sucesso!", 
      professor: novoProfessor,
      acesso: {
        usuario: usernameGerado,
        senha_temporaria: senhaPadrao
      }
    });

  } catch (e) { 
    console.error("Erro ao registrar professor e login:", e);
    
    // Tratamento amigável para duplicidade
    if (e.name === 'SequelizeUniqueConstraintError') {
       return res.status(400).json({ erro: "Este E-mail, Telefone ou Username já existe no sistema." });
    }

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

// Dentro do useEffect, a chamada deve ser assim:
exports.buscarDisciplinas = async (req, res) => {
  try {
    const { cursoId } = req.query;

    let filtro = {};
    
    // Verifica se cursoId existe e se não é a string "undefined" ou "null"
    if (cursoId && cursoId !== 'undefined' && cursoId !== 'null') {
      filtro = { where: { cursoId } };
    }

    console.log(cursoId)

    const disciplinas = await Disciplina.findAll({
      ...filtro,
      order: [['nome', 'ASC']]
    });

    res.json(disciplinas);
  } catch (e) {
    console.error("Erro ao buscar disciplinas:", e);
    res.status(500).json({ erro: "Erro interno ao buscar disciplinas" });
  }
};



const { Op } = require('sequelize');

exports.salvarDisciplinas = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { cursoId, disciplinas } = req.body;

    if (!cursoId) throw new Error("É necessário selecionar um curso.");

    const disciplinasRecebidas = disciplinas || [];
    const idsProcessados = [];

    // 1. Sincronizar (Criar ou Atualizar)
    for (const dispData of disciplinasRecebidas) {
      let disciplina;

      // Se o dado já vem com um ID de UUID válido (longo), tentamos atualizar por ele
      if (dispData.id && dispData.id.length > 30) { 
        disciplina = await Disciplina.findByPk(dispData.id, { transaction: t });
      }

      if (disciplina) {
        // Se achou pelo ID, atualiza os campos (nome, carga horária, etc)
        await disciplina.update({ ...dispData, cursoId }, { transaction: t });
      } else {
        // Se NÃO tem ID ou não achou no banco, faz o findOrCreate pelo Nome + Curso
        const [novaDisciplina] = await Disciplina.findOrCreate({
          where: { 
            nome: dispData.nome, 
            cursoId: cursoId ,
            vocacional: dispData.vocacional
          },
          defaults: { 
            ...dispData, 
            id: undefined, // IMPORTANTE: Remove o ID vindo do front para o banco gerar um novo
            aulas_planejadas: dispData.aulas_planejadas || 30,
            cursoId 
          },
          transaction: t,
        });
        disciplina = novaDisciplina;
      }
      
      idsProcessados.push(disciplina.id);
    }

    // 2. Eliminar (Apenas as disciplinas DESTE curso que foram removidas da lista no Frontend)
    await Disciplina.destroy({
      where: {
        cursoId: cursoId,
        id: { [Op.notIn]: idsProcessados }
      },
      transaction: t
    });

    await t.commit();

    // 3. Retornar a lista atualizada
    const listaNova = await Disciplina.findAll({ where: { cursoId }, order: [['nome', 'ASC']] });

    return res.json({
      mensagem: "Disciplinas do curso atualizadas com sucesso!",
      disciplinas: listaNova
    });

  } catch (error) {
    console.error("Erro ao salvar disciplinas:", error);
    if (t) await t.rollback();
    res.status(400).json({ erro: error.message });
  }
};


//Horario



// Retorna o horário completo de uma turma
exports.obterHorarioTurma = async (req, res) => {
  try {
    const horarios = await Horario.findAll({
      where: { turmaId: req.params.turmaId },
      include: [
        { model: Professor, as: 'professor', attributes: ['nome'] },
        { model: Disciplina, as: 'disciplina', attributes: ['nome', 'carga_horaria'] }
      ],
      order: [['dia_semana', 'ASC'], ['ordem_tempo', 'ASC']]
    });
    res.json(horarios);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
};

// Salva ou atualiza um tempo de aula com validação
exports.salvarHorario = async (req, res) => {
  try {
    const { turmaId, professorId, dia_semana, ordem_tempo, periodo, disciplinaId } = req.body;

    // 1. CALCULA A HORA AUTOMATICAMENTE (Baseado no turno e tempo)
    const hora_inicio = gerarHoraInicio(periodo, ordem_tempo);

    // 2. VALIDAÇÃO DE CONFLITO: O professor já está ocupado?
    // Fazemos isso ANTES de salvar para evitar erros de integridade
    if (professorId) {
      const conflitoProfessor = await Horario.findOne({
        where: {
          professorId,
          dia_semana,
          ordem_tempo,
          periodo
        },
        include: [{ model: Turma, as: 'turma' }]
      });

      // Se achou aula do professor em outra turma no mesmo horário
      if (conflitoProfessor && conflitoProfessor.turmaId !== turmaId) {
        return res.status(400).json({ 
          erro: `Conflito: O professor já tem aula na turma ${conflitoProfessor.turma.nome} neste horário.` 
        });
      }
    }

    // 3. UPSERT (Cria ou Atualiza o slot)
    // Procuramos pelo slot único: Turma + Dia + Tempo + Período
    const [horario, criado] = await Horario.findOrCreate({
      where: { turmaId, dia_semana, ordem_tempo, periodo },
      defaults: { 
        ...req.body, 
        hora_inicio // Garante que a hora calculada seja salva no novo registro
      }
    });

    if (!criado) {
      // Se já existia, atualizamos com os novos dados (novo professor ou disciplina)
      await horario.update({ 
        ...req.body, 
        hora_inicio // Garante que a hora se mantenha correta na atualização
      });
    }

    // 4. RETORNO OTIMIZADO
    // Buscamos novamente para incluir os nomes da disciplina/professor para o frontend
    const horarioCompleto = await Horario.findByPk(horario.id, {
      include: [
        { model: Professor, as: 'professor', attributes: ['nome'] },
        { model: Disciplina, as: 'disciplina', attributes: ['nome'] }
      ]
    });

    res.json({ 
      mensagem: "Horário salvo com sucesso!", 
      horario: horarioCompleto 
    });

  } catch (e) {
    console.error("Erro ao salvar horário:", e);
    res.status(400).json({ erro: e.message });
  }
};

// Retorna todas as disciplinas
exports.obterdisciplinas  = async (req, res) => {
  try {
    // Busca todos os cursos cadastrados no banco
    const disciplinas = await Disciplina.findAll({
      attributes: ['id', 'nome'], // Retorna apenas o que é necessário
      order: [['nome', 'ASC']]    // Organiza por ordem alfabética
    });

    // Se não houver disciplinas, retorna array vazio para evitar erro no Frontend
    if (!disciplinas || disciplinas.length === 0) {
      return res.status(200).json([]);
    }

    res.json(disciplinas);
  } catch (e) {
    console.error("Erro ao buscar disciplinas:", e);
    res.status(400).json({ erro: e.message });
  }
};


// Backend: controller.js (ou similar)

exports.obterDisciplinasPorCurso = async (req, res) => {
  try {
    const { cursoId } = req.query; // Recebe o ID do curso via Query String

    const whereCondition = cursoId ? { cursoId } : {};

    const disciplinas = await Disciplina.findAll({
      where: whereCondition,
      attributes: ['id', 'nome', 'carga_horaria'], // Importante trazer a carga horária
      order: [['nome', 'ASC']]
    });

    res.json(disciplinas);
  } catch (e) {
    console.error("Erro ao buscar disciplinas:", e);
    res.status(500).json({ erro: e.message });
  }
};




// Usuario pentente => professorRoutes



// 1. Listar usuários que se cadastraram e estão sem cargo
exports.listarPendentes = async (req, res) => {
  try {
    const pendentes = await Usuario.findAll({ where: { role: 'pendente' } });
    res.json(pendentes);
  } catch (error) {
    //console.error("Erro ao buscar usuários pendentes:", error);
    res.status(500).json({ erro: "Erro ao buscar pendentes" });
  }
};

// 2. Aprovar usuário como Professor
exports.aprovarComoProfessor = async (req, res) => {
  try {
    const { usuarioId, professorId } = req.body; 
    // usuarioId: ID do usuário 'pendente'
    // professorId: ID do cadastro de professor que o diretor já fez anteriormente

    await Usuario.update(
      { role: 'professor', professorId: professorId },
      { where: { id: usuarioId } }
    );

    res.json({ mensagem: "Usuário agora é um Professor oficial!" });
  } catch (error) {
    res.status(500).json({ erro: "Erro ao vincular professor" });
  }
};


// Postar novo aviso
exports.criarAviso = async (req, res) => {
  try {
    const { titulo, conteudo, prioridade, cursoId, turmaId } = req.body;
    const novoAviso = await Aviso.create({
      titulo,
      conteudo,
      prioridade,
      cursoId: cursoId || null,
      turmaId: turmaId || null
    });
    res.status(201).json(novoAviso);
  } catch (error) {
    console.error("Erro ao postar aviso." , error)
    res.status(400).json({ erro: "Erro ao postar aviso." });
  }
};

// Remover aviso
exports.removerAviso = async (req, res) => {
  try {
    const { id } = req.params;
    await Aviso.destroy({ where: { id } });
    res.json({ mensagem: "Aviso removido com sucesso!" });
  } catch (error) {
    res.status(400).json({ erro: "Erro ao remover aviso." });
  }
};