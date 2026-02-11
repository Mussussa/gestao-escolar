import React, { useState } from "react";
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
  const [disciplinasModal, setDisciplinasModal] = useState([]); // Armazena disciplinas da nova rota
  const [loadingModal, setLoadingModal] = useState(false);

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

  // FUNÇÃO PARA ABRIR O MODAL BUSCANDO TODAS AS DISCIPLINAS DO CURSO
  const abrirModalRegularizacao = async () => {
    if (!alunoSelecionado) return;
    setLoadingModal(true);
    try {
      // Chamada à nova rota que criamos para pegar a grade completa
      const res = await api.get(
        `/matricula/disciplinas-regularizacao/${alunoSelecionado.id}`,
      );
      setDisciplinasModal(res.data);
      setSaldoDevedor(0);
      setNotasManuais([]);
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
      pesquisar(); // Atualiza a ficha após salvar
    } catch (err) {
      alert(err.response?.data?.erro || "Erro de conexão.");
    }
  };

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
              <div className="watermark">SECRETARIA</div>
              <section className="bloco-info">
                <div className="header-ficha">
                  <h2>Ficha de Rendimento Acadêmico</h2>
                  <div className="acoes-secretaria no-print">
                    <button
                      className="btn-regularizar"
                      onClick={abrirModalRegularizacao}
                      disabled={loadingModal}
                    >
                      {loadingModal
                        ? "Carregando..."
                        : "⚙️ Regularizar Veterano"}
                    </button>
                  </div>
                  <span
                    className={`badge-financeiro ${alunoSelecionado.corFinanceira}`}
                  >
                    {alunoSelecionado.statusFinanceiro}
                  </span>
                </div>
                <div className="grid-info">
                  <p>
                    <strong>Nome:</strong> {alunoSelecionado.nome}
                  </p>
                  <p>
                    <strong>Curso:</strong> {alunoSelecionado.curso}
                  </p>
                  <p>
                    <strong>ID Matrícula:</strong>{" "}
                    {alunoSelecionado.id.substring(0, 8).toUpperCase()}
                  </p>
                </div>
              </section>

              {/* Tabela de Notas (Mostra apenas o que já existe no banco) */}
              <section className="bloco-notas">
                <h3>📊 Desempenho por Disciplina</h3>
                <table className="tabela-notas">
                  <thead>
                    <tr>
                      <th>Disciplina</th>
                      <th>Avaliações Realizadas</th>
                      <th>Média Final</th>
                      <th>Situação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {alunoSelecionado.desempenhoAcademico.map((item, idx) => (
                      <tr key={idx}>
                        <td
                          style={{
                            fontWeight: "600",
                            wordWrap: "break-word",
                            overflowWrap: "break-word",
                            wordBreak: "break-word",
                            whiteSpace: "normal",
                          }}
                        >
                          <strong>{item.disciplina}</strong>
                        </td>
                        <td>
                          <div className="notas-detalhe">
                            {item.notas.map((n, i) => (
                              <span key={i}>{n.valor}% ¦ </span>
                            ))}
                          </div>
                        </td>
                        <td className="txt-center">
                          <strong>{item.mediaFinal}%</strong>
                        </td>
                        <td>
                          <span
                            className="status-tag"
                            style={{ color: item.cor }}
                          >
                            {item.situacao}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <section className="bloco-financeiro">
                <h3>💰 Histórico de Pagamentos</h3>
                <div className="pagamentos-grid">
                  {alunoSelecionado.pagamentos.slice(0, 12).map((pag) => (
                    <div
                      key={pag.id || `${pag.mes}${pag.ano}`}
                      className={`pag-box ${pag.status}`}
                    >
                      <small>{pag.mes}</small>
                      <strong>{pag.status === "pago" ? "✓" : "✗"}</strong>
                    </div>
                  ))}
                </div>
              </section>

              <button
                className="btn-imprimir no-print"
                onClick={() => window.print()}
              >
                🖨️ Gerar PDF / Imprimir
              </button>
            </div>
          ) : (
            <div className="placeholder">
              <p>Selecione um aluno para visualizar os detalhes.</p>
            </div>
          )}
        </main>
      </div>

      {/* --- MODAL UTILIZANDO A LISTA COMPLETA DA NOVA ROTA --- */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Regularizar: {alunoSelecionado?.nome}</h2>
            <div className="modal-body">
              <label>Saldo Devedor Inicial (MT):</label>
              <input
                type="number"
                value={saldoDevedor}
                onChange={(e) => setSaldoDevedor(e.target.value)}
              />

              <p style={{ marginTop: "15px" }}>
                <strong>Grade Curricular do Curso:</strong>
              </p>
              <div className="lista-disciplinas-modal">
                {disciplinasModal.map((d) => (
                  <div key={d.id} className="input-nota-row">
                    <span>{d.nome}</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      placeholder="Média %"
                      onChange={(e) => handleNotaChange(d.id, e.target.value)}
                    />
                  </div>
                ))}
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowModal(false)}>Cancelar</button>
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
