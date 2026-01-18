// backend/controllers/matriculaController.js
const { Aluno, Usuario,Curso, sequelize } = require("../models");
const bcrypt = require("bcryptjs");

exports.inscreverCandidato = async (req, res) => {
  // Iniciamos uma transação para garantir que ou cria TUDO ou não cria NADA
  const t = await sequelize.transaction();

  try {
    const { 
      nome, username, senha, 
      email, ultima_classe, 
      telefone_emergencia, contato_nome, tipo_sanguineo 
    } = req.body;

    // 1. Verificar se o username já existe
    const usuarioExistente = await Usuario.findOne({ where: { username } });
    if (usuarioExistente) {
      return res.status(400).json({ erro: "Este nome de usuário já está em uso." });
    }

    // 2. Criar o Usuário
    //const hashedPassword = await bcrypt.hash(senha, 10);
    const novoUsuario = await Usuario.create({
      username,
      email: email,
      senha: senha, // Assumindo que a senha está sendo passada em texto plano (não criptografada)
      role: 'pendente',
      deve_alterar_senha: false
    }, { transaction: t });

    // 3. Preparar o caminho do arquivo
    // req.file.path contém o caminho completo gerado pelo seu Multer dinâmico
    const documentoPath = req.file ? req.file.path : null;

    // 4. Criar o registro do Aluno vinculado
    const novoAluno = await Aluno.create({
      nome,
    ultima_classe,
      telefone_emergencia,
      contato_nome,
      tipo_sanguineo,
      usuarioId: novoUsuario.id,
      documento_url: documentoPath, // Ex: uploads/matriculas/matricula-nome-data.pdf
      status: 'pendente',
      pago: false
    }, { transaction: t });

    // Se chegou até aqui sem erros, confirma as alterações no banco
    await t.commit();

    res.status(201).json({ 
      mensagem: "Inscrição realizada com sucesso! Faça login para acompanhar seu progresso.",
      alunoId: novoAluno.id,
      documento: req.file ? req.file.filename : "Nenhum arquivo enviado"
    });

  } catch (error) {
    // Se der erro, desfaz qualquer criação (usuário ou aluno)
    await t.rollback();
    console.error("Erro na matrícula:", error);
    res.status(500).json({ erro: "Falha ao processar matrícula. Tente novamente." });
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