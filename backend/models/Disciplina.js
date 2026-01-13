const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Disciplina = sequelize.define('Disciplina', {
    id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
    allowNull: false
  },
  nome: { type: DataTypes.STRING, allowNull: false },
  carga_horaria: { type: DataTypes.INTEGER },
  tipo: { type: DataTypes.ENUM('Técnica', 'Geral'), defaultValue: 'Geral' }
});

module.exports = Disciplina;

