const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Professor = sequelize.define('Professor', {
  // CONFIGURAÇÃO DO UUID
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4, // Gera o UUID v4 automaticamente (Ex: 550e8400-e29b...)
    primaryKey: true,
    allowNull: false
  },
  nome: { 
    type: DataTypes.STRING, 
    allowNull: false 
  },
  email: { 
    type: DataTypes.STRING, 
    allowNull: false,
    unique: true,
    validate: { isEmail: true }
  },
  telefone: { 
    type: DataTypes.STRING 
  },
  bi: { 
    type: DataTypes.STRING, 
    unique: true,
    comment: 'Caminho para o PDF do Bilhete de Identidade'
  },
  especialidade: { 
    type: DataTypes.STRING,
    comment: 'Ex: Matemática, Física, Programação'
  },
  nivel_academico: { 
    type: DataTypes.STRING 
  },
  data_contratacao: {
    type: DataTypes.DATEONLY,
    defaultValue: DataTypes.NOW
  },
  estado: {
    type: DataTypes.ENUM('Ativo', 'Inativo', 'Férias'),
    defaultValue: 'Ativo'
  },
//   password:{ 
//     type: DataTypes.STRING ,
//     allowNull: true,
//   },

});

Professor.associate = (models) => {
  // NOTA: Se o Professor usa UUID, o campo 'professorId' na tabela Turma 
  // também DEVERÁ ser do tipo UUID para a conexão funcionar.
  Professor.hasMany(models.Turma, { foreignKey: 'professorId', as: 'turmasRegentes' });
};

module.exports = Professor;