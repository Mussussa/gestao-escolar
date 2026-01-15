const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  class Disciplina extends Model {}

  Disciplina.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    nome: { 
      type: DataTypes.STRING, 
      allowNull: false 
    },
    carga_horaria: { 
      type: DataTypes.INTEGER 
    },
    tipo: { 
      type: DataTypes.ENUM('Técnica', 'Geral'), 
      defaultValue: 'Geral' 
    },
    // Chaves estrangeiras (Devem ser UUID para bater com as outras tabelas)
    configuracaoId: { 
      type: DataTypes.UUID, 
      allowNull: true 
    },
    cursoId: {
      type: DataTypes.UUID,
      allowNull: true
    }
  }, {
    sequelize,
    modelName: 'Disciplina',
    tableName: 'Disciplinas'
  });

  return Disciplina;
};