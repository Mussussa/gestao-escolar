const { Model, DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  class Aluno extends Model {
    static associate(models) {
      // Um aluno pertence a uma turma
      Aluno.belongsTo(models.Turma, { foreignKey: 'turmaId', as: 'turma' });
      // Um aluno tem muitas notas e muitas faltas
      Aluno.hasMany(models.Nota, { foreignKey: 'alunoId', as: 'notas' });
      Aluno.hasMany(models.Presenca, { foreignKey: 'alunoId', as: 'presencas' });
    }
  }
  Aluno.init({
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    nome: { type: DataTypes.STRING, allowNull: false },
    numero_chamada: { type: DataTypes.INTEGER },
    turmaId: { type: DataTypes.UUID, allowNull: false }
  }, { sequelize, modelName: "Aluno" });
  return Aluno;
};