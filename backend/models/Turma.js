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
    allowNull: false
  },
  ano_lectivo: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  // Chaves Estrangeiras (Foreign Keys) como UUID
  cursoId: {
    type: DataTypes.UUID,
    allowNull: false,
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