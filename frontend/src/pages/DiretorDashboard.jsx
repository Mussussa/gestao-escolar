import { useState, useEffect } from "react";
import api from "../api/api";
import "../styler/Diretor.css";
import GradeHorarios from "../components/GradeHorarios";

const DiretorDashboard = () => {
  const [cursos, setCursos] = useState([]);
  const [turmas, setTurmas] = useState([]);
  const [listaProfessores, setListaProfessores] = useState([]);
  const [disciplinas, setDisciplinas] = useState([]);
  const [mensagem, setMensagem] = useState("");

  // Estado para controlar qual curso estamos editando as disciplinas
  const [cursoSelecionadoParaDisc, setCursoSelecionadoParaDisc] = useState("");

  const [novaDisciplina, setNovaDisciplina] = useState({
    nome: "",
    carga_horaria: "",
    tipo: "Geral",
  });

  const [formProfessor, setFormProfessor] = useState({
    nome: "",
    email: "",
    telefone: "",
    especialidade: "",
    nivel_academico: "",
    estado: "Ativo",
    bi: "",
  });

  const [formTurma, setFormTurma] = useState({
    nome: "",
    cursoId: "",
    professorId: "",
    turno: "Manhã",
    ano_lectivo: 2026,
  });

  useEffect(() => {
    const buscarDadosIniciais = async () => {
      try {
        const [resCursos, resProfs, resTurmas] = await Promise.all([
          api.get("/diretor/cursos"),
          api.get("/diretor/professores"),
          api.get("/diretor/turmas"),
        ]);
        setCursos(resCursos.data || []);
        setListaProfessores(resProfs.data || []);
        setTurmas(resTurmas.data || []);
      } catch (err) {
        console.error("Erro ao carregar dados", err);
      }
    };
    buscarDadosIniciais();
  }, []);

  // --- LOGICA PARA CARREGAR DISCIPLINAS QUANDO MUDAR O CURSO ---
  useEffect(() => {
    const carregarDisciplinasDoCurso = async () => {
      if (!cursoSelecionadoParaDisc) {
        setDisciplinas([]);
        return;
      }
      try {
        const res = await api.get(
          `/diretor/disciplinas?cursoId=${cursoSelecionadoParaDisc}`
        );
        setDisciplinas(res.data || []);
      } catch (err) {
        console.error("Erro ao carregar disciplinas do curso");
      }
    };
    carregarDisciplinasDoCurso();
  }, [cursoSelecionadoParaDisc]);

  const adicionarDisciplinaLocal = () => {
    if (!novaDisciplina.nome || !novaDisciplina.carga_horaria) return;
    setDisciplinas([...disciplinas, { ...novaDisciplina }]);
    setNovaDisciplina({ nome: "", carga_horaria: "", tipo: "Geral" });
  };

  const removerDisciplinaLocal = (index) => {
    setDisciplinas(disciplinas.filter((_, i) => i !== index));
  };

  const handleSalvarDisciplinas = async () => {
    if (!cursoSelecionadoParaDisc) {
      setMensagem("⚠️ Por favor, selecione um curso primeiro!");
      return;
    }
    try {
      const res = await api.post("/diretor/disciplinas", {
        cursoId: cursoSelecionadoParaDisc,
        disciplinas,
      });
      setMensagem(res.data.mensagem || "Disciplinas sincronizadas!");
      setDisciplinas(res.data.disciplinas);
    } catch (err) {
      setMensagem("Erro: " + (err.response?.data?.erro || err.message));
    }
  };

  const handleCriarTurma = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post("/diretor/turmas", formTurma);
      setMensagem(`Turma ${res.data.nome} criada com sucesso!`);
    } catch (err) {
      setMensagem("Erro: " + (err.response?.data?.erro || "Erro na conexão"));
    }
  };

  const handleInscricaoProfessor = async (e) => {
    e.preventDefault();
    const formData = new FormData();

    // 1. Adicionar campos de texto PRIMEIRO (para o Multer popular o req.body corretamente)
    Object.keys(formProfessor).forEach((key) => {
      if (key !== "bi" && key !== "arquivoBI") {
        formData.append(key, formProfessor[key]);
      }
    });

    // 2. Adicionar o arquivo por ÚLTIMO com a chave "bi" (conforme esperado no backend)
    if (formProfessor.arquivoBI) {
      formData.append("bi", formProfessor.arquivoBI);
    }

    try {
      await api.post("/diretor/professores", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setMensagem("Professor cadastrado com sucesso!");
      const resProfs = await api.get("/diretor/professores");
      setListaProfessores(resProfs.data || []);

      // Limpar campo de arquivo após sucesso
      setFormProfessor({ ...formProfessor, arquivoBI: null });
    } catch (err) {
      setMensagem(
        "Erro ao cadastrar professor: " +
          (err.response?.data?.erro || err.message)
      );
    }
  };

  const handleDeletarProfessor = async (id) => {
    if (window.confirm("Remover este professor?")) {
      try {
        await api.delete(`/diretor/professores/${id}`);
        setListaProfessores(listaProfessores.filter((p) => p.id !== id));
        setMensagem("Professor removido!");
      } catch (err) {
        setMensagem("Erro ao deletar.");
      }
    }
  };

  return (
    <div className="diretor-container">
      {mensagem && <div className="alerta">{mensagem}</div>}

      <section className="secao-dashboard">
        <h2>📚 Gestão de Disciplinas por Curso</h2>

        <div className="form-group" style={{ marginBottom: "20px" }}>
          <label>1º Selecione o Curso:</label>
          <select
            value={cursoSelecionadoParaDisc}
            onChange={(e) => setCursoSelecionadoParaDisc(e.target.value)}
          >
            <option value="">Escolher curso para gerir disciplinas...</option>
            {cursos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="form-inline">
          <input
            type="text"
            placeholder="Nome"
            value={novaDisciplina.nome}
            onChange={(e) =>
              setNovaDisciplina({ ...novaDisciplina, nome: e.target.value })
            }
          />
          <input
            type="number"
            placeholder="Horas"
            value={novaDisciplina.carga_horaria}
            onChange={(e) =>
              setNovaDisciplina({
                ...novaDisciplina,
                carga_horaria: e.target.value,
              })
            }
          />
          <select
            value={novaDisciplina.tipo}
            onChange={(e) =>
              setNovaDisciplina({ ...novaDisciplina, tipo: e.target.value })
            }
          >
            <option value="Geral">Geral</option>
            <option value="Técnica">Técnica</option>
          </select>
          <button
            type="button"
            onClick={adicionarDisciplinaLocal}
            disabled={!cursoSelecionadoParaDisc}
          >
            ➕ Add
          </button>
        </div>

        <ul className="lista-items-temp">
          {disciplinas.map((d, index) => (
            <li key={index} className="item-temp">
              {d.nome} - {d.carga_horaria}h ({d.tipo})
              <button
                className="btn-remove-small"
                onClick={() => removerDisciplinaLocal(index)}
              >
                ✖
              </button>
            </li>
          ))}
        </ul>
        <button
          className="btn-primary"
          onClick={handleSalvarDisciplinas}
          disabled={!cursoSelecionadoParaDisc}
        >
          💾 Salvar Disciplinas deste Curso
        </button>
      </section>

      <hr />

      <section className="secao-dashboard">
        <h2>🔨 Criar Nova Turma</h2>
        <form onSubmit={handleCriarTurma}>
          <div className="form-group">
            <label>Nome da Turma:</label>
            <input
              type="text"
              placeholder="Ex: 10ª A"
              required
              onChange={(e) =>
                setFormTurma({ ...formTurma, nome: e.target.value })
              }
            />
          </div>
          <div className="form-group">
            <label>Curso:</label>
            <select
              onChange={(e) =>
                setFormTurma({ ...formTurma, cursoId: e.target.value })
              }
              required
            >
              <option value="">Selecionar...</option>
              {cursos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Professor Regente:</label>
            <select
              onChange={(e) =>
                setFormTurma({ ...formTurma, professorId: e.target.value })
              }
              required
            >
              <option value="">Selecionar...</option>
              {listaProfessores.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
          </div>
          <button type="submit">Criar Turma</button>
        </form>
      </section>

      <hr />

      <section className="secao-dashboard">
        <h2>🔨 Inscrever Professor</h2>
        <form onSubmit={handleInscricaoProfessor}>
          <div className="form-group">
            <label>Nome:</label>
            <input
              type="text"
              onChange={(e) =>
                setFormProfessor({ ...formProfessor, nome: e.target.value })
              }
              required
            />
          </div>
          <div className="form-group">
            <label>Nível Académico:</label>
            <select
              onChange={(e) =>
                setFormProfessor({
                  ...formProfessor,
                  nivel_academico: e.target.value,
                })
              }
              required
            >
              <option value="">Selecione...</option>
              <option value="Médio">Técnico Médio</option>
              <option value="Licenciatura">Licenciatura</option>
            </select>
          </div>
          <div className="form-group">
            <label>Email:</label>
            <input
              type="email"
              value={formProfessor.email}
              onChange={(e) =>
                setFormProfessor({ ...formProfessor, email: e.target.value })
              }
              required
            />
          </div>
          <div className="form-group">
            <label>BI (PDF):</label>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) =>
                setFormProfessor({
                  ...formProfessor,
                  arquivoBI: e.target.files[0],
                })
              }
              required
            />
          </div>
          <button type="submit">Inscrever</button>
        </form>
      </section>

      <hr />

      <div className="lista-professores">
        <h3>📋 Professores</h3>
        {listaProfessores.map((prof) => (
          <div key={prof.id} className="professor-item">
            <span>
              {prof.nome} - {prof.especialidade}
            </span>
            <button
              onClick={() => handleDeletarProfessor(prof.id)}
              className="btn-delete"
            >
              🗑️
            </button>
          </div>
        ))}
      </div>

      <hr />
      <GradeHorarios turmas={turmas} professores={listaProfessores} />
    </div>
  );
};

export default DiretorDashboard;
