const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Curso = sequelize.define("Curso", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
    allowNull: false,
  },
  nome: { type: DataTypes.STRING, allowNull: false },
  duracao_anos: { type: DataTypes.INTEGER, defaultValue: 3 },
  codigo: { type: DataTypes.STRING, unique: true }, // Ex: INF-01
  configuracaoId: { // O nome deve ser IDÊNTICO ao usado no controller
  type: DataTypes.UUID, // ou INTEGER, dependendo do seu sistema
  allowNull: true 
}
});

module.exports = Curso;
