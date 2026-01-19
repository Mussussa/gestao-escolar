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
  const [usuariosPendentes, setUsuariosPendentes] = useState([]);
  const [usuarioSelecionado, setUsuarioSelecionado] = useState("");
  const [professorAlvoId, setProfessorAlvoId] = useState("");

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

  const [avisos, setAvisos] = useState([]);
const [novoAviso, setNovoAviso] = useState({ titulo: "", conteudo: "", prioridade: "normal" });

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
    const buscarDadosIniciais = async () => {
      try {
        const [resCursos, resProfs, resTurmas, resPendentes] =
          await Promise.all([
            api.get("/diretor/cursos"),
            api.get("/diretor/professores"),
            api.get("/diretor/turmas"),
            api.get("/diretor/usuarios-pendentes"), // Agora está no lugar certo!
          ]);

        setCursos(resCursos.data || []);
        setListaProfessores(resProfs.data || []);
        setTurmas(resTurmas.data || []);
        setUsuariosPendentes(resPendentes.data || []);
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

  // const handleCriarTurma = async (e) => {
  //   e.preventDefault();
  //   try {
  //     const res = await api.post("/diretor/turmas", formTurma);
  //     setMensagem(`Turma ${res.data.nome} criada com sucesso!`);
  //   } catch (err) {
  //     setMensagem("Erro: " + (err.response?.data?.erro || "Erro na conexão"));
  //   }
  // };

  const handleInscricaoProfessor = async (e) => {
    e.preventDefault();

    // 1. Limpeza e Validação do Telefone
    const telefoneLimpo = formProfessor.telefone.replace(/\D/g, "");
    const regexMoz = /^(82|83|84|85|86|87)[0-9]{7}$/;

    if (!regexMoz.test(telefoneLimpo)) {
      setMensagem("⚠️ Telefone inválido! Use 9 dígitos (ex: 841234567).");
      return;
    }

    // 2. Criar o FormData (Sem usar loops para evitar duplicados)
    const formData = new FormData();

    // Adicionamos cada campo APENAS UMA VEZ na ordem correta
    formData.append("nome", formProfessor.nome);
    formData.append("email", formProfessor.email);
    formData.append("telefone", telefoneLimpo);
    formData.append("especialidade", formProfessor.especialidade || "");
    formData.append("nivel_academico", formProfessor.nivel_academico);
    formData.append("estado", formProfessor.estado);

    // 3. O arquivo deve ser o ÚLTIMO para garantir que o Multer leia o 'nome' antes
    if (formProfessor.arquivoBI) {
      formData.append("bi", formProfessor.arquivoBI);
    }

    try {
      await api.post("/diretor/professores", formData);

      setMensagem("Professor cadastrado com sucesso!");

      // Atualiza a lista e limpa o formulário
      const resProfs = await api.get("/diretor/professores");
      setListaProfessores(resProfs.data || []);
      setFormProfessor({
        nome: "",
        email: "",
        telefone: "",
        especialidade: "",
        nivel_academico: "",
        estado: "Ativo",
        arquivoBI: null,
      });
    } catch (err) {
      const mensagemErro = err.response?.data?.erro || "";

      // Verifica se o erro é de duplicidade (Unique Constraint)
      if (mensagemErro.includes("email must be unique")) {
        setMensagem("📧 Este e-mail já está cadastrado para outro professor.");
      } else if (mensagemErro.includes("telefone must be unique")) {
        setMensagem("📱 Este número de telefone já está sendo usado.");
      } else {
        // Caso seja outro erro genérico
        setMensagem(
          "❌ Erro ao cadastrar: " +
            (mensagemErro || "Verifique a conexão com o servidor.")
        );
      }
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

  const handleVincularProfessor = async () => {
    if (!usuarioSelecionado || !professorAlvoId) {
      setMensagem("⚠️ Selecione o usuário e o cadastro de professor!");
      return;
    }
    try {
      await api.post("/diretor/aprovar-professor", {
        usuarioId: usuarioSelecionado,
        professorId: professorAlvoId,
      });
      setMensagem("✅ Usuário aprovado e vinculado!");

      // Limpa da lista local após aprovar
      setUsuariosPendentes(
        usuariosPendentes.filter((u) => u.id !== usuarioSelecionado)
      );
      setUsuarioSelecionado("");
      setProfessorAlvoId("");
    } catch (err) {
      setMensagem("❌ Erro ao aprovar usuário.");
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

        {/* <section className="secao-dashboard aprovacao-container">
          <h2>🔑 Aprovar Acesso (Novos Usuários)</h2>
          <p>
            Vincule uma conta de usuário que se inscreveu a um cadastro de
            professor oficial.
          </p>

          <div className="form-inline">
            <select
              value={usuarioSelecionado}
              onChange={(e) => setUsuarioSelecionado(e.target.value)}
            >
              <option value="">Selecione quem se inscreveu...</option>
              {usuariosPendentes.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.username}
                </option>
              ))}
            </select>

            <select
              value={professorAlvoId}
              onChange={(e) => setProfessorAlvoId(e.target.value)}
            >
              <option value="">Vincular ao Cadastro de...</option>
              {listaProfessores.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome} ({p.especialidade})
                </option>
              ))}
            </select>

            <button
              onClick={handleVincularProfessor}
              className="btn-primary-vincular"
              disabled={!usuarioSelecionado || !professorAlvoId}
            >
              ✔️ Aprovar e Vincular
            </button>
          </div>
        </section> */}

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

      {/* <section className="secao-dashboard">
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
      </section> */}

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
            <label>Telefone (ex: 841234567):</label>
            <input
              type="tel"
              maxLength="9" // Impede digitar mais que 9 dígitos
              placeholder="841234567"
              value={formProfessor.telefone}
              onChange={(e) => {
                // Permite apenas números enquanto digita
                const val = e.target.value.replace(/\D/g, "");
                setFormProfessor({ ...formProfessor, telefone: val });
              }}
              required
            />
          </div>
          <div className="form-group">
            <label>especialidade:</label>
            <input
              type="text"
              onChange={(e) =>
                setFormProfessor({
                  ...formProfessor,
                  especialidade: e.target.value,
                })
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

      <section className="secao-dashboard">
  <h2>📢 Gerenciar Mural de Avisos</h2>
  
  {/* Formulário para criar */}
  <form onSubmit={handlePostarAviso} className="form-aviso">
    <input 
      type="text" 
      placeholder="Título do Aviso" 
      value={novoAviso.titulo}
      onChange={(e) => setNovoAviso({...novoAviso, titulo: e.target.value})}
      required 
    />
    <textarea 
      placeholder="Conteúdo da mensagem..." 
      value={novoAviso.conteudo}
      onChange={(e) => setNovoAviso({...novoAviso, conteudo: e.target.value})}
      required 
    />
    <div className="form-inline">
      <select onChange={(e) => setNovoAviso({...novoAviso, prioridade: e.target.value})}>
        <option value="normal">Prioridade: Normal</option>
        <option value="urgente">Prioridade: Urgente 🔥</option>
      </select>
      <button type="submit" className="btn-primary">Postar no Mural</button>
    </div>
  </form>

  {/* Lista para remover */}
  <div className="lista-avisos-admin">
    {avisos.map(aviso => (
      <div key={aviso.id} className={`aviso-item-admin ${aviso.prioridade}`}>
        <div>
          <strong>{aviso.titulo}</strong>
          <p>{aviso.conteudo.substring(0, 50)}...</p>
        </div>
        <button onClick={() => handleRemoverAviso(aviso.id)} className="btn-delete">✖</button>
      </div>
    ))}
  </div>
</section>
    </div>

    
  );
};

export default DiretorDashboard;
