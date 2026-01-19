import { useState, useEffect, useRef, Fragment } from "react";
import api from "../api/api";
import "../styler/professor.css";

const PainelProfessor = ({ professorId }) => {
  // --- 1. ESTADOS DE SEGURANÇA (VERIFICAÇÃO INICIAL) ---
  const [precisaTrocarSenha, setPrecisaTrocarSenha] = useState(() => {
    const user = JSON.parse(localStorage.getItem("usuario"));
    return user?.deve_alterar_senha === true;
  });
  
  // Estados para formulários de senha (Obrigatória e Voluntária)
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [senhaAtual, setSenhaAtual] = useState(""); // Para troca voluntária
  const [erroSenha, setErroSenha] = useState("");
  const [modoTrocaSenha, setModoTrocaSenha] = useState(false); // Para abrir o form a qualquer momento

  // --- 2. ESTADOS DE DADOS E UI ---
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

  // --- 3. EFEITOS ---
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

  // --- 4. FUNÇÕES DE SENHA ---

  // Troca Obrigatória (Primeiro Acesso)
  const handleTrocarSenhaObrigatoria = async (e) => {
    e.preventDefault();
    if (novaSenha.length < 6) return setErroSenha("Mínimo de 6 caracteres.");
    if (novaSenha !== confirmarSenha) return setErroSenha("As senhas não coincidem.");

    setLoading(true);
    try {
      await api.post("/auth/alterar-senha-obrigatoria", { novaSenha });
      const user = JSON.parse(localStorage.getItem("usuario"));
      user.deve_alterar_senha = false;
      localStorage.setItem("usuario", JSON.stringify(user));
      setPrecisaTrocarSenha(false);
      alert("Senha atualizada com sucesso!");
    } catch (err) {
      setErroSenha(err.response?.data?.erro || "Erro ao atualizar.");
    } finally {
      setLoading(false);
    }
  };

  // Troca Voluntária (A qualquer momento)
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

  // --- 5. FUNÇÕES DO DIÁRIO ---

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
        const payload = alunos.filter(a => a.nota !== "").map(a => ({
          alunoId: a.id,
          disciplinaId: selecao.disciplinaId,
          valor: parseFloat(a.nota),
          tipo: tipoNota
        }));
        await api.post("/professor/notas", { notas: payload });
        alert("Notas salvas!");
      } else {
        const payload = alunos.map(a => ({
          alunoId: a.id,
          disciplinaId: selecao.disciplinaId,
          status: a.status || "P",
          data: new Date().toISOString().split("T")[0]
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

  // Funções Excel
  const baixarModeloExcel = () => {
    window.open(`${api.defaults.baseURL}/professor/turma/${selecao.turmaId}/disciplina/${selecao.disciplinaId}/modelo-faltas`, "_blank");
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
    } catch (err) { alert("Erro na importação."); }
    finally { setLoading(false); e.target.value = null; }
  };

  // --- 6. RENDERIZAÇÃO ---

  // TELA: BLOQUEIO OBRIGATÓRIO
  if (precisaTrocarSenha) {
    return (
      <div className="bloqueio-senha-container">
        <div className="login-card" style={{ maxWidth: "400px", margin: "100px auto", textAlign: "center" }}>
          <h2>🔒 Primeiro Acesso</h2>
          <p>Por segurança, altere sua senha temporária para continuar.</p>
          <form onSubmit={handleTrocarSenhaObrigatoria} style={{ textAlign: "left", marginTop: "20px" }}>
            <label>Nova Senha:</label>
            <input type="password" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} className="form-control" required />
            <label style={{ marginTop: "10px", display: "block" }}>Confirmar Senha:</label>
            <input type="password" value={confirmarSenha} onChange={(e) => setConfirmarSenha(e.target.value)} className="form-control" required />
            {erroSenha && <p style={{ color: "red", fontSize: "12px" }}>{erroSenha}</p>}
            <button type="submit" className="btn-principal" style={{ width: "100%", marginTop: "20px" }} disabled={loading}>
              {loading ? "Salvando..." : "Atualizar e Entrar"}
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
          <h2>Painel do Professor</h2>
          <div className="header-actions">
            <button className="btn-secondary" onClick={() => setModoTrocaSenha(!modoTrocaSenha)}>🔑 Trocar Senha</button>
            <button className="btn-logout" onClick={() => { localStorage.clear(); window.location.reload(); }}>Sair</button>
          </div>
        </div>

        {modoTrocaSenha && (
          <div className="troca-senha-voluntaria">
            <h4>Alterar Senha</h4>
            <form onSubmit={handleTrocarSenhaVoluntaria}>
              <input type="password" placeholder="Senha Atual" onChange={(e) => setSenhaAtual(e.target.value)} required />
              <input type="password" placeholder="Nova Senha" onChange={(e) => setNovaSenha(e.target.value)} required />
              <button type="submit" disabled={loading}>Salvar Nova Senha</button>
              <button type="button" onClick={() => setModoTrocaSenha(false)}>Cancelar</button>
            </form>
          </div>
        )}

        {selecao && (
          <div className="info-selecao">
            <span><strong>Turma:</strong> {selecao.turmaNome} | <strong>Disciplina:</strong> {selecao.discNome}</span>
            <button onClick={() => setSelecao(null)} className="btn-voltar">Voltar ao Horário</button>
          </div>
        )}
      </header>

      {!selecao ? (
        <div className="grid-horarios">
          <table className="tabela-horario">
            <thead>
              <tr>
                <th>Tempo</th>
                {["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira"].map(dia => <th key={dia}>{dia}</th>)}
              </tr>
            </thead>
            <tbody>
              {estruturaHorario.map((bloco) => (
                <Fragment key={bloco.turno}>
                  <tr className="linha-separadora-turno">
                    <td colSpan="6" style={{ background: "#f1f5f9", fontWeight: "bold", textAlign: "center" }}>
                      PERÍODO: {bloco.turno.toUpperCase()}
                    </td>
                  </tr>
                  {bloco.tempos.map((tempo) => (
                    <tr key={`${bloco.turno}-${tempo}`}>
                      <td className="tempo-label"><strong>{tempo}º</strong> {bloco.turno[0]}</td>
                      {["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira"].map((dia) => {
                        const aula = meuHorario.find(h => h.dia_semana === dia && h.ordem_tempo === tempo && h.turma?.turno === bloco.turno);
                        return (
                          <td key={dia} className={aula ? "celula-aula" : "celula-vazia"} onClick={() => aula && abrirDiario(aula)}>
                            {aula ? <><p>{aula.disciplina.nome}</p><span>{aula.turma.nome}</span></> : "-"}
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
      ) : (
        <div className="diario-content">
          <nav className="abas-diario">
            <button className={abaAtiva === "faltas" ? "active" : ""} onClick={() => setAbaAtiva("faltas")}>Chamada</button>
            <button className={abaAtiva === "notas" ? "active" : ""} onClick={() => setAbaAtiva("notas")}>Notas</button>
          </nav>

          <div className="painel-acoes">
            {abaAtiva === "faltas" ? (
              <div className="excel-tools">
                <button onClick={baixarModeloExcel}>⬇️ Modelo</button>
                <button onClick={() => fileInputRef.current.click()}>⬆️ Importar</button>
                <input type="file" ref={fileInputRef} hidden onChange={importarPlanilha} />
              </div>
            ) : (
              <select value={tipoNota} onChange={(e) => setTipoNota(e.target.value)}>
                {["ACS1", "ACS2", "ACS3", "ACP1", "ACP2"].map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            )}
          </div>

          <table className="tabela-alunos">
            <thead>
              <tr><th>Nº</th><th>Nome</th><th>{abaAtiva === "faltas" ? "Presença" : "Nota"}</th></tr>
            </thead>
            <tbody>
              {alunos.map((aluno, idx) => (
                <tr key={aluno.id}>
                  <td>{aluno.numero_chamada || idx + 1}</td>
                  <td>{aluno.nome}</td>
                  <td>
                    {abaAtiva === "faltas" ? (
                      <select value={aluno.status} onChange={(e) => {
                        const novos = [...alunos];
                        novos[idx].status = e.target.value;
                        setAlunos(novos);
                      }}>
                        <option value="P">P</option><option value="F">F</option>
                      </select>
                    ) : (
                      <input type="number" step="0.1" value={aluno.nota} onChange={(e) => {
                        const novos = [...alunos];
                        novos[idx].nota = e.target.value;
                        setAlunos(novos);
                      }} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button onClick={salvarDadosNoSistema} className="btn-principal" disabled={loading}>
            {loading ? "Salvando..." : "Confirmar e Salvar Dados"}
          </button>
        </div>
      )}
    </div>
  );
};

export default PainelProfessor;