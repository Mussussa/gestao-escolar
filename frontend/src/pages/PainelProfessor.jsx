import { useState, useEffect, useRef } from "react";
import api from "../api/api";
import "../styler/professor.css";

const PainelProfessor = ({ professorId }) => {
  // Estados de Dados
  const [meuHorario, setMeuHorario] = useState([]);
  const [alunos, setAlunos] = useState([]);
  const [selecao, setSelecao] = useState(null); // { turmaId, disciplinaId, turmaNome, discNome }
  
  // Estados de UI
  const [abaAtiva, setAbaAtiva] = useState("horario"); // horario | notas | faltas
  const [loading, setLoading] = useState(false);
  const [tipoNota, setTipoNota] = useState("ACS1");
  const fileInputRef = useRef(null);

  // 1. Carregar Horário do Professor ao montar o componente
  useEffect(() => {
    const carregarHorario = async () => {
      try {
        
        const res = await api.get(`/professor/horarios/${professorId}`);
        setMeuHorario(res.data);
      } catch (err) {
        console.error("Erro ao carregar horários", err);
      }
    };
    if (professorId) carregarHorario();
  }, [professorId]);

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
      // Inicializa os alunos com status 'P' (Presente) e nota vazia
      setAlunos(res.data.map(a => ({ ...a, nota: "", status: "P" })));
      setAbaAtiva("faltas"); 
    } catch (err) {
      alert("Erro ao carregar alunos da turma.");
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
        // Filtra apenas alunos que tiveram nota preenchida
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
        // Payload para Presenças (Chamada)
        const payload = alunos.map(a => ({
          alunoId: a.id,
          disciplinaId: selecao.disciplinaId,
          status: a.status || "P",
          data: new Date().toISOString().split('T')[0] // Data de hoje
        }));

        await api.post("/professor/presencas", { presencas: payload });
        alert("Chamada realizada com sucesso!");
      }
    } catch (err) {
      console.error(err);
      alert("Erro ao salvar dados. Verifique a conexão.");
    } finally {
      setLoading(false);
    }
  };

  // 4. Excel: Exportar Modelo
  const baixarModeloExcel = () => {
    const url = `${api.defaults.baseURL}/professor/turma/${selecao.turmaId}/disciplina/${selecao.disciplinaId}/modelo-faltas`;
    window.open(url, "_blank");
  };

  // 5. Excel: Importar Planilha
  const importarPlanilha = async (e) => {
    const arquivo = e.target.files[0];
    if (!arquivo) return;

    const formData = new FormData();
    formData.append("planilha", arquivo);
    formData.append("disciplinaId", selecao.disciplinaId);

    try {
      setLoading(true);
      const res = await api.post("/professor/importar-faltas", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      alert(res.data.mensagem);
      setSelecao(null); // Volta para o horário após importar
    } catch (err) {
      alert("Erro ao processar planilha Excel.");
    } finally {
      setLoading(false);
      e.target.value = null; // Limpa o input de arquivo
    }
  };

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

      {/* --- VISÃO 1: GRADE DE HORÁRIOS --- */}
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

      {/* --- VISÃO 2: DIÁRIO (NOTAS E FALTAS) --- */}
      {selecao && (
        <div className="diario-content">
          <nav className="abas-diario">
            <button 
              className={abaAtiva === "faltas" ? "active" : ""} 
              onClick={() => setAbaAtiva("faltas")}
            >
              Chamada Diária
            </button>
            <button 
              className={abaAtiva === "notas" ? "active" : ""} 
              onClick={() => setAbaAtiva("notas")}
            >
              Lançar Notas (ACS/ACP)
            </button>
          </nav>

          <div className="painel-acoes">
            {abaAtiva === "faltas" && (
              <div className="excel-tools">
                <button onClick={baixarModeloExcel} className="btn-excel-down">⬇️ Baixar Lista Excel</button>
                <button onClick={() => fileInputRef.current.click()} className="btn-excel-up">⬆️ Importar Faltas</button>
                <input type="file" ref={fileInputRef} hidden onChange={importarPlanilha} />
              </div>
            )}
            {abaAtiva === "notas" && (
              <div className="nota-tools">
                <label>Tipo de Avaliação: </label>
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
                <th>Nome do Aluno</th>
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
                      <select 
                        value={aluno.status}
                        onChange={(e) => {
                          const novos = [...alunos];
                          novos[idx].status = e.target.value;
                          setAlunos(novos);
                        }}
                      >
                        <option value="P">Presente (P)</option>
                        <option value="F">Falta (F)</option>
                      </select>
                    ) : (
                      <input 
                        type="number" 
                        placeholder="0.00"
                        max="20" 
                        min="0"
                        step="0.1"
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
          
          <div className="footer-acoes">
             <button 
               onClick={salvarDadosNoSistema} 
               className="btn-principal" 
               disabled={loading}
             >
               {loading ? "Gravando no Banco..." : "Confirmar e Salvar no Sistema"}
             </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PainelProfessor;