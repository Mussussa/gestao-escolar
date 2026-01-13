const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const bcrypt = require('bcryptjs');

const User = sequelize.define('User', {
  username: { type: DataTypes.STRING, unique: true, allowNull: false },
  password: { type: DataTypes.STRING, allowNull: false },
  role: { 
    type: DataTypes.ENUM('admin', 'professor', 'aluno'), 
    allowNull: false 
  },
  // Relaciona com a tabela de Aluno ou Professor se necessário
  referenceId: { type: DataTypes.INTEGER, allowNull: true } 
});

// Hook para criptografar senha antes de salvar
User.beforeCreate(async (user) => {
  user.password = await bcrypt.hash(user.password, 10);
});

module.exports = User;