const { Configuracao, Curso, Turma } = require("../models");
const sequelize = require("../config/database");

exports.obterConfiguracao = async (req, res) => {
  try {
    const config = await Configuracao.findOne({
      // O 'as' deve ser IGUAL ao definido na associação do Model
      include: [{ model: Curso, as: "cursos" }],
      include: [{ model: Turma, as: "turmas" }],  
    });

    if (!config) {
      return res.status(200).json({
        nome_instituicao: "",
        tipo_ensino: "Secundário",
        cursos: [],
      });
    }

    res.json(config);
  } catch (error) {
    console.error("Erro ao buscar configuração:", error);
    res.status(500).json({ erro: "Erro interno no servidor" });
  }
};

exports.salvarConfiguracao = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    let config = await Configuracao.findOne({ transaction: t });

    if (config) {
      // 1. Atualiza dados básicos
      await config.update(req.body, { transaction: t });

      // 2. Processar Cursos
      if (req.body.cursos && Array.isArray(req.body.cursos)) {
        for (const cursoData of req.body.cursos) {
          await Curso.findOrCreate({
            where: { nome: cursoData.nome, configuracaoId: config.id },
            defaults: { ...cursoData, configuracaoId: config.id },
            transaction: t,
          });
          const [curso, criado] = await Curso.findOrCreate({
            where: { nome: cursoData.nome, configuracaoId: config.id },
            defaults: { ...cursoData, configuracaoId: config.id },
            transaction: t,
          });

          //console.log(`O curso ${curso.nome} foi criado agora? ${criado}`);
        }
      }

      // 3. Processar Turmas (Corrigido variável e modelo)
      if (req.body.turmas && Array.isArray(req.body.turmas)) {
        for (const turmaData of req.body.turmas) {
          await Turma.findOrCreate({
            where: { nome: turmaData.nome,
              turno: turmaData.turno,
              vagas: turmaData.vagas,
               configuracaoId: config.id },
            defaults: { ...turmaData, configuracaoId: config.id },
            transaction: t,
          });
        }
      }
    } else {
      // 4. Criação inicial (Incluindo ambos os modelos)
      config = await Configuracao.create(req.body, {
        include: [
          { model: Curso, as: "cursos" },
          { model: Turma, as: "turmas" },
        ],
        transaction: t,
      });
    }

    await t.commit();

    // 5. Busca final com sintaxe de include corrigida
    const configAtualizada = await Configuracao.findByPk(config.id, {
      include: [
        { model: Curso, as: "cursos" },
        { model: Turma, as: "turmas" },
      ],
    });

    return res.json({
      mensagem: "Configurações, cursos e turmas salvos!",
      config: configAtualizada,
    });
  } catch (error) {
    await t.rollback();
    console.error("Erro ao salvar:", error);
    res
      .status(400)
      .json({ erro: "Falha ao processar dados", detalhes: error.message });
  }
};
