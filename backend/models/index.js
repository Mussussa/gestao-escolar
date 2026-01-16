const { Sequelize } = require('sequelize');
const sequelize = require('../config/database');

// 1. Importação dos modelos (Certifique-se de incluir TODOS)
const models = {
  Configuracao: require('./Configuracao')(sequelize),
  Curso: require('./Curso')(sequelize),
  Disciplina: require('./Disciplina')(sequelize), 
  Horario: require('./Horario')(sequelize),
  Turma: require('./Turma')(sequelize),
  Professor: require('./Professor')(sequelize),
  Aluno: require('./Aluno')(sequelize),
  Usuario: require('./Usuario')(sequelize),
  // ADICIONE ESTES DOIS QUE ESTÃO CAUSANDO O ERRO NO ALUNO:
  Nota: require('./Nota')(sequelize),
  Presenca: require('./Presenca')(sequelize),
};

// 2. O LOOP QUE ATIVA AS RELAÇÕES
Object.keys(models).forEach((modelName) => {
  if (models[modelName].associate) {
    // Passamos o objeto 'models' completo para que cada um 
    // consiga enxergar os outros na hora de associar
    models[modelName].associate(models);
  }
});

models.sequelize = sequelize;
models.Sequelize = Sequelize;

module.exports = models;