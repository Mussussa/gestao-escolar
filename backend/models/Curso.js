const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  class Curso extends Model {}

  Curso.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    nome: { type: DataTypes.STRING, allowNull: false },
    duracao_anos: { type: DataTypes.INTEGER, defaultValue: 3 },
    codigo: { type: DataTypes.STRING, unique: true },
    configuracaoId: { 
      type: DataTypes.UUID, 
      allowNull: true 
    }
  }, {
    sequelize,
    modelName: 'Curso',
    tableName: 'Cursos'
  });

  return Curso;
};