const { Usuario, Professor, Aluno } = require("../models");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

exports.login = async (req, res) => {
  try {
    // console.log("Dados recebidos no Body:", req.body);
    if (!req.body || Object.keys(req.body).length === 0) {
      return res
        .status(400)
        .json({ erro: "Dados de login não recebidos pelo servidor." });
    }
    const { username, senha } = req.body;

    // 1. Busca o usuário incluindo as duas associações possíveis (Professor ou Aluno)
    const usuario = await Usuario.findOne({
      where: { username },
      include: [
        { model: Professor, as: "professor", attributes: ["nome", "id"] },
        { model: Aluno, as: "aluno", attributes: ["nome", "id"] },
      ],
    });

    if (!usuario) {
      return res.status(401).json({ erro: "Credenciais inválidas" });
    }

    // 2. Verifica a senha
    const senhaValida = await bcrypt.compare(senha, usuario.senha);
    if (!senhaValida) {
      return res.status(401).json({ erro: "Credenciais inválidas" });
    }

    // 3. Define o Nome de Exibição baseado no Role
    let nomeExibicao = "Usuário do Sistema";
    if (usuario.role === "admin" || usuario.role === "configuracoes")
      nomeExibicao = "Diretor Geral";
    if (usuario.professor) nomeExibicao = usuario.professor.nome;
    if (usuario.aluno) nomeExibicao = usuario.aluno.nome;

    // 4. Gera o Token com todos os IDs de contexto
    const token = jwt.sign(
      {
        id: usuario.id,
        role: usuario.role,
        professorId: usuario.professorId,
        alunoId: usuario.alunoId,
        nome: nomeExibicao,
      },
      process.env.JWT_SECRET || "CHAVE_MESTRA_ESCOLAR_2024",
      { expiresIn: "8h" },
    );

    // 5. Retorna os dados para o Frontend
    res.json({
      token,
      usuario: {
        id: usuario.id,
        username: usuario.username,
        role: usuario.role,
        nome: nomeExibicao,
        // IDs específicos para facilitar o uso no React
        contextoId: usuario.professorId || usuario.alunoId || null,
      },
    });
  } catch (e) {
    console.error("Erro no Login:", e);
    res.status(500).json({ erro: "Erro interno no servidor" });
  }
};

exports.register = async (req, res) => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return res
        .status(400)
        .json({ erro: "Dados de login não recebidos pelo servidor." });
    }
    const { username, senha, role } = req.body;

    // Verifica se o usuário já existe
    const usuarioExistente = await Usuario.findOne({ where: { username } });
    if (usuarioExistente) {
      return res
        .status(400)
        .json({ erro: "Este nome de usuário já está em uso." });
    }

    // Cria o usuário
    // Nota: O 'role' padrão no Model é 'aluno', você mudará no banco depois
    const novoUsuario = await Usuario.create({
      username,
      senha, // O hook 'beforeCreate' no Model vai criptografar isso com bcrypt
      role: "pendente",
    });

    res.status(201).json({
      mensagem: "Usuário criado com sucesso!",
      usuario: {
        id: novoUsuario.id,
        username: novoUsuario.username,
        role: novoUsuario.role,
      },
    });
  } catch (e) {
    console.error("Erro no Registro:", e);
    res.status(500).json({ erro: "Erro ao criar usuário." });
  }
};

// backend/controllers/authController.js
exports.alterarSenhaObrigatoria = async (req, res) => {
  try {
    const { novaSenha } = req.body;
    const usuarioId = req.usuarioId; // Pegamos o ID do token JWT via middleware de auth
    console.log("Dados recebidos para alteração de senha:", {
      senhaAtual,
      novaSenha,
      usuarioId,
    });

    if (!novaSenha || novaSenha.length < 6) {
      return res
        .status(400)
        .json({ erro: "A senha deve ter no mínimo 6 caracteres." });
    }

    const usuario = await Usuario.findByPk(usuarioId);
    if (!usuario)
      return res.status(404).json({ erro: "Usuário não encontrado." });

    // O hook beforeCreate/beforeUpdate que você já tem fará o hash
    usuario.senha = novaSenha;
    usuario.deve_alterar_senha = false; // Libera o acesso futuro
    await usuario.save();

    res.json({ mensagem: "Senha atualizada com sucesso!" });
  } catch (error) {
    console.error("Erro ao atualizar senha obrigatória:", error);
    res.status(500).json({ erro: "Erro ao atualizar senha." });
  }
};

exports.alterarSenhaObrigatoria = async (req, res) => {
  try {
    const { senhaAtual, novaSenha } = req.body;
    const usuarioId = req.usuarioId;
    // 1. Validações básicas
    console.log("Dados recebidos para alteração de senha:", {
      senhaAtual,
      novaSenha,
      usuarioId,
    });

    if (!senhaAtual || !novaSenha) {
      return res
        .status(400)
        .json({ erro: "Senha atual e nova senha são obrigatórias." });
    }

    if (novaSenha.length < 6) {
      return res
        .status(400)
        .json({ erro: "A nova senha deve ter pelo menos 6 caracteres." });
    }

    // 2. Busca o usuário incluindo o campo senha
    const usuario = await Usuario.findByPk(usuarioId);
    if (!usuario) {
      return res.status(404).json({ erro: "Usuário não encontrado." });
    }

    // 3. Verifica se a senha atual está correta
    const senhaValida = await bcrypt.compare(senhaAtual, usuario.senha);
    if (!senhaValida) {
      return res.status(401).json({ erro: "A senha atual está incorreta." });
    }

    // 4. Atualiza para a nova senha
    // Se você tiver o hook 'beforeSave' no Model, basta atribuir.
            // Se não tiver, faça o hash aqui antes de salvar:
    const salt = await bcrypt.genSalt(10);
    usuario.senha = await bcrypt.hash(novaSenha, salt);

    await usuario.save();

    res.json({ mensagem: "Senha alterada com sucesso!" });
  } catch (e) {
    console.error("Erro ao alterar senha:", e);
    res.status(500).json({ erro: "Erro interno ao processar a alteração." });
  }
};
