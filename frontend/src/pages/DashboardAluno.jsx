import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api'; 
import '../styler/dashboard.css';

const DIAS_SEMANA = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira'];

const DashboardAluno = () => {
  const navigate = useNavigate();
  const [dados, setDados] = useState({
    perfil: null,
    avisos: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let montado = true;
    const carregarDados = async () => {
      try {
        setLoading(true);
        // Agora buscamos apenas o perfil (que contém a turma/horários) e os avisos
        const [perfilRes, avisosRes] = await Promise.all([
          api.get('/aluno/dashboard'),
          api.get('/aluno/avisos')
        ]);

        if (montado) {
          setDados({
            perfil: perfilRes.data,
            avisos: avisosRes.data
          });
        }
      } catch (error) {
        console.error("Erro ao sincronizar dashboard:", error);
      } finally {
        if (montado) setLoading(false);
      }
    };
    carregarDados();
    return () => { montado = false; };
  }, []); 

  const temposDinamicos = (() => {
    const horarios = dados.perfil?.turma?.horarios || [];
    if (horarios.length === 0) return [1, 2, 3, 4, 5];
    const max = Math.max(...horarios.map(h => h.ordem_tempo), 5);
    return Array.from({ length: max }, (_, i) => i + 1);
  })();

  const obterAula = (dia, tempo) => {
    return dados.perfil?.turma?.horarios?.find(
      h => h.dia_semana.trim() === dia.trim() && Number(h.ordem_tempo) === Number(tempo)
    );
  };

  if (loading) return <div className="loader">Carregando painel acadêmico...</div>;

  return (
    <div className="dashboard-container">
      <header className="dash-header">
        <div>
          <h1>Bem-vindo, {dados.perfil?.nome}</h1>
          <p className="sub-info">
            <strong>Curso:</strong> {dados.perfil?.turma?.curso?.nome} | 
            <strong> Turma:</strong> {dados.perfil?.turma?.nome}
          </p>
        </div>
        {/* BOTÃO MANTIDO PARA ACESSAR O HISTÓRICO COMPLETO */}
        <button className="btn-historico" onClick={() => navigate('/status-matricula')}>
          <i className="fas fa-history"></i> Ver informações pessoal completa
        </button>
      </header>

      <div className="dash-grid">
        {/* AVISOS - Agora ocupando a área principal de cards */}
        <section className="dash-card avisos" style={{ gridColumn: "1 / -1" }}>
          <h3><i className="fas fa-bell"></i> Mural de Avisos</h3>
          <div className="avisos-lista">
            {dados.avisos.length > 0 ? (
              dados.avisos.map(aviso => (
                <div key={aviso.id} className={`aviso-card ${aviso.tipo?.toLowerCase()}`}>
                  <h4>{aviso.titulo}</h4>
                  <p>{aviso.conteudo}</p>
                </div>
              ))
            ) : (
              <p className="vazio">Nenhum aviso no momento.</p>
            )}
          </div>
        </section>
      </div>

      {/* GRADE DE HORÁRIOS */}
      <section className="dash-card horario-semanal">
        <h3><i className="fas fa-calendar-alt"></i> Grade de Horários</h3>
        <div className="table-responsive">
          <table className="horario-table">
            <thead>
              <tr>
                <th>Tempo</th>
                {DIAS_SEMANA.map(dia => <th key={dia}>{dia.split('-')[0]}</th>)}
              </tr>
            </thead>
            <tbody>
              {temposDinamicos.map(tempo => (
                <tr key={`tempo-${tempo}`}>
                  <td className="tempo-num">{tempo}º</td>
                  {DIAS_SEMANA.map(dia => {
                    const aula = obterAula(dia, tempo);
                    return (
                      <td key={`${dia}-${tempo}`} className={aula ? 'tem-aula' : 'vazio'}>
                        {aula ? (
                          <div className="info-aula">
                            <span className="materia">{aula.disciplina?.nome}</span>
                            <span className="horario">{aula.hora_inicio?.slice(0, 5)}</span>
                          </div>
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
    </div>
  );
};

export default DashboardAluno;