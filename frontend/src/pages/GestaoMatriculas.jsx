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
      // Pega a mensagem de erro específica do Backend (aquela que definimos na trava)
      const erroServidor = error.response?.data?.detalhes || error.response?.data?.erro || "Falha na comunicação";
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
              {/* <th>Progresso</th> */}
              <th>Documento</th>
              <th>Ação</th>
            </tr>
          </thead>
          <tbody>
            {lista.map((user) => (
              <tr key={user.id}>
                <td>{user.aluno?.nome}</td>
                <td>{user.username}</td>
                {/* <td>{user.aluno?.progresso || 25}%</td> */}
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
                <td>
                  {user.aluno?.id && (
                    <button
                      className="btn-validar"
                      onClick={() => aprovarDocumento(user.aluno.id)}
                    >
                      ✅ Validar Documento
                    </button>
                  )}
                </td>
              </tr>
            ))}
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