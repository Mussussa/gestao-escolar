const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  class Horario extends Model {}

  Horario.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    periodo: {
      type: DataTypes.ENUM('Manhã', 'Tarde', 'Noite'),
      allowNull: false
    },
    dia_semana: {
      type: DataTypes.ENUM('Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'),
      allowNull: false
    },
    ordem_tempo: { type: DataTypes.INTEGER, allowNull: false },
    hora_inicio: { type: DataTypes.TIME, allowNull: false },
    duracao_minutos: { type: DataTypes.INTEGER, defaultValue: 50 },
    tipo_slot: {
      type: DataTypes.ENUM('Aula', 'Intervalo'),
      defaultValue: 'Aula'
    },
    professorId: { type: DataTypes.UUID, allowNull: true },
    turmaId: { type: DataTypes.UUID, allowNull: false },
    disciplinaId: { type: DataTypes.UUID, allowNull: true }
  }, {
    sequelize,
    modelName: 'Horario',
    tableName: 'Horarios',
    indexes: [
      {
        unique: true,
        fields: ['turmaId', 'dia_semana', 'ordem_tempo', 'periodo']
      }
    ]
  });

  return Horario;
};