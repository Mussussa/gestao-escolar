import { useState, useEffect, Fragment } from "react";
import api from "../api/api";
import "../styler/professor.css";

// Componentes e Ícones
import PainelNotas from "../components/PainelNotas";
import {
  FaArrowLeft,
  FaUserCheck,
  FaGraduationCap,
  FaClock,
  FaChalkboardTeacher,
  FaHistory,
  FaSearch,
  FaCheckCircle,
} from "react-icons/fa";

const PainelProfessor = ({ professorId }) => {
  // --- ESTADOS DE SESSÃO E UI ---
  const [precisaTrocarSenha] = useState(() => {
    const user = JSON.parse(localStorage.getItem("usuario"));
    return user?.deve_alterar_senha === true;
  });

  const [meuHorario, setMeuHorario] = useState([]);
  const [alunos, setAlunos] = useState([]);
  const [selecao, setSelecao] = useState(null);
  const [abaAtiva, setAbaAtiva] = useState("horario");
  const [loading, setLoading] = useState(false);

  // --- ESTADOS DE CHAMADA E JUSTIFICATIVAS ---
  const [dataFiltro, setDataFiltro] = useState("");
  const [faltasEncontradas, setFaltasEncontradas] = useState([]);
  const [motivos, setMotivos] = useState({});

  // --- CONFIGURAÇÃO DA GRADE (Missão: 2 Blocos por Turno) ---
  const [estruturaVisual] = useState([
    { turno: "Manhã", tempos: [1, 2] },
    { turno: "Tarde", tempos: [1, 2] },
    { turno: "Noite", tempos: [1, 2] },
  ]);

  const [diasVisiveis, setDiasVisiveis] = useState([
    "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira"
  ]);

  useEffect(() => {
    const carregarHorario = async () => {
      try {
        const res = await api.get(`/professor/horarios/${professorId}`);
        const dados = res.data;
        setMeuHorario(dados);

        // DETEÇÃO INTELIGENTE DE COLUNAS: Adiciona Sábado/Domingo apenas se houver dados
        const temSabado = dados.some(a => h.dia_semana === "Sábado");
        const temDomingo = dados.some(a => h.dia_semana === "Domingo");

        let dias = ["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira"];
        if (temSabado) dias.push("Sábado");
        if (temDomingo) dias.push("Domingo");
        setDiasVisiveis(dias);
      } catch (err) {
        console.error("Erro ao carregar horários", err);
      }
    };
    if (professorId && !precisaTrocarSenha) carregarHorario();
  }, [professorId, precisaTrocarSenha]);

  // Horários baseados no PDF Institucional (CV3)
  const getHorarioString = (turno, tempo) => {
    const t = turno.toLowerCase();
    if (t.includes("manhã")) return tempo === 1 ? "07:55-10:40" : "10:45-13:30";
    if (t.includes("tarde")) return tempo === 1 ? "13:35-16:20" : "16:25-19:10";
    if (t.includes("noite")) return tempo === 1 ? "18:30-20:30" : "20:40-22:40";
    return "";
  };

  // --- ACÇÕES DO DIÁRIO ---
  const abrirDiario = async (aula) => {
    setLoading(true);
    try {
      setSelecao({
        turmaId: aula.turmaId,
        disciplinaId: aula.disciplinaId,
        turmaNome: aula.turma.nome,
        discNome: aula.disciplina.nome,
        horarioId: aula.id,
      });
      const res = await api.get(`/professor/turma/${aula.turmaId}/alunos`);
      setAlunos(res.data.map((a) => ({ ...a, status: "P", justificativa: "" })));
      setAbaAtiva("faltas");
    } catch (err) {
      alert("Erro ao carregar dados da turma.");
    } finally {
      setLoading(false);
    }
  };

  const salvarChamada = async () => {
    const usuarioLogado = JSON.parse(localStorage.getItem("usuario"));
    setLoading(true);
    try {
      const payload = alunos.map((a) => ({
        alunoId: a.id,
        disciplinaId: selecao.disciplinaId,
        horarioId: selecao.horarioId,
        usuarioId: usuarioLogado.id,
        status: a.status || "P",
        data: new Date().toISOString().split("T")[0],
      }));
      await api.post("/professor/presencas", { presencas: payload });
      alert("Chamada registada com sucesso!");
    } catch (err) {
      alert("Erro ao salvar: " + (err.response?.data?.erro || "Erro técnico"));
    } finally {
      setLoading(false);
    }
  };

  const voltarAoHorario = () => {
    setSelecao(null);
    setAbaAtiva("horario");
  };

  if (precisaTrocarSenha) return null;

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
            <button onClick={voltarAoHorario} className="btn-voltar"><FaArrowLeft /> Voltar ao Horário</button>
          </div>
        )}
      </header>

      {!selecao ? (
        <div className="grid-horarios card-base">
          <div className="table-responsive">
            <table className="tabela-horario">
              <thead>
                <tr>
                  <th><FaClock /> Bloco</th>
                  {diasVisiveis.map((dia) => (
                    <th key={dia}>{dia.replace("-feira", "")}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {estruturaVisual.map((bloco) => (
                  <Fragment key={bloco.turno}>
                    <tr className="linha-turno">
                      <td colSpan={diasVisiveis.length + 1} className="turno-divisor">
                        Aulas do Turno da {bloco.turno}
                      </td>
                    </tr>
                    {bloco.tempos.map((tempo) => (
                      <tr key={`${bloco.turno}-${tempo}`}>
                        <td className="tempo-label">
                          <strong>{tempo}º Bloco</strong>
                          <br />
                          <small>{getHorarioString(bloco.turno, tempo)}</small>
                        </td>
                        {diasVisiveis.map((dia) => {
                          // FILTRO DIRETO: Mapeia a aula para o turno e dia corretos
                          const aula = meuHorario.find((h) => 
                            h.dia_semana === dia && 
                            Number(h.ordem_tempo) === Number(tempo) &&
                            h.periodo === bloco.turno
                          );

                          return (
                            <td
                              key={dia}
                              className={aula ? "celula-aula active" : "celula-vazia"}
                              onClick={() => aula && abrirDiario(aula)}
                            >
                              {aula ? (
                                <div className="aula-item">
                                  <span className="disciplina-tag">{aula.disciplina.nome}</span>
                                  <span className="turma-tag">{aula.turma.nome}</span>
                                </div>
                              ) : "-"}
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
            <button className={abaAtiva === "faltas" ? "active" : ""} onClick={() => setAbaAtiva("faltas")}>
              <FaUserCheck /> Chamada
            </button>
            <button className={abaAtiva === "notas" ? "active" : ""} onClick={() => setAbaAtiva("notas")}>
              <FaGraduationCap /> Notas
            </button>
          </nav>

          {abaAtiva === "faltas" && (
            <div className="chamada-section">
              <table className="tabela-alunos">
                <thead>
                  <tr>
                    <th>Nº</th>
                    <th>Nome do Estudante</th>
                    <th>Presença</th>
                  </tr>
                </thead>
                <tbody>
                  {alunos.map((aluno, idx) => (
                    <tr key={aluno.id}>
                      <td>{idx + 1}</td>
                      <td>{aluno.nome}</td>
                      <td>
                        <div className="status-selector">
                          <button className={aluno.status === "P" ? "btn-p active" : "btn-p"} onClick={() => {
                            const n = [...alunos]; n[idx].status = "P"; setAlunos(n);
                          }}>P</button>
                          <button className={aluno.status === "F" ? "btn-f active" : "btn-f"} onClick={() => {
                            const n = [...alunos]; n[idx].status = "F"; setAlunos(n);
                          }}>F</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button onClick={salvarChamada} className="btn-save-all" disabled={loading}>
                <FaCheckCircle /> {loading ? "A processar..." : "Gravar Chamada de Hoje"}
              </button>
            </div>
          )}

          {abaAtiva === "notas" && (
            <PainelNotas turmaId={selecao.turmaId} disciplinaId={selecao.disciplinaId} />
          )}
        </div>
      )}
    </div>
  );
};

export default PainelProfessor;