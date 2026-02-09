const { Usuario, Professor, Aluno } = require("../models");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { Resend } = require('resend');
const crypto = require('crypto');
const { Op } = require("sequelize");

// 1. APENAS ESTA CONFIGURAÇÃO DE ENVIO (RESEND)
const resend = new Resend(process.env.RESEND_API_KEY);

// --- LOGIN ---
exports.login = async (req, res) => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({ erro: "Dados de login não recebidos." });
    }
    const { username, senha } = req.body;

    const usuario = await Usuario.findOne({
      where: { username },
      include: [
        { model: Professor, as: "professor", attributes: ["nome", "id"] },
        { model: Aluno, as: "aluno", attributes: ["nome", "id"] },
      ],
    });

    console.log("usuario: " , usuario )

    if (!usuario) return res.status(401).json({ erro: "Credenciais inválidas" });

    const senhaValida = await bcrypt.compare(senha, usuario.senha);
    if (!senhaValida) return res.status(401).json({ erro: "Credenciais inválidas" });

    let nomeExibicao = "Usuário do Sistema";
    if (usuario.role === "admin" || usuario.role === "configuracoes") nomeExibicao = "Diretor Geral";
    if (usuario.professor) nomeExibicao = usuario.professor.nome;
    if (usuario.aluno) nomeExibicao = usuario.aluno.nome;

    const token = jwt.sign(
      { id: usuario.id, role: usuario.role, professorId: usuario.professorId, alunoId: usuario.alunoId, nome: nomeExibicao },
      process.env.JWT_SECRET || "CHAVE_MESTRA_ESCOLAR_2024",
      { expiresIn: "8h" }
    );

    res.json({
      token,
      usuario: { id: usuario.id, username: usuario.username, role: usuario.role, nome: nomeExibicao, contextoId: usuario.professorId || usuario.alunoId || null }
    });
  } catch (e) {
    console.error("Erro no Login:", e);
    res.status(500).json({ erro: "Erro interno no servidor" });
  }
};

// --- REGISTER ---
exports.register = async (req, res) => {
  try {
    const { username, senha } = req.body;
    const usuarioExistente = await Usuario.findOne({ where: { username } });
    if (usuarioExistente) return res.status(400).json({ erro: "Usuário já existe." });

    const novoUsuario = await Usuario.create({ username, senha, role: "pendente" });
    res.status(201).json({ mensagem: "Usuário criado com sucesso!", usuario: { id: novoUsuario.id, username: novoUsuario.username } });
  } catch (e) {
    res.status(500).json({ erro: "Erro ao criar usuário." });
  }
};

// --- ALTERAR SENHA LOGADO ---
exports.alterarSenhaObrigatoria = async (req, res) => {
  try {
    const { senhaAtual, novaSenha } = req.body;
    const usuarioId = req.usuarioId;
    const usuario = await Usuario.findByPk(usuarioId);
    if (!usuario) return res.status(404).json({ erro: "Usuário não encontrado." });

    const senhaValida = await bcrypt.compare(senhaAtual, usuario.senha);
    if (!senhaValida) return res.status(401).json({ erro: "A senha atual está incorreta." });

    const salt = await bcrypt.genSalt(10);
    usuario.senha = await bcrypt.hash(novaSenha, salt);
    usuario.deve_alterar_senha = false; 
    await usuario.save();

    res.json({ mensagem: "Senha alterada com sucesso!" });
  } catch (e) {
    res.status(500).json({ erro: "Erro interno ao processar." });
  }
};

// --- RECUPERAÇÃO: 1. ESQUECI SENHA ---
exports.esqueciSenha = async (req, res) => {
  try {
    const { email } = req.body;
    
    // 1. Busca ignorando maiúsculas/minúsculas
    const usuario = await Usuario.findOne({ 
      where: { 
        email: { [Op.iLike]: email.trim() } 
      } 
    });

    if (!usuario) {
      console.log("E-mail não encontrado no banco:", email);
      return res.status(404).json({ erro: "E-mail não encontrado." });
    }

    // 2. Gera Token e Validade
    const token = crypto.randomBytes(20).toString('hex');
    const expira = new Date(Date.now() + 3600000); // 1 hora a partir de agora

    // 3. Atribuição direta e salvamento manual
    usuario.reset_token = token;
    usuario.reset_expires = expira;
    
    await usuario.save(); 
    console.log("Token gerado e salvo para:", email);

    // 4. Link e Envio
    const link = `https://ubuntu-web-git-a857c3-ismael-mussussa-chaibos-projects-e97eddce.vercel.app/redefinir-senha/${token}`;

    const { error } = await resend.emails.send({
      from: 'Hinstec Suporte <onboarding@resend.dev>',
      to: email.trim(),
      subject: 'Recuperação de Senha - Hinstec',
      html: `
        <div style="font-family: sans-serif; padding: 20px;">
          <h2>Hinstec - Recuperação</h2>
          <p>Clique no botão para redefinir a sua senha:</p>
          <a href="${link}" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Redefinir Senha</a>
        </div>
      `
    });

    if (error) throw error;

    res.json({ mensagem: "E-mail de recuperação enviado!" });

  } catch (error) {
    console.error("Erro crítico no esqueciSenha:", error);
    res.status(500).json({ erro: "Erro interno ao processar pedido." });
  }
};

// --- RECUPERAÇÃO: 2. REDEFINIR SENHA ---
exports.redefinirSenha = async (req, res) => {
  try {
    const { token, novaSenha } = req.body;

    console.log("Tentando redefinir senha com o token:", token);

    const usuario = await Usuario.findOne({
      where: {
        reset_token: token,
        reset_expires: { 
          [Op.gt]: new Date() // O token deve expirar DEPOIS de "agora"
        }
      }
    });

    if (!usuario) {
      console.log("Token não encontrado ou já expirou.");
      return res.status(400).json({ erro: "Link inválido ou expirado." });
    }

    if (novaSenha.length < 6) {
      return res.status(400).json({ erro: "A senha deve ter no mínimo 6 caracteres." });
    }

    // Hash e Salvar
    const salt = await bcrypt.genSalt(10);
    usuario.senha = await bcrypt.hash(novaSenha, salt);
    
    // Limpar campos de recuperação
    usuario.reset_token = null;
    usuario.reset_expires = null;
    
    await usuario.save();

    console.log("Senha alterada com sucesso para o usuário:", usuario.username);
    res.json({ mensagem: "Senha redefinida com sucesso! Faça login." });

  } catch (error) {
    console.error("Erro no redefinirSenha:", error);
    res.status(500).json({ erro: "Erro ao salvar nova senha." });
  }
};