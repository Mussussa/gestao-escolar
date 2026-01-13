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
    turmas: [] // Adicionado para suportar o relacionamento no backend
  });

  const [novoCursoNome, setNovoCursoNome] = useState("");
  const [novaTurmaNome, setNovaTurmaNome] = useState(""); // Estado para o input de turmas
  const [mensagem, setMensagem] = useState({ tipo: '', texto: '' });
  const [carregando, setCarregando] = useState(true);

  // 1. Carregar configurações, cursos e turmas ao iniciar
  useEffect(() => {
    const carregarConfig = async () => {
      try {
        const res = await api.get('/configuracoes');
        if (res.data) {
          setConfig({
            ...res.data,
            cursos: res.data.cursos || [],
            turmas: res.data.turmas || [] // Garante o carregamento das turmas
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

  // 2. Lógica para Cursos
  const adicionarCurso = () => {
    if (novoCursoNome.trim() === "") return;
    if (config.cursos.find(c => c.nome.toLowerCase() === novoCursoNome.toLowerCase())) {
      alert("Este curso já foi adicionado.");
      return;
    }
    setConfig({ ...config, cursos: [...config.cursos, { nome: novoCursoNome }] });
    setNovoCursoNome("");
  };

  const removerCurso = (index) => {
    setConfig({ ...config, cursos: config.cursos.filter((_, i) => i !== index) });
  };

  // 3. Lógica para Turmas (DIV de Turma a funcionar)
  const adicionarTurma = () => {
    if (novaTurmaNome.trim() === "") return;
    if (config.turmas.find(t => t.nome.toLowerCase() === novaTurmaNome.toLowerCase())) {
      alert("Esta turma já foi adicionada.");
      return;
    }
    setConfig({ ...config, turmas: [...config.turmas, { nome: novaTurmaNome }] });
    setNovaTurmaNome("");
  };

  const removerTurma = (index) => {
    setConfig({ ...config, turmas: config.turmas.filter((_, i) => i !== index) });
  };

  // 4. Salvar tudo no Banco de Dados
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const dadosFormatados = {
      ...config,
      quantidade_avaliacoes_trimestre: parseInt(config.quantidade_avaliacoes_trimestre),
      media_aprovacao: parseFloat(config.media_aprovacao),
      limite_faltas_trimestre: parseInt(config.limite_faltas_trimestre),
      dias_inatividade_desistente: parseInt(config.dias_inatividade_desistente)
    };

    try {
      await api.post('/configuracoes', dadosFormatados);
      setMensagem({ tipo: 'sucesso', texto: 'Configurações, cursos e turmas atualizados!' });
      setTimeout(() => setMensagem({ tipo: '', texto: '' }), 3000);
    } catch (err) {
      setMensagem({ tipo: 'erro', texto: 'Falha ao salvar as configurações.' });
    }
  };

  if (carregando) return <div className="loading">Carregando configurações...</div>;

  return (
    <div className="config-wrapper">
      <div className="config-header">
        <h1>⚙️ Configurações do Sistema</h1>
        <p>Defina as regras académicas, cursos e turmas da sua instituição.</p>
      </div>

      {mensagem.texto && (
        <div className={`alerta ${mensagem.tipo}`}>{mensagem.texto}</div>
      )}

      <form onSubmit={handleSubmit} className="config-grid">
        
        {/* Bloco 1: Identidade */}
        <section className="config-card">
          <h2>🏢 Identidade e Ensino</h2>
          <div className="input-group">
            <label>Nome da Instituição</label>
            <input type="text" value={config.nome_instituicao} 
              onChange={e => setConfig({...config, nome_instituicao: e.target.value})} required />
          </div>
          <div className="input-group">
            <label>Tipo de Ensino Principal</label>
            <select value={config.tipo_ensino} onChange={e => setConfig({...config, tipo_ensino: e.target.value})}>
              <option value="Creche"> Creche</option>
              <option value="Primário">Ensino Primário</option>
              <option value="Secundário">Ensino Secundário</option>
              <option value="Técnico">Instituto Técnico</option>
              <option value="Universitário">Universitário</option>
            </select>
          </div>
        </section>

        {/* Bloco 2: Regras Académicas */}
        <section className="config-card">
          <h2>🎓 Motor Académico</h2>
          <div className="input-row">
            <div className="input-group">
              <label>Avaliações / Trimestre</label>
              <input type="number" value={config.quantidade_avaliacoes_trimestre} 
                onChange={e => setConfig({...config, quantidade_avaliacoes_trimestre: e.target.value})} />
            </div>
            <div className="input-group">
              <label>Média de Aprovação</label>
              <input type="number" step="0.1" value={config.media_aprovacao} 
                onChange={e => setConfig({...config, media_aprovacao: e.target.value})} />
            </div>
          </div>
        </section>

        {/* Bloco 3: Cursos */}
        <section className="config-card">
          <h2>📚 Gestão de Cursos</h2>
          <div className="input-group">
            <input 
              type="text" 
              placeholder="Ex: Informática" 
              value={novoCursoNome}
              onChange={(e) => setNovoCursoNome(e.target.value)}
            />
            <button type="button" onClick={adicionarCurso} className="btn-adicionar">Adicionar</button>
          </div>
          <div className="cursos-tags">
            {config.cursos.map((curso, index) => (
              <div key={index} className="curso-tag">
                <span>{curso.nome}</span>
                <button type="button" onClick={() => removerCurso(index)}>&times;</button>
              </div>
            ))}
          </div>
        </section>

        {/* NOVO BLOCO: Gestão de Turmas */}
        <section className="config-card">
          <h2>🏫 Gestão de Turmas</h2>
          <div className="input-group">
            <input 
              type="text" 
              placeholder="Ex: 10ª A, 12ª B" 
              value={novaTurmaNome}
              onChange={(e) => setNovaTurmaNome(e.target.value)}
            />
            <button type="button" onClick={adicionarTurma} className="btn-adicionar">Adicionar</button>
          </div>
          <div className="cursos-tags">
            {config.turmas.length === 0 && <p className="empty-msg">Nenhuma turma adicionada.</p>}
            {config.turmas.map((turma, index) => (
              <div key={index} className="curso-tag">
                <span>{turma.nome}</span>
                <button type="button" onClick={() => removerTurma(index)}>&times;</button>
              </div>
            ))}
          </div>
        </section>

        <div className="config-footer">
          <button type="submit" className="btn-salvar">Aplicar Configurações Globais</button>
        </div>
      </form>
    </div>
  );
};

export default Configuracoes;