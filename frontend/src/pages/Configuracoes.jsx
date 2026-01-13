import { useState, useEffect } from 'react';
import api from '../api/api';
import '../styler/Configuracoes.css';

const Configuracoes = () => {
  const [config, setConfig] = useState({
    nome_instituicao: '',
    tipo_ensino: 'Secundário',
    quantidade_avaliacoes_trimestre: 3,
    media_aprovacao: 10,
    tem_exame_final: false,
    limite_faltas_trimestre: 15,
    dias_inatividade_desistente: 30,
    moeda: 'MT',
    cursos: [],
    turmas: [] 
  });

  const [novoCursoNome, setNovoCursoNome] = useState("");
  const [novaTurmaNome, setNovaTurmaNome] = useState("");
  const [mensagem, setMensagem] = useState({ tipo: '', texto: '' });
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    const carregarConfig = async () => {
      try {
        const res = await api.get('/configuracoes');
        if (res.data) {
          // O segredo está em garantir que campos nulos do banco virem strings vazias aqui
          setConfig({
            ...res.data,
            nome_instituicao: res.data.nome_instituicao || '',
            cursos: res.data.cursos || [],
            turmas: res.data.turmas || []
          });
        }
      } catch (err) {
        console.error("Erro ao carregar configurações", err);
      } finally {
        setCarregando(false);
      }
    };
    carregarConfig();
  }, []);

  // Lógica para Cursos (Acumular localmente)
  const adicionarCurso = () => {
    const nomeLimpo = novoCursoNome.trim();
    if (!nomeLimpo) return;
    if (config.cursos.find(c => c.nome.toLowerCase() === nomeLimpo.toLowerCase())) {
      alert("Este curso já foi adicionado.");
      return;
    }
    setConfig({ ...config, cursos: [...config.cursos, { nome: nomeLimpo }] });
    setNovoCursoNome("");
  };

  const removerCurso = (index) => {
    setConfig({ ...config, cursos: config.cursos.filter((_, i) => i !== index) });
  };

  // Lógica para Turmas (Acumular localmente)
  const adicionarTurma = () => {
    const nomeLimpo = novaTurmaNome.trim();
    if (!nomeLimpo) return;
    if (config.turmas.find(t => t.nome.toLowerCase() === nomeLimpo.toLowerCase())) {
      alert("Esta turma já foi adicionada.");
      return;
    }
    setConfig({ ...config, turmas: [...config.turmas, { nome: nomeLimpo }] });
    setNovaTurmaNome("");
  };

  const removerTurma = (index) => {
    setConfig({ ...config, turmas: config.turmas.filter((_, i) => i !== index) });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Preparação dos dados para o Sequelize
    const dadosFormatados = {
      ...config,
      quantidade_avaliacoes_trimestre: Number(config.quantidade_avaliacoes_trimestre),
      media_aprovacao: Number(config.media_aprovacao),
      limite_faltas_trimestre: Number(config.limite_faltas_trimestre),
      dias_inatividade_desistente: Number(config.dias_inatividade_desistente)
    };

    try {
      await api.post('/configuracoes', dadosFormatados);
      setMensagem({ tipo: 'sucesso', texto: 'Configurações globais atualizadas!' });
      setTimeout(() => setMensagem({ tipo: '', texto: '' }), 3000);
    } catch (err) {
      setMensagem({ tipo: 'erro', texto: 'Falha ao salvar as configurações.' });
    }
  };

  if (carregando) return <div className="loading">Carregando sistema...</div>;

  return (
    <div className="config-wrapper">
      <div className="config-header">
        <h1>⚙️ Configurações do Sistema</h1>
        <p>Ajuste os parâmetros globais da instituição.</p>
      </div>

      {mensagem.texto && (
        <div className={`alerta ${mensagem.tipo}`}>{mensagem.texto}</div>
      )}

      <form onSubmit={handleSubmit} className="config-grid">
        
        <section className="config-card">
          <h2>🏢 Identidade</h2>
          <div className="input-group">
            <label>Nome da Instituição</label>
            <input 
              type="text" 
              value={config.nome_instituicao || ''} // Proteção contra undefined
              onChange={e => setConfig({...config, nome_instituicao: e.target.value})} 
              required 
            />
          </div>
          <div className="input-group">
            <label>Tipo de Ensino</label>
            <select value={config.tipo_ensino} onChange={e => setConfig({...config, tipo_ensino: e.target.value})}>
              <option value="Creche">Creche</option>
              <option value="Primário">Ensino Primário</option>
              <option value="Secundário">Ensino Secundário</option>
              <option value="Técnico">Instituto Técnico</option>
              <option value="Universitário">Universitário</option>
            </select>
          </div>
        </section>

        <section className="config-card">
          <h2>🎓 Regras Académicas</h2>
          <div className="input-row">
            <div className="input-group">
              <label>Avaliações/Trimestre</label>
              <input type="number" value={config.quantidade_avaliacoes_trimestre} 
                onChange={e => setConfig({...config, quantidade_avaliacoes_trimestre: e.target.value})} />
            </div>
            <div className="input-group">
              <label>Média Aprovação</label>
              <input type="number" step="0.1" value={config.media_aprovacao} 
                onChange={e => setConfig({...config, media_aprovacao: e.target.value})} />
            </div>
          </div>
        </section>

        {/* Cursos */}
        <section className="config-card">
          <h2>📚 Cursos</h2>
          <div className="input-group-append">
            <input 
              type="text" 
              placeholder="Novo curso..." 
              value={novoCursoNome}
              onChange={(e) => setNovoCursoNome(e.target.value)}
            />
            <button type="button" onClick={adicionarCurso} className="btn-add">+</button>
          </div>
          <div className="tags-container">
            {config.cursos.map((curso, index) => (
              <span key={index} className="tag">
                {curso.nome}
                <button type="button" onClick={() => removerCurso(index)}>&times;</button>
              </span>
            ))}
          </div>
        </section>

        {/* Turmas */}
        <section className="config-card">
          <h2>🏫 Turmas</h2>
          <div className="input-group-append">
            <input 
              type="text" 
              placeholder="Nova turma..." 
              value={novaTurmaNome}
              onChange={(e) => setNovaTurmaNome(e.target.value)}
            />
            <button type="button" onClick={adicionarTurma} className="btn-add">+</button>
          </div>
          <div className="tags-container">
            {config.turmas.map((turma, index) => (
              <span key={index} className="tag">
                {turma.nome}
                <button type="button" onClick={() => removerTurma(index)}>&times;</button>
              </span>
            ))}
          </div>
        </section>

        <div className="config-footer">
          <button type="submit" className="btn-salvar">Salvar Tudo</button>
        </div>
      </form>
    </div>
  );
};

export default Configuracoes;