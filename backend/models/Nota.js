const { Model, DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  class Nota extends Model {
    static associate(models) {
      Nota.belongsTo(models.Aluno, { foreignKey: "alunoId", as: "aluno" });
      Nota.belongsTo(models.Disciplina, {
        foreignKey: "disciplinaId",
        as: "disciplina",
      });
      Nota.belongsTo(models.ConfiguracaoAvaliacao, {
        foreignKey: "configuracaoId",
        as: "ConfiguracaoAvaliacao",
      });
    }
  }
  // Nota.js (Atualizado)
  Nota.init(
    {
      valor: { type: DataTypes.DECIMAL(4, 2) },
      alunoId: { type: DataTypes.UUID, allowNull: false },
      configuracaoId: { type: DataTypes.UUID, allowNull: false }, // FK para ConfiguracaoAvaliacao
      disciplinaId: { type: DataTypes.UUID, allowNull: false },
    },
    { sequelize, modelName: "Nota" },
  );

  return Nota;
};
