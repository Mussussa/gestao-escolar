const { Turma, Professor, Disciplina, Curso , Configuracao  , Horario , Usuario , Aviso} = require('../models');
const fs = require('fs'); // Necessário para apagar o arquivo físico
const path = require('path');
const Joi = require("joi");
const sequelize = require('../config/database');
const { gerarHoraInicio } = require('../utils/calculadoraHorario');
const { Op, Sequelize } = require("sequelize");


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
  // 1. Definição do Schema de Validação
  const schema = Joi.object({
    nome: Joi.string().min(3).trim().required().messages({
      "string.min": "O nome deve ter pelo menos 3 caracteres.",
      "any.required": "O nome é obrigatório."
    }),
    email: Joi.string().email().lowercase().required().messages({
      "string.email": "Formato de e-mail inválido.",
      "any.required": "O e-mail é obrigatório."
    }),
    telefone: Joi.string().min(9).max(15).required().messages({
      "string.min": "O telefone deve ter pelo menos 9 dígitos.",
      "any.required": "O telefone é obrigatório."
    }),
    especialidade: Joi.string().required().messages({
      "any.required": "A especialidade é obrigatória."
    }),
    nivel_academico: Joi.string().required().messages({
      "any.required": "O nível académico é obrigatório."
    })
  });

  // 2. Validar req.body (antes da transação)
  const { error, value } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ erro: error.details[0].message });
  }

  // 3. Verificar se o arquivo BI foi enviado (Multer)
  if (!req.file) {
    return res.status(400).json({ erro: "O arquivo BI é obrigatório." });
  }

  const t = await sequelize.transaction(); 
  try {
    const { nome, email, telefone, especialidade, nivel_academico } = value;

    // 4. Verificar duplicidade manual (opcional, mas bom para mensagens claras)
    const professorExistente = await Professor.findOne({ where: { email } });
    if (professorExistente) {
      await t.rollback();
      return res.status(400).json({ erro: "Este e-mail já está cadastrado para um professor." });
    }

    // 5. Gerar Login Automático
    const senhaPadrao = "teacher_2026";
    const usernameGerado = `${nome.split(' ')[0].toLowerCase()}${telefone.slice(-4)}`;

    // 6. Criar Professor
    const novoProfessor = await Professor.create({
      nome,
      email,
      telefone,
      especialidade,
      nivel_academico,
      bi: req.file.filename
    }, { transaction: t });

    // 7. Criar Usuário vinculado
    // Lembre-se: O hash da senha é feito pelo hook 'beforeSave' no model Usuario
    await Usuario.create({
      username: usernameGerado,
      email,
      senha: senhaPadrao,
      role: 'professor',
      professorId: novoProfessor.id,
      deve_alterar_senha: true 
    }, { transaction: t });

    await t.commit();

    res.status(201).json({ 
      mensagem: "Professor e Login criados com sucesso!", 
      acesso: {
        usuario: usernameGerado,
        senha_temporaria: senhaPadrao
      }
    });

  } catch (e) { 
    if (t) await t.rollback();
    console.error("Erro ao registrar professor:", e);
    
    if (e.name === 'SequelizeUniqueConstraintError') {
       return res.status(400).json({ erro: "E-mail, Telefone ou Username já em uso." });
    }

    res.status(500).json({ erro: "Erro interno ao processar cadastro." });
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







exports.salvarDisciplinas = async (req, res) => {
  // 1. Definição do Schema de Validação
  const schema = Joi.object({
    cursoId: Joi.string().uuid().required().messages({
      "string.guid": "ID do curso inválido.",
      "any.required": "O ID do curso é obrigatório."
    }),
    disciplinas: Joi.array().items(
      Joi.object({
        id: Joi.string().uuid().allow(null, ""), // UUID opcional para novas disciplinas
        nome: Joi.string().trim().required().messages({
          "any.required": "O nome da disciplina é obrigatório."
        }),
        carga_horaria: Joi.number().integer().min(1).default(1),
        aulas_planejadas: Joi.number().integer().min(1).default(30),
        tipo: Joi.string().valid("Geral", "Técnica", "Prática").default("Geral"),
        vocacional: Joi.string().valid("4", "5", "6").required().messages({
          "any.only": "O nível vocacional deve ser 4, 5 ou 6.",
          "any.required": "O nível vocacional é obrigatório."
        })
      })
    ).required()
  });

  // 2. Executar Validação
  const { error, value } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ erro: error.details[0].message });
  }

  const { cursoId, disciplinas: disciplinasRecebidas } = value;
  const t = await sequelize.transaction();

  try {
    const idsProcessados = [];

    // 

    for (const dispData of disciplinasRecebidas) {
      let disciplina;

      // 3. Tentar encontrar por ID (Sincronização)
      if (dispData.id) {
        disciplina = await Disciplina.findByPk(dispData.id, { transaction: t });
      }

      if (disciplina) {
        // Atualizar existente
        await disciplina.update({ ...dispData, cursoId }, { transaction: t });
      } else {
        // Criar nova ou buscar por Nome + Curso + Vocacional (Evita duplicados nominais)
        const [novaDisciplina] = await Disciplina.findOrCreate({
          where: { 
            nome: dispData.nome, 
            cursoId: cursoId,
            vocacional: dispData.vocacional
          },
          defaults: { 
            ...dispData,
            id: undefined, // Deixa o UUID ser gerado pelo banco
            cursoId 
          },
          transaction: t,
        });
        disciplina = novaDisciplina;
      }
      
      idsProcessados.push(disciplina.id);
    }

    // 4. ELIMINAÇÃO: Remove disciplinas do curso que não vieram na lista do Frontend
    // Isso garante que a grade curricular no banco seja idêntica à do Frontend
    await Disciplina.destroy({
      where: {
        cursoId: cursoId,
        id: { [Op.notIn]: idsProcessados }
      },
      transaction: t
    });

    await t.commit();

    // 5. Retornar lista limpa e ordenada
    const listaNova = await Disciplina.findAll({ 
      where: { cursoId }, 
      order: [['vocacional', 'ASC'], ['nome', 'ASC']] 
    });

    return res.json({
      mensagem: "Grade curricular atualizada com sucesso!",
      disciplinas: listaNova
    });

  } catch (err) {
    if (t) await t.rollback();
    console.error("Erro ao salvar disciplinas:", err);
    res.status(500).json({ erro: "Erro interno ao processar a grade curricular." });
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

// Salva ou atualiza um tempoe("joi");

exports.salvarHorario = async (req, res) => {
  try {
    // 1. Definição do Schema de Validação
    const schema = Joi.object({
      turmaId: Joi.string().uuid().required().messages({
        "string.guid": "ID da turma inválido.",
        "any.required": "A turma é obrigatória."
      }),
      professorId: Joi.string().uuid().allow(null, "").messages({
        "string.guid": "ID do professor inválido."
      }),
      disciplinaId: Joi.string().uuid().allow(null, "").messages({
        "string.guid": "ID da disciplina inválido."
      }),
      dia_semana: Joi.number().integer().min(1).max(7).required().messages({
        "number.min": "Dia da semana deve ser entre 1 (Segunda) e 7 (Domingo).",
        "any.required": "O dia da semana é obrigatório."
      }),
      ordem_tempo: Joi.number().integer().min(1).max(10).required().messages({
        "any.required": "A ordem do tempo (ex: 1º tempo) é obrigatória."
      }),
      periodo: Joi.string().valid("Manhã", "Tarde", "Noite").required().messages({
        "any.only": "O período deve ser Manhã, Tarde ou Noite."
      })
    });

    // 2. Validar req.body
    const { error, value } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({ erro: error.details[0].message });
    }

    const { turmaId, professorId, dia_semana, ordem_tempo, periodo, disciplinaId } = value;

    // 3. CALCULA A HORA AUTOMATICAMENTE
    // Assumindo que a função gerarHoraInicio está disponível no escopo
    const hora_inicio = gerarHoraInicio(periodo, ordem_tempo);

    // 4. VALIDAÇÃO DE CONFLITO: Professor em duas turmas ao mesmo tempo?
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

      if (conflitoProfessor && conflitoProfessor.turmaId !== turmaId) {
        return res.status(400).json({ 
          erro: `Conflito: O professor já tem aula na turma ${conflitoProfessor.turma.nome} neste horário.` 
        });
      }
    }

    // 

    // 5. UPSERT (Cria ou Atualiza o slot)
    const [horario, criado] = await Horario.findOrCreate({
      where: { turmaId, dia_semana, ordem_tempo, periodo },
      defaults: { 
        ...value, 
        hora_inicio 
      }
    });

    if (!criado) {
      await horario.update({ 
        ...value, 
        hora_inicio 
      });
    }

    // 6. RETORNO OTIMIZADO (Com nomes para o Frontend)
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
    res.status(500).json({ erro: "Erro interno ao processar horário: " + e.message });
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

exports.obterAviso = async (req, res) => {
  try {
    const usuario = await Usuario.findOne({ where: { id: req.usuarioId } });

    if (!usuario) return res.status(404).json({ erro: "usuario não encontrado." });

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



exports.removerAviso = async (req, res) => {
  try {
    // 1. Esquema de Validação para Parâmetros (req.params)
    const schema = Joi.object({
      id: Joi.string().uuid().required().messages({
        "string.guid": "O identificador do aviso é inválido.",
        "any.required": "O ID do aviso é obrigatório para a remoção."
      })
    });

    // 2. Validar req.params
    const { error, value } = schema.validate(req.params);

    if (error) {
      return res.status(400).json({ erro: error.details[0].message });
    }

    const { id } = value;

    // 3. Executar a remoção
    const deletado = await Aviso.destroy({ where: { id } });

    if (!deletado) {
      return res.status(404).json({ erro: "Aviso não encontrado ou já removido." });
    }

    res.json({ mensagem: "Aviso removido com sucesso!" });

  } catch (error) {
    console.error("Erro ao remover aviso:", error);
    res.status(500).json({ erro: "Erro interno ao tentar remover o aviso." });
  }
};