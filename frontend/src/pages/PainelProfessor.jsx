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
  FaHistory,
  FaSearch,
} from "react-icons/fa";

const PainelProfessor = ({ professorId }) => {
  // --- ESTADOS DE AUTENTICAÇÃO ---
  const [precisaTrocarSenha, setPrecisaTrocarSenha] = useState(() => {
    const user = JSON.parse(localStorage.getItem("usuario"));
    return user?.deve_alterar_senha === true;
  });

  // --- ESTADOS DE DADOS ---
  const [meuHorario, setMeuHorario] = useState([]);
  const [alunos, setAlunos] = useState([]);
  const [selecao, setSelecao] = useState(null);
  const [abaAtiva, setAbaAtiva] = useState("horario");
  const [loading, setLoading] = useState(false);

  // --- ESTADOS PARA JUSTIFICATIVA RETROATIVA ---
  const [dataFiltro, setDataFiltro] = useState("");
  const [faltasEncontradas, setFaltasEncontradas] = useState([]);
  const [motivos, setMotivos] = useState({}); // Para armazenar o texto de cada input por aluno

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

  // --- LÓGICA DE BUSCA RETROATIVA ---
  const buscarFaltasRetroativas = async () => {
    if (!dataFiltro) return alert("Selecione uma data para buscar.");
    setLoading(true);
    try {
      // ATENÇÃO: A rota deve ser exatamente como está no seu router.get
      const res = await api.get("/professor/presencas/faltas-por-data", {
        params: {
          data: dataFiltro,
          disciplinaId: selecao.disciplinaId,
          // Não envie turmaId aqui!
        },
      });
      setFaltasEncontradas(res.data);
    } catch (err) {
      console.error(err);
      alert("Erro ao buscar faltas. Verifique o console.");
    } finally {
      setLoading(false);
    }
  };

  // --- LÓGICA DE SALVAR JUSTIFICATIVA (CONECTA COM SEU EXPORTS.JUSTIFICARFALTA) ---
  const handleJustificar = async (falta) => {
    const texto = motivos[falta.id]; // texto do input
    if (!texto) return alert("Digite o motivo.");

    try {
      setLoading(true);
      await api.put(`/professor/presencas/justificar`, {
        alunoId: falta.alunoId,
        disciplinaId: selecao.disciplinaId,
        data: dataFiltro,
        justificativa: texto,
      });

      alert("Justificado!");
      setFaltasEncontradas(faltasEncontradas.filter((f) => f.id !== falta.id));
    } catch (err) {
      alert("Erro ao salvar.");
    } finally {
      setLoading(false);
    }
  };

  const abrirDiario = async (aula) => {
    setLoading(true);
    try {
      setSelecao({
        turmaId: aula.turmaId,
        disciplinaId: aula.disciplinaId,
        turmaNome: aula.turma.nome,
        discNome: aula.disciplina.nome,
      });
      const res = await api.get(`/professor/turma/${aula.turmaId}/alunos`);
      setAlunos(
        res.data.map((a) => ({ ...a, status: "P", justificativa: "" })),
      );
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
    setFaltasEncontradas([]);
    setDataFiltro("");
  };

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

  const getHorarioString = (turno, tempo) => {
    const h = {
      Manhã: [
        "07:00-07:45",
        "07:45-08:30",
        "08:30-09:15",
        "09:15-10:00",
        "10:15-11:00",
        "11:00-11:45",
      ],
      Tarde: [
        "12:30-13:15",
        "13:15-14:00",
        "14:00-14:45",
        "14:45-15:30",
        "15:45-16:30",
        "16:30-17:15",
      ],
      Noite: ["18:00-18:45", "18:45-19:30", "19:30-20:15", "20:15-21:00"],
    };
    return h[turno]?.[tempo - 1] || "";
  };

  if (precisaTrocarSenha) {
    return null;
  }

  return (
    <div className="professor-dashboard">
      <header className="dash-header">
        <div className="header-main">
          <h2>
            <FaChalkboardTeacher /> Painel do Professor
          </h2>
        </div>

        {selecao && (
          <div className="info-selecao card-animado">
            <div className="selecao-detalhes">
              <span>
                <strong>Turma:</strong> {selecao.turmaNome}
              </span>
              <span>
                <strong>Disciplina:</strong> {selecao.discNome}
              </span>
            </div>
            <button onClick={voltarAoHorario} className="btn-voltar">
              <FaArrowLeft /> Voltar
            </button>
          </div>
        )}
      </header>

      {!selecao ? (
        <div className="grid-horarios card-base">
          <div className="table-responsive">
            <table className="tabela-horario">
              <thead>
                <tr>
                  <th>
                    <FaClock /> Horário
                  </th>
                  {[
                    "Segunda-feira",
                    "Terça-feira",
                    "Quarta-feira",
                    "Quinta-feira",
                    "Sexta-feira",
                  ].map((dia) => (
                    <th key={dia}>{dia}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {estruturaHorario.map((bloco) => (
                  <Fragment key={bloco.turno}>
                    <tr className="linha-turno">
                      <td colSpan="6">{bloco.turno}</td>
                    </tr>
                    {bloco.tempos.map((tempo) => (
                      <tr key={`${bloco.turno}-${tempo}`}>
                        <td className="tempo-label">
                          <strong>{tempo}º</strong>
                          <small>{getHorarioString(bloco.turno, tempo)}</small>
                        </td>
                        {[
                          "Segunda-feira",
                          "Terça-feira",
                          "Quarta-feira",
                          "Quinta-feira",
                          "Sexta-feira",
                        ].map((dia) => {
                          const aula = meuHorario.find(
                            (h) =>
                              h.dia_semana === dia &&
                              h.ordem_tempo === tempo &&
                              h.turma?.turno === bloco.turno,
                          );
                          return (
                            <td
                              key={dia}
                              className={aula ? "celula-aula" : "celula-vazia"}
                              onClick={() => aula && abrirDiario(aula)}
                            >
                              {aula ? (
                                <div className="aula-item">
                                  <strong>{aula.disciplina.nome}</strong>
                                  <span>{aula.turma.nome}</span>
                                </div>
                              ) : (
                                "-"
                              )}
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
            <button
              className={abaAtiva === "faltas" ? "active" : ""}
              onClick={() => setAbaAtiva("faltas")}
            >
              <FaUserCheck /> Chamada
            </button>
            <button
              className={abaAtiva === "notas" ? "active" : ""}
              onClick={() => setAbaAtiva("notas")}
            >
              <FaGraduationCap /> Pauta de Notas
            </button>
            <button
              className={abaAtiva === "retroativo" ? "active" : ""}
              onClick={() => setAbaAtiva("retroativo")}
            >
              <FaHistory /> Justificar Antigas
            </button>
          </nav>

          {abaAtiva === "faltas" && (
            <div className="chamada-section">
              <div className="table-responsive">
                <table className="tabela-alunos">
                  <thead>
                    <tr>
                      <th>Nº</th>
                      <th>Nome</th>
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
                            <button
                              className={
                                aluno.status === "P" ? "btn-p active" : "btn-p"
                              }
                              onClick={() => {
                                const n = [...alunos];
                                n[idx].status = "P";
                                setAlunos(n);
                              }}
                            >
                              P
                            </button>
                            <button
                              className={
                                aluno.status === "F" ? "btn-f active" : "btn-f"
                              }
                              onClick={() => {
                                const n = [...alunos];
                                n[idx].status = "F";
                                setAlunos(n);
                              }}
                            >
                              F
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                onClick={salvarChamada}
                className="btn-save-all"
                disabled={loading}
              >
                <FaCheckCircle /> {loading ? "Salvando..." : "Salvar Chamada"}
              </button>
            </div>
          )}

          {abaAtiva === "notas" && (
            <div className="notas-section">
              <PainelNotas
                turmaId={selecao.turmaId}
                disciplinaId={selecao.disciplinaId}
              />
            </div>
          )}

          {abaAtiva === "retroativo" && (
            <div className="retroativo-section">
              <div
                className="busca-retroativa"
                style={{
                  marginBottom: "20px",
                  display: "flex",
                  gap: "10px",
                  alignItems: "flex-end",
                }}
              >
                <div className="input-group" style={{ textAlign: "left" }}>
                  <label>Data da Falta:</label>
                  <input
                    type="date"
                    value={dataFiltro}
                    onChange={(e) => setDataFiltro(e.target.value)}
                    style={{
                      padding: "8px",
                      borderRadius: "5px",
                      border: "1px solid #ccc",
                    }}
                  />
                </div>
                <button
                  className="btn-save-all"
                  onClick={buscarFaltasRetroativas}
                  disabled={loading}
                  style={{ marginTop: 0 }}
                >
                  <FaSearch /> {loading ? "Buscando..." : "Ver Faltas"}
                </button>
              </div>

              <div className="table-responsive">
                <table className="tabela-alunos">
                  <thead>
                    <tr>
                      <th>Nome do Aluno</th>
                      <th>Status Atual</th>
                      <th>Justificativa (Motivo)</th>
                      <th>Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {faltasEncontradas.length > 0 ? (
                      faltasEncontradas.map((falta) => (
                        <tr key={falta.id}>
                          <td>{falta.aluno?.nome}</td>
                          <td>
                            <span style={{ color: "red", fontWeight: "bold" }}>
                              FALTA
                            </span>
                          </td>
                          <td>
                            <input
                              type="text"
                              placeholder="Ex: Atestado Médico"
                              value={motivos[falta.id] || ""}
                              onChange={(e) =>
                                setMotivos({
                                  ...motivos,
                                  [falta.id]: e.target.value,
                                })
                              }
                              style={{ width: "100%", padding: "5px" }}
                            />
                          </td>
                          <td>
                           
                            <button
                              onClick={() => handleJustificar(falta)} 
                              className="btn-p active"
                              style={{ padding: "5px 15px" }}
                            >
                              Gravar
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4">
                          Nenhuma falta pendente encontrada para esta data.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PainelProfessor;
