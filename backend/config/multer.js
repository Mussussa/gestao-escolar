const multer = require('multer');

// Agora usamos memória, não disco rígido.
const storage = multer.memoryStorage();

const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    // Mantemos suas permissões de formato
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
  limits: { fileSize: 10 * 1024 * 1024 } // Mantemos o limite de 10MB
});

module.exports = upload;