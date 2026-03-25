module.exports = (sequelize, DataTypes) => {
  const Documento = sequelize.define('Documento', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    alunoId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Alunos', // Garanta que este é o nome exato da sua tabela de alunos no banco
        key: 'id'
      }
    },
    tipo_documento: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    url_arquivo: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('pendente', 'aprovado', 'rejeitado'),
      defaultValue: 'pendente',
    },
    motivo_rejeicao: {
      type: DataTypes.TEXT,
      allowNull: true,
    }
  }, {
    tableName: 'documentos',
    timestamps: true, // Cria automaticamente createdAt e updatedAt
  });

  // Associação: Um Documento pertence a um Aluno
  Documento.associate = function(models) {
    Documento.belongsTo(models.Aluno, { 
      foreignKey: 'alunoId', 
      as: 'aluno' 
    });
  };

  return Documento;
};