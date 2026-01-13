// const User = require('../models/User');

// exports.registrar = async (req, res) => {
//   try {
//     const { username, password, role, referenceId } = req.body;

//     // 1. Verificar se o usuário já existe
//     const usuarioExistente = await User.findOne({ where: { username } });
//     if (usuarioExistente) {
//       return res.status(400).json({ erro: "Este nome de usuário já está em uso." });
//     }

//     // 2. Criar o usuário (o hash da senha é feito no Model através do Hook)
//     const novoUsuario = await User.create({
//       username,
//       password,
//       role,
//       referenceId // ID do Aluno ou Professor no banco, se aplicável
//     });

//     res.status(201).json({
//       mensagem: "Usuário registado com sucesso!",
//       user: {
//         id: novoUsuario.id,
//         username: novoUsuario.username,
//         role: novoUsuario.role
//       }
//     });
//   } catch (error) {
//     res.status(500).json({ erro: "Erro ao registar usuário: " + error.message });
//   }
// };