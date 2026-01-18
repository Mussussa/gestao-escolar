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
const [novaTurma, setNovaTurma] = useState({
  nome: '',
  turno: 'Manhã',
  vagas: 40
});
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
  const nomeLimpo = novaTurma.nome.trim();
  if (!nomeLimpo) return;

  // Verifica se já existe essa combinação de nome e turno
  const existe = config.turmas.find(t => 
    t.nome.toLowerCase() === nomeLimpo.toLowerCase() && 
    t.turno === novaTurma.turno
  );

  if (existe) {
    alert("Esta turma para este turno já foi adicionada.");
    return;
  }

  setConfig({ 
    ...config, 
    turmas: [...config.turmas, { ...novaTurma, nome: nomeLimpo, vagas: Number(novaTurma.vagas) }] 
  });

  // Reseta o formulário de turma
  setNovaTurma({ nome: '', turno: 'Manhã', vagas: 40 });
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
  <h2>🏫 Gestão de Turmas</h2>
  
  <div className="turma-inputs-grid">
    <div className="input-group">
      <label>Nome da Turma</label>
      <input 
        type="text" 
        placeholder="Ex: 12ª A" 
        value={novaTurma.nome}
        onChange={(e) => setNovaTurma({...novaTurma, nome: e.target.value})}
      />
    </div>

    <div className="input-group">
      <label>Turno</label>
      <select 
        value={novaTurma.turno}
        onChange={(e) => setNovaTurma({...novaTurma, turno: e.target.value})}
      >
        <option value="Manhã">Manhã</option>
        <option value="Tarde">Tarde</option>
        <option value="Noite">Noite</option>
      </select>
    </div>

    <div className="input-group">
      <label>Vagas</label>
      <input 
        type="number" 
        value={novaTurma.vagas}
        onChange={(e) => setNovaTurma({...novaTurma, vagas: e.target.value})}
      />
    </div>

    <button type="button" onClick={adicionarTurma} className="btn-add-full">
      Adicionar Turma
    </button>
  </div>

  {/* Lista de Turmas Adicionadas */}
  <div className="lista-turmas-config">
    {config.turmas.map((turma, index) => (
      <div key={index} className="turma-item-tag">
        <div className="info">
          <strong>{turma.nome}</strong>
          <span>{turma.turno} • {turma.vagas} vagas</span>
        </div>
        <button type="button" onClick={() => removerTurma(index)}>&times;</button>
      </div>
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