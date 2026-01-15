import { useState, useEffect } from "react";
import api from "../api/api";
import "../styler/horario.css";

const GradeHorarios = ({ turmas, professores }) => {
  const [turmaSelecionada, setTurmaSelecionada] = useState("");
  const [disciplinas, setDisciplinas] = useState([]);
  const [horarios, setHorarios] = useState([]);
  const [loading, setLoading] = useState(false);

  // Dias e Tempos (Pode vir de uma configuração do banco futuramente)
  const dias = ["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira"];
  const tempos = [1, 2, 3, 4, 5, 6]; 

  useEffect(() => {
    const carregarDados = async () => {
      if (!turmaSelecionada) return;
      setLoading(true);
      try {
        const [resDisc, resHor] = await Promise.all([
          api.get("/diretor/disciplinas"), // Certifique-se de ter essa rota
          api.get(`/diretor/horarios/${turmaSelecionada}`)
        ]);
        setDisciplinas(resDisc.data || []);
        setHorarios(resHor.data || []);
      } catch (err) {
        console.error("Erro ao carregar horários", err);
      } finally {
        setLoading(false);
      }
    };
    carregarDados();
  }, [turmaSelecionada]);

  const handleSalvarSlot = async (dia, ordem, dados) => {
    try {
      await api.post("/diretor/horarios", {
        turmaId: turmaSelecionada,
        dia_semana: dia,
        ordem_tempo: ordem,
        periodo: "Manhã", // Ou pegar do objeto da turma
        ...dados
      });
      alert("Horário atualizado!");
    } catch (err) {
      alert(err.response?.data?.erro || "Erro ao salvar");
    }
  };

  return (
  <div className="grade-horarios-section">
    <h3>📅 Gestão de Horários</h3>
    
    <select 
      onChange={(e) => setTurmaSelecionada(e.target.value)} 
      value={turmaSelecionada}
      disabled={loading}
    >
      <option value="">Selecione uma turma para editar o horário...</option>
      {turmas.map(t => <option key={t.id} value={t.id}>{t.nome}</option>)}
    </select>

    {loading && <div className="loading-message">Carregando horários...</div>}

    {turmaSelecionada && !loading && (
      <div className="table-container">
        <table className="horario-table">
          <thead>
            <tr>
              <th>Tempo</th>
              {dias.map(dia => (
                <th key={dia}>{dia}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tempos.map(tempo => (
              <tr key={tempo}>
                <td>{tempo}º Tempo</td>
                {dias.map(dia => {
                  const aulaAtual = horarios.find(h => 
                    h.dia_semana === dia && h.ordem_tempo === tempo
                  );
                  
                  const temDisciplina = aulaAtual?.disciplinaId;
                  const temProfessor = aulaAtual?.professorId;
                  const cellClass = 
                    temDisciplina && temProfessor ? 'com-aula' : 
                    temDisciplina ? 'com-disciplina' : 
                    'sem-aula';
                  
                  return (
                    <td key={dia + tempo} className={cellClass}>
                      <div className="slot-content">
                        <select 
                          value={aulaAtual?.disciplinaId || ""} 
                          onChange={(e) => handleSalvarSlot(dia, tempo, { 
                            disciplinaId: e.target.value, 
                            tipo_slot: 'Aula' 
                          })}
                        >
                          <option value="">Disciplina...</option>
                          {disciplinas.map(d => (
                            <option key={d.id} value={d.id}>
                              {d.nome} ({d.carga_horaria}h)
                            </option>
                          ))}
                        </select>
                        
                        <select 
                          value={aulaAtual?.professorId || ""} 
                          onChange={(e) => handleSalvarSlot(dia, tempo, { 
                            professorId: e.target.value 
                          })}
                        >
                          <option value="">Professor...</option>
                          {professores.map(p => (
                            <option key={p.id} value={p.id}>
                              {p.nome}
                            </option>
                          ))}
                        </select>
                        
                        {aulaAtual?.disciplinaId && (
                          <div className="aula-info">
                            {aulaAtual.disciplina?.nome || 'Aula'}
                          </div>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
);
};

export default GradeHorarios;