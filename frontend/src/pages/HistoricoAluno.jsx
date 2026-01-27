import React, { useState } from "react";
import api from "../api/api";
import "../styler/historico.css";

const HistoricoAluno = () => {
  const [busca, setBusca] = useState("");
  const [alunos, setAlunos] = useState([]);
  const [alunoSelecionado, setAlunoSelecionado] = useState(null);
  const [loading, setLoading] = useState(false);

  const pesquisar = async () => {
    if (!busca) return;
    setLoading(true);
    try {
      // Usando a rota de busca global que agora retorna dados processados
      const res = await api.get(`/matricula/busca-global?q=${busca}`);
      setAlunos(res.data);
      setAlunoSelecionado(null);
    } catch (err) {
      console.error("Erro na pesquisa:", err);
    } finally {
      setLoading(false);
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
            onKeyPress={(e) => e.key === 'Enter' && pesquisar()}
          />
          <button onClick={pesquisar} disabled={loading}>
            {loading ? "Buscando..." : "Pesquisar"}
          </button>
        </div>
      </header>

      <div className="main-content">
        {/* Lado Esquerdo: Lista de Resultados */}
        <aside className="alunos-lista no-print">
          {alunos.length === 0 && <p className="empty-msg">Nenhum aluno encontrado.</p>}
          {alunos.map(aluno => (
            <div 
              key={aluno.id} 
              className={`aluno-item ${alunoSelecionado?.id === aluno.id ? 'active' : ''}`}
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

        {/* Lado Direito: Ficha Detalhada */}
        <main className="ficha-detalhada">
          {alunoSelecionado ? (
            <div className="ficha-print">
              <div className="watermark">SECRETARIA</div>
              
              <section className="bloco-info">
                <div className="header-ficha">
                  <h2>Ficha de Rendimento Acadêmico</h2>
                  <span className={`badge-financeiro ${alunoSelecionado.corFinanceira}`}>
                    {alunoSelecionado.statusFinanceiro}
                  </span>
                </div>
                <div className="grid-info">
                  <p><strong>Nome:</strong> {alunoSelecionado.nome}</p>
                  <p><strong>Curso:</strong> {alunoSelecionado.curso}</p>
                  <p><strong>ID Matrícula:</strong> {alunoSelecionado.id.substring(0, 8).toUpperCase()}</p>
                </div>
              </section>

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
                        <td><strong>{item.disciplina}</strong></td>
                        <td>
                          <div className="notas-detalhe">
                            {item.notas.map((n, i) => (
                              <span key={i} title={`Peso: ${n.peso}%`}>
                                {n.valor}%  ¦ 
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="txt-center"><strong>{item.mediaFinal}%</strong></td>
                        <td>
                          <span className={`status-tag`} style={{ color: item.cor }}>
                            {item.situacao}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <section className="bloco-financeiro">
                <h3>💰 Histórico de Pagamentos (Recentes)</h3>
                <div className="pagamentos-grid">
                  {alunoSelecionado.pagamentos.slice(0, 12).map(pag => (
                    <div key={pag.id || `${pag.mes}${pag.ano}`} className={`pag-box ${pag.status}`}>
                      <small>{pag.mes}</small>
                      <strong>{pag.status === 'pago' ? '✓' : '✗'}</strong>
                    </div>
                  ))}
                </div>
              </section>
              
              <div className="footer-assinatura no-screen">
                <div className="linha-assinatura">Assinatura da Secretaria</div>
                <div className="data-emissao">Data: {new Date().toLocaleDateString()}</div>
              </div>

              <button className="btn-imprimir no-print" onClick={() => window.print()}>
                🖨️ Gerar PDF / Imprimir
              </button>
            </div>
          ) : (
            <div className="placeholder">
              <img src="/search-icon.png" alt="" style={{ opacity: 0.2, width: '100px' }} />
              <p>Selecione um aluno na lista para visualizar o histórico completo.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default HistoricoAluno;