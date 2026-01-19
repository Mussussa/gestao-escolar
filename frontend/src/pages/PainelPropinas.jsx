import React, { useState, useEffect } from 'react';
import api from '../api/api'; // Ajuste o caminho conforme seu projeto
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

  // Filtros
  const [busca, setBusca] = useState('');
  const [statusFiltro, setStatusFiltro] = useState('');
  const [mesFiltro, setMesFiltro] = useState('');

  // Estado para Mensagem de 4 segundos
  const [aviso, setAviso] = useState({ exibir: false, texto: '', tipo: '' });

  // Função Auxiliar de Notificação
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

  // Debounce para recarregar dados
  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      carregarDados();
    }, 500);
    return () => clearTimeout(delayDebounce);
  }, [busca, statusFiltro, mesFiltro]);

  // Ação: Aprovar Pagamento
  const handleAprovar = async (id) => {
    if (!window.confirm("Confirmar recebimento deste valor?")) return;
    try {
      const res = await api.patch(`/diretor/propinas/aprovar/${id}`);
      mostrarMensagem(res.data.mensagem, 'sucesso');
      carregarDados();
    } catch (err) {
      // Prioridade: mensagem > erro > texto padrão
      const msgErro = err.response?.data?.mensagem || err.response?.data?.erro || "Erro ao aprovar";
      mostrarMensagem(msgErro, 'erro');
    }
  };

  // Ação: Gerar Fatura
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

  if (loading) return <div className="loader">Carregando painel financeiro...</div>;

  return (
    <div className="painel-propinas">
      
      {/* Componente de Notificação (Toast) */}
      {aviso.exibir && (
        <div className={`toast-alerta ${aviso.tipo}`}>
          {aviso.texto}
          <div className="barra-progresso"></div>
        </div>
      )}

      <header className="propinas-header">
        <h1>Gestão de Propinas</h1>
        <div className="filtros-container">
          <input 
            type="text" 
            placeholder="🔍 Nome do aluno..." 
            className="input-busca"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
         <select value={statusFiltro} onChange={(e) => setStatusFiltro(e.target.value)}>
  <option value="">Todos os Status</option>
  <option value="pago">Pago</option>
  <option value="pendente">Pendente</option>
  <option value="atrasado">Em Atraso</option>
  {/* Certifique-se que o value aqui é 'sem_registro' */}
  <option value="sem_registro">Sem Fatura Gerada</option> 
</select>
          <select value={mesFiltro} onChange={(e) => setMesFiltro(e.target.value)}>
            <option value="">Todos os Meses</option>
            {["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"].map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
      </header>

      {/* Cards Estatísticos */}
      <div className="propinas-grid">
        <div className="card-financeiro"><span>Matriculados</span><h3>{estatisticas.totalMatriculados}</h3></div>
        <div className="card-financeiro pago"><span>Pagos</span><h3>{estatisticas.pagaram}</h3></div>
        <div className="card-financeiro critico"><span>Atrasos</span><h3>{estatisticas.emAtraso}</h3></div>
        <div className="card-financeiro taxa"><span>Cobrança</span><h3>{estatisticas.taxaPagamento}%</h3></div>
      </div>

      {/* Tabela de Dados */}
      <div className="tabela-container">
        <table className="tabela-propinas">
          <thead>
            <tr>
              <th>Aluno / Curso</th>
              <th>Referência</th>
              <th>Valor</th>
              <th>Situação</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {listaMural.length > 0 ? listaMural.map(item => (
              <tr key={item.id_aluno} className={item.situacao === 'sem_registro' ? 'linha-sem-fatura' : ''}>
                <td>
                  <strong>{item.nome}</strong><br/>
                  <small className="text-muted">{item.curso || 'Sem curso'}</small>
                </td>

                {item.pagamento ? (
                  <>
                    <td>{item.pagamento.mes} / {item.pagamento.ano}</td>
                    <td>
                      <span className={item.pagamento.nivel_multa > 0 ? 'text-perigo' : ''}>
                        {Number(item.pagamento.valor_atual).toLocaleString()} MT
                      </span>
                    </td>
                    <td>
                      <span className={`badge-status ${item.pagamento.status}`}>
                        {item.pagamento.status === 'atrasado' ? '⚠️ ATRASADO' : item.pagamento.status.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      {item.pagamento.status !== 'pago' ? (
                        <button onClick={() => handleAprovar(item.pagamento.id)} className="btn-aprovar">
                          Validar
                        </button>
                      ) : (
                        <span className="texto-pago">Confirmado ✅</span>
                      )}
                    </td>
                  </>
                ) : (
                  <>
                    <td colSpan="2" className="text-muted">Fatura Pendente</td>
                    <td><span className="badge-status sem-registro">DÉBITO</span></td>
                    <td>
                      <button onClick={() => handleGerarFatura(item.id_aluno)} className="btn-gerar">
                        Gerar Agora
                      </button>
                    </td>
                  </>
                )}
              </tr>
            )) : (
              <tr><td colSpan="5" className="sem-dados">Nenhum aluno encontrado.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PainelPropinas;