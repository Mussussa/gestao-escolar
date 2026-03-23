// models/ResultadoFinal.js
const { Model, DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  class ResultadoFinal extends Model {
    static associate(models) {
      ResultadoFinal.belongsTo(models.Aluno, { foreignKey: "alunoId", as: "aluno" });
      ResultadoFinal.belongsTo(models.Disciplina, { foreignKey: "disciplinaId", as: "disciplina" });
    }
  }

  ResultadoFinal.init(
    {
      alunoId: { type: DataTypes.UUID, allowNull: false },
      disciplinaId: { type: DataTypes.UUID, allowNull: false },
      
      mediaFinal: { 
        type: DataTypes.DECIMAL(5, 2), 
        allowNull: true // Se não tiver a nota toda fica NULL
      },
      
      situacao: { 
        type: DataTypes.STRING, 
        allowNull: false
      },

      statusFinal: { 
        type: DataTypes.STRING, 
        allowNull: true // Guarda o texto bonitinho ex: "Não alcançou (Falta 2ª Reav)"
      }
    },
    { 
      sequelize, 
      modelName: "ResultadoFinal",
      tableName: "ResultadoFinal",
      indexes: [
        {
          unique: true,
          fields: ['alunoId', 'disciplinaId'],
          name: 'resultado_unico_aluno_disciplina'
        }
      ]
    }
  );

  return ResultadoFinal;
};