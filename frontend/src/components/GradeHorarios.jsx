import { useState, useEffect } from "react";
import api from "../api/api";
import "../styler/horario.css";

const GradeHorarios = ({ turmas, professores }) => {
  const [turmaSelecionada, setTurmaSelecionada] = useState("");
  const [disciplinasDoCurso, setDisciplinasDoCurso] = useState([]);
  const [horarios, setHorarios] = useState([]);
  const [loading, setLoading] = useState(false);
  const [mensagem, setMensagem] = useState("");

  const diasSemana = [
    "Segunda-feira",
    "Terça-feira",
    "Quarta-feira",
    "Quinta-feira",
    "Sexta-feira",
  ];
  const tempos = [1, 2, 3, 4, 5, 6];

  const [editandoSlot, setEditandoSlot] = useState(null);
  const [dadosSlot, setDadosSlot] = useState({
    disciplinaId: "",
    professorId: "",
  });

  useEffect(() => {
    if (!turmaSelecionada) return;

    const carregarDadosTurma = async () => {
      setLoading(true);
      try {
        const turmaObj = turmas.find((t) => t.id === turmaSelecionada);
        if (!turmaObj) return;

        // Verificação de segurança
        if (!turmaObj || !turmaObj.cursoId) {
          console.warn("A turma selecionada não possui um cursoId válido.");
          return;
        }

        const resDisc = await api.get(
          `/diretor/disciplinas?cursoId=${turmaObj.cursoId}`,
        );
        setDisciplinasDoCurso(resDisc.data || []);

        const resHorario = await api.get(
          `/diretor/horarios/${turmaSelecionada}`,
        );
        setHorarios(resHorario.data || []);
      } catch (err) {
        console.error("Erro ao carregar grade", err);
      } finally {
        setLoading(false);
      }
    };

    carregarDadosTurma();
  }, [turmaSelecionada, turmas]);

  const getAulasAlocadas = (disciplinaId) => {
    return horarios.filter((h) => h.disciplinaId === disciplinaId).length;
  };

  // FUNÇÃO NOVA: Abre o modal já com os dados atuais da célula
  const handleAbrirEdicao = (dia, tempo) => {
    const aulaExistente = horarios.find(
      (h) => h.dia_semana === dia && h.ordem_tempo === tempo,
    );

    setEditandoSlot({ dia, tempo });

    if (aulaExistente) {
      setDadosSlot({
        disciplinaId: aulaExistente.disciplinaId || "",
        professorId: aulaExistente.professorId || "",
      });
    } else {
      setDadosSlot({ disciplinaId: "", professorId: "" });
    }
  };

  const getConteudoCelula = (dia, tempo) => {
    const aula = horarios.find(
      (h) => h.dia_semana === dia && h.ordem_tempo === tempo,
    );
    if (aula) {
      return (
        <div className="celula-cheia">
          <strong>{aula.disciplina?.nome}</strong>
          <small>{aula.professor?.nome}</small>
          {/* Mostra a hora calculada pelo backend no cantinho */}
          <span className="hora-tag">{aula.hora_inicio?.substring(0, 5)}</span>
        </div>
      );
    }
    return <span className="celula-vazia">+ Adicionar</span>;
  };

const handleSalvarSlot = async () => {
    // 1. Limpa qualquer mensagem anterior
    setMensagem(""); 
    
    if (!dadosSlot.disciplinaId || !dadosSlot.professorId) {
      setMensagem("⚠️ Selecione Disciplina e Professor.");
      // Opcional: Auto-limpar após 3s para sumir o alerta igual ao dashboard
      setTimeout(() => setMensagem(""), 3000);
      return;
    }

    const turmaObj = turmas.find(t => t.id === turmaSelecionada);
    const disciplinaAlvo = disciplinasDoCurso.find(d => d.id === dadosSlot.disciplinaId);

    // Validação de Carga Horária
    if (disciplinaAlvo) {
      const usadas = getAulasAlocadas(disciplinaAlvo.id);
      const aulaExistenteNestaCelula = horarios.find(
         h => h.dia_semana === editandoSlot.dia && h.ordem_tempo === editandoSlot.tempo
      );
      
      let contagemReal = (aulaExistenteNestaCelula && aulaExistenteNestaCelula.disciplinaId === disciplinaAlvo.id) 
        ? usadas 
        : usadas + 1;

      if (contagemReal > disciplinaAlvo.carga_horaria) {
        setMensagem(`⚠️ Erro: Limite de ${disciplinaAlvo.carga_horaria}h excedido.`);
        setTimeout(() => setMensagem(""), 3000);
        return;
      }
    }

    try {
      const payload = {
        turmaId: turmaSelecionada,
        dia_semana: editandoSlot.dia,
        ordem_tempo: editandoSlot.tempo,
        periodo: turmaObj?.turno || "Manhã",
        disciplinaId: dadosSlot.disciplinaId,
        professorId: dadosSlot.professorId
      };

      const res = await api.post("/diretor/horarios", payload);

      const horarioSalvo = res.data.horario;

      setHorarios(prev => [
        ...prev.filter(h => !(h.dia_semana === editandoSlot.dia && h.ordem_tempo === editandoSlot.tempo)),
        horarioSalvo
      ]);

      // 2. Feedback de Sucesso (Igual ao Dashboard)
      setMensagem("✅ Horário atualizado com sucesso!");
      setTimeout(() => setMensagem(""), 3000);

      setEditandoSlot(null);
      setDadosSlot({ disciplinaId: "", professorId: "" });
      
    } catch (err) {
      // 3. Feedback de Erro (Igual ao Dashboard)
      setMensagem("❌ " + (err.response?.data?.erro || "Erro ao salvar."));
      setTimeout(() => setMensagem(""), 3000);
    }
  };

  return (
    <div className="grade-container">
      <h3>📅 Montar Grade de Horários</h3>

      <div className="filtros-grade">
        <label>Selecione a Turma:</label>
        <select
          value={turmaSelecionada}
          onChange={(e) => setTurmaSelecionada(e.target.value)}
        >
          <option value="">-- Selecione --</option>
          {turmas.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nome} ({t.turno})
            </option>
          ))}
        </select>
      </div>

      {loading && <p>Carregando grade...</p>}
      {mensagem && <div className="alerta-flutuante">{mensagem}</div>}

      {turmaSelecionada && !loading && (
        <div className="tabela-scroll">
          <table className="tabela-horario">
            <thead>
              <tr>
                <th>Tempo</th>
                {diasSemana.map((dia) => (
                  <th key={dia}>{dia}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tempos.map((tempo) => (
                <tr key={tempo}>
                  <td className="tempo-label">
                    <strong>{tempo}º Tempo</strong>
                  </td>
                  {diasSemana.map((dia) => (
                    <td
                      key={`${dia}-${tempo}`}
                      className="celula-interativa"
                      onClick={() => handleAbrirEdicao(dia, tempo)}
                    >
                      {getConteudoCelula(dia, tempo)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editandoSlot && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h4>
              {editandoSlot.dia} - {editandoSlot.tempo}º Tempo
            </h4>

            <label>Disciplina:</label>
            <select
              value={dadosSlot.disciplinaId}
              onChange={(e) =>
                setDadosSlot({ ...dadosSlot, disciplinaId: e.target.value })
              }
            >
              <option value="">Selecione...</option>
              {disciplinasDoCurso.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nome} ({getAulasAlocadas(d.id)}/{d.carga_horaria}h)
                </option>
              ))}
            </select>

            <label>Professor:</label>
            <select
              value={dadosSlot.professorId}
              onChange={(e) =>
                setDadosSlot({ ...dadosSlot, professorId: e.target.value })
              }
            >
              <option value="">Selecione...</option>
              {professores.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>

            <div className="modal-actions">
              <button
                className="btn-cancel"
                onClick={() => setEditandoSlot(null)}
              >
                Cancelar
              </button>
              <button className="btn-save" onClick={handleSalvarSlot}>
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GradeHorarios;
