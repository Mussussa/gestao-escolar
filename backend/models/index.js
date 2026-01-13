const { Sequelize } = require('sequelize');
const sequelize = require('../config/database');

const models = {
  Configuracao: require('./Configuracao'),
  Curso: require('./Curso'),
  Disciplina: require('./Disciplina'),
  Turma: require('./Turma'),
  Professor: require('./Professor')
};

// --- CONFIGURAÇÃO DOS RELACIONAMENTOS ---

// 1. Relacionamento: CURSO <-> CONFIGURACAO
models.Configuracao.hasMany(models.Curso, { 
  foreignKey: 'configuracaoId', 
  as: 'cursos' 
});
models.Curso.belongsTo(models.Configuracao, { 
  foreignKey: 'configuracaoId', 
  as: 'configuracao' 
});

// 2. Relacionamento: TURMA <-> CONFIGURACAO (CORRIGIDO AQUI)
models.Configuracao.hasMany(models.Turma, { 
  foreignKey: 'configuracaoId', 
  as: 'turmas' 
});
// Aqui estava o erro: deve ser models.Turma e não models.Curso
models.Turma.belongsTo(models.Configuracao, { 
  foreignKey: 'configuracaoId', 
  as: 'configuracao' 
});

// --- EXECUÇÃO DE ASSOCIAÇÕES DINÂMICAS ---
Object.keys(models).forEach((modelName) => {
  if (models[modelName].associate) {
    models[modelName].associate(models);
  }
});

models.sequelize = sequelize;
models.Sequelize = Sequelize;

module.exports = models;