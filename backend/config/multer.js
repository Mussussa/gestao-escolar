const multer = require('multer');
const path = require('path');
const crypto = require('crypto');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/professor'); 
  },
 filename: (req, file, cb) => {
    // Pegamos o nome original do arquivo
    const originalName = file.originalname.replace(/\s+/g, '-'); // Troca espaços por hífens
    
    // Pegamos o nome do aluno do corpo da requisição (req.body.nome)
    // Nota: O Multer às vezes só preenche o req.body se o campo 'nome' vier antes do 'arquivo' no FormData
    const nomeAluno = req.body.nome ? req.body.nome.replace(/\s+/g, '-').toLowerCase() : 'aluno';
    
    const data = new Date().toISOString().split('T')[0]; // Adiciona a data (AAAA-MM-DD)
    
    // Nome final: matricula-ismael-jose-2025-01-11.pdf
    cb(null, `professor-${nomeAluno}-${data}${path.extname(file.originalname)}`);
  }
});

const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Apenas ficheiros PDF são permitidos!'));
    }
  }
});

module.exports = upload;