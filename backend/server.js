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

const app = express();

// --- MIDDLEWARES ---
app.use(cors({
  origin: '*', 
  // ADICIONADO: 'PATCH' para as propinas e 'OPTIONS' para o navegador validar a conexão
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'], 
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- ARQUIVOS ESTÁTICOS ---
// Mantendo seu padrão: o front acessa via http://localhost:5000/files/matriculas/arquivo.pdf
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