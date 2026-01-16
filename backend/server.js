const express = require('express');
const fileUpload = require("express-fileupload");
const { sequelize } = require('./models/index'); // Importa a conexão e as relações
require('dotenv').config();
const cors = require('cors'); // 1. Importa o cors
const path = require('path');
const configRoutes = require('./routes/configRoutes');
const diretorRoutes = require('./routes/diretorRoutes');
const professorRoutes = require("./routes/professorRoutes");
const authRoutes = require('./routes/authRoutes');

// const session = require('express-session');
// const passport = require('passport');
// require('./config/passport')(passport);

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }))

// 2. Configurar o middleware de upload
// app.use(fileUpload({
//     createParentPath: true, // Cria a pasta automaticamente se você for salvar no disco
//     limits: { fileSize: 5 * 1024 * 1024 }, // Limite de 5MB por arquivo
//     abortOnLimit: true,
//     responseOnLimit: "O arquivo é muito grande. Limite de 5MB.",
// }));


// Isto diz ao Node: "Se alguém pedir /files, mostra o que está na pasta uploads"
app.use('/files', express.static(path.join(__dirname, 'uploads')));

// --- SINCRONIZAÇÃO COM O BANCO ---
async function syncDB() {
  try {
    // alter: true ajusta as tabelas se você mudar algo no código depois
    await sequelize.sync({ force: false, alter: true });
    console.log("✅ Tabelas sincronizadas no banco local!");
  } catch (error) {
    console.error("❌ Erro ao sincronizar tabelas:", error);
  }
}

syncDB();


// // Middlewares de Sessão 
// app.use(session({
//   secret: process.env.SECRET_KEY, 
//   resave: false,
//   saveUninitialized: false
// }));

// app.use(passport.initialize());
// app.use(passport.session());

// // Rota de Login
// app.post('/api/login', (req, res, next) => {
//   passport.authenticate('local', (err, user, info) => {
//     if (err) return next(err);
//     if (!user) return res.status(401).json({ erro: info.message });
    
//     req.logIn(user, (err) => {
//       if (err) return next(err);
//       return res.json({ 
//         mensagem: "Logado com sucesso", 
//         user: { id: user.id, username: user.username, role: user.role } 
//       });
//     });
//   })(req, res, next);
// });

// // Rota de Logout
// app.post('/api/logout', (req, res) => {
//   req.logout(() => {
//     res.json({ mensagem: "Sessão encerrada" });
//   });
// });


// Usar as rotas
app.use('/api/auth', authRoutes);

app.use('/api/diretor', diretorRoutes);
app.use('/api/configuracoes', configRoutes);

app.use("/api/professor", professorRoutes);

// Iniciar o servidor

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Servidor rodando na porta http://localhost:${PORT}`));