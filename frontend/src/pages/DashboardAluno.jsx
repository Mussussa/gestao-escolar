import React, { useEffect, useState } from 'react';
import api from '../api/api'; 
import '../styler/dashboard.css';

// 1. Mover definições fixas para fora para evitar recriação na memória
const DIAS_SEMANA = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira'];

const DashboardAluno = () => {
  const [dados, setDados] = useState({
    perfil: null,
    notas: [],
    faltas: [],
    avisos: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 2. FLAG DE MONTAGEM: Impede que chamadas duplicadas poluam o estado
    let montado = true;

    const carregarDados = async () => {
      try {
        setLoading(true);
        
        // Chamadas simultâneas para performance
        const [perfilRes, notasRes, faltasRes, avisosRes] = await Promise.all([
          api.get('/aluno/dashboard'),
          api.get('/aluno/notas'),
          api.get('/aluno/faltas'),
          api.get('/aluno/avisos')
        ]);

        if (montado) {
          // 3. SUBSTITUIÇÃO ATÔMICA: Não usamos .push(), trocamos o objeto todo
          setDados({
            perfil: perfilRes.data,
            notas: notasRes.data,
            faltas: faltasRes.data,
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

    // 4. CLEANUP: Cancela atualizações se o usuário sair da página ou recarregar
    return () => {
      montado = false;
    };
  }, []); 

  // 5. LÓGICA DINÂMICA DE HORÁRIOS (Trata o JSON enviado)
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
        <h1>Bem-vindo, {dados.perfil?.nome}</h1>
        <p className="sub-info">
          <strong>Curso:</strong> {dados.perfil?.turma?.curso?.nome} | 
          <strong> Turma:</strong> {dados.perfil?.turma?.nome}
        </p>
      </header>

      <div className="dash-grid">
        {/* Avisos */}
        <section className="dash-card avisos">
          <h3><i className="fas fa-bell"></i> Mural de Avisos</h3>
          <div className="avisos-lista">
            {dados.avisos.length > 0 ? (
              dados.avisos.map(aviso => (
                <div key={aviso.id} className={`aviso-card ${aviso.tipo?.toLowerCase()}`}>
                  <h4>{aviso.titulo}</h4>
                  <p>{aviso.conteudo}</p>
                </div>
              ))
            ) : <p className="vazio">Nenhum aviso importante.</p>}
          </div>
        </section>

        {/* Faltas Rápido */}
        <section className="dash-card faltas">
          <h3><i className="fas fa-user-times"></i> Resumo de Faltas</h3>
          <table className="mini-table">
            <thead>
              <tr><th>Disciplina</th><th>Faltas</th></tr>
            </thead>
            <tbody>
              {dados.faltas.map((f, index) => (
                <tr key={index}>
                  <td>{f.disciplina?.nome}</td>
                  <td className={f.totalFaltas > 10 ? 'critico' : ''}>{f.totalFaltas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      {/* Grade Semanal Protegida contra Duplicidade */}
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