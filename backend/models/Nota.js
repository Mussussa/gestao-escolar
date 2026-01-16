const { Model, DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  class Nota extends Model {
    static associate(models) {
      Nota.belongsTo(models.Aluno, { foreignKey: 'alunoId', as: 'aluno' });
      Nota.belongsTo(models.Disciplina, { foreignKey: 'disciplinaId', as: 'disciplina' });
    }
  }
  Nota.init({
    valor: { type: DataTypes.DECIMAL(4, 2), allowNull: false },
    tipo: { type: DataTypes.ENUM('ACS1', 'ACS2', 'ACS3', 'ACP1', 'ACP2'), allowNull: false },
    alunoId: { type: DataTypes.UUID, allowNull: false },
    disciplinaId: { type: DataTypes.UUID, allowNull: false }
  }, { sequelize, modelName: "Nota" });
  return Nota;
};