import React, { useEffect, useState } from 'react';
import api from '../api/api'; 
import '../styler/status.css'; 

const StatusMatricula = ({ usuarioId }) => {
  const [aluno, setAluno] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const buscarDadosMatricula = async () => {
      try {
        const response = await api.get(`/matricula/meu-status/${usuarioId}`);
        setAluno(response.data);
      } catch (error) {
        console.error("Erro ao buscar dados do aluno:", error);
      } finally {
        setLoading(false);
      }
    };

    if (usuarioId) buscarDadosMatricula();
  }, [usuarioId]);

  if (loading) return <div className="loader">Carregando dados...</div>;
  if (!aluno) return <div className="erro">Dados de matrícula não encontrados.</div>;

  return (
    <div className="status-container">
      <div className="status-header">
        <h2>Ficha do Aluno: {aluno.nome}</h2>
        <p>Situação atual: <strong>{(aluno.status == 'doc_aprovado' ? 'Documento Aprovado ,aguarde a alocação de turma' : 'Aguardando aprovação do Documento')}</strong></p>
      </div>

      <div className="status-card">
        <h3>Dados Acadêmicos</h3>
        <p><strong>Última Classe:</strong> {aluno.ultima_classe}</p>
        <p><strong>Escola Anterior:</strong> {aluno.escola_anterior || "Não informada"}</p>

        <hr />

        <h3>Dados Pessoais e Saúde</h3>
        <p><strong>Tipo Sanguíneo:</strong> {aluno.tipo_sanguineo}</p>
        <p><strong>Alergias:</strong> {aluno.alergias || "Nenhuma registrada"}</p>

        <hr />

        <h3>Contatos de Emergência</h3>
        <p><strong>Responsável:</strong> {aluno.contato_nome}</p>
        <p><strong>Telefone:</strong> {aluno.telefone_emergencia}</p>

        <p><small>Criado em: {new Date(aluno.createdAt).toLocaleDateString()}</small></p>
      </div>
    </div>
  );
};

export default StatusMatricula;  