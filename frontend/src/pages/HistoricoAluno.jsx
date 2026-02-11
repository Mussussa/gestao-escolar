import React, { useState, useEffect } from "react";
import api from "../api/api";
import "../styler/historico.css";

const HistoricoAluno = () => {
  const [busca, setBusca] = useState("");
  const [alunos, setAlunos] = useState([]);
  const [alunoSelecionado, setAlunoSelecionado] = useState(null);
  const [loading, setLoading] = useState(false);

  // --- NOVOS ESTADOS PARA REGULARIZAÇÃO ---
  const [showModal, setShowModal] = useState(false);
  const [saldoDevedor, setSaldoDevedor] = useState(0);
  const [notasManuais, setNotasManuais] = useState([]);
  const [disciplinasModal, setDisciplinasModal] = useState([]); 
  const [loadingModal, setLoadingModal] = useState(false);
  
  // NOVO: Estado para o filtro vocacional dentro do modal
  const [filtroVocacional, setFiltroVocacional] = useState("Todos");

  const pesquisar = async () => {
    if (!busca) return;
    setLoading(true);
    try {
      const res = await api.get(`/matricula/busca-global?q=${busca}`);
      setAlunos(res.data);
      setAlunoSelecionado(null);
    } catch (err) {
      console.error("Erro na pesquisa:", err);
    } finally {
      setLoading(false);
    }
  };

  const abrirModalRegularizacao = async () => {
    if (!alunoSelecionado) return;
    setLoadingModal(true);
    try {
      const res = await api.get(
        `/matricula/disciplinas-regularizacao/${alunoSelecionado.id}`,
      );
      setDisciplinasModal(res.data);
      setSaldoDevedor(0);
      setNotasManuais([]);
      setFiltroVocacional("Todos"); // Reseta o filtro ao abrir
      setShowModal(true);
    } catch (err) {
      console.error("Erro ao carregar disciplinas:", err);
      alert("Erro ao carregar a grade curricular do aluno.");
    } finally {
      setLoadingModal(false);
    }
  };

  const handleNotaChange = (disciplinaId, valor) => {
    if (!disciplinaId) return;
    setNotasManuais((prev) => {
      const filtradas = prev.filter((n) => n.disciplinaId !== disciplinaId);
      if (valor === "") return filtradas;
      return [...filtradas, { disciplinaId, media: parseFloat(valor) }];
    });
  };

  const salvarRegularizacao = async () => {
    try {
      const notasInvalidas = notasManuais.some(
        (n) => n.media < 0 || n.media > 100,
      );
      if (notasInvalidas) return alert("As notas devem estar entre 0% e 100%");
      if (notasManuais.length === 0 && saldoDevedor === 0) {
        return alert("Insira pelo menos uma nota ou um saldo devedor.");
      }

      const response = await api.post("/matricula/regularizar-veterano", {
        alunoId: alunoSelecionado.id,
        saldoDevedor: parseFloat(saldoDevedor) || 0,
        notasAntigas: notasManuais,
      });

      if (response.data.avisos && response.data.avisos.length > 0) {
        alert(`Sucesso parcial!\n\n${response.data.avisos.join("\n")}`);
      } else {
        alert("Histórico e saldo atualizados com sucesso!");
      }

      setShowModal(false);
      pesquisar(); 
    } catch (err) {
      alert(err.response?.data?.erro || "Erro de conexão.");
    }
  };

  // LÓGICA DE FILTRAGEM
  const disciplinasFiltradas = disciplinasModal.filter(d => {
    if (filtroVocacional === "Todos") return true;
    // Assume que o backend retorna d.vocacional como "4", "5" ou "6"
    return d.vocacional === filtroVocacional;
  });

  return (
    <div className="historico-container">
      <header className="busca-header no-print">
        <h1>🎓 Secretaria: Consulta Acadêmica Integral</h1>
        <div className="search-bar">
          <input
            type="text"
            placeholder="Nome ou matrícula..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && pesquisar()}
          />
          <button onClick={pesquisar} disabled={loading}>
            {loading ? "Buscando..." : "Pesquisar"}
          </button>
        </div>
      </header>

      <div className="main-content">
        <aside className="alunos-lista no-print">
          {alunos.length === 0 && (
            <p className="empty-msg">Nenhum aluno encontrado.</p>
          )}
          {alunos.map((aluno) => (
            <div
              key={aluno.id}
              className={`aluno-item ${alunoSelecionado?.id === aluno.id ? "active" : ""}`}
              onClick={() => setAlunoSelecionado(aluno)}
            >
              <div className={`status-dot ${aluno.corFinanceira}`}></div>
              <div>
                <strong>{aluno.nome}</strong>
                <small>{aluno.curso}</small>
              </div>
            </div>
          ))}
        </aside>

        <main className="ficha-detalhada">
          {alunoSelecionado ? (
            <div className="ficha-print">
               {/* ... (CONTEÚDO DA FICHA MANTIDO IGUAL) ... */}
               <div className="header-ficha">
                  <h2>Ficha de Rendimento Acadêmico</h2>
                  <div className="acoes-secretaria no-print">
                    <button
                      className="btn-regularizar"
                      onClick={abrirModalRegularizacao}
                      disabled={loadingModal}
                    >
                      {loadingModal ? "Carregando..." : "⚙️ Regularizar Veterano"}
                    </button>
                  </div>
                  <span className={`badge-financeiro ${alunoSelecionado.corFinanceira}`}>
                    {alunoSelecionado.statusFinanceiro}
                  </span>
                </div>
               {/* ... RESTO DA FICHA ... */}
            </div>
          ) : (
            <div className="placeholder">
              <p>Selecione um aluno para visualizar os detalhes.</p>
            </div>
          )}
        </main>
      </div>

      {/* --- MODAL ATUALIZADO --- */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content grande"> {/* Adicionei classe 'grande' */}
            <h2>Regularizar: {alunoSelecionado?.nome}</h2>
            
            <div className="modal-body">
              <div className="form-group-row">
                <label>Saldo Devedor Inicial (MT):</label>
                <input
                  type="number"
                  value={saldoDevedor}
                  onChange={(e) => setSaldoDevedor(e.target.value)}
                  className="input-saldo"
                />
              </div>

              <hr />

              <div className="cabecalho-filtro">
                <strong>Grade Curricular:</strong>
                <div className="filtros-botoes">
                   {["Todos", "4", "5", "6"].map(cv => (
                     <button 
                       key={cv}
                       className={filtroVocacional === cv ? "btn-filtro active" : "btn-filtro"}
                       onClick={() => setFiltroVocacional(cv)}
                     >
                       {cv === "Todos" ? "Todos" : `CV${cv}`}
                     </button>
                   ))}
                </div>
              </div>

              {/* AQUI ESTÁ O SCROLL EM X */}
              <div className="scroll-container-x">
                <div className="lista-disciplinas-horizontal">
                  {disciplinasFiltradas.map((d) => (
                    <div key={d.id} className="card-disciplina-mini">
                      <span className="badge-cv-mini">CV{d.vocacional}</span>
                      <span className="nome-disc" title={d.nome}>{d.nome}</span>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder="Nota %"
                        onChange={(e) => handleNotaChange(d.id, e.target.value)}
                      />
                    </div>
                  ))}
                  {disciplinasFiltradas.length === 0 && <p>Nenhuma disciplina neste nível.</p>}
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button onClick={() => setShowModal(false)} className="btn-cancel">Cancelar</button>
              <button className="btn-save" onClick={salvarRegularizacao}>
                Salvar Alterações
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HistoricoAluno;