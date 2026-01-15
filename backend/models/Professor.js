const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  class Professor extends Model {
    static associate(models) {
      Professor.hasMany(models.Turma, { foreignKey: 'professorId', as: 'turmasRegentes' });
      Professor.hasMany(models.Horario, { foreignKey: 'professorId', as: 'horarios' });
    }
  }

  Professor.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    nome: { type: DataTypes.STRING, allowNull: false },
    email: { 
      type: DataTypes.STRING, 
      allowNull: false,
      unique: true,
      validate: { isEmail: true }
    },
    telefone: { type: DataTypes.STRING },
    bi: { type: DataTypes.STRING, unique: true },
    especialidade: { type: DataTypes.STRING },
    nivel_academico: { type: DataTypes.STRING },
    data_contratacao: {
      type: DataTypes.DATEONLY,
      defaultValue: DataTypes.NOW
    },
    estado: {
      type: DataTypes.ENUM('Ativo', 'Inativo', 'Férias'),
      defaultValue: 'Ativo'
    }
  }, {
    sequelize,
    modelName: 'Professor',
    tableName: 'Professors'
  });

  return Professor;
};