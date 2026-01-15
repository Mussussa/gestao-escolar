import { useState, useEffect } from "react";
import api from "../api/api";
import "../styler/Diretor.css"; // Garanta que existe CSS para tabela

const GradeHorarios = ({ turmas, professores }) => {
  const [turmaSelecionada, setTurmaSelecionada] = useState("");
  const [disciplinasDoCurso, setDisciplinasDoCurso] = useState([]);
  const [horarios, setHorarios] = useState([]);
  const [loading, setLoading] = useState(false);
  const [mensagem, setMensagem] = useState("");

  // Estrutura fixa da grade
  const diasSemana = ["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira"];
  const tempos = [1, 2, 3, 4, 5, 6]; // Ajuste conforme sua escola

  // Estado do Formulário de Edição (Modal ou Inline)
  const [editandoSlot, setEditandoSlot] = useState(null); // { dia, tempo }
  const [dadosSlot, setDadosSlot] = useState({ disciplinaId: "", professorId: "" });

  // 1. Carregar Disciplinas e Horários quando a turma muda
  useEffect(() => {
    if (!turmaSelecionada) return;

    const carregarDadosTurma = async () => {
      setLoading(true);
      try {
        // Achar o objeto da turma para pegar o cursoId
        const turmaObj = turmas.find(t => t.id === turmaSelecionada);
        if(!turmaObj) return;

        // Carregar disciplinas APENAS deste curso (com carga horária)
        const resDisc = await api.get(`/diretor/disciplinas?cursoId=${turmaObj.cursoId}`);
        setDisciplinasDoCurso(resDisc.data || []);

        // Carregar horários já salvos
        const resHorario = await api.get(`/diretor/horarios/${turmaSelecionada}`);
        setHorarios(resHorario.data || []);
        
      } catch (err) {
        console.error("Erro ao carregar grade", err);
      } finally {
        setLoading(false);
      }
    };

    carregarDadosTurma();
  }, [turmaSelecionada, turmas]);

  // 2. Função auxiliar para contar aulas já alocadas
  const getAulasAlocadas = (disciplinaId) => {
    return horarios.filter(h => h.disciplinaId === disciplinaId).length;
  };

  // 3. Função para Encontrar o que exibir na célula
  const getConteudoCelula = (dia, tempo) => {
    const aula = horarios.find(h => h.dia_semana === dia && h.ordem_tempo === tempo);
    if (aula) {
      return (
        <div className="celula-cheia">
          <strong>{aula.disciplina?.nome}</strong>
          <small>{aula.professor?.nome}</small>
        </div>
      );
    }
    return <span className="celula-vazia">+ Adicionar</span>;
  };

  // 4. Salvar Horário com Validação
  const handleSalvarSlot = async () => {
    setMensagem("");
    
    // Validações Básicas
    if (!dadosSlot.disciplinaId || !dadosSlot.professorId) {
      setMensagem("⚠️ Selecione Disciplina e Professor.");
      return;
    }

    // --- VALIDAÇÃO DE CARGA HORÁRIA ---
    const disciplinaAlvo = disciplinasDoCurso.find(d => d.id === dadosSlot.disciplinaId);
    if (disciplinaAlvo) {
      const usadas = getAulasAlocadas(disciplinaAlvo.id);
      
      // Se estamos editando uma célula que já era dessa disciplina, não conta extra
      const aulaExistenteNestaCelula = horarios.find(
         h => h.dia_semana === editandoSlot.dia && h.ordem_tempo === editandoSlot.tempo
      );
      
      let contagemReal = usadas;
      if (aulaExistenteNestaCelula && aulaExistenteNestaCelula.disciplinaId === disciplinaAlvo.id) {
         contagemReal = usadas; // Não mudou
      } else {
         contagemReal = usadas + 1; // Está adicionando uma nova
      }

      if (contagemReal > disciplinaAlvo.carga_horaria) {
        setMensagem(`⚠️ Erro: ${disciplinaAlvo.nome} tem limite de ${disciplinaAlvo.carga_horaria}h (Já tem ${usadas}).`);
        return;
      }
    }

    try {
      const payload = {
        turmaId: turmaSelecionada,
        dia_semana: editandoSlot.dia,
        ordem_tempo: editandoSlot.tempo,
        periodo: "Manhã", // Pegar dinamicamente da turma se possível
        hora_inicio: "07:00:00", // Padrão ou calculado
        disciplinaId: dadosSlot.disciplinaId,
        professorId: dadosSlot.professorId
      };

      const res = await api.post("/diretor/horarios", payload);

      // Atualiza o estado visualmente IMEDIATAMENTE (sem reload)
      const novoHorario = res.data.horario;
      
      // Precisamos "mockar" os nomes para aparecer na hora, já que o ID vem do back
      const discNome = disciplinasDoCurso.find(d => d.id === novoHorario.disciplinaId)?.nome;
      const profNome = professores.find(p => p.id === novoHorario.professorId)?.nome;

      const horarioFormatado = {
        ...novoHorario,
        disciplina: { nome: discNome },
        professor: { nome: profNome }
      };

      // Remove antigo se existir e adiciona novo
      setHorarios(prev => [
        ...prev.filter(h => !(h.dia_semana === editandoSlot.dia && h.ordem_tempo === editandoSlot.tempo)),
        horarioFormatado
      ]);

      setEditandoSlot(null); // Fecha modal
      setDadosSlot({ disciplinaId: "", professorId: "" }); // Limpa form
      
    } catch (err) {
      setMensagem("❌ " + (err.response?.data?.erro || "Erro ao salvar."));
    }
  };

  return (
    <div className="grade-container">
      <h3>📅 Montar Grade de Horários</h3>
      
      <div className="filtros-grade">
        <label>Selecione a Turma para editar:</label>
        <select value={turmaSelecionada} onChange={(e) => setTurmaSelecionada(e.target.value)}>
          <option value="">-- Selecione --</option>
          {turmas.map(t => <option key={t.id} value={t.id}>{t.nome} ({t.turno})</option>)}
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
                {diasSemana.map(dia => <th key={dia}>{dia}</th>)}
              </tr>
            </thead>
            <tbody>
              {tempos.map(tempo => (
                <tr key={tempo}>
                  <td className="tempo-label">{tempo}º Tempo</td>
                  {diasSemana.map(dia => (
                    <td 
                      key={`${dia}-${tempo}`} 
                      className="celula-interativa"
                      onClick={() => setEditandoSlot({ dia, tempo })}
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

      {/* MODAL DE EDIÇÃO SIMPLES */}
      {editandoSlot && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h4>Editar: {editandoSlot.dia} - {editandoSlot.tempo}º Tempo</h4>
            
            <label>Disciplina (Alocadas / Total):</label>
            <select 
              value={dadosSlot.disciplinaId} 
              onChange={(e) => setDadosSlot({...dadosSlot, disciplinaId: e.target.value})}
            >
              <option value="">Selecione...</option>
              {disciplinasDoCurso.map(d => {
                const usadas = getAulasAlocadas(d.id);
                const cheio = usadas >= d.carga_horaria;
                return (
                  <option 
                    key={d.id} 
                    value={d.id} 
                    style={{color: cheio ? 'red' : 'black'}}
                  >
                    {d.nome} ({usadas}/{d.carga_horaria}h) {cheio ? '⚠️' : ''}
                  </option>
                );
              })}
            </select>

            <label>Professor:</label>
            <select
               value={dadosSlot.professorId}
               onChange={(e) => setDadosSlot({...dadosSlot, professorId: e.target.value})}
            >
              <option value="">Selecione...</option>
              {professores.map(p => (
                <option key={p.id} value={p.id}>{p.nome} - {p.especialidade}</option>
              ))}
            </select>

            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setEditandoSlot(null)}>Cancelar</button>
              <button className="btn-save" onClick={handleSalvarSlot}>Salvar Horário</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GradeHorarios;