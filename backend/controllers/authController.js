const { Usuario, Professor, Aluno } = require("../models");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { Resend } = require('resend');
const crypto = require('crypto');
const { Op } = require("sequelize");
const nodemailer = require('nodemailer');

// 1. APENAS ESTA CONFIGURAÇÃO DE ENVIO (RESEND)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER, // Ex: hinstec.suporte@gmail.com
    pass: process.env.EMAIL_PASS  // Sua "Senha de App" do Google
  }
});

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
    console.error("Erro ao alterar senha:", e);
    res.status(500).json({ erro: "Erro interno ao processar." });
  }
};

// --- RECUPERAÇÃO: 1. ESQUECI SENHA ---
exports.esqueciSenha = async (req, res) => {
  try {
    const { email } = req.body;
    
    const usuario = await Usuario.findOne({ 
      where: { 
        email: { [Op.iLike]: email.trim() } 
      } 
    });

    if (!usuario) {
      return res.status(404).json({ erro: "E-mail não encontrado." });
    }

    const token = crypto.randomBytes(20).toString('hex');
    const expira = new Date(Date.now() + 3600000); // 1 hora

    usuario.reset_token = token;
    usuario.reset_expires = expira;
    await usuario.save(); 

    // Link apontando corretamente para o seu Frontend na Vercel
    const link = `https://ubuntu-web-solution-sige-hila.vercel.app/redefinir-senha/${token}`; 

    // --- ENVIO USANDO NODEMAILER (GMAIL) ---
    const mailOptions = {
      from: `"Hinstec Suporte" <${process.env.EMAIL_USER}>`,
      to: email.trim(),
      subject: 'Recuperação de Senha - Hinstec',
      html: `
        <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color: #003366;">Hinstec - Instituto Politécnico</h2>
          <p>Olá, você solicitou a recuperação de senha.</p>
          <p>Clique no botão abaixo para criar uma nova senha. Este link expira em 1 hora.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${link}" style="background-color: #003366; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold;">Redefinir Minha Senha</a>
          </div>
          <p style="font-size: 12px; color: #666;">Se você não solicitou isso, ignore este e-mail.</p>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    
    res.json({ mensagem: "E-mail de recuperação enviado com sucesso!" });

  } catch (error) {
    console.error("Erro no envio de e-mail:", error);
    res.status(500).json({ erro: "Falha ao enviar e-mail. Tente novamente mais tarde." });
  }
};

// --- RECUPERAÇÃO: 2. REDEFINIR SENHA ---
exports.redefinirSenha = async (req, res) => {
  try {
    const { token, novaSenha } = req.body;

   // console.log("Tentando redefinir senha com o token:", token);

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

    //console.log("Senha alterada com sucesso para o usuário:", usuario.username);
    res.json({ mensagem: "Senha redefinida com sucesso! Faça login." });

  } catch (error) {
    console.error("Erro no redefinirSenha:", error);
    res.status(500).json({ erro: "Erro ao salvar nova senha." });
  }
};