import React, { useEffect, useState } from "react";
import api from "../api/api";
import "../styler/dashboard.css"; // Reutilizando os estilos base

const HistoricoAcademico = () => {
  const [dados, setDados] = useState({ notas: [], faltas: [] });
  const [ano, setAno] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(false);

  // Lista de anos para o filtro (ajuste conforme necessário)
  const anosDisponiveis = [2023, 2024, 2025, 2026];

  const carregarHistorico = async () => {
    try {
      setLoading(true);
      // Enviamos o ano como query parameter para o backend filtrar
      const [notasRes, faltasRes] = await Promise.all([
        api.get(`/aluno/notas?ano=${ano}`),
        api.get(`/aluno/faltas?ano=${ano}`),
      ]);

      setDados({
        notas: notasRes.data,
        faltas: faltasRes.data,
      });
    } catch (error) {
      console.error("Erro ao carregar histórico:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarHistorico();
  }, [ano]); // Recarrega sempre que o ano mudar

  return (
    <div className="dashboard-container">
      <header className="dash-header">
        <h1>Histórico Acadêmico</h1>
        <div className="filtro-ano">
          <label>Filtrar por Ano: </label>
          <select value={ano} onChange={(e) => setAno(e.target.value)}>
            {anosDisponiveis.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
      </header>

      {loading ? (
        <div className="loader">Sincronizando dados de {ano}...</div>
      ) : (
        <div className="dash-grid">
          {/* TABELA DE NOTAS DETALHADA */}
          <section
            className="dash-card notas"
            style={{ gridColumn: "1 / -1", maxHeight: "none" }}
          >
            <h3>
              <i className="fas fa-graduation-cap"></i> Notas de {ano}
            </h3>
            <div className="table-responsive">
              <table className="mini-table">
                <thead>
                  <tr>
                    <th>Disciplina</th>
                    <th>Tipo de Avaliação</th>
                    <th>Data</th>
                    <th>Nota</th>
                  </tr>
                </thead>
                <tbody>
                  {dados.notas.length > 0 ? (
                    dados.notas.map((n, idx) => (
                      <tr key={idx}>
                        <td>{n.disciplina?.nome}</td>
                        <td>{n.tipo || "Avaliação"}</td>
                        <td>{new Date(n.createdAt).toLocaleDateString()}</td>
                        <td>
                          <b
                            className={
                              Number(n.valor) < 10 ? "nota-baixa" : "nota-alta"
                            }
                          >
                            {n.valor}
                          </b>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" className="vazio">
                        Nenhuma nota encontrada para este ano.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* RESUMO DE FALTAS */}
          <section
            className="dash-card faltas"
            style={{ gridColumn: "1 / -1", maxHeight: "none" }}
          >
            <h3>
              <i className="fas fa-user-times"></i> Faltas Acumuladas em {ano}
            </h3>
            <div className="table-responsive">
              <table className="mini-table">
                <thead>
                  <tr>
                    <th>Disciplina / Datas</th>
                    <th style={{ textAlign: "center" }}>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {dados.faltas.length > 0 ? (
                    dados.faltas.map((f, idx) => (
                      <tr key={idx}>
                        <td>
                          <div style={{ fontWeight: "bold", color: "#333" }}>
                            {f.disciplina?.nome}
                          </div>
                          {/* Lista de datas formatadas em tamanho menor */}
                          <div
                            style={{
                              fontSize: "0.75rem",
                              color: "#666",
                              marginTop: "4px",
                            }}
                          >
                            <i
                              className="far fa-calendar-alt"
                              style={{ marginRight: "5px" }}
                            ></i>
                            {f.datasFaltas && f.datasFaltas.length > 0
                              ? f.datasFaltas
                                  .map((d) =>
                                    new Date(d).toLocaleDateString("pt-BR"),
                                  )
                                  .join(", ")
                              : "Sem datas registradas"}
                          </div>
                        </td>
                        <td
                          className={
                            parseInt(f.totalFaltas) > 10 ? "critico" : ""
                          }
                          style={{ textAlign: "center", fontWeight: "bold" }}
                        >
                          {f.totalFaltas}
                        </td>
                        <td>
                          <span
                            className={`badge ${parseInt(f.totalFaltas) > 15 ? "erro" : "sucesso"}`}
                            style={{
                              padding: "4px 8px",
                              borderRadius: "4px",
                              fontSize: "0.8rem",
                              backgroundColor:
                                parseInt(f.totalFaltas) > 15
                                  ? "#f8d7da"
                                  : "#d4edda",
                              color:
                                parseInt(f.totalFaltas) > 15
                                  ? "#721c24"
                                  : "#155724",
                            }}
                          >
                            {parseInt(f.totalFaltas) > 15
                              ? "Risco de Reprovação"
                              : "Regular"}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan="3"
                        className="vazio"
                        style={{ textAlign: "center", padding: "20px" }}
                      >
                        Nenhuma falta registrada.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default HistoricoAcademico;
