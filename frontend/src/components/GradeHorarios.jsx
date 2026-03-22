import { useState, useEffect } from "react";
import api from "../api/api";
import "../styler/horario.css";

const GradeHorarios = ({ turmas, professores }) => {
  const [turmaSelecionada, setTurmaSelecionada] = useState("");
  const [disciplinasDoCurso, setDisciplinasDoCurso] = useState([]);
  const [horarios, setHorarios] = useState([]);
  const [loading, setLoading] = useState(false);
  const [mensagem, setMensagem] = useState("");

  const [diasSemana, setDiasSemana] = useState([]);
  const [tempos, setTempos] = useState([1, 2]); // Missão: 2 tempos fixos
  const [turnoAtual, setTurnoAtual] = useState("");
  const [regimeAtual, setRegimeAtual] = useState("");

  const [editandoSlot, setEditandoSlot] = useState(null);
  const [dadosSlot, setDadosSlot] = useState({
    disciplinaId: "",
    professorId: "",
  });

  // --- Lógica baseada no PDF do Certificado Vocacional 3 ---
  const configurarGrade = (turmaObj) => {
    const regime = turmaObj.curso?.regime || "Normal";
    const turno = turmaObj.turno || "Manhã";
    
    setRegimeAtual(regime);
    setTurnoAtual(turno);

    const regimeNorm = regime.toLowerCase();

    // Dias da Semana conforme o regime
    if (regimeNorm.includes("semi") || regimeNorm.includes("sábado")) {
      setDiasSemana(["Sábado", "Domingo"]);
    } else {
      setDiasSemana(["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira"]);
    }

    setTempos([1, 2]); // Mantendo 2 tempos conforme solicitado
  };

  // Função para retornar os horários exatos extraídos do PDF (Base Manhã)
  const getHorarioPorTurno = (tempo, turno) => {
    const turnoNorm = turno.toLowerCase();
    
    // Horários extraídos fielmente do PDF 
    if (turnoNorm.includes("manhã")) {
      return tempo === 1 ? "07:55 - 10:40" : "10:45 - 13:30";
    } 
    // Projeção para Tarde baseada na duração do PDF
    if (turnoNorm.includes("tarde")) {
      return tempo === 1 ? "13:35 - 16:20" : "16:25 - 19:10";
    }
    // Projeção para Noite
    if (turnoNorm.includes("noite") || turnoNorm.includes("pós")) {
      return tempo === 1 ? "18:30 - 20:30" : "20:40 - 22:40";
    }
    return tempo === 1 ? "07:55 - 10:40" : "10:45 - 13:30";
  };

  useEffect(() => {
    if (!turmaSelecionada) return;

    const carregarDadosTurma = async () => {
      setLoading(true);
      try {
        const turmaObj = turmas.find((t) => t.id === turmaSelecionada);
        if (!turmaObj) return;

        configurarGrade(turmaObj);

        const resDisc = await api.get(`/diretor/disciplinas?cursoId=${turmaObj.cursoId}`);
        setDisciplinasDoCurso(resDisc.data || []);

        const resHorario = await api.get(`/diretor/horarios/${turmaSelecionada}`);
        setHorarios(resHorario.data || []);
      } catch (err) {
        console.error("Erro ao carregar dados", err);
      } finally {
        setLoading(false);
      }
    };
    carregarDadosTurma();
  }, [turmaSelecionada, turmas]);

  const getAulasAlocadas = (disciplinaId) => {
    return horarios.filter((h) => h.disciplinaId === disciplinaId).length;
  };

  const handleAbrirEdicao = (dia, tempo) => {
    const aulaExistente = horarios.find((h) => h.dia_semana === dia && h.ordem_tempo === tempo);
    setEditandoSlot({ dia, tempo });
    setDadosSlot({
      disciplinaId: aulaExistente?.disciplinaId || "",
      professorId: aulaExistente?.professorId || "",
    });
  };

  const getConteudoCelula = (dia, tempo) => {
    const aula = horarios.find((h) => h.dia_semana === dia && h.ordem_tempo === tempo);
    if (aula) {
      return (
        <div className="celula-cheia">
          <strong className="disc-nome">{aula.disciplina?.nome}</strong>
          <small className="prof-nome">{aula.professor?.nome}</small>
          <span className="hora-tag">{getHorarioPorTurno(tempo, turnoAtual).split(' - ')[0]}</span>
        </div>
      );
    }
    return <span className="celula-vazia">+ Alocar Bloco</span>;
  };

  const handleSalvarSlot = async () => {
    const diaTexto = editandoSlot.dia;
    const turmaObj = turmas.find((t) => t.id === turmaSelecionada);
    const disciplinaAlvo = disciplinasDoCurso.find((d) => d.id === dadosSlot.disciplinaId);

    if (disciplinaAlvo) {
      const usadas = getAulasAlocadas(disciplinaAlvo.id);
      const aulaExistente = horarios.find(h => h.dia_semana === diaTexto && h.ordem_tempo === editandoSlot.tempo);
      let contagemReal = (aulaExistente?.disciplinaId === disciplinaAlvo.id) ? usadas : usadas + 1;

      if (contagemReal > disciplinaAlvo.carga_horaria) {
        setMensagem(`⚠️ Limite de ${disciplinaAlvo.carga_horaria}h excedido.`);
        return;
      }
    }

    try {
      const payload = {
        turmaId: turmaSelecionada,
        dia_semana: diaTexto,
        ordem_tempo: Number(editandoSlot.tempo),
        periodo: turnoAtual,
        disciplinaId: dadosSlot.disciplinaId || null,
        professorId: dadosSlot.professorId || null,
      };

      const res = await api.post("/diretor/horarios", payload);
      setHorarios(prev => [...prev.filter(h => !(h.dia_semana === diaTexto && h.ordem_tempo === payload.ordem_tempo)), res.data.horario]);
      setMensagem("✅ Bloco salvo com sucesso!");
      setEditandoSlot(null);
    } catch (err) {
      setMensagem("❌ Erro ao salvar horário.");
    }
  };

  return (
    <div className="grade-container">
    

      <div className="filtros-grade">
        <label>Turma Alvo:</label>
        <select value={turmaSelecionada} onChange={(e) => setTurmaSelecionada(e.target.value)}>
          <option value="">-- Selecione uma turma --</option>
          {turmas.map((t) => (
            <option key={t.id} value={t.id}>{t.nome} ({t.turno}) - {t.curso?.regime}</option>
          ))}
        </select>
      </div>

      {turmaSelecionada && !loading && (
        <div className="tabela-scroll">
          <table className="tabela-horario">
            <thead>
              <tr>
                <th>Tempo / Horário</th>
                {diasSemana.map((dia) => <th key={dia}>{dia}</th>)}
              </tr>
            </thead>
            <tbody>
              {tempos.map((tempo) => (
                <tr key={tempo}>
                  <td className="tempo-label">
                    <div className="bloco-info">
                      <strong>Tempo {tempo}</strong>
                      <small className="intervalo-texto">
                        {getHorarioPorTurno(tempo, turnoAtual)}
                      </small>
                    </div>
                  </td>
                  {diasSemana.map((dia) => (
                    <td key={`${dia}-${tempo}`} className="celula-interativa" onClick={() => handleAbrirEdicao(dia, tempo)}>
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
            <h4>Alocar Aula: {editandoSlot.dia}</h4>
            <div className="modal-horario-badge">
              {getHorarioPorTurno(editandoSlot.tempo, turnoAtual)}
            </div>
            
            <label>Disciplina do Curso:</label>
            <select value={dadosSlot.disciplinaId} required onChange={(e) => setDadosSlot({ ...dadosSlot, disciplinaId: e.target.value })}>
              <option value="">Selecione a Disciplina...</option>
              {disciplinasDoCurso.map((d) => (
                <option key={d.id} value={d.id}>{d.nome} (Uso: {getAulasAlocadas(d.id)}/{d.carga_horaria}h)</option>
              ))}
            </select>

            <label>Professor Responsável:</label>
            <select value={dadosSlot.professorId} required onChange={(e) => setDadosSlot({ ...dadosSlot, professorId: e.target.value })}>
              <option value="">Selecione o Professor...</option>
              {professores?.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>

            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setEditandoSlot(null)}>Fechar</button>
              <button className="btn-save" onClick={handleSalvarSlot}>Confirmar Alocação</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GradeHorarios;