const express = require('express');
// Removido express-fileupload para evitar conflito com o Multer que configuramos
const { sequelize } = require('./models/index'); 
require('dotenv').config();
const cors = require('cors'); 
const path = require('path');

// --- IMPORTAÇÃO DAS ROTAS ---
const configRoutes = require('./routes/configRoutes');
const diretorRoutes = require('./routes/diretorRoutes');
const professorRoutes = require("./routes/professorRoutes");
const authRoutes = require('./routes/authRoutes');
const matriculaRoutes = require('./routes/matriculaRoutes'); // 1. Nova rota
const alunoRoutes = require("./routes/alunoRoutes");
const publicasRoutes = require("./routes/publicasRoutes");
const faturamentoJob = require('./jobs/faturamento'); // Importa o job de faturamento
const helmet = require('helmet'); // Adicione esta linha
const rateLimit = require('express-rate-limit'); // Aproveite e adicione o rate-limit também
const errorMiddleware = require("./middleware/errorMiddleware");
const cookieParser = require('cookie-parser');

// --- IMPORTAÇÃO DAS ROTAS ---
// (Mantenha suas importações aqui...)

const app = express();





app.set('trust proxy', 1);
// --- SEGURANÇA E MIDDLEWARES ---

app.get("/ping", (req, res) => {
  return res.status(200).send("pong");
})

// 1. Helmet: Protege os cabeçalhos HTTP (esconde que é Express)
app.use(helmet({
  crossOriginResourcePolicy: false, // Necessário para permitir carregar arquivos estáticos
}));

// 2. CORS
app.use(cors({
  origin: '*', 
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'], 
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(cookieParser());
// 3. Rate Limit: Evita ataques de força bruta e negação de serviço (DoS)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // Janela de 15 minutos
  max: 100, // Limite de 100 pedidos por IP a cada 15 minutos
  message: { erro: "Muitas requisições vindas deste IP. Tente novamente mais tarde." }
});
app.use('/api/', limiter); // Aplica apenas nas rotas de API (deixa os arquivos estáticos livres)

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- ARQUIVOS ESTÁTICOS ---
app.use('/files', express.static(path.join(__dirname, 'uploads')));
app.use('/comprovativos', express.static(path.join(__dirname, 'uploads/comprovativos')));

// --- SINCRONIZAÇÃO COM O BANCO ---
async function syncDB() {
  try {
    await sequelize.sync({ force: false, alter: true });
    console.log("✅ Tabelas sincronizadas no banco local!");
  } catch (error) {
    console.error("❌ Erro ao sincronizar tabelas:", error);
  }
}
syncDB();

// --- USO DAS ROTAS ---
app.use('/api/auth', authRoutes);
app.use('/api/diretor', diretorRoutes);
app.use('/api/configuracoes', configRoutes);
app.use("/api/professor", professorRoutes);
app.use("/api/matricula", matriculaRoutes); // 2. Registro da rota de matrícula
app.use("/api/aluno", alunoRoutes);
app.use("/validar", publicasRoutes);

// --- O MIDDLEWARE DE ERRO VEM AQUI (Sempre por último) ---
app.use(errorMiddleware);

//rotas


// --- INICIAR SERVIDOR ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando na porta https://ubuntu-web-solution-sige-hila.vercel.app:${PORT}`);
  
  // CHAMADA DO JOB DE FATURAMENTO
  try {
    faturamentoJob(); 
    console.log('✅ Agendador de faturamento ativado (Execução: Dia 25 às 08:00)');
  } catch (error) {
    console.error('❌ Falha ao iniciar o agendador de faturamento:', error);
  }
});