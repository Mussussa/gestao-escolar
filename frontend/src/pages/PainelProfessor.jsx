import { useState, useEffect, Fragment } from "react";
import api from "../api/api";
import "../styler/professor.css";
import PainelNotas from "../components/PainelNotas";
import {
  FaArrowLeft,
  FaUserCheck,
  FaGraduationCap,
  FaClock,
  FaChalkboardTeacher,
  FaCheckCircle,
} from "react-icons/fa";

const PainelProfessor = ({ professorId }) => {
  const [meuHorario, setMeuHorario] = useState([]);
  const [alunos, setAlunos] = useState([]);
  const [selecao, setSelecao] = useState(null);
  const [abaAtiva, setAbaAtiva] = useState("horario");
  const [loading, setLoading] = useState(false);

  // Turnos fixos conforme a instituição. 2 tempos/blocos por turno.
  const [estruturaVisual] = useState([
    { turno: "Manhã", tempos: [1, 2] },
    { turno: "Tarde", tempos: [1, 2] },
    { turno: "Noite", tempos: [1, 2] },
  ]);

  const [diasVisiveis, setDiasVisiveis] = useState([
    "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira"
  ]);

  useEffect(() => {
    const carregarHorario = async () => {
      try {
        const res = await api.get(`/professor/horarios/${professorId}`);
        const dados = res.data;
        setMeuHorario(dados);

        // INTELIGÊNCIA: Deteta se há aulas no fim de semana apenas para expandir as colunas.
        const temSabado = dados.some(h => h.dia_semana === "Sábado");
        const temDomingo = dados.some(h => h.dia_semana === "Domingo");

        let novosDias = ["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira"];
        if (temSabado) novosDias.push("Sábado");
        if (temDomingo) novosDias.push("Domingo");
        
        setDiasVisiveis(novosDias);
      } catch (err) {
        console.error("Erro ao carregar horários", err);
      }
    };
    if (professorId) carregarHorario();
  }, [professorId]);

  // Horários oficiais extraídos do PDF do CV3 
  const getHorarioString = (turno, tempo) => {
    const t = turno.toLowerCase();
    if (t.includes("manhã")) return tempo === 1 ? "07:55-10:40" : "10:45-13:30"; [cite: 1]
    if (t.includes("tarde")) return tempo === 1 ? "13:35-16:20" : "16:25-19:10";
    if (t.includes("noite")) return tempo === 1 ? "18:30-21:15" : "21:20-23:55";
    return "";
  };

  const abrirDiario = async (aula) => {
    setLoading(true);
    try {
      setSelecao({
        turmaId: aula.turmaId,
        disciplinaId: aula.disciplinaId,
        turmaNome: aula.turma.nome,
        discNome: aula.disciplina.nome,
        horarioId: aula.id,
      });
      const res = await api.get(`/professor/turma/${aula.turmaId}/alunos`);
      setAlunos(res.data.map((a) => ({ ...a, status: "P" })));
      setAbaAtiva("faltas");
    } catch (err) {
      alert("Erro ao carregar turma.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="professor-dashboard">
      <header className="dash-header">
        <div className="header-main">
          <h2><FaChalkboardTeacher /> Painel do Professor</h2>
        </div>
        {selecao && (
          <div className="info-selecao">
            <div className="selecao-detalhes">
              <span><strong>Turma:</strong> {selecao.turmaNome}</span>
              <span><strong>Disciplina:</strong> {selecao.discNome}</span>
            </div>
            <button onClick={() => setSelecao(null)} className="btn-voltar"><FaArrowLeft /> Voltar</button>
          </div>
        )}
      </header>

      {!selecao ? (
        <div className="grid-horarios card-base">
          <div className="table-responsive">
            <table className="tabela-horario">
              <thead>
                <tr>
                  <th><FaClock /> Bloco</th>
                  {diasVisiveis.map(dia => <th key={dia}>{dia.replace("-feira", "")}</th>)}
                </tr>
              </thead>
              <tbody>
                {estruturaVisual.map((secao) => (
                  <Fragment key={secao.turno}>
                    <tr className="linha-turno">
                      <td colSpan={diasVisiveis.length + 1} className="turno-divisor">
                        Turno da {secao.turno}
                      </td>
                    </tr>
                    {secao.tempos.map((tempo) => (
                      <tr key={`${secao.turno}-${tempo}`}>
                        <td className="tempo-label">
                          <strong>{tempo}º Bloco</strong>
                          <br />
                          <small>{getHorarioString(secao.turno, tempo)}</small>
                        </td>
                        {diasVisiveis.map((dia) => {
                          // FILTRO: Mapeia a aula para o Turno (Manhã/Tarde/Noite) e Dia (incluindo Sábado/Domingo)
                          const aula = meuHorario.find(h => 
                            h.dia_semana === dia && 
                            Number(h.ordem_tempo) === tempo &&
                            h.periodo === secao.turno
                          );

                          return (
                            <td key={dia} className={aula ? "celula-aula active" : "celula-vazia"}
                                onClick={() => aula && abrirDiario(aula)}>
                              {aula ? (
                                <div className="aula-item">
                                  <strong>{aula.disciplina.nome}</strong>
                                  <span>{aula.turma.nome}</span>
                                </div>
                              ) : "-"}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="diario-content card-base">
          <nav className="abas-diario">
            <button className={abaAtiva === "faltas" ? "active" : ""} onClick={() => setAbaAtiva("faltas")}><FaUserCheck /> Chamada</button>
            <button className={abaAtiva === "notas" ? "active" : ""} onClick={() => setAbaAtiva("notas")}><FaGraduationCap /> Notas</button>
          </nav>

          {abaAtiva === "faltas" && (
            <div className="chamada-section">
              <table className="tabela-alunos">
                <thead>
                  <tr><th>Nº</th><th>Estudante</th><th>Presença</th></tr>
                </thead>
                <tbody>
                  {alunos.map((aluno, idx) => (
                    <tr key={aluno.id}>
                      <td>{idx + 1}</td>
                      <td>{aluno.nome}</td>
                      <td>
                        <div className="status-selector">
                          <button className={aluno.status === "P" ? "active" : ""} onClick={() => {const n = [...alunos]; n[idx].status="P"; setAlunos(n)}}>P</button>
                          <button className={aluno.status === "F" ? "active" : ""} onClick={() => {const n = [...alunos]; n[idx].status="F"; setAlunos(n)}}>F</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button className="btn-save-all"><FaCheckCircle /> Salvar Chamada</button>
            </div>
          )}

          {abaAtiva === "notas" && (
            <PainelNotas turmaId={selecao.turmaId} disciplinaId={selecao.disciplinaId} />
          )}
        </div>
      )}
    </div>
  );
};

export default PainelProfessor;