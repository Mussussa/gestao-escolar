import React, { useEffect, useState } from "react";
import api from "../api/api";
import "../styler/matricula.css";

const GestaoMatriculas = () => {
  const [lista, setLista] = useState([]);
  const [turmasAlocadas, setTurmasAlocadas] = useState([]);
  const [mensagem, setMensagem] = useState({ texto: "", tipo: "" });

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

  // Timer para limpar a mensagem automaticamente
  useEffect(() => {
    if (mensagem.texto) {
      const timer = setTimeout(() => setMensagem({ texto: "", tipo: "" }), 4000);
      return () => clearTimeout(timer);
    }
  }, [mensagem]);

  const aprovarDocumento = async (alunoId) => {
    try {
      const res = await api.put(`/matricula/aprovar-doc/${alunoId}`);
      
      setMensagem({ 
        texto: `✅ ${res.data.mensagem} Alocado em: ${res.data.dados.turma_alocada}`, 
        tipo: "sucesso" 
      });

      carregarCandidatos();
      carregarTurmasAlocadas();
    } catch (error) {
      const erroServidor = error.response?.data?.detalhes || error.response?.data?.erro || "Falha na comunicação";
      setMensagem({ texto: `⚠️ ${erroServidor}`, tipo: "erro" });
    }
  };

  // --- NOVA FUNÇÃO DE REJEIÇÃO ---
  const rejeitarCandidato = async (alunoId) => {
    // 1. Abre uma caixa nativa do navegador pedindo o texto
    const motivo = window.prompt("Digite o motivo da rejeição (será visível para o aluno):");

    // Se clicar em Cancelar (null) ou deixar vazio, para a execução
    if (motivo === null) return;
    if (motivo.trim() === "") {
      alert("É obrigatório informar um motivo para rejeitar.");
      return;
    }

    try {
      // 2. Envia o PUT com o motivo no corpo da requisição
      const res = await api.put(`/matricula/rejeitar/${alunoId}`, { motivo });

      setMensagem({ 
        texto: `⛔ ${res.data.mensagem}`, 
        tipo: "sucesso" // 'sucesso' aqui para ficar verde indicando que a ação funcionou
      });

      // Recarrega a lista para remover o aluno rejeitado da tela
      carregarCandidatos();

    } catch (error) {
      const erroServidor = error.response?.data?.erro || "Erro ao rejeitar candidato.";
      setMensagem({ texto: `⚠️ ${erroServidor}`, tipo: "erro" });
    }
  };

  return (
    <>
      {/* EXIBIÇÃO DA MENSAGEM */}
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
              <th>Usuário</th>
              <th>Documento</th>
              <th>Ação</th>
            </tr>
          </thead>
          <tbody>
            {lista.map((user) => (
              <tr key={user.id}>
                <td>{user.aluno?.nome}</td>
                <td>{user.username}</td>
                <td>
                  {user.aluno?.documento_url && (
                    <a
                      href={`http://localhost:5000/files/${user.aluno.documento_url
                        .replace(/\\/g, "/")
                        .replace("uploads/", "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-pdf"
                    >
                      📄 Abrir PDF
                    </a>
                  )}
                </td>
                
                {/* --- CÉLULA DE AÇÃO ATUALIZADA --- */}
                <td>
                  {user.aluno?.id && (
                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                      
                      {/* Botão Validar */}
                      <button
                        className="btn-validar"
                        onClick={() => aprovarDocumento(user.aluno.id)}
                        title="Aprovar e Matricular"
                      >
                        ✅ Validar
                      </button>

                      {/* Botão Rejeitar (Novo) */}
                      <button
                        className="btn-rejeitar"
                        onClick={() => rejeitarCandidato(user.aluno.id)}
                        title="Rejeitar Matrícula"
                        style={{
                          backgroundColor: "#dc3545", // Vermelho
                          color: "#fff",
                          border: "none",
                          padding: "8px 12px",
                          borderRadius: "4px",
                          cursor: "pointer",
                          fontWeight: "bold",
                          fontSize: "0.9rem"
                        }}
                      >
                        ❌ Rejeitar
                      </button>

                    </div>
                  )}
                </td>

              </tr>
            ))}
            {lista.length === 0 && (
                <tr>
                    <td colSpan="4" style={{textAlign: "center", padding: "20px"}}>
                        Nenhum candidato pendente no momento.
                    </td>
                </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="admin-container" style={{ marginTop: '50px' }}>
        <h2>📊 Distribuição de Alunos por Turma</h2>
        {turmasAlocadas.map(turma => (
          <div key={turma.id} className="turma-section">
            <h3>{turma.nome} - {turma.turno} ({turma.vagas_ocupadas}/{turma.vagas} vagas)</h3>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Nome do Aluno</th>
                  <th>Curso</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {turma.alunos?.map(aluno => (
                  <tr key={aluno.id}>
                    <td>{aluno.nome}</td>
                    <td>{aluno.curso || "Não definido"}</td>
                    <td>
                      <button className="btn-remanejar">🔄 Mover Turma</button>
                    </td>
                  </tr>
                ))}
                {(!turma.alunos || turma.alunos.length === 0) && (
                  <tr><td colSpan="3">Nenhum aluno nesta turma ainda.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </>
  );
};

export default GestaoMatriculas;