// backend/controllers/matriculaController.js
const { Aluno, Usuario,Curso, Nota,Pagamento,Disciplina, ConfiguracaoAvaliacao, sequelize } = require("../models");
const { Op } = require("sequelize");
const bcrypt = require("bcryptjs");
const supabase = require('../config/supabase');
const path = require('path');
exports.inscreverCandidato = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const { 
      nome, username, senha, 
      email, ultima_classe, 
      telefone_emergencia, contato_nome, tipo_sanguineo,
      cursoId,
      alergias, 
    } = req.body;

    // 1. Verificar se o username já existe
    const usuarioExistente = await Usuario.findOne({ where: { username } });
    
    if (usuarioExistente) {
      await t.rollback(); 
      return res.status(400).json({ erro: "Este nome de usuário já está em uso." });
    }

    // --- LÓGICA DE UPLOAD PARA O SUPABASE ---
    let publicUrl = null;

    if (req.file) {
      // a) Formatar o nome do arquivo (sua lógica antiga)
      const nomeFormatado = String(nome)
        .normalize('NFD').replace(/[\u0300-\u036f]/g, "") 
        .replace(/\s+/g, '-')
        .toLowerCase();
      
      const dataStr = new Date().toISOString().split('T')[0];
      const sufixo = Math.round(Math.random() * 1E4);
      const extensao = path.extname(req.file.originalname);
      
      // b) Definir o caminho dentro do bucket (pasta matriculas)
      const fileName = `matriculas/${nomeFormatado}-${dataStr}-${sufixo}${extensao}`;

      // c) Fazer o Upload para o Bucket 'documentos'
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('documentos') 
        .upload(fileName, req.file.buffer, {
          contentType: req.file.mimetype,
          upsert: true
        });

      if (uploadError) throw uploadError;

      // d) Obter a URL Pública
      const { data: urlData } = supabase.storage
        .from('documentos')
        .getPublicUrl(fileName);

      publicUrl = urlData.publicUrl;
    }
    // ---------------------------------------

    // 2. Criar o Usuário
    const novoUsuario = await Usuario.create({
      username,
      email: email,
      senha: senha, 
      role: 'pendente',
      deve_alterar_senha: false
    }, { transaction: t });

    // 3. Criar o registro do Aluno vinculado
    const novoAluno = await Aluno.create({
      nome,
      ultima_classe,
      telefone_emergencia,
      contato_nome,
      tipo_sanguineo,
      cursoId,
      usuarioId: novoUsuario.id,
      documento_url: publicUrl, // Agora salvamos a URL do Supabase aqui
      status: 'pendente',
      pago: false,
      alergias,
    }, { transaction: t });

    // Se tudo deu certo, confirma no banco
    await t.commit();

    res.status(201).json({ 
      mensagem: "Inscrição realizada com sucesso!",
      alunoId: novoAluno.id,
      urlDocumento: publicUrl
    });

  } catch (error) {
    if (t && !t.finished) {
        await t.rollback();
    }
    console.error("Erro na matrícula:", error);
    res.status(500).json({ erro: "Falha ao processar matrícula.", detalhes: error.message });
  }
};

exports.obterCursos = async (req, res) => {
  try {
    // Busca todos os cursos cadastrados no banco
    const cursos = await Curso.findAll({
      // Adicionamos 'regime' aos atributos retornados
      attributes: ['id', 'nome', 'regime'], 
      order: [['nome', 'ASC']]
    });

    // Se não houver cursos, retorna array vazio (Status 200 é melhor que 404 aqui)
    if (!cursos) {
      return res.json([]);
    }

    res.json(cursos);
  } catch (e) {
    console.error("Erro ao buscar cursos:", e);
    res.status(500).json({ erro: "Erro interno ao buscar cursos." });
  }
};


exports.rejeitarMatricula = async (req, res) => {
  try {
    const { alunoId } = req.params;
    const { motivo } = req.body; // Recebemos o motivo do Frontend

    if (!motivo) {
      return res.status(400).json({ erro: "É obrigatório informar o motivo da rejeição." });
    }

    const aluno = await Aluno.findByPk(alunoId);

    if (!aluno) {
      return res.status(404).json({ erro: "Candidato não encontrado." });
    }

    // Atualiza o status e salva o motivo
    aluno.status = 'rejeitado';
    aluno.motivo_rejeicao = motivo;
    
    await aluno.save();

    res.json({ mensagem: "Candidato rejeitado. O motivo ficará visível para ele." });

  } catch (error) {
    console.error("Erro ao rejeitar:", error);
    res.status(500).json({ erro: "Erro ao processar rejeição." });
  }
};






exports.buscaGlobal = async (req, res) => {
  try {
    const { q, cursoId } = req.query;

    let whereAluno = {};
    if (q) {
      // Proteção para UUID se o usuário colar o ID na busca
      const isUUID = /^[0-9a-fA-F-]{36}$/.test(q);
      whereAluno = isUUID ? { id: q } : { nome: { [Op.iLike]: `%${q}%` } };
    }
    if (cursoId) whereAluno.cursoId = cursoId;

    const alunos = await Aluno.findAll({
      where: whereAluno,
      include: [
        { model: Curso, as: "curso", attributes: ["nome"] },
        {
          model: Pagamento,
          as: "pagamentos",
          attributes: ["mes", "ano", "status", "valor_atual"],
        },
        {
          model: Nota,
          as: "notas",
          include: [
            { model: Disciplina, as: "disciplina", attributes: ["id", "nome", "aulas_planejadas"] },
            { model: ConfiguracaoAvaliacao, as: "ConfiguracaoAvaliacao", attributes: ["peso"] }
          ],
        },
      ],
      order: [["nome", "ASC"]],
    });

    const relatorio = alunos.map((aluno) => {
      // 1. Lógica Financeira
      const totalPendentes = aluno.pagamentos.filter(p => p.status !== 'pago').length;

      // 2. Agrupar e Calcular Notas por Disciplina
      const disciplinasMap = {};

      aluno.notas.forEach(n => {
        const d = n.disciplina;
        if (!disciplinasMap[d.id]) {
          disciplinasMap[d.id] = {
            nome: d.nome,
            aulas: d.aulas_planejadas || 30,
            somaPonderada: 0,
            notasLançadas: []
          };
        }
        
        const valor = parseFloat(n.valor) || 0;
        const peso = parseFloat(n.ConfiguracaoAvaliacao?.peso) || 0;
        
        disciplinasMap[d.id].somaPonderada += (valor * (peso / 100));
        disciplinasMap[d.id].notasLançadas.push({
          valor: valor.toFixed(0),
          peso: peso
        });
      });

      // 3. Formatar o histórico acadêmico final
      const desempenhoAcademico = Object.values(disciplinasMap).map(disp => {
        const mf = disp.somaPonderada;
        const alcancou = mf >= 80; // Sua regra de 80%
        
        return {
          disciplina: disp.nome,
          mediaFinal: mf.toFixed(0),
          notas: disp.notasLançadas,
          situacao: alcancou ? "Alcançou" : "Não alcançou",
          cor: alcancou ? "green" : "red"
        };
      });

      return {
        id: aluno.id,
        nome: aluno.nome,
        curso: aluno.curso?.nome,
        statusFinanceiro: totalPendentes > 0 ? `Devedor (${totalPendentes} meses)` : "Regular",
        corFinanceira: totalPendentes > 0 ? "red" : "green",
        desempenhoAcademico, // Dados limpos e calculados
        pagamentos: aluno.pagamentos
      };
    });

    res.json(relatorio);
  } catch (error) {
    console.error("Erro na busca global:", error);
    res.status(500).json({ erro: "Erro ao processar relatório" });
  }
};