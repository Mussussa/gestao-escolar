// backend/controllers/matriculaController.js
const { Aluno, Usuario,Curso, sequelize } = require("../models");
const bcrypt = require("bcryptjs");

exports.inscreverCandidato = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const { 
      nome, username, senha, 
      email, ultima_classe, 
      telefone_emergencia, contato_nome, tipo_sanguineo,
      cursoId,
      alergias, // Pegando do req.body
    } = req.body;

    // 1. Verificar se o username já existe
    const usuarioExistente = await Usuario.findOne({ where: { username } });
    
    if (usuarioExistente) {
      // Se o usuário existe, cancelamos a transação e paramos aqui
      await t.rollback(); 
      return res.status(400).json({ erro: "Este nome de usuário já está em uso." });
    }

    // 2. Criar o Usuário
    const novoUsuario = await Usuario.create({
      username,
      email: email,
      senha: senha, 
      role: 'pendente',
      deve_alterar_senha: false
    }, { transaction: t });

    const documentoPath = req.file ? req.file.path : null;

    // 3. Criar o registro do Aluno vinculado
    // IMPORTANTE: cursoId e turno devem ser salvos no ALUNO, não no usuário
    const novoAluno = await Aluno.create({
      nome,
      ultima_classe,
      telefone_emergencia,
      contato_nome,
      tipo_sanguineo,
      cursoId,    // Vincula o curso
     // turno,      // Vincula o turno
      usuarioId: novoUsuario.id,
      documento_url: documentoPath,
      status: 'pendente',
      pago: false,
      alergias, // Salvando alergias no banco
    }, { transaction: t });

    // Se tudo deu certo, confirma no banco
    await t.commit();

    res.status(201).json({ 
      mensagem: "Inscrição realizada com sucesso!",
      alunoId: novoAluno.id
    });

  } catch (error) {
    // Se a transação ainda não foi finalizada (commit/rollback), desfazemos aqui
    if (t && !t.finished) {
        await t.rollback();
    }
    console.error("Erro na matrícula:", error);
    res.status(500).json({ erro: "Falha ao processar matrícula." });
  }
};

exports.obterCursos = async (req, res) => {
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

exports.rejeitarMatricula = async (req, res) => {
  try {
    const { alunoId } = req.params;
    const { motivo } = req.body; // Recebemos o motivo do Frontend

    if (!motivo) {
      return res.status(400).json({ erro: "É obrigatório informar o motivo da rejeição." });
    }

    const aluno = await Aluno.findByPk(alunoId);

    if (!aluno) {
      return res.status(404).json({ erro: "Candidato não encontrado." });
    }

    // Atualiza o status e salva o motivo
    aluno.status = 'rejeitado';
    aluno.motivo_rejeicao = motivo;
    
    await aluno.save();

    res.json({ mensagem: "Candidato rejeitado. O motivo ficará visível para ele." });

  } catch (error) {
    console.error("Erro ao rejeitar:", error);
    res.status(500).json({ erro: "Erro ao processar rejeição." });
  }
};