const { Model, DataTypes } = require("sequelize");
const bcrypt = require("bcryptjs");

module.exports = (sequelize) => {
  class Usuario extends Model {
    static associate(models) {
      // O Usuario PERTENCE a um Professor ou a um Aluno
      Usuario.belongsTo(models.Professor, {
        foreignKey: "professorId",
        as: "professor",
      });
      Usuario.belongsTo(models.Aluno, { foreignKey: "alunoId", as: "aluno" });
      Usuario.hasMany(models.Configuracao, {
        foreignKey: "usuarioId",
        as: "configuracoes",
      });
      Usuario.hasMany(models.Nota, { foreignKey: "usuarioId", as: "notas" });
      Usuario.hasMany(models.Presenca, {
        foreignKey: "usuarioId",
        as: "presencas",
      });
      Usuario.hasMany(models.Horario, {
        foreignKey: "usuarioId",
        as: "horarios",
      });
    }
  }

  Usuario.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      username: { type: DataTypes.STRING, unique: true, allowNull: false },
      senha: { type: DataTypes.STRING, allowNull: false },
      // Níveis: 'admin' (Diretor) ou 'professor'
      role: {
        type: DataTypes.ENUM(
          "admin",
          "professor",
          "configuracoes",
          "aluno",
          "pendente"
        ),
        allowNull: false,
        defaultValue: "pendente",
      },
      professorId: { type: DataTypes.UUID, allowNull: true },
      // No seu model Usuario.init
      deve_alterar_senha: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      alunoId: { type: DataTypes.UUID, allowNull: true },
    },
    {
      sequelize,
      modelName: "Usuario",
      hooks: {
        // Criptografa a senha automaticamente antes de salvar no banco
        beforeCreate: async (user) => {
          const salt = await bcrypt.genSalt(10);
          user.senha = await bcrypt.hash(user.senha, salt);
        },
      },
    }
  );

  return Usuario;
};
