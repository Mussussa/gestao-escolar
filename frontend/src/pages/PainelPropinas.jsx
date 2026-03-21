import React, { useState, useEffect } from "react";
import {
  FaSearch,
  FaFilter,
  FaCalendarAlt,
  FaUsers,
  FaCheckCircle,
  FaExclamationTriangle,
  FaChartLine,
  FaMoneyCheckAlt,
  FaCheck,
  FaPlusCircle,
  FaFileInvoiceDollar,
  FaUserGraduate,
  FaBuilding,
  FaWallet, // <-- NOVO ÍCONE DE CARTEIRA ADICIONADO
} from "react-icons/fa";
import api from "../api/api";
import "../styler/Propinas.css";
import * as XLSX from "xlsx";

const PainelPropinas = () => {
  const [estatisticas, setEstatisticas] = useState({
    totalMatriculados: 0,
    pagaram: 0,
    emAtraso: 0,
    pendentes: 0,
    taxaPagamento: 0,
  });
  const [turmas, setTurmas] = useState([]);
  const [turmaFiltro, setTurmaFiltro] = useState("");
  const [listaMural, setListaMural] = useState([]);
  const [loading, setLoading] = useState(true);

  const [busca, setBusca] = useState("");
  const [statusFiltro, setStatusFiltro] = useState("");
  const [mesFiltro, setMesFiltro] = useState("");

  const [aviso, setAviso] = useState({ exibir: false, texto: "", tipo: "" });

  // --- NOVO ESTADO PARA O MODAL DE ADIANTAMENTO ---
  const [modalAdiantamento, setModalAdiantamento] = useState({
    exibir: false,
    alunoId: null,
    nome: "",
    valor: "",
    referencia: "",
  });

  const [editandoId, setEditandoId] = useState(null);
  const [celulas, setCelulas] = useState(Array(18).fill(""));
  const inputsRef = React.useRef([]);

  const handleCellChange = (e, index) => {
    const val = e.target.value.toUpperCase();
    const novasCelulas = [...celulas];

    if (val === "") {
      novasCelulas[index] = "";
      setCelulas(novasCelulas);
      return;
    }

    const caractere = val.slice(-1);
    novasCelulas[index] = caractere;
    setCelulas(novasCelulas);

    if (index < 17 && caractere !== "") {
      inputsRef.current[index + 1].focus();
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === "Backspace" && !celulas[index] && index > 0) {
      inputsRef.current[index - 1].focus();
    }
  };

  const confirmarComReferencia = async (id) => {
    const p1 = celulas.slice(0, 8).join("");
    const p2 = celulas.slice(8, 12).join("");
    const p3 = celulas.slice(12, 18).join("");
    const referenciaManual = `${p1}.${p2}.${p3}`;

    if (referenciaManual.length < 18) {
      return mostrarMensagem(
        "Preencha a referência completa (18 caracteres).",
        "erro",
      );
    }

    try {
      const res = await api.patch(`/diretor/propinas/aprovar/${id}`, {
        referenciaManual,
      });
      mostrarMensagem(res.data.mensagem, "sucesso");
      setEditandoId(null);
      setCelulas(Array(18).fill(""));
      carregarDados();
    } catch (err) {
      mostrarMensagem(err.response?.data?.erro || "Erro ao aprovar", "erro");
    }
  };

  // --- NOVA FUNÇÃO: REGISTAR ADIANTAMENTO ---
  // --- NOVA FUNÇÃO: REGISTAR ADIANTAMENTO ---
  const handleRegistrarAdiantamento = async (e) => {
    e.preventDefault();

    // 1. Validar Valor
    if (!modalAdiantamento.valor || modalAdiantamento.valor <= 0) {
      return mostrarMensagem("O valor deve ser maior que zero.", "erro");
    }

    // 2. NOVA VALIDAÇÃO: Referência deve ter 18 caracteres
    const refLimpa = modalAdiantamento.referencia.trim();
    if (refLimpa.length !== 18) {
      return mostrarMensagem(
        "A referência deve ter exatamente 18 caracteres.",
        "erro",
      );
    }

    try {
      const res = await api.post("/diretor/propinas/adiantamento", {
        alunoId: modalAdiantamento.alunoId,
        valor: modalAdiantamento.valor,
        referencia: refLimpa,
      });

      mostrarMensagem(res.data.mensagem || "Crédito adicionado!", "sucesso");
      setModalAdiantamento({
        exibir: false,
        alunoId: null,
        nome: "",
        valor: "",
        referencia: "",
      });
      carregarDados(); // Recarrega a tabela para atualizar a situação
    } catch (err) {
      // 3. NOVA CAPTURA DE ERROS (Apanha erros vindos do Backend)
      const msgErro =
        err.response?.data?.erro ||
        err.response?.data?.mensagem ||
        "Erro crítico ao tentar registrar o adiantamento.";

      mostrarMensagem(msgErro, "erro");
    }
  };

  const mostrarMensagem = (texto, tipo = "sucesso") => {
    setAviso({ exibir: true, texto, tipo });
    setTimeout(() => {
      setAviso({ exibir: false, texto: "", tipo: "" });
    }, 4000);
  };

  const exportarExcel = () => {
    const dadosFormatados = listaMural.map((item) => ({
      Aluno: item.nome,
      Curso: item.curso || "N/A",
      Mês: item.pagamento ? item.pagamento.mes : item.mesReferencia,
      Ano: item.pagamento ? item.pagamento.ano : new Date().getFullYear(),
      Valor: item.pagamento ? `${item.pagamento.valor_atual} MT` : "---",
      Situação: item.pagamento
        ? item.pagamento.status.toUpperCase()
        : "SEM FATURA",
    }));

    const ws = XLSX.utils.json_to_sheet(dadosFormatados);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Propinas");
    XLSX.writeFile(wb, `Relatorio_Propinas_${mesFiltro || "Geral"}.xlsx`);
  };

  const carregarDados = async () => {
    try {
      const params = new URLSearchParams();
      if (busca) params.append("busca", busca);
      if (statusFiltro) params.append("status", statusFiltro);
      if (mesFiltro) params.append("mes", mesFiltro);
      if (turmaFiltro) params.append("turmaId", turmaFiltro);

      const [resEst, resLista, resTurmas] = await Promise.all([
        api.get(`/diretor/propinas/estatisticas?${params.toString()}`),
        api.get(`/diretor/propinas/lista?${params.toString()}`),
        api.get("/diretor/turmas"),
      ]);

      setEstatisticas(resEst.data);
      setListaMural(resLista.data);
      setTurmas(resTurmas.data);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      carregarDados();
    }, 500);
    return () => clearTimeout(delayDebounce);
  }, [busca, statusFiltro, mesFiltro, turmaFiltro]);

  const handleGerarFatura = async (alunoId) => {
    try {
      const res = await api.post("/diretor/propinas/gerar-fatura", { alunoId });
      mostrarMensagem(res.data.mensagem, "sucesso");
      carregarDados();
    } catch (err) {
      const msgErro =
        err.response?.data?.mensagem ||
        err.response?.data?.erro ||
        "Erro ao gerar";
      mostrarMensagem(msgErro, "erro");
    }
  };

  if (loading)
    return (
      <div className="loader-container">
        <div className="loader-spinner"></div>
        <p>Carregando painel financeiro...</p>
      </div>
    );

  return (
    <div className="painel-propinas">
      {/* Notificação Toast */}
      {/* Notificação Toast - Agora com zIndex garantido para não ser ofuscado pelo Modal */}
      {aviso.exibir && (
        <div
          className={`toast-alerta ${aviso.tipo}`}
          style={{ zIndex: 999999 }} // <--- ESTE É O SEGREDO! Força a notificação a vir para a frente de tudo
        >
          <div className="toast-icon">
            {aviso.tipo === "sucesso" ? (
              <FaCheckCircle />
            ) : (
              <FaExclamationTriangle />
            )}
          </div>
          <span className="toast-text">{aviso.texto}</span>
          <div className="barra-progresso"></div>
        </div>
      )}

      {/* --- MODAL DE ADIANTAMENTO / SALDO --- */}
      {modalAdiantamento.exibir && (
        <div style={estilosModal.overlay}>
          <div style={estilosModal.content}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                marginBottom: "15px",
              }}
            >
              <FaWallet size={24} color="#8e44ad" />
              <h2 style={{ margin: 0, color: "#2c3e50" }}>
                Adicionar Saldo / Adiantamento
              </h2>
            </div>

            {/* O TEXTO INFORMATIVO MUDOU PARA FICAR MAIS INTELIGENTE */}
            <p
              style={{
                marginBottom: "20px",
                color: "#7f8c8d",
                fontSize: "14px",
              }}
            >
              Aluno:{" "}
              <strong style={{ color: "#2c3e50" }}>
                {modalAdiantamento.nome}
              </strong>
              <br />
              <span style={{ color: "#27ae60", fontWeight: "bold" }}>
                O sistema irá auto-liquidar o próximo mês letivo pendente.
              </span>
            </p>

            <form onSubmit={handleRegistrarAdiantamento}>
              <div style={{ marginBottom: "15px", textAlign: "left" }}>
                <label
                  style={{
                    display: "block",
                    marginBottom: "5px",
                    fontWeight: "bold",
                    fontSize: "14px",
                  }}
                >
                  Valor a Pagar (MT):
                </label>
                <input
                  type="number"
                  required
                  readOnly // <-- ADICIONADO AQUI! A secretária não pode apagar ou mudar o valor!
                  style={{
                    ...estilosModal.input,
                    backgroundColor: "#f1f2f6",
                    color: "#2c3e50",
                    fontWeight: "bold",
                    cursor: "not-allowed",
                  }}
                  value={modalAdiantamento.valor}
                  onChange={(e) =>
                    setModalAdiantamento({
                      ...modalAdiantamento,
                      valor: e.target.value,
                    })
                  }
                />
                <small style={{ color: "#7f8c8d", fontSize: "11px" }}>
                  * Valor fixo calculado com base na duração do curso.
                </small>
              </div>
              <div style={{ marginBottom: "20px", textAlign: "left" }}>
                <label
                  style={{
                    display: "block",
                    marginBottom: "5px",
                    fontWeight: "bold",
                    fontSize: "14px",
                  }}
                >
                  Referência / N° do Talão:
                </label>
                <input
                  type="text"
                  required
                  maxLength={18} // <--- ADICIONADO AQUI
                  placeholder="Ex: 12345678.1234.123456"
                  style={estilosModal.input}
                  value={modalAdiantamento.referencia}
                  onChange={(e) =>
                    setModalAdiantamento({
                      ...modalAdiantamento,
                      referencia: e.target.value,
                    })
                  }
                />
                <small
                  style={{
                    color:
                      modalAdiantamento.referencia.length === 18
                        ? "green"
                        : "#e74c3c",
                    fontSize: "12px",
                  }}
                >
                  {modalAdiantamento.referencia.length}/18 caracteres
                </small>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                }}
              >
                <button
                  type="button"
                  style={estilosModal.btnCancelar}
                  onClick={() =>
                    setModalAdiantamento({
                      ...modalAdiantamento,
                      exibir: false,
                    })
                  }
                >
                  Cancelar
                </button>
                <button type="submit" style={estilosModal.btnConfirmar}>
                  Confirmar Crédito
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ------------------------------------- */}

      {/* Cabeçalho */}
      <header className="propinas-header">
        <div className="header-title">
          <FaMoneyCheckAlt className="header-icon" />
          <h1>Gestão de Propinas</h1>
        </div>

        <div className="filtros-container">
          <div className="filtro-group">
            <div className="filtro-input">
              <FaSearch className="filtro-icon" />
              <input
                type="text"
                placeholder="Nome do aluno..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            </div>
          </div>

          <div className="filtro-group">
            <div className="filtro-select">
              <FaFilter className="filtro-icon" />
              <select
                value={statusFiltro}
                onChange={(e) => setStatusFiltro(e.target.value)}
              >
                <option value="">Todos os Status</option>
                <option value="pago">Pago</option>
                <option value="pendente">Pendente</option>
                <option value="atrasado">Em Atraso</option>
                <option value="sem_registro">Sem Fatura</option>
              </select>
            </div>
          </div>

          <div className="filtro-group">
            <div className="filtro-select">
              <FaCalendarAlt className="filtro-icon" />
              <select
                value={mesFiltro}
                onChange={(e) => setMesFiltro(e.target.value)}
              >
                <option value="">Todos os Meses</option>
                {[
                  "Janeiro",
                  "Fevereiro",
                  "Março",
                  "Abril",
                  "Maio",
                  "Junho",
                  "Julho",
                  "Agosto",
                  "Setembro",
                  "Outubro",
                  "Novembro",
                  "Dezembro",
                ].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="filtro-group">
            <div className="filtro-select">
              <FaUsers className="filtro-icon" />
              <select
                value={turmaFiltro}
                onChange={(e) => setTurmaFiltro(e.target.value)}
              >
                <option value="">Todas as Turmas</option>
                {turmas.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome} - {t.turno}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </header>

      {/* Cards Estatísticos */}
      <div className="propinas-grid">
        <div className="card-financeiro card-matriculados">
          <div className="card-icon">
            <FaUserGraduate />
          </div>
          <div className="card-content">
            <span className="card-label">Matriculados</span>
            <h3 className="card-value">{estatisticas.totalMatriculados}</h3>
          </div>
        </div>

        <div className="card-financeiro card-pagos">
          <div className="card-icon">
            <FaCheckCircle />
          </div>
          <div className="card-content">
            <span className="card-label">Pagos</span>
            <h3 className="card-value">{estatisticas.pagaram}</h3>
          </div>
        </div>

        <div className="card-financeiro card-atrasos">
          <div className="card-icon">
            <FaExclamationTriangle />
          </div>
          <div className="card-content">
            <span className="card-label">Atrasos</span>
            <h3 className="card-value">{estatisticas.emAtraso}</h3>
          </div>
        </div>

        <div className="card-financeiro card-taxa">
          <div className="card-icon">
            <FaChartLine />
          </div>
          <div className="card-content">
            <span className="card-label">Taxa de Cobrança</span>
            <h3 className="card-value">{estatisticas.taxaPagamento}%</h3>
          </div>
        </div>
      </div>

      {/* Tabela de Dados */}
      <div className="tabela-container">
        <div className="acoes-impressao no-print">
          <button className="btn-imprimir" onClick={() => window.print()}>
            🖨️ Gerar PDF / Imprimir Lista
          </button>
          <button
            className="btn-excel"
            onClick={exportarExcel}
            style={{ backgroundColor: "#27ae60", color: "white" }}
          >
            📊 Exportar Excel
          </button>
        </div>

        <div className="cabecalho-oficial no-screen">
          <h2>
            Instituto Politécnico de Emprego e Gestão de Negócios - Hinstec
          </h2>
          <h3>Relatório Financeiro de Propinas</h3>
          <h5>UBUNTO - SISTEMA DE GESTÃO ESCOLAR</h5>
          <p>Data de Emissão: {new Date().toLocaleDateString()}</p>
          <hr />
        </div>

        <table className="tabela-propinas">
          <thead>
            <tr>
              <th>
                <FaUserGraduate /> Aluno / Curso
              </th>
              <th>
                <FaCalendarAlt /> Referência
              </th>
              <th>
                <FaMoneyCheckAlt /> Valor
              </th>
              <th>
                <FaFilter /> Situação
              </th>
              <th>
                <FaBuilding /> Ações
              </th>
            </tr>
          </thead>
          <tbody>
            {listaMural.length > 0 ? (
              listaMural.map((item) => (
                <tr
                  key={item.id_aluno}
                  className={
                    item.situacao === "sem_registro" ? "linha-sem-fatura" : ""
                  }
                >
                  <td>
                    <div className="aluno-info">
                      <strong className="aluno-nome">{item.nome}</strong>
                      <small className="aluno-curso">
                        CURSO: {item.curso || "Sem curso"} , ID:{" "}
                        {item.numero_matricula || "Sem ID"}
                      </small>
                    </div>
                  </td>

                  {item.pagamento ? (
                    <>
                      <td>
                        <div className="referencia-info">
                          <span className="referencia-mes">
                            {item.pagamento.mes}
                          </span>
                          <span className="referencia-ano">
                            /{item.pagamento.ano}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div
                          className={`valor-info ${item.pagamento.nivel_multa > 0 ? "com-multa" : ""}`}
                        >
                          <span className="valor-numero">
                            {Number(
                              item.pagamento.valor_atual,
                            ).toLocaleString()}{" "}
                            MT
                          </span>
                          {item.pagamento.nivel_multa > 0 && (
                            <small className="valor-multa">+ multa</small>
                          )}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge-status ${item.pagamento.status}`}
                        >
                          {item.pagamento.status === "atrasado" ? (
                            <>
                              <FaExclamationTriangle /> ATRASADO
                            </>
                          ) : (
                            item.pagamento.status.toUpperCase()
                          )}
                        </span>
                      </td>
                      <td>
                        {/* --- ENVOLVENDO AS AÇÕES NUMA DIV FLEX PARA CABER DOIS BOTÕES --- */}
                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            justifyContent: "center",
                            alignItems: "center",
                          }}
                        >
                          {item.pagamento.status !== "pago" ? (
                            editandoId === item.pagamento.id ? (
                              <div className="validacao-manual-container">
                                <div className="grid-referencia-mini">
                                  {celulas.map((valor, i) => (
                                    <React.Fragment key={i}>
                                      <input
                                        ref={(el) =>
                                          (inputsRef.current[i] = el)
                                        }
                                        className="input-referencia-celula"
                                        value={valor}
                                        onChange={(e) => handleCellChange(e, i)}
                                        onKeyDown={(e) => handleKeyDown(e, i)}
                                        maxLength={1}
                                        type="text"
                                        inputMode="numeric"
                                        pattern="[0-9]*"
                                        autoComplete="off"
                                      />
                                      {(i === 7 || i === 11) && (
                                        <span className="separador">.</span>
                                      )}
                                    </React.Fragment>
                                  ))}
                                </div>
                                <div className="botoes-confirmacao-mini">
                                  <button
                                    className="btn-v-ok"
                                    onClick={() =>
                                      confirmarComReferencia(item.pagamento.id)
                                    }
                                  >
                                    <FaCheck />
                                  </button>
                                  <button
                                    className="btn-v-cancel"
                                    onClick={() => setEditandoId(null)}
                                  >
                                    <FaPlusCircle
                                      style={{ transform: "rotate(45deg)" }}
                                    />
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                onClick={() => setEditandoId(item.pagamento.id)}
                                className="btn-aprovar"
                              >
                                <FaCheck /> Validar Pagamento
                              </button>
                            )
                          ) : (
                            <span className="texto-pago">
                              <FaCheckCircle /> Confirmado
                            </span>
                          )}

                          {/* BOTAO DE ADIANTAMENTO - SEMPRE VISÍVEL COMO OPÇÃO EXTRA */}
                          <button
                            onClick={() =>
                              setModalAdiantamento({
                                exibir: true,
                                alunoId: item.id_aluno,
                                nome: item.nome,
                                valor: item.valorEsperado, // <-- A MÁGICA ACONTECE AQUI! Preenche sozinho
                                referencia: "",
                              })
                            }
                            style={{
                              backgroundColor: "#8e44ad",
                              color: "white",
                              border: "none",
                              padding: "6px 12px",
                              borderRadius: "4px",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: "5px",
                              fontSize: "12px",
                              fontWeight: "bold",
                            }}
                            title="Adicionar Crédito / Adiantamento"
                          >
                            <FaWallet /> Adiantar
                          </button>
                        </div>
                      </td>
                    </>
                  ) : (
                    <>
                      <td>
                        <div className="referencia-info pendente">
                          <span className="referencia-mes">
                            {item.mesReferencia}
                          </span>
                          <span className="referencia-ano">
                            /{new Date().getFullYear()}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="valor-info vazio">
                          <span className="valor-numero">---</span>
                          <small className="aviso-gerar">
                            Fatura não gerada
                          </small>
                        </div>
                      </td>
                      <td>
                        <span className="badge-status sem-registro">
                          <FaFileInvoiceDollar /> SEM FATURA
                        </span>
                      </td>
                      <td>
                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            justifyContent: "center",
                          }}
                        >
                          <button
                            onClick={() => handleGerarFatura(item.id_aluno)}
                            className="btn-gerar"
                          >
                            <FaPlusCircle /> Gerar Fatura
                          </button>

                          {/* BOTAO DE ADIANTAMENTO AQUI TAMBÉM */}
                          <button
                            onClick={() =>
                              setModalAdiantamento({
                                exibir: true,
                                alunoId: item.id_aluno,
                                nome: item.nome,
                                valor: item.valorEsperado, // <-- A MÁGICA ACONTECE AQUI! Preenche sozinho
                                referencia: "",
                              })
                            }
                            style={{
                              backgroundColor: "#8e44ad",
                              color: "white",
                              border: "none",
                              padding: "6px 12px",
                              borderRadius: "4px",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: "5px",
                              fontSize: "12px",
                              fontWeight: "bold",
                            }}
                            title="Adicionar Crédito / Adiantamento"
                          >
                            <FaWallet /> Adiantar
                          </button>
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="sem-dados">
                  <div className="sem-dados-content">
                    <FaSearch className="sem-dados-icon" />
                    <p>Nenhum aluno encontrado com os filtros atuais.</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// --- ESTILOS INLINE DO MODAL DE ADIANTAMENTO ---
const estilosModal = {
  overlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 9999,
    backdropFilter: "blur(3px)",
  },
  content: {
    backgroundColor: "#fff",
    padding: "30px",
    borderRadius: "12px",
    width: "90%",
    maxWidth: "400px",
    boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
    textAlign: "center",
  },
  input: {
    width: "100%",
    padding: "10px 15px",
    borderRadius: "6px",
    border: "1px solid #ccc",
    outline: "none",
    fontSize: "15px",
    boxSizing: "border-box",
  },
  btnConfirmar: {
    backgroundColor: "#8e44ad",
    color: "#fff",
    border: "none",
    padding: "10px 20px",
    borderRadius: "6px",
    cursor: "pointer",
    fontWeight: "bold",
    transition: "0.2s",
  },
  btnCancelar: {
    backgroundColor: "#e74c3c",
    color: "#fff",
    border: "none",
    padding: "10px 20px",
    borderRadius: "6px",
    cursor: "pointer",
    fontWeight: "bold",
    transition: "0.2s",
  },
};

export default PainelPropinas;
