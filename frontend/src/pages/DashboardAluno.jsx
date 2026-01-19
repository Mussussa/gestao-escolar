import React, { useEffect, useState } from 'react';
import api from '../api/api'; 
import '../styler/dashboard.css'; // Vamos criar este estilo

const DashboardAluno = () => {
  const [dados, setDados] = useState({
    perfil: null,
    notas: [],
    faltas: [],
    avisos: []
  });
  const [loading, setLoading] = useState(true);
  // Organiza os horários por ordem de tempo (1º tempo, 2º tempo...)
const tempos = [1, 2, 3, 4, 5]; // Define a quantidade de tempos por dia
const diasSemana = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira'];



const obterAula = (dia, tempo) => {
  return dados.perfil?.turma?.horarios?.find(
    h => h.dia_semana === dia && h.ordem_tempo === tempo
  );
};



// Carregar avisos (adicione ao seu useEffect inicial)
const buscarAvisos = async () => {
  const res = await api.get("/aluno/avisos");
  setAvisos(res.data);
};

const handlePostarAviso = async (e) => {
  e.preventDefault();
  try {
    await api.post("/diretor/avisos", novoAviso);
    setMensagem("📢 Aviso publicado!");
    setNovoAviso({ titulo: "", conteudo: "", prioridade: "normal" });
    buscarAvisos(); // Atualiza a lista
  } catch (err) {
    setMensagem("Erro ao publicar aviso.");
  }
};

const handleRemoverAviso = async (id) => {
  if (!window.confirm("Deseja apagar este aviso?")) return;
  await api.delete(`/diretor/avisos/${id}`);
  buscarAvisos();
};

  useEffect(() => {
    const carregarTudo = async () => {
      try {
        // Disparamos as 4 requisições ao mesmo tempo para ganhar performance
        const [perfilRes, notasRes, faltasRes, avisosRes] = await Promise.all([
          api.get('/aluno/dashboard'),
          api.get('/aluno/notas'),
          api.get('/aluno/faltas'),
          api.get('/aluno/avisos')
        ]);

        setDados({
          perfil: perfilRes.data,
          notas: notasRes.data,
          faltas: faltasRes.data,
          avisos: avisosRes.data
        });
      } catch (error) {
        console.error("Erro ao carregar dashboard:", error);
      } finally {
        setLoading(false);
      }
    };

    carregarTudo();
  }, []);

  if (loading) return <div className="loader">Sincronizando dados acadêmicos...</div>;

  return (
    <>
    <div className="dashboard-container">
      {/* 1. Header com Perfil */}
      <header className="dash-header">
        <h1>Bem-vindo, {dados.perfil?.nome}</h1>
        <p>{dados.perfil?.turma?.curso?.nome} | {dados.perfil?.turma?.nome}</p>
      </header>

      <div className="dash-grid">
        
        {/* 2. Seção de Avisos (Feed) */}
        <section className="dash-card avisos">
          <h3><i className="fas fa-bell"></i> Avisos Recentes</h3>
          {dados.avisos.length > 0 ? (
            dados.avisos.map(aviso => (
              <div key={aviso.id} className={`aviso-item ${aviso.tipo.toLowerCase()}`}>
                <h4>{aviso.titulo}</h4>
                <p>{aviso.conteudo}</p>
              </div>
            ))
          ) : <p>Nenhum aviso para hoje.</p>}
        </section>

        {/* 3. Resumo de Faltas */}
        <section className="dash-card faltas">
          <h3>Faltas por Disciplina</h3>
          <table>
            <thead>
              <tr><th>Disciplina</th><th>Total</th></tr>
            </thead>
            <tbody>
              {dados.faltas.map(f => (
                <tr key={f.disciplinaId}>
                  <td>{f.disciplina.nome}</td>
                  <td className={f.totalFaltas > 8 ? 'text-danger' : ''}>{f.totalFaltas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* 4. Notas Recentes */}
        <section className="dash-card notas">
          <h3>Últimas Notas</h3>
          <div className="notas-list">
            {dados.notas.slice(0, 5).map(nota => (
              <div key={nota.id} className="nota-row">
                <span>{nota.disciplina.nome} ({nota.tipo})</span>
                <span className="valor-nota">{nota.valor}</span>
              </div>
            ))}
          </div>
        </section>

      </div>
    </div>
    
    {/* 5. Grade de Horários Semanal */}
<section className="dash-card horario-semanal">
  <h3><i className="fas fa-calendar-alt"></i> Horário de Aulas</h3>
  <div className="table-responsive">
    <table className="horario-table">
      <thead>
        <tr>
          <th>Tempo</th>
          {diasSemana.map(dia => <th key={dia}>{dia.split('-')[0]}</th>)}
        </tr>
      </thead>
      <tbody>
        {tempos.map(tempo => (
          <tr key={tempo}>
            <td className="tempo-label">{tempo}º Tempo</td>
            {diasSemana.map(dia => {
              const aula = obterAula(dia, tempo);
              return (
                <td key={`${dia}-${tempo}`} className={aula ? 'celula-aula' : 'celula-vazia'}>
                  {aula ? (
                    <>
                      <span className="disciplina-nome">{aula.disciplina?.nome}</span>
                      <span className="hora-aula">{aula.hora_inicio.slice(0, 5)}</span>
                    </>
                  ) : '-'}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
</section>
</>
  );
};

export default DashboardAluno;