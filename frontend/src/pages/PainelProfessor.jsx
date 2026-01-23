import { useState, useEffect, useRef, Fragment } from "react";
import api from "../api/api";
import "../styler/professor.css";

// Importação do novo componente
import PainelNotas from "../components/PainelNotas";

// Importação dos ícones
import {
  FaLock,
  FaKey,
  FaFileDownload,
  FaFileUpload,
  FaCheckCircle,
  FaArrowLeft,
  FaUserCheck,
  FaGraduationCap,
  FaClock,
  FaChalkboardTeacher,
  FaHistory
} from "react-icons/fa";

const PainelProfessor = ({ professorId }) => {
  // --- ESTADOS DE AUTENTICAÇÃO ---
  const [precisaTrocarSenha, setPrecisaTrocarSenha] = useState(() => {
    const user = JSON.parse(localStorage.getItem("usuario"));
    return user?.deve_alterar_senha === true;
  });
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erroSenha, setErroSenha] = useState("");
  
  // --- ESTADOS DE DADOS ---
  const [meuHorario, setMeuHorario] = useState([]);
  const [alunos, setAlunos] = useState([]); // Usado para Chamada
  const [selecao, setSelecao] = useState(null); // {turmaId, disciplinaId, turmaNome, discNome}
  const [abaAtiva, setAbaAtiva] = useState("horario"); 
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);

  // --- ESTADOS PARA JUSTIFICATIVA RETROATIVA ---
  const [dataFiltro, setDataFiltro] = useState("");
  const [faltasEncontradas, setFaltasEncontradas] = useState([]);
  const [motivoJustificativa, setMotivoJustificativa] = useState("");
  const [alunoSelecionado, setAlunoSelecionado] = useState(null);

  const estruturaHorario = [
    { turno: "Manhã", tempos: [1, 2, 3, 4, 5, 6] },
    { turno: "Tarde", tempos: [1, 2, 3, 4, 5, 6] },
    { turno: "Noite", tempos: [1, 2, 3, 4] },
  ];

  useEffect(() => {
    const carregarHorario = async () => {
      try {
        const res = await api.get(`/professor/horarios/${professorId}`);
        setMeuHorario(res.data);
      } catch (err) {
        console.error("Erro ao carregar horários", err);
      }
    };
    if (professorId && !precisaTrocarSenha) carregarHorario();
  }, [professorId, precisaTrocarSenha]);

  // --- NAVEGAÇÃO E DIÁRIO ---
  const abrirDiario = async (aula) => {
    setLoading(true);
    try {
      setSelecao({
        turmaId: aula.turmaId,
        disciplinaId: aula.disciplinaId,
        turmaNome: aula.turma.nome,
        discNome: aula.disciplina.nome,
      });
      // Carrega alunos apenas para a aba de Chamada
      const res = await api.get(`/professor/turma/${aula.turmaId}/alunos`);
      setAlunos(res.data.map((a) => ({ ...a, status: "P", justificativa: "" })));
      setAbaAtiva("faltas");
    } catch (err) {
      alert("Erro ao carregar dados da turma.");
    } finally {
      setLoading(false);
    }
  };

  const voltarAoHorario = () => {
    setSelecao(null);
    setAbaAtiva("horario");
  };

  // --- SALVAR CHAMADA ---
  const salvarChamada = async () => {
    setLoading(true);
    try {
      const payload = alunos.map((a) => ({
        alunoId: a.id,
        disciplinaId: selecao.disciplinaId,
        status: a.status || "P",
        justificativa: a.status === "FJ" ? a.justificativa : null,
        data: new Date().toISOString().split("T")[0],
      }));
      await api.post("/professor/presencas", { presencas: payload });
      alert("Chamada salva com sucesso!");
    } catch (err) {
      alert("Erro ao salvar chamada.");
    } finally {
      setLoading(false);
    }
  };

  // Helper para horários
  const getHorarioString = (turno, tempo) => {
    const h = {
      Manhã: ["07:00-07:45", "07:45-08:30", "08:30-09:15", "09:15-10:00", "10:15-11:00", "11:00-11:45"],
      Tarde: ["12:30-13:15", "13:15-14:00", "14:00-14:45", "14:45-15:30", "15:45-16:30", "16:30-17:15"],
      Noite: ["18:00-18:45", "18:45-19:30", "19:30-20:15", "20:15-21:00"]
    };
    return h[turno]?.[tempo - 1] || "";
  };

  if (precisaTrocarSenha) { /* Render de troca de senha omitido mas deve ser mantido */ return null; }

  return (
    <div className="professor-dashboard">
      <header className="dash-header">
        <div className="header-main">
          <h2><FaChalkboardTeacher /> Painel do Professor</h2>
        </div>

        {selecao && (
          <div className="info-selecao card-animado">
            <div className="selecao-detalhes">
              <span><strong>Turma:</strong> {selecao.turmaNome}</span>
              <span><strong>Disciplina:</strong> {selecao.discNome}</span>
            </div>
            <button onClick={voltarAoHorario} className="btn-voltar"><FaArrowLeft /> Voltar</button>
          </div>
        )}
      </header>

      {!selecao ? (
        <div className="grid-horarios card-base">
          {/* Tabela de Horário Original */}
          <div className="table-responsive">
            <table className="tabela-horario">
              <thead>
                <tr>
                  <th><FaClock /> Horário</th>
                  {["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira"].map(dia => <th key={dia}>{dia}</th>)}
                </tr>
              </thead>
              <tbody>
                {estruturaHorario.map((bloco) => (
                  <Fragment key={bloco.turno}>
                    <tr className="linha-turno"><td colSpan="6">{bloco.turno}</td></tr>
                    {bloco.tempos.map((tempo) => (
                      <tr key={`${bloco.turno}-${tempo}`}>
                        <td className="tempo-label"><strong>{tempo}º</strong><small>{getHorarioString(bloco.turno, tempo)}</small></td>
                        {["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira"].map((dia) => {
                          const aula = meuHorario.find(h => h.dia_semana === dia && h.ordem_tempo === tempo && h.turma?.turno === bloco.turno);
                          return (
                            <td key={dia} className={aula ? "celula-aula" : "celula-vazia"} onClick={() => aula && abrirDiario(aula)}>
                              {aula ? <div className="aula-item"><strong>{aula.disciplina.nome}</strong><span>{aula.turma.nome}</span></div> : "-"}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="diario-content card-base">
          <nav className="abas-diario">
            <button className={abaAtiva === "faltas" ? "active" : ""} onClick={() => setAbaAtiva("faltas")}><FaUserCheck /> Chamada</button>
            <button className={abaAtiva === "notas" ? "active" : ""} onClick={() => setAbaAtiva("notas")}><FaGraduationCap /> Pauta de Notas</button>
            <button className={abaAtiva === "retroativo" ? "active" : ""} onClick={() => setAbaAtiva("retroativo")}><FaHistory /> Justificar Antigas</button>
          </nav>

          {abaAtiva === "faltas" && (
            <div className="chamada-section">
               {/* Render da Tabela de Chamada Original */}
               <div className="table-responsive">
                 <table className="tabela-alunos">
                    <thead>
                      <tr><th>Nº</th><th>Nome</th><th>Presença</th></tr>
                    </thead>
                    <tbody>
                      {alunos.map((aluno, idx) => (
                        <tr key={aluno.id}>
                          <td>{idx + 1}</td>
                          <td>{aluno.nome}</td>
                          <td>
                            <div className="status-selector">
                              <button className={aluno.status === "P" ? "btn-p active" : "btn-p"} onClick={() => { const n = [...alunos]; n[idx].status = "P"; setAlunos(n); }}>P</button>
                              <button className={aluno.status === "F" ? "btn-f active" : "btn-f"} onClick={() => { const n = [...alunos]; n[idx].status = "F"; setAlunos(n); }}>F</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                 </table>
               </div>
               <button onClick={salvarChamada} className="btn-save-all" disabled={loading}>
                 <FaCheckCircle /> {loading ? "Salvando..." : "Salvar Chamada"}
               </button>
            </div>
          )}

          {abaAtiva === "notas" && (
            <div className="notas-section">
              {/* Integração do Novo Componente de Notas */}
              <PainelNotas 
                turmaId={selecao.turmaId} 
                disciplinaId={selecao.disciplinaId} 
              />
            </div>
          )}

          {abaAtiva === "retroativo" && (
            <div className="retroativo-section">
                {/* Código de Justificativa Retroativa Original */}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PainelProfessor;