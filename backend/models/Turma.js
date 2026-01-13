const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Turma = sequelize.define('Turma', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
    allowNull: false
  },
  nome: { 
    type: DataTypes.STRING, 
    allowNull: false // Ex: "Turma A", "10ª B"
  },
  turno: {
    type: DataTypes.ENUM('Manhã', 'Tarde', 'Noite'),
    allowNull: true,
    defaultValue: 'Manhã'
  },
  ano_lectivo: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: new Date().getFullYear()
  },
  // Chaves Estrangeiras (Foreign Keys) como UUID
  cursoId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'Cursos', // Nome da tabela no banco
      key: 'id'
    }
  },
  professorId: {
    type: DataTypes.UUID,
    allowNull: true, // Pode ser nulo se a turma ainda não tiver regente
    references: {
      model: 'Professors',
      key: 'id'
    }
  },
  configuracaoId: { // O nome deve ser IDÊNTICO ao usado no controller
  type: DataTypes.UUID, // ou INTEGER, dependendo do seu sistema
  allowNull: true 
}
});

// Configurar as associações para o index.js reconhecer
Turma.associate = (models) => {
  // Uma Turma pertence a um Curso
  Turma.belongsTo(models.Curso, { foreignKey: 'cursoId', as: 'curso' });
  
  // Uma Turma tem um Professor Regente
  Turma.belongsTo(models.Professor, { foreignKey: 'professorId', as: 'regente' });
};

module.exports = Turma;