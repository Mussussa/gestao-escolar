const { Usuario, Professor, Aluno } = require("../models");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const nodemailer = require('nodemailer');
const crypto = require('crypto'); // NECESSÁRIO PARA O TOKEN
const { Op } = require("sequelize"); // NECESSÁRIO PARA VERIFICAR DATAS

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false, 
  auth: {
    user: 'ismaelchaibo8517@gmail.com',
    pass: process.env.EMAIL_PASS 
  },
  family: 4,
  dnsTimeout: 5000,
  connectionTimeout: 30000, // Aumentado para 30s
  greetingTimeout: 15000,   // Aumentado para 15s
  socketTimeout: 30000,     // Aumentado para 30s
  debug: true,              // Ativa logs detalhados no console do Render
  logger: true,             // Exibe o tráfego SMTP nos logs
  tls: {
    rejectUnauthorized: false,
    minVersion: 'TLSv1.2'   // Garante compatibilidade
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

    if (!usuario) {
      return res.status(401).json({ erro: "Credenciais inválidas" });
    }

    const senhaValida = await bcrypt.compare(senha, usuario.senha);
    if (!senhaValida) {
      return res.status(401).json({ erro: "Credenciais inválidas" });
    }

    let nomeExibicao = "Usuário do Sistema";
    if (usuario.role === "admin" || usuario.role === "configuracoes") nomeExibicao = "Diretor Geral";
    if (usuario.professor) nomeExibicao = usuario.professor.nome;
    if (usuario.aluno) nomeExibicao = usuario.aluno.nome;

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

    res.json({
      token,
      usuario: {
        id: usuario.id,
        username: usuario.username,
        role: usuario.role,
        nome: nomeExibicao,
        contextoId: usuario.professorId || usuario.alunoId || null,
      },
    });
  } catch (e) {
    console.error("Erro no Login:", e);
    res.status(500).json({ erro: "Erro interno no servidor" });
  }
};

// --- REGISTER ---
exports.register = async (req, res) => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({ erro: "Dados não recebidos." });
    }
    const { username, senha } = req.body;

    const usuarioExistente = await Usuario.findOne({ where: { username } });
    if (usuarioExistente) {
      return res.status(400).json({ erro: "Usuário já existe." });
    }

    const novoUsuario = await Usuario.create({
      username,
      senha, 
      role: "pendente",
    });

    res.status(201).json({
      mensagem: "Usuário criado com sucesso!",
      usuario: { id: novoUsuario.id, username: novoUsuario.username },
    });
  } catch (e) {
    console.error("Erro no Registro:", e);
    res.status(500).json({ erro: "Erro ao criar usuário." });
  }
};

// --- ALTERAR SENHA LOGADO ---
exports.alterarSenhaObrigatoria = async (req, res) => {
  try {
    const { senhaAtual, novaSenha } = req.body;
    const usuarioId = req.usuarioId;

    if (!senhaAtual || !novaSenha) {
      return res.status(400).json({ erro: "Senha atual e nova senha são obrigatórias." });
    }

    if (novaSenha.length < 6) {
      return res.status(400).json({ erro: "A nova senha deve ter pelo menos 6 caracteres." });
    }

    const usuario = await Usuario.findByPk(usuarioId);
    if (!usuario) {
      return res.status(404).json({ erro: "Usuário não encontrado." });
    }

    const senhaValida = await bcrypt.compare(senhaAtual, usuario.senha);
    if (!senhaValida) {
      return res.status(401).json({ erro: "A senha atual está incorreta." });
    }

    // Hash da nova senha
    const salt = await bcrypt.genSalt(10);
    usuario.senha = await bcrypt.hash(novaSenha, salt);
    
    // Se for o primeiro login obrigatório, remove a flag
    usuario.deve_alterar_senha = false; 

    await usuario.save();

    res.json({ mensagem: "Senha alterada com sucesso!" });
  } catch (e) {
    console.error("Erro ao alterar senha:", e);
    res.status(500).json({ erro: "Erro interno ao processar a alteração." });
  }
};

// --- RECUPERAÇÃO: 1. ESQUECI SENHA ---
exports.esqueciSenha = async (req, res) => {
  try {
    const { email } = req.body;
    
    // Busca usuário pelo e-mail
    // ATENÇÃO: Se o e-mail estiver na tabela Aluno ou Professor, a lógica muda.
    // Aqui assumimos que o e-mail está na tabela Usuario. 
    // Se não estiver, precisas buscar no Aluno/Professor e pegar o usuarioId associado.
    const usuario = await Usuario.findOne({ where: { email } });

    if (!usuario) {
      return res.status(404).json({ erro: "E-mail não encontrado." });
    }

    // Gera Token e Validade (1 hora)
    const token = crypto.randomBytes(20).toString('hex');
    const expira = new Date(Date.now() + 3600000); 

    await usuario.update({
      reset_token: token,
      reset_expires: expira
    });

// Dentro da função exports.esqueciSenha:

// Correção do Link (estava com http:// e https:// juntos)
// O link deve apontar para onde o Aluno vai digitar a senha (FRONTEND)
const link = `https://ubuntu-web-git-a857c3-ismael-mussussa-chaibos-projects-e97eddce.vercel.app/redefinir-senha/${token}`;

await transporter.sendMail({
      from: '"Sistema Escolar 🏫" <ismaelchaibo6517@gmail.com>',
      to: email,
      subject: 'Recuperação de Senha',
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>Recuperação de Senha</h2>
          <p>Clique no botão abaixo para criar uma nova senha:</p>
          <a href="${link}" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Redefinir Senha</a>
          <p style="margin-top: 20px; color: #666;">Este link expira em 1 hora.</p>
        </div>
      `
    });

    res.json({ mensagem: "E-mail de recuperação enviado!" });

  } catch (error) {
    console.error("Erro no esqueciSenha:", error);
    res.status(500).json({ erro: "Erro ao enviar e-mail." });
  }
};

// --- RECUPERAÇÃO: 2. REDEFINIR SENHA ---
exports.redefinirSenha = async (req, res) => {
  try {
    const { token, novaSenha } = req.body;

    const usuario = await Usuario.findOne({
      where: {
        reset_token: token,
        reset_expires: { [Op.gt]: new Date() } // Token deve ser maior que AGORA
      }
    });

    if (!usuario) {
      return res.status(400).json({ erro: "Link inválido ou expirado." });
    }

    if (novaSenha.length < 6) {
      return res.status(400).json({ erro: "A senha deve ter no mínimo 6 caracteres." });
    }

    // Hash e Salvar
    const salt = await bcrypt.genSalt(10);
    usuario.senha = await bcrypt.hash(novaSenha, salt);
    
    // Limpar token
    usuario.reset_token = null;
    usuario.reset_expires = null;
    
    await usuario.save();

    res.json({ mensagem: "Senha redefinida com sucesso! Faça login." });

  } catch (error) {
    console.error("Erro no redefinirSenha:", error);
    res.status(500).json({ erro: "Erro ao salvar nova senha." });
  }
};