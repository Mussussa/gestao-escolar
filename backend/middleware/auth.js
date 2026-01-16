// middleware/auth.js
const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ erro: "Token não fornecido" });

  const parts = authHeader.split(" ");
  if (parts.length !== 2) return res.status(401).json({ erro: "Erro no token" });

  const [scheme, token] = parts;

  // IMPORTANTE: Use a mesma chave do .env que usou no login
  jwt.verify(token, process.env.JWT_SECRET || "CHAVE_MESTRA_ESCOLAR_2024", (err, decoded) => {
    if (err) return res.status(401).json({ erro: "Token inválido" });

    req.usuarioId = decoded.id;
    req.professorId = decoded.professorId;
    req.alunoId = decoded.alunoId;
    req.role = decoded.role; // Aqui está o segredo: 'configuracoes' ou 'admin'

    return next();
  });
};