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
    // 1. Garante que existe uma configuração base
    let config = await Configuracao.findOne({ transaction: t });
    
    if (!config) {
      config = await Configuracao.create(
        { ...req.body }, 
        { transaction: t }
      );
    } else {
      await config.update(req.body, { transaction: t });
    }

    // 2. Processar Cursos E suas Turmas específicas
    if (req.body.cursos && Array.isArray(req.body.cursos)) {
      
      for (const cursoData of req.body.cursos) {
        // A. Cria ou Atualiza o Curso
        const [curso, criado] = await Curso.findOrCreate({
          where: { nome: cursoData.nome, configuracaoId: config.id },
          defaults: { ...cursoData, configuracaoId: config.id },
          transaction: t,
        });

        // B. (NOVO) Se este curso trouxer turmas dentro dele, cria as turmas VINCULADAS
        if (cursoData.turmas && Array.isArray(cursoData.turmas)) {
          for (const turmaData of cursoData.turmas) {
            await Turma.findOrCreate({
              where: { 
                nome: turmaData.nome, 
                cursoId: curso.id, // <--- O VÍNCULO MÁGICO ACONTECE AQUI
                configuracaoId: config.id 
              },
              defaults: { 
                ...turmaData, 
                cursoId: curso.id, // Salva o ID do curso criado acima
                configuracaoId: config.id 
              },
              transaction: t,
            });
          }
        }
      }
    }

    // 3. (OPCIONAL) Processar Turmas "Soltas" (Sem curso específico)
    // Mantivemos isso caso você tenha turmas genéricas que não pertencem a curso nenhum
    if (req.body.turmas && Array.isArray(req.body.turmas)) {
      for (const turmaData of req.body.turmas) {
        await Turma.findOrCreate({
          where: { 
            nome: turmaData.nome,
            configuracaoId: config.id 
          },
          defaults: { ...turmaData, configuracaoId: config.id },
          transaction: t,
        });
      }
    }

    await t.commit();

    // 4. Retorno atualizado
    const configAtualizada = await Configuracao.findByPk(config.id, {
      include: [
        { 
          model: Curso, 
          as: "cursos",
          include: [{ model: Turma, as: "turmas" }] // Inclui as turmas dentro dos cursos na resposta
        }, 
        { model: Turma, as: "turmas" }, // Turmas globais
      ],
    });

    return res.json({
      mensagem: "Configurações, cursos e turmas vinculadas salvos com sucesso!",
      config: configAtualizada,
    });

  } catch (error) {
    if (t) await t.rollback();
    console.error("Erro ao salvar:", error);
    res.status(400).json({ erro: "Falha ao processar dados", detalhes: error.message });
  }
};