const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/professor'); 
  },
  filename: (req, file, cb) => {
    // 1. Tratamento seguro do nome do professor/aluno
    // Usamos String() para garantir que temos um texto e evitarmos o erro '.replace is not a function'
    const nomeBruto = req.body.nome || 'professor'; 
    const nomeFormatado = String(nomeBruto)
      .replace(/\s+/g, '-') // Troca espaços por hífens
      .toLowerCase();       // Tudo em minúsculas

    // 2. Data atual (AAAA-MM-DD)
    const data = new Date().toISOString().split('T')[0];

    // 3. Sufixo Único (Evita que arquivos com o mesmo nome se sobrescrevam)
    // Usamos um número aleatório ou timestamp para segurança extra
    const sufixoUnico = Math.round(Math.random() * 1E4);

    // Resultado: professor-ismael-jose-2026-01-15-1234.pdf
    cb(null, `professor-${nomeFormatado}-${data}-${sufixoUnico}${path.extname(file.originalname)}`);
  }
});

const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      // Usar um erro amigável que o Express possa capturar
      cb(new Error('Apenas ficheiros PDF são permitidos!'), false);
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024 // Limite opcional: 5MB por arquivo
  }
});

module.exports = upload;