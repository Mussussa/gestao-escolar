const multer = require('multer');
const path = require('path');
const fs = require('fs');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Decide a pasta com base no campo enviado
    // Se o campo for 'documento', vai para matriculas. Se for 'planilha', vai para professor.
    const pasta = file.fieldname === 'documento' ? 'uploads/matriculas' : 'uploads/professor';
    
    // Cria a pasta automaticamente se não existir
    if (!fs.existsSync(pasta)) {
      fs.mkdirSync(pasta, { recursive: true });
    }
    
    cb(null, pasta);
  },
  filename: (req, file, cb) => {
    // 1. Pega o nome do corpo da requisição (vinda do formulário)
    const nomeBruto = req.body.nome || 'desconhecido';
    const nomeFormatado = String(nomeBruto)
      .normalize('NFD').replace(/[\u0300-\u036f]/g, "") // Remove acentos
      .replace(/\s+/g, '-') // Troca espaços por hífens
      .toLowerCase();

    // 2. Data atual (AAAA-MM-DD)
    const data = new Date().toISOString().split('T')[0];

    // 3. Define o Prefixo (Se for matrícula ou professor)
    const prefixo = file.fieldname === 'documento' ? 'matricula' : 'professor';

    // 4. Sufixo Único para evitar conflitos
    const sufixo = Math.round(Math.random() * 1E4);

    // Resultado: matricula-ismael-jose-2026-01-16-5521.pdf
    cb(null, `${prefixo}-${nomeFormatado}-${data}-${sufixo}${path.extname(file.originalname)}`);
  }
});

const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    // Permite PDF para matrículas e Excel/PDF para professores
    const extensoesPermitidas = [
      'application/pdf', 
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
      'application/vnd.ms-excel' // .xls
    ];

    if (extensoesPermitidas.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Formato de arquivo inválido! Apenas PDF ou Excel são permitidos.'), false);
    }
  },
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

module.exports = upload;