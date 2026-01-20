import React, { useEffect, useState } from 'react';
import { 
  FaUserGraduate, 
  FaUser, 
  FaHeartbeat, 
  FaPhone, 
  FaCalendarAlt, 
  FaSchool, 
  FaHistory, 
  FaAllergies,
  FaUserFriends,
  FaClock,
  FaCheckCircle,
  FaHourglassHalf
} from 'react-icons/fa';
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

  if (loading) return (
    <div className="loader-container">
      <div className="loader-spinner"></div>
      <p>Carregando dados da matrícula...</p>
    </div>
  );

  if (!aluno) return (
    <div className="erro-container">
      <div className="erro-icon">⚠️</div>
      <h3>Dados de matrícula não encontrados</h3>
      <p>Entre em contato com a secretaria para mais informações.</p>
    </div>
  );

  const statusConfig = {
    doc_aprovado: {
      texto: 'Documento Aprovado',
      detalhe: 'Aguardando alocação de turma',
      icone: <FaCheckCircle />,
      cor: 'success'
    },
    default: {
      texto: 'Aguardando Aprovação',
      detalhe: 'Documento em análise',
      icone: <FaHourglassHalf />,
      cor: 'warning'
    }
  };

  const status = statusConfig[aluno.status] || statusConfig.default;

  return (
    <div className="status-container">
      <div className="status-header">
        <div className="header-icon">
          <FaUserGraduate />
        </div>
        <h1>Ficha do Aluno</h1>
        <p className="aluno-nome">{aluno.nome}</p>
      </div>

      {/* Status Banner */}
      <div className={`status-banner ${status.cor}`}>
        <div className="status-icon">{status.icone}</div>
        <div className="status-content">
          <h3>Situação Atual</h3>
          <p className="status-texto">{status.texto}</p>
          <p className="status-detalhe">{status.detalhe}</p>
        </div>
      </div>

      <div className="cards-grid">
        {/* Dados Acadêmicos */}
        <div className="info-card">
          <div className="card-header">
            <div className="card-icon academic">
              <FaSchool />
            </div>
            <h3>Dados Acadêmicos</h3>
          </div>
          <div className="card-body">
            <div className="info-item">
              <div className="info-label">
                <FaHistory /> Última Classe
              </div>
              <div className="info-value">{aluno.ultima_classe || 'Não informado'}</div>
            </div>
            <div className="info-item">
              <div className="info-label">
                <FaSchool /> Escola Anterior
              </div>
              <div className="info-value">{aluno.escola_anterior || "Não informada"}</div>
            </div>
          </div>
        </div>

        {/* Dados Pessoais e Saúde */}
        <div className="info-card">
          <div className="card-header">
            <div className="card-icon health">
              <FaHeartbeat />
            </div>
            <h3>Dados Pessoais e Saúde</h3>
          </div>
          <div className="card-body">
            <div className="info-item">
              <div className="info-label">
                <FaHeartbeat /> Tipo Sanguíneo
              </div>
              <div className="info-value">{aluno.tipo_sanguineo || 'Não informado'}</div>
            </div>
            <div className="info-item">
              <div className="info-label">
                <FaAllergies /> Alergias
              </div>
              <div className="info-value">{aluno.alergias || "Nenhuma registrada"}</div>
            </div>
          </div>
        </div>

        {/* Contatos de Emergência */}
        <div className="info-card">
          <div className="card-header">
            <div className="card-icon contact">
              <FaUserFriends />
            </div>
            <h3>Contatos de Emergência</h3>
          </div>
          <div className="card-body">
            <div className="info-item">
              <div className="info-label">
                <FaUser /> Responsável
              </div>
              <div className="info-value">{aluno.contato_nome || 'Não informado'}</div>
            </div>
            <div className="info-item">
              <div className="info-label">
                <FaPhone /> Telefone
              </div>
              <div className="info-value">{aluno.telefone_emergencia || 'Não informado'}</div>
            </div>
          </div>
        </div>

        {/* Informações do Sistema */}
        <div className="info-card">
          <div className="card-header">
            <div className="card-icon system">
              <FaCalendarAlt />
            </div>
            <h3>Informações do Sistema</h3>
          </div>
          <div className="card-body">
            <div className="info-item">
              <div className="info-label">
                <FaClock /> Criado em
              </div>
              <div className="info-value">
                {aluno.createdAt ? new Date(aluno.createdAt).toLocaleDateString('pt-BR', {
                  day: '2-digit',
                  month: 'long',
                  year: 'numeric'
                }) : 'Data não disponível'}
              </div>
            </div>
            <div className="info-item">
              <div className="info-label">
                <FaUserGraduate /> Status
              </div>
              <div className="info-value">
                <span className={`status-badge ${status.cor}`}>
                  {status.texto}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Instruções */}
      <div className="instrucoes">
        <h4>Próximos Passos</h4>
        <ul>
          {aluno.status === 'doc_aprovado' ? (
            <>
              <li>✅ Seu documento foi aprovado pela secretaria.</li>
              <li>⏳ Aguarde a alocação automática em uma turma.</li>
              <li>📅 Você será notificado quando sua matrícula for concluída.</li>
            </>
          ) : (
            <>
              <li>📄 Seu documento está em análise pela secretaria.</li>
              <li>⏰ O prazo médio de análise é de 2-3 dias úteis.</li>
              <li>📞 Em caso de dúvidas, entre em contato com a secretaria.</li>
            </>
          )}
        </ul>
      </div>
    </div>
  );
};

export default StatusMatricula;