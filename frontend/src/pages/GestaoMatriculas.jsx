import React, { useEffect, useState } from "react";
import api from "../api/api";

const GestaoMatriculas = () => {
  const [lista, setLista] = useState([]);

  // Função para buscar os dados (isolada para poder ser chamada novamente)
  const carregarCandidatos = async () => {
    try {
      const res = await api.get("/matricula/pendentes");
      setLista(res.data);
    } catch (error) {
      console.error("Erro ao carregar lista:", error);
    }
  };

  useEffect(() => {
    carregarCandidatos();
  }, []);

  const aprovarDocumento = async (alunoId) => {
    try {
      // ATENÇÃO: Verifique se sua rota no backend é /matricula ou /matriculas
      await api.put(`/matricula/aprovar-doc/${alunoId}`);

      alert("Documento aprovado! O aluno agora verá 100% na barra.");

      // Atualiza a lista na tela para o candidato sumir ou mudar de status
      carregarCandidatos();
    } catch (error) {
      console.error("Erro ao aprovar:", error);
      alert("Falha ao aprovar documento.");
    }
  };

  return (
    <div className="admin-container">
      <h2>Candidatos Aguardando Validação</h2>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Nome Completo</th>
            <th>Usuário</th>
            <th>Progresso</th>
            <th>Documento</th>
            <th>Ação</th>
          </tr>
        </thead>
        <tbody>
          {lista.map((user) => (
            <tr key={user.id}>
              {/* O Nome Real está dentro do objeto aluno */}
              <td>{user.aluno?.nome}</td>
              <td>{user.username}</td>
              <td>{user.aluno?.progresso || 25}%</td>
              <td>
                {user.aluno?.documento_url && (
                  <a
                    href={`http://localhost:5000/files/${user.aluno.documento_url
                      .replace("uploads\\", "")
                      .replace("uploads/", "")
                      .replace(/\\/g, "/")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-pdf"
                  >
                    📄 Abrir PDF
                  </a>
                )}
              </td>
              <td>
                {/* IMPORTANTE: Passamos o user.aluno.id (ID do Aluno) 
                   e não o user.id (ID do Usuário) 
                */}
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
  );
};

export default GestaoMatriculas;
