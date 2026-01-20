import { useState, useEffect, useRef, Fragment } from "react";
import api from "../api/api";
import "../styler/professor.css";

// Importação dos ícones
import {
  FaLock,
  FaKey,
  FaSignOutAlt,
  FaCalendarAlt,
  FaFileDownload,
  FaFileUpload,
  FaCheckCircle,
  FaArrowLeft,
  FaUserCheck,
  FaGraduationCap,
  FaClock,
  FaChalkboardTeacher,
} from "react-icons/fa";

const PainelProfessor = ({ professorId }) => {
  const [precisaTrocarSenha, setPrecisaTrocarSenha] = useState(() => {
    const user = JSON.parse(localStorage.getItem("usuario"));
    return user?.deve_alterar_senha === true;
  });

  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [senhaAtual, setSenhaAtual] = useState("");
  const [erroSenha, setErroSenha] = useState("");
  const [modoTrocaSenha, setModoTrocaSenha] = useState(false);

  const [meuHorario, setMeuHorario] = useState([]);
  const [alunos, setAlunos] = useState([]);
  const [selecao, setSelecao] = useState(null);
  const [abaAtiva, setAbaAtiva] = useState("horario");
  const [loading, setLoading] = useState(false);
  const [tipoNota, setTipoNota] = useState("ACS1");
  const fileInputRef = useRef(null);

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

  // --- LOGICA DE SENHA ---
  const handleTrocarSenhaObrigatoria = async (e) => {
    e.preventDefault();
    if (novaSenha.length < 6) return setErroSenha("Mínimo de 6 caracteres.");
    if (novaSenha !== confirmarSenha)
      return setErroSenha("As senhas não coincidem.");

    setLoading(true);
    try {
      await api.post("/auth/alterar-senha-obrigatoria", { novaSenha });
      const user = JSON.parse(localStorage.getItem("usuario"));
      user.deve_alterar_senha = false;
      localStorage.setItem("usuario", JSON.stringify(user));
      setPrecisaTrocarSenha(false);
      alert("Senha atualizada!");
    } catch (err) {
      setErroSenha(err.response?.data?.erro || "Erro ao atualizar.");
    } finally {
      setLoading(false);
    }
  };

  const handleTrocarSenhaVoluntaria = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await api.post("/auth/alterar-senha", { senhaAtual, novaSenha });
      alert("Senha alterada com sucesso!");
      setModoTrocaSenha(false);
      setSenhaAtual("");
      setNovaSenha("");
      setConfirmarSenha("");
    } catch (err) {
      alert(err.response?.data?.erro || "Erro ao trocar senha.");
    } finally {
      setLoading(false);
    }
  };

  // --- LOGICA DO DIÁRIO ---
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
      setAlunos(res.data.map((a) => ({ ...a, nota: "", status: "P" })));
      setAbaAtiva("faltas");
    } catch (err) {
      alert("Erro ao carregar alunos.");
    } finally {
      setLoading(false);
    }
  };

  const salvarDadosNoSistema = async () => {
    if (!selecao) return;
    setLoading(true);
    try {
      if (abaAtiva === "notas") {
        const payload = alunos
          .filter((a) => a.nota !== "")
          .map((a) => ({
            alunoId: a.id,
            disciplinaId: selecao.disciplinaId,
            valor: parseFloat(a.nota),
            tipo: tipoNota,
          }));
        await api.post("/professor/notas", { notas: payload });
        alert("Notas salvas!");
      } else {
        const payload = alunos.map((a) => ({
          alunoId: a.id,
          disciplinaId: selecao.disciplinaId,
          status: a.status || "P",
          data: new Date().toISOString().split("T")[0],
        }));
        await api.post("/professor/presencas", { presencas: payload });
        alert("Chamada realizada!");
      }
    } catch (err) {
      alert("Erro ao salvar.");
    } finally {
      setLoading(false);
    }
  };

  const baixarModeloExcel = () => {
    window.open(
      `${api.defaults.baseURL}/professor/turma/${selecao.turmaId}/disciplina/${selecao.disciplinaId}/modelo-faltas`,
      "_blank",
    );
  };

  const importarPlanilha = async (e) => {
    const arquivo = e.target.files[0];
    if (!arquivo) return;
    const formData = new FormData();
    formData.append("planilha", arquivo);
    formData.append("disciplinaId", selecao.disciplinaId);
    try {
      setLoading(true);
      await api.post("/professor/importar-faltas", formData);
      alert("Importação concluída!");
      setSelecao(null);
    } catch (err) {
      alert("Erro na importação.");
    } finally {
      setLoading(false);
      e.target.value = null;
    }
  };

  if (precisaTrocarSenha) {
    return (
      <div className="bloqueio-senha-container">
        <div className="login-card">
          <FaLock size={40} color="#2563eb" />
          <h2>Primeiro Acesso</h2>
          <p>Por segurança, altere sua senha temporária.</p>
          <form onSubmit={handleTrocarSenhaObrigatoria}>
            <label>Nova Senha:</label>
            <input
              type="password"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              className="form-control"
              required
            />
            <label>Confirmar Senha:</label>
            <input
              type="password"
              value={confirmarSenha}
              onChange={(e) => setConfirmarSenha(e.target.value)}
              className="form-control"
              required
            />
            {erroSenha && <p className="error-text">{erroSenha}</p>}
            <button type="submit" className="btn-principal" disabled={loading}>
              {loading ? "Processando..." : "Atualizar e Entrar"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="professor-dashboard">
      <header className="dash-header">
        <div className="header-main">
          <h2>
            <FaChalkboardTeacher /> Painel do Professor
          </h2>
          <div className="header-actions">
            <button
              className="btn-secondary"
              onClick={() => setModoTrocaSenha(!modoTrocaSenha)}
            >
              <FaKey /> <span>Senha</span>
            </button>
            {/* <button
              className="btn-logout"
              onClick={() => {
                localStorage.clear();
                window.location.reload();
              }}
            >
              <FaSignOutAlt /> <span>Sair</span>
            </button> */}
          </div>
        </div>

        {modoTrocaSenha && (
          <div className="troca-senha-voluntaria card-animado">
            <h4>
              <FaLock /> Alterar Senha
            </h4>
            <form
              onSubmit={handleTrocarSenhaVoluntaria}
              className="form-inline"
            >
              <input
                type="password"
                placeholder="Senha Atual"
                onChange={(e) => setSenhaAtual(e.target.value)}
                required
              />
              <input
                type="password"
                placeholder="Nova Senha"
                onChange={(e) => setNovaSenha(e.target.value)}
                required
              />
              <div className="form-buttons">
                <button type="submit" className="btn-save" disabled={loading}>
                  Salvar
                </button>
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => setModoTrocaSenha(false)}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}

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
            <button onClick={() => setSelecao(null)} className="btn-voltar">
              <FaArrowLeft /> Voltar ao Horário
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
                  <th className="th-horario">
                    <FaClock /> Horário
                  </th>
                  {[
                    "Segunda-feira",
                    "Terça-feira",
                    "Quarta-feira",
                    "Quinta-feira",
                    "Sexta-feira",
                  ].map((dia) => (
                    <th key={dia}>{dia.split("-")[0]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {estruturaHorario.map((bloco) => (
                  <Fragment key={bloco.turno}>
                    <tr className="linha-turno">
                      <td colSpan="6">{bloco.turno}</td>
                    </tr>
                    {bloco.tempos.map((tempo) => {
                      // Função para obter o horário baseado no turno e tempo
                      const getHorario = (turno, tempo) => {
                        const horarios = {
                          Manhã: {
                            1: "07:00-07:45",
                            2: "07:45-08:30",
                            3: "08:30-09:15",
                            4: "09:15-10:00",
                            5: "10:15-11:00",
                            6: "11:00-11:45",
                          },
                          Tarde: {
                            1: "12:30-13:15",
                            2: "13:15-14:00",
                            3: "14:00-14:45",
                            4: "14:45-15:30",
                            5: "15:45-16:30",
                            6: "16:30-17:15",
                          },
                          Noite: {
                            1: "18:00-18:45",
                            2: "18:45-19:30",
                            3: "19:30-20:15",
                            4: "20:15-21:00",
                          },
                        };
                        return horarios[turno]?.[tempo] || "";
                      };

                      return (
                        <tr key={`${bloco.turno}-${tempo}`}>
                          <td className="tempo-label">
                            <div className="tempo-container">
                              <strong>{tempo}º</strong>
                              <span className="hora-aula">
                                <small>{getHorario(bloco.turno, tempo)}</small>
                              </span>
                            </div>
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
                                className={
                                  aula ? "celula-aula" : "celula-vazia"
                                }
                                onClick={() => aula && abrirDiario(aula)}
                              >
                                {aula ? (
                                  <div className="aula-item">
                                    <strong>{aula.disciplina.nome}</strong>
                                    <span>{aula.turma.nome}</span>
                                    {/* Adiciona o horário da aula na célula também */}
                                    <span className="hora-aula-cell">
                                      {getHorario(bloco.turno, tempo)}
                                    </span>
                                  </div>
                                ) : (
                                  "-"
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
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
              <FaGraduationCap /> Notas
            </button>
          </nav>

          <div className="painel-acoes">
            {abaAtiva === "faltas" ? (
              <div className="excel-tools">
                <button className="btn-excel-down" onClick={baixarModeloExcel}>
                  <FaFileDownload /> Modelo Excel
                </button>
                <button
                  className="btn-excel-up"
                  onClick={() => fileInputRef.current.click()}
                >
                  <FaFileUpload /> Importar Planilha
                </button>
                <input
                  type="file"
                  ref={fileInputRef}
                  hidden
                  onChange={importarPlanilha}
                />
              </div>
            ) : (
              <div className="selector-notas">
                <label>Período: </label>
                <select
                  value={tipoNota}
                  onChange={(e) => setTipoNota(e.target.value)}
                >
                  {["ACS1", "ACS2", "ACS3", "ACP1", "ACP2"].map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="table-responsive">
            <table className="tabela-alunos">
              <thead>
                <tr>
                  <th>Nº</th>
                  <th>Nome do Aluno</th>
                  <th className="text-center">
                    {abaAtiva === "faltas" ? "Presença" : "Nota"}
                  </th>
                </tr>
              </thead>
              <tbody>
                {alunos.map((aluno, idx) => (
                  <tr key={aluno.id}>
                    <td>{aluno.numero_chamada || idx + 1}</td>
                    <td className="nome-aluno">{aluno.nome}</td>
                    <td className="text-center">
                      {abaAtiva === "faltas" ? (
                        <div className="status-selector">
                          <label
                            className={aluno.status === "P" ? "active-p" : ""}
                          >
                            <input
                              type="radio"
                              value="P"
                              checked={aluno.status === "P"}
                              onChange={() => {
                                const novos = [...alunos];
                                novos[idx].status = "P";
                                setAlunos(novos);
                              }}
                            />{" "}
                            P
                          </label>
                          <label
                            className={aluno.status === "F" ? "active-f" : ""}
                          >
                            <input
                              type="radio"
                              value="F"
                              checked={aluno.status === "F"}
                              onChange={() => {
                                const novos = [...alunos];
                                novos[idx].status = "F";
                                setAlunos(novos);
                              }}
                            />{" "}
                            F
                          </label>
                        </div>
                      ) : (
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="10"
                          className="input-nota"
                          value={aluno.nota}
                          onChange={(e) => {
                            const novos = [...alunos];
                            novos[idx].nota = e.target.value;
                            setAlunos(novos);
                          }}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            onClick={salvarDadosNoSistema}
            className="btn-save-all"
            disabled={loading}
          >
            <FaCheckCircle />{" "}
            {loading ? "Salvando..." : "Finalizar e Salvar no Sistema"}
          </button>
        </div>
      )}
    </div>
  );
};

export default PainelProfessor;
