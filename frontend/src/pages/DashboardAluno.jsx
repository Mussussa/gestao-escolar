import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api'; 
import '../styler/dashboard.css';

const DashboardAluno = () => {
  const navigate = useNavigate();
  const [dados, setDados] = useState({
    perfil: null,
    avisos: []
  });
  const [loading, setLoading] = useState(true);

  // Estados para controlar a exibição da grade
  const [diasVisiveis, setDiasVisiveis] = useState(['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira']);
  const [ehSemiPresencial, setEhSemiPresencial] = useState(false);
  const [turnoEstudante, setTurnoEstudante] = useState("Manhã");

  useEffect(() => {
    let montado = true;
    const carregarDados = async () => {
      try {
        setLoading(true);
        const [perfilRes, avisosRes] = await Promise.all([
          api.get('/aluno/dashboard'), // Assume que retorna dados da Turma e Horários
          api.get('/aluno/avisos')
        ]);

        if (montado) {
          const perfil = perfilRes.data;
          setDados({
            perfil: perfil,
            avisos: avisosRes.data
          });

          // Define o turno para os cálculos de horário
          const turno = perfil?.turma?.turno || "Manhã";
          setTurnoEstudante(turno);

          // --- LÓGICA DE DETEÇÃO DE REGIME ---
          const regime = perfil?.turma?.curso?.regime?.toLowerCase() || "";
          
          if (regime.includes("semi") || regime.includes("sábado")) {
            setEhSemiPresencial(true);
            setDiasVisiveis(['Sábado', 'Domingo']);
          } else {
            setEhSemiPresencial(false);
            setDiasVisiveis(['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira']);
          }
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

  // --- MISSÃO: PADRONIZAR PARA EXATAMENTE 2 TEMPOS ---
  const temposPadrao = [1, 2];

  // Função para mostrar horário exato conforme o PDF e o Turno
  const getHorarioLabel = (tempo) => {
    const turno = turnoEstudante.toLowerCase();
    
    if (turno.includes("manhã")) {
      return tempo === 1 ? "07:55 - 10:40" : "10:45 - 13:30";
    } 
    if (turno.includes("tarde")) {
      return tempo === 1 ? "13:35 - 16:20" : "16:25 - 19:10";
    }
    if (turno.includes("noite") || turno.includes("pós")) {
      return tempo === 1 ? "18:30 - 20:30" : "20:40 - 22:40";
    }
    return tempo === 1 ? "07:55 - 10:40" : "10:45 - 13:30";
  };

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
            <strong>Matrícula:</strong> {dados.perfil?.numero_matricula} | 
            <strong> Curso:</strong> {dados.perfil?.turma?.curso?.nome} | 
            <strong> Turno:</strong> {turnoEstudante}
          </p>
        </div>
        <button className="btn-historico" onClick={() => navigate('/status-matricula')}>
           Ver perfil completo
        </button>
      </header>

      {/* Mural de Avisos */}
      <section className="dash-card avisos">
        <h3><i className="fas fa-bell"></i> Mural de Avisos</h3>
        <div className="avisos-lista">
          {dados.avisos.length > 0 ? (
            dados.avisos.map(aviso => (
              <div key={aviso.id} className={`aviso-card ${aviso.prioridade?.toLowerCase()}`}>
                <h4>{aviso.titulo}</h4>
                <p>{aviso.conteudo}</p>
              </div>
            ))
          ) : (
            <p className="vazio">Nenhum aviso para o seu curso ou turma.</p>
          )}
        </div>
      </section>

      {/* Grade de Horários Padronizada */}
      <section className="dash-card horario-semanal">
        <h3><i className="fas fa-calendar-alt"></i> Horário de Aulas (2 Blocos Diários)</h3>
        <div className="table-responsive">
          <table className="horario-table">
            <thead>
              <tr>
                <th>Horário</th>
                {diasVisiveis.map(dia => <th key={dia}>{dia.replace('-feira', '')}</th>)}
              </tr>
            </thead>
            <tbody>
              {temposPadrao.map(tempo => (
                <tr key={`tempo-${tempo}`}>
                  <td className="tempo-col">
                    <div className="tempo-meta">
                      <strong>Bloco {tempo}</strong> <br />
                      <span>{getHorarioLabel(tempo)}</span>
                    </div>
                  </td>
                  {diasVisiveis.map(dia => {
                    const aula = obterAula(dia, tempo);
                    return (
                      <td key={`${dia}-${tempo}`} className={aula ? 'celula-aula' : 'celula-livre'}>
                        {aula ? (
                          <div className="aula-wrapper">
                            <span className="disciplina">{aula.disciplina?.nome}</span>
                            <span className="professor"><i className="fas fa-chalkboard-teacher"></i> {aula.professor?.nome}</span>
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