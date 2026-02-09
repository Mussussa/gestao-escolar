import React, { useEffect, useState, useRef } from "react";
import api from "../api/api";
import "../styler/matricula.css";

const GestaoMatriculas = () => {
  const [lista, setLista] = useState([]);
  const [turmasAlocadas, setTurmasAlocadas] = useState([]);
  const [mensagem, setMensagem] = useState({ texto: "", tipo: "" });

  const [editandoId, setEditandoId] = useState(null);
  // Criamos um array de 18 posições vazias para as 18 células (8+4+6)
  const [celulas, setCelulas] = useState(Array(18).fill(""));
  const inputsRef = useRef([]);

  const carregarCandidatos = async () => {
    try {
      const res = await api.get("/matricula/pendentes");
      setLista(res.data);
    } catch (error) {
      console.error("Erro ao carregar lista:", error);
    }
  };

  const carregarTurmasAlocadas = async () => {
    try {
      const res = await api.get("/matricula/turmas-alocadas");
      setTurmasAlocadas(res.data);
    } catch (error) {
      console.error("Erro ao carregar turmas:", error);
    }
  };

  useEffect(() => {
    carregarCandidatos();
    carregarTurmasAlocadas();
  }, []);

  useEffect(() => {
    if (mensagem.texto) {
      const timer = setTimeout(
        () => setMensagem({ texto: "", tipo: "" }),
        4000,
      );
      return () => clearTimeout(timer);
    }
  }, [mensagem]);

  // --- LÓGICA DE PULOS (AUTOFOCUS) ---
  const handleInput = (e, index) => {
    const val = e.target.value.toUpperCase();

    // Criamos a cópia do estado atual
    const novasCelulas = [...celulas];

    // Se o valor for vazio (apagado), atualizamos o estado
    if (val === "") {
      novasCelulas[index] = "";
      setCelulas(novasCelulas);
      return;
    }

    // Se digitou algo, pega apenas o último caractere
    const caractere = val.slice(-1);
    novasCelulas[index] = caractere;
    setCelulas(novasCelulas);

    // Pular para o próximo se não for o último
    if (index < 17 && caractere !== "") {
      inputsRef.current[index + 1].focus();
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === "Backspace") {
      if (!celulas[index] && index > 0) {
        // Se a célula já está vazia, volta e apaga a anterior
        const novasCelulas = [...celulas];
        novasCelulas[index - 1] = "";
        setCelulas(novasCelulas);
        inputsRef.current[index - 1].focus();
      } else {
        // Se tem algo, apenas apaga a atual (o onChange cuida disso)
        const novasCelulas = [...celulas];
        novasCelulas[index] = "";
        setCelulas(novasCelulas);
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputsRef.current[index - 1].focus();
    } else if (e.key === "ArrowRight" && index < 17) {
      inputsRef.current[index + 1].focus();
    }
  };

  const confirmarAprovacao = async (alunoId) => {
    // Monta a string no formato XXXXXXXX.XXXX.XXXXXX
    const parte1 = celulas.slice(0, 8).join("");
    const parte2 = celulas.slice(8, 12).join("");
    const parte3 = celulas.slice(12, 18).join("");
    const referenciaFinal = `${parte1}.${parte2}.${parte3}`;

    const regexReferencia = /^[a-zA-Z0-9]{8}\.[a-zA-Z0-9]{4}\.[a-zA-Z0-9]{6}$/;

    if (!regexReferencia.test(referenciaFinal)) {
      alert("Por favor, preencha todos os campos da referência.");
      return;
    }

    try {
      const res = await api.put(`/matricula/aprovar-doc/${alunoId}`, {
        referenciaManual: referenciaFinal,
      });

      setMensagem({
        texto: `✅ ${res.data.mensagem} Alocado em: ${res.data.dados.turma}`,
        tipo: "sucesso",
      });

      setEditandoId(null);
      setCelulas(Array(18).fill(""));
      carregarCandidatos();
      carregarTurmasAlocadas();
    } catch (error) {
      const erroServidor = error.response?.data?.erro || "Falha na comunicação";
      setMensagem({ texto: `⚠️ ${erroServidor}`, tipo: "erro" });
    }
  };

  const rejeitarCandidato = async (alunoId) => {
    const motivo = window.prompt("Digite o motivo da rejeição:");
    if (!motivo) return;

    try {
      const res = await api.put(`/matricula/rejeitar/${alunoId}`, { motivo });
      setMensagem({ texto: `⛔ ${res.data.mensagem}`, tipo: "sucesso" });
      carregarCandidatos();
    } catch (error) {
      setMensagem({ texto: "⚠️ Erro ao rejeitar", tipo: "erro" });
    }
  };

  return (
    <>
      {mensagem.texto && (
        <div className={`alerta-sistema ${mensagem.tipo}`}>
          {mensagem.texto}
        </div>
      )}

      <div className="admin-container">
        <h2>Candidatos Aguardando Validação</h2>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Nome Completo</th>
              <th>Documento</th>
              <th style={{ width: "500px" }}>Ação / Referência</th>
            </tr>
          </thead>
          <tbody>
            {lista.map((user) => (
              <tr key={user.id}>
                <td>{user.aluno?.nome}</td>
                <td>
                  {user.aluno?.documento_url && (
                    <a
                      href={user.aluno.documento_url} // <--- USA A URL DIRETA DO SUPABASE
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-pdf"
                    >
                      📄 Abrir PDF
                    </a>
                  )}
                </td>

                <td>
                  {editandoId === user.aluno?.id ? (
                    <div
                      style={{
                        display: "flex",
                        gap: "5px",
                        alignItems: "center",
                      }}
                    >
                      <div
                        className="grid-inputs"
                        style={{
                          display: "flex",
                          gap: "2px",
                          alignItems: "center",
                        }}
                      >
                        {/* Renderiza os 18 inputs usando o array de estado */}
                        {celulas.map((valor, i) => (
                          <React.Fragment key={i}>
                            <input
                              ref={(el) => (inputsRef.current[i] = el)}
                              className="celula-input"
                              maxLength={1}
                              value={valor}
                              onChange={(e) => handleInput(e, i)}
                              onKeyDown={(e) => handleKeyDown(e, i)}
                              style={{
                                width: "20px",
                                textAlign: "center",
                                textTransform: "uppercase",
                              }}
                            />
                            {/* Adiciona o ponto visual nos lugares certos */}
                            {(i === 7 || i === 11) && (
                              <span style={{ fontWeight: "bold" }}>.</span>
                            )}
                          </React.Fragment>
                        ))}
                      </div>

                      <button
                        onClick={() => confirmarAprovacao(user.aluno.id)}
                        className="btn-ok"
                      >
                        OK
                      </button>
                      <button
                        onClick={() => {
                          setEditandoId(null);
                          setCelulas(Array(18).fill(""));
                        }}
                        className="btn-cancel"
                      >
                        X
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        className="btn-validar"
                        onClick={() => setEditandoId(user.aluno.id)}
                      >
                        ✅ Validar
                      </button>
                      <button
                        className="btn-rejeitar"
                        onClick={() => rejeitarCandidato(user.aluno.id)}
                        style={{
                          backgroundColor: "#dc3545",
                          color: "#fff",
                          border: "none",
                          padding: "8px 12px",
                          borderRadius: "4px",
                        }}
                      >
                        ❌ Rejeitar
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="admin-container" style={{ marginTop: "50px" }}>
        <h2>📊 Distribuição por Turma</h2>
        {turmasAlocadas.map((turma) => (
          <div key={turma.id} className="turma-section">
            <h3>
              {turma.nome} ({turma.vagas_ocupadas}/{turma.vagas})
            </h3>
            <table className="admin-table">
              <tbody>
                {turma.alunos?.map((aluno) => (
                  <tr key={aluno.id}>
                    <td>{aluno.nome}</td>
                    <td>{aluno.curso}</td>
                    <td>
                      <button className="btn-remanejar">🔄 Mover</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </>
  );
};

export default GestaoMatriculas;
