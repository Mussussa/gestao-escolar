import React, { useState, useEffect } from 'react';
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
  FaBuilding
} from 'react-icons/fa';
import api from '../api/api';
import '../styler/Propinas.css';

const PainelPropinas = () => {
  const [estatisticas, setEstatisticas] = useState({
    totalMatriculados: 0,
    pagaram: 0,
    emAtraso: 0,
    pendentes: 0,
    taxaPagamento: 0
  });
  const [listaMural, setListaMural] = useState([]);
  const [loading, setLoading] = useState(true);

  const [busca, setBusca] = useState('');
  const [statusFiltro, setStatusFiltro] = useState('');
  const [mesFiltro, setMesFiltro] = useState('');

  const [aviso, setAviso] = useState({ exibir: false, texto: '', tipo: '' });

  const mostrarMensagem = (texto, tipo = 'sucesso') => {
    setAviso({ exibir: true, texto, tipo });
    setTimeout(() => {
      setAviso({ exibir: false, texto: '', tipo: '' });
    }, 4000);
  };

  const carregarDados = async () => {
    try {
      const params = new URLSearchParams();
      if (busca) params.append('busca', busca);
      if (statusFiltro) params.append('status', statusFiltro);
      if (mesFiltro) params.append('mes', mesFiltro);

      const [resEst, resLista] = await Promise.all([
        api.get('/diretor/propinas/estatisticas'),
        api.get(`/diretor/propinas/lista?${params.toString()}`)
      ]);
      
      setEstatisticas(resEst.data);
      setListaMural(resLista.data);
      setLoading(false);
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.mensagem || "Erro ao carregar dados";
      mostrarMensagem(msg, 'erro');
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      carregarDados();
    }, 500);
    return () => clearTimeout(delayDebounce);
  }, [busca, statusFiltro, mesFiltro]);

  const handleAprovar = async (id) => {
    if (!window.confirm("Confirmar recebimento deste valor?")) return;
    try {
      const res = await api.patch(`/diretor/propinas/aprovar/${id}`);
      mostrarMensagem(res.data.mensagem, 'sucesso');
      carregarDados();
    } catch (err) {
      const msgErro = err.response?.data?.mensagem || err.response?.data?.erro || "Erro ao aprovar";
      mostrarMensagem(msgErro, 'erro');
    }
  };

  const handleGerarFatura = async (alunoId) => {
    try {
      const res = await api.post('/diretor/propinas/gerar-fatura', { alunoId });
      mostrarMensagem(res.data.mensagem, 'sucesso');
      carregarDados();
    } catch (err) {
      const msgErro = err.response?.data?.mensagem || err.response?.data?.erro || "Erro ao gerar";
      mostrarMensagem(msgErro, 'erro');
    }
  };

  if (loading) return (
    <div className="loader-container">
      <div className="loader-spinner"></div>
      <p>Carregando painel financeiro...</p>
    </div>
  );

  return (
    <div className="painel-propinas">
      {/* Notificação Toast */}
      {aviso.exibir && (
        <div className={`toast-alerta ${aviso.tipo}`}>
          <div className="toast-icon">
            {aviso.tipo === 'sucesso' ? <FaCheckCircle /> : <FaExclamationTriangle />}
          </div>
          <span className="toast-text">{aviso.texto}</span>
          <div className="barra-progresso"></div>
        </div>
      )}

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
              <select value={statusFiltro} onChange={(e) => setStatusFiltro(e.target.value)}>
                <option value="">Todos os Status</option>
                <option value="pago"><FaCheckCircle /> Pago</option>
                <option value="pendente"><FaExclamationTriangle /> Pendente</option>
                <option value="atrasado"><FaExclamationTriangle /> Em Atraso</option>
                <option value="sem_registro"><FaFileInvoiceDollar /> Sem Fatura</option>
              </select>
            </div>
          </div>

          <div className="filtro-group">
            <div className="filtro-select">
              <FaCalendarAlt className="filtro-icon" />
              <select value={mesFiltro} onChange={(e) => setMesFiltro(e.target.value)}>
                <option value="">Todos os Meses</option>
                {["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"].map(m => (
                  <option key={m} value={m}>{m}</option>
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
        <table className="tabela-propinas">
          <thead>
            <tr>
              <th><FaUserGraduate /> Aluno / Curso</th>
              <th><FaCalendarAlt /> Referência</th>
              <th><FaMoneyCheckAlt /> Valor</th>
              <th><FaFilter /> Situação</th>
              <th><FaBuilding /> Ações</th>
            </tr>
          </thead>
          <tbody>
            {listaMural.length > 0 ? listaMural.map(item => (
              <tr key={item.id_aluno} className={item.situacao === 'sem_registro' ? 'linha-sem-fatura' : ''}>
                <td>
                  <div className="aluno-info">
                    <strong className="aluno-nome">{item.nome}</strong>
                    <small className="aluno-curso">{item.curso || 'Sem curso'}</small>
                  </div>
                </td>

                {item.pagamento ? (
                  <>
                    <td>
                      <div className="referencia-info">
                        <span className="referencia-mes">{item.pagamento.mes}</span>
                        <span className="referencia-ano">/{item.pagamento.ano}</span>
                      </div>
                    </td>
                    <td>
                      <div className={`valor-info ${item.pagamento.nivel_multa > 0 ? 'com-multa' : ''}`}>
                        <span className="valor-numero">{Number(item.pagamento.valor_atual).toLocaleString()} MT</span>
                        {item.pagamento.nivel_multa > 0 && (
                          <small className="valor-multa">+ multa</small>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className={`badge-status ${item.pagamento.status}`}>
                        {item.pagamento.status === 'atrasado' ? (
                          <><FaExclamationTriangle /> ATRASADO</>
                        ) : (
                          item.pagamento.status.toUpperCase()
                        )}
                      </span>
                    </td>
                    <td>
                      {item.pagamento.status !== 'pago' ? (
                        <button 
                          onClick={() => handleAprovar(item.pagamento.id)} 
                          className="btn-aprovar"
                        >
                          <FaCheck /> Validar Pagamento
                        </button>
                      ) : (
                        <span className="texto-pago">
                          <FaCheckCircle /> Confirmado
                        </span>
                      )}
                    </td>
                  </>
                ) : (
                  <>
                    <td colSpan="2" className="texto-sem-fatura">
                      <FaFileInvoiceDollar /> Fatura Pendente
                    </td>
                    <td>
                      <span className="badge-status sem-registro">
                        <FaFileInvoiceDollar /> DÉBITO
                      </span>
                    </td>
                    <td>
                      <button 
                        onClick={() => handleGerarFatura(item.id_aluno)} 
                        className="btn-gerar"
                      >
                        <FaPlusCircle /> Gerar Fatura
                      </button>
                    </td>
                  </>
                )}
              </tr>
            )) : (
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

export default PainelPropinas;