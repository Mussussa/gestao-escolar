import { useState, useEffect, useRef } from "react";
import api from "../api/api";
import "../styler/professor.css";

const PainelProfessor = ({ professorId }) => {
  // --- ESTADOS DE SEGURANÇA (ALTERAÇÃO DE SENHA) ---
  const [precisaTrocarSenha, setPrecisaTrocarSenha] = useState(() => {
    const user = JSON.parse(localStorage.getItem("usuario"));
    return user?.deve_alterar_senha === true;
  });
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erroSenha, setErroSenha] = useState("");

  // --- ESTADOS DE DADOS ---
  const [meuHorario, setMeuHorario] = useState([]);
  const [alunos, setAlunos] = useState([]);
  const [selecao, setSelecao] = useState(null); 
  
  // --- ESTADOS DE UI ---
  const [abaAtiva, setAbaAtiva] = useState("horario");
  const [loading, setLoading] = useState(false);
  const [tipoNota, setTipoNota] = useState("ACS1");
  const fileInputRef = useRef(null);

  // 1. Carregar Horário (Só dispara se não houver bloqueio de senha)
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

  // --- FUNÇÃO PARA ALTERAR SENHA OBRIGATÓRIA ---
  const handleTrocarSenha = async (e) => {
    e.preventDefault();
    if (novaSenha.length < 6) return setErroSenha("A senha deve ter no mínimo 6 caracteres.");
    if (novaSenha !== confirmarSenha) return setErroSenha("As senhas não coincidem.");

    setLoading(true);
    try {
      await api.post("/auth/alterar-senha-obrigatoria", { novaSenha });
      
      // Atualiza o usuário no localStorage para não pedir mais a troca
      const user = JSON.parse(localStorage.getItem("usuario"));
      user.deve_alterar_senha = false;
      localStorage.setItem("usuario", JSON.stringify(user));
      
      setPrecisaTrocarSenha(false);
      alert("Senha atualizada! Seu acesso ao sistema foi liberado.");
    } catch (err) {
      setErroSenha(err.response?.data?.erro || "Erro ao atualizar senha.");
    } finally {
      setLoading(false);
    }
  };

  // 2. Selecionar uma aula e buscar a lista de alunos
  const abrirDiario = async (aula) => {
    setLoading(true);
    try {
      setSelecao({
        turmaId: aula.turmaId,
        disciplinaId: aula.disciplinaId,
        turmaNome: aula.turma.nome,
        discNome: aula.disciplina.nome
      });
      const res = await api.get(`/professor/turma/${aula.turmaId}/alunos`);
      setAlunos(res.data.map(a => ({ ...a, nota: "", status: "P" })));
      setAbaAtiva("faltas"); 
    } catch (err) {
      alert("Erro ao carregar alunos.");
    } finally {
      setLoading(false);
    }
  };

  // 3. Função Única para Salvar (Notas ou Presenças)
  const salvarDadosNoSistema = async () => {
    if (!selecao) return;
    setLoading(true);
    try {
      if (abaAtiva === "notas") {
        const payload = alunos
          .filter(a => a.nota !== "")
          .map(a => ({
            alunoId: a.id,
            disciplinaId: selecao.disciplinaId,
            valor: parseFloat(a.nota),
            tipo: tipoNota
          }));
        if (payload.length === 0) return alert("Preencha ao menos uma nota.");
        await api.post("/professor/notas", { notas: payload });
        alert("Notas salvas com sucesso!");
      } else {
        const payload = alunos.map(a => ({
          alunoId: a.id,
          disciplinaId: selecao.disciplinaId,
          status: a.status || "P",
          data: new Date().toISOString().split('T')[0]
        }));
        await api.post("/professor/presencas", { presencas: payload });
        alert("Chamada realizada com sucesso!");
      }
    } catch (err) {
      alert("Erro ao salvar dados.");
    } finally {
      setLoading(false);
    }
  };

  // 4. Excel: Exportar e Importar
  const baixarModeloExcel = () => {
    const url = `${api.defaults.baseURL}/professor/turma/${selecao.turmaId}/disciplina/${selecao.disciplinaId}/modelo-faltas`;
    window.open(url, "_blank");
  };

  const importarPlanilha = async (e) => {
    const arquivo = e.target.files[0];
    if (!arquivo) return;
    const formData = new FormData();
    formData.append("planilha", arquivo);
    formData.append("disciplinaId", selecao.disciplinaId);
    try {
      setLoading(true);
      const res = await api.post("/professor/importar-faltas", formData);
      alert(res.data.mensagem);
      setSelecao(null);
    } catch (err) {
      alert("Erro ao processar planilha.");
    } finally {
      setLoading(false);
      e.target.value = null;
    }
  };

  // --- RENDERIZAÇÃO DA TELA DE TROCA DE SENHA (BLOQUEIO) ---
  if (precisaTrocarSenha) {
    return (
      <div className="bloqueio-senha-container">
        <div className="login-card" style={{ maxWidth: '400px', margin: '100px auto', textAlign: 'center' }}>
          <h2>🔒 Atualização de Segurança</h2>
          <p>Esta é a primeira vez que você acessa. Para continuar, altere sua senha temporária.</p>
          <form onSubmit={handleTrocarSenha} style={{ textAlign: 'left', marginTop: '20px' }}>
            <div className="input-group">
              <label>Nova Senha:</label>
              <input 
                type="password" 
                className="form-control" 
                value={novaSenha} 
                onChange={e => setNovaSenha(e.target.value)} 
                required 
              />
            </div>
            <div className="input-group" style={{ marginTop: '15px' }}>
              <label>Confirmar Nova Senha:</label>
              <input 
                type="password" 
                className="form-control" 
                value={confirmarSenha} 
                onChange={e => setConfirmarSenha(e.target.value)} 
                required 
              />
            </div>
            {erroSenha && <p style={{ color: 'red', marginTop: '10px', fontSize: '14px' }}>{erroSenha}</p>}
            <button type="submit" className="btn-principal" style={{ width: '100%', marginTop: '20px' }} disabled={loading}>
              {loading ? "Salvando..." : "Atualizar e Entrar no Painel"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // --- RENDERIZAÇÃO DO PAINEL NORMAL ---
  return (
    <div className="professor-dashboard">
      <header className="dash-header">
        <h2>Painel do Professor</h2>
        {selecao && (
          <div className="info-selecao">
            <span><strong>Turma:</strong> {selecao.turmaNome}</span>
            <span><strong>Disciplina:</strong> {selecao.discNome}</span>
            <button onClick={() => setSelecao(null)} className="btn-voltar">Voltar ao Horário</button>
          </div>
        )}
      </header>

      {!selecao && (
        <div className="grid-horarios">
          <h3>Sua Grade Semanal</h3>
          <table className="tabela-horario">
            <thead>
              <tr>
                <th>Tempo</th>
                {["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira"].map(dia => (
                  <th key={dia}>{dia}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3, 4, 5, 6].map(tempo => (
                <tr key={tempo}>
                  <td>{tempo}º Tempo</td>
                  {["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira"].map(dia => {
                    const aula = meuHorario.find(h => h.dia_semana === dia && h.ordem_tempo === tempo);
                    return (
                      <td 
                        key={dia} 
                        className={aula ? "celula-aula" : "celula-vazia"} 
                        onClick={() => aula && abrirDiario(aula)}
                      >
                        {aula ? (
                          <>
                            <p className="aula-nome">{aula.disciplina.nome}</p>
                            <span className="aula-turma">{aula.turma.nome}</span>
                          </>
                        ) : "-"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selecao && (
        <div className="diario-content">
          <nav className="abas-diario">
            <button className={abaAtiva === "faltas" ? "active" : ""} onClick={() => setAbaAtiva("faltas")}>Chamada Diária</button>
            <button className={abaAtiva === "notas" ? "active" : ""} onClick={() => setAbaAtiva("notas")}>Lançar Notas</button>
          </nav>

          <div className="painel-acoes">
            {abaAtiva === "faltas" && (
              <div className="excel-tools">
                <button onClick={baixarModeloExcel} className="btn-excel-down">⬇️ Modelo Excel</button>
                <button onClick={() => fileInputRef.current.click()} className="btn-excel-up">⬆️ Importar</button>
                <input type="file" ref={fileInputRef} hidden onChange={importarPlanilha} />
              </div>
            )}
            {abaAtiva === "notas" && (
              <div className="nota-tools">
                <label>Tipo: </label>
                <select value={tipoNota} onChange={(e) => setTipoNota(e.target.value)}>
                  <option value="ACS1">ACS 1</option>
                  <option value="ACS2">ACS 2</option>
                  <option value="ACS3">ACS 3</option>
                  <option value="ACP1">ACP 1</option>
                  <option value="ACP2">ACP 2</option>
                </select>
              </div>
            )}
          </div>

          <table className="tabela-alunos">
            <thead>
              <tr>
                <th>Nº</th>
                <th>Nome</th>
                <th>{abaAtiva === "faltas" ? "Presença" : "Nota (0-20)"}</th>
              </tr>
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
                        <option value="P">Presente</option>
                        <option value="F">Falta</option>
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
          <button onClick={salvarDadosNoSistema} className="btn-principal" disabled={loading} style={{ marginTop: '20px' }}>
            {loading ? "Salvando..." : "Confirmar e Salvar"}
          </button>
        </div>
      )}
    </div>
  );
};

export default PainelProfessor;