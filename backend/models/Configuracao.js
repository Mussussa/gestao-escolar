const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Configuracao = sequelize.define('Configuracao', {
  nome_instituicao: { type: DataTypes.STRING, allowNull: false },
  tipo_ensino: { 
    type: DataTypes.ENUM('Creche', 'Primário', 'Secundário', 'Técnico', 'Universitário'),
    allowNull: false 
  },
  // Regras de Avaliação
  quantidade_avaliacoes_trimestre: { type: DataTypes.INTEGER, defaultValue: 3 },
  tem_exame_final: { type: DataTypes.BOOLEAN, defaultValue: false },
  media_aprovacao: { type: DataTypes.DECIMAL(4,2), defaultValue: 10 },
  
  // Regras de Desistência e Assiduidade
  limite_faltas_trimestre: { type: DataTypes.INTEGER, defaultValue: 15 },
  dias_inatividade_desistente: { 
    type: DataTypes.INTEGER, 
    defaultValue: 30,
    comment: 'Dias sem pagamento ou presença para ser marcado como desistente'
  },
  
  // Administrativo
  moeda: { type: DataTypes.STRING, defaultValue: 'MT' },
  ano_lectivo_actual: { type: DataTypes.INTEGER, defaultValue: new Date().getFullYear() },

});

module.exports = Configuracao;