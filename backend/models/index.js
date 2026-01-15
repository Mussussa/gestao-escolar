const { Sequelize } = require('sequelize');
const sequelize = require('../config/database');

// 1. Importação dos modelos passando o sequelize
const models = {
  Configuracao: require('./Configuracao')(sequelize),
  Curso: require('./Curso')(sequelize),
  Disciplina: require('./Disciplina')(sequelize), 
  Horario: require('./Horario')(sequelize),
  Turma: require('./Turma')(sequelize),
  Professor: require('./Professor')(sequelize)
};

// 2. O LOOP QUE ATIVA AS RELAÇÕES (MUITO IMPORTANTE)
// Este loop vai procurar o 'static associate' dentro de cada arquivo e executar
Object.keys(models).forEach((modelName) => {
  if (models[modelName].associate) {
    models[modelName].associate(models);
  }
});

// --- REMOVA AS LINHAS MANUAIS QUE ESTAVAM AQUI ---
// (Não repita models.Configuracao.hasMany... aqui fora)

models.sequelize = sequelize;
models.Sequelize = Sequelize;

module.exports = models;