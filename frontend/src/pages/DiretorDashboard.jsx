import { useState, useEffect } from "react";
import api from "../api/api";
import "../styler/Diretor.css";

const DiretorDashboard = () => {
  // 1. Estados para as LISTAS (Dados que vêm do banco)
  const [cursos, setCursos] = useState([]);
  const [turmas, setTurmas] = useState([]);
  const [listaProfessores, setListaProfessores] = useState([]); // AQUI: Nome único para a lista
  const [mensagem, setMensagem] = useState("");

  // 2. Estado para o FORMULÁRIO de NOVO Professor
  const [formProfessor, setFormProfessor] = useState({
    nome: "",
    email: "",
    telefone: "",
    especialidade: "",
    nivel_academico: "",
    estado: "Ativo",
    bi: "",
  });

  // 3. Estado para o FORMULÁRIO de NOVA Turma
  const [formTurma, setFormTurma] = useState({
    nome: "",
    cursoId: "",
    professorId: "",
    turno: "Manhã",
    ano_lectivo: 2026,
  });

  // Carregar Cursos e Professores ao iniciar
  useEffect(() => {
    const buscarDadosIniciais = async () => {
      try {
        const [resCursos, resProfs, resTurmas] = await Promise.all([
          api.get("/diretor/cursos"),
          api.get("/diretor/professores"),
          api.get("/diretor/turmas"),
        ]);
        setCursos(resCursos.data || []);
        setListaProfessores(resProfs.data || []); // Preenche a lista do Select
        setTurmas(resTurmas.data || []);
      } catch (err) {
        console.error("Erro ao carregar dados", err);
      }
    };
    buscarDadosIniciais();
  }, []);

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

    // 1. Adicionamos os campos de texto
    formData.append("nome", formProfessor.nome);
    formData.append("email", formProfessor.email);
    formData.append("telefone", formProfessor.telefone);
    formData.append("especialidade", formProfessor.especialidade);
    formData.append("nivel_academico", formProfessor.nivel_academico);
    formData.append("estado", formProfessor.estado);

    // 2. O SEGREDO: O nome aqui deve ser 'bi' (exatamente como no backend)
    // e o valor deve ser o arquivo físico (arquivoBI)
    if (formProfessor.arquivoBI) {
      formData.append("bi", formProfessor.arquivoBI);
    }

    try {
      const res = await api.post("/diretor/professores", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setMensagem(
        `Professor ${res.data.professor?.nome || "registado"} com sucesso!`
      );

      // Recarregar lista de professores
      const resProfs = await api.get("/diretor/professores");
      setListaProfessores(resProfs.data || []);
    } catch (err) {
      const mensagemErro = err.response?.data?.erro;

      // Verifica o tipo de erro que o Sequelize enviou
      if (mensagemErro === "email must be unique") {
        setMensagem("❌ Este e-mail já está sendo usado por outro professor.");
      } else if (mensagemErro === "Validation error") {
        setMensagem(
          "⚠️ Verifique os dados. Pode haver um erro no formato do e-mail ou campos vazios."
        );
      } else {
        setMensagem(
          "🚫 Erro ao cadastrar: " +
            (mensagemErro || "Falha na conexão com o servidor.")
        );
      }
    }
  };

  const handleDeletarProfessor = async (id) => {
    if (window.confirm("Tem certeza que deseja remover este professor?")) {
      try {
        await api.delete(`/diretor/professores/${id}`);
        setMensagem("Professor removido!");

        // Atualiza a lista automaticamente após deletar
        setListaProfessores(listaProfessores.filter((p) => p.id !== id));
      } catch (err) {
        setMensagem(
          "Erro ao deletar: " + (err.response?.data?.erro || "Erro na conexão")
        );
      }
    }
  };

  return (
    <div className="diretor-container">
      <h2>🔨 Diretor: Criar Nova Turma</h2>
      <form onSubmit={handleCriarTurma}>
        <div className="form-group">
          <label>Nome da Turma:</label>
          <select
            onChange={(e) =>
              setFormTurma({ ...formTurma, nome: e.target.value })
            }
            required
          >
            <option value="">Selecione o Nome da Turma...</option>
            {turmas.map((turma) => (
              <option key={turma.id} value={turma.id}>
                {turma.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Vincular a um Curso:</label>
          <select
            onChange={(e) =>
              setFormTurma({ ...formTurma, cursoId: e.target.value })
            }
            required
          >
            <option value="">Selecione o Curso...</option>
            {cursos.map((curso) => (
              <option key={curso.id} value={curso.id}>
                {curso.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Designar Professor Regente:</label>
          <select
            onChange={(e) =>
              setFormTurma({ ...formTurma, professorId: e.target.value })
            }
            required
          >
            <option value="">Selecione o Professor...</option>
            {/* AQUI: Usando listaProfessores em vez de professores */}
            {listaProfessores.map((prof) => (
              <option key={prof.id} value={prof.id}>
                {prof.nome}
              </option>
            ))}
          </select>
        </div>
        <button type="submit">Finalizar Criação de Turma</button>
      </form>
      <hr />
      <h2>🔨 Diretor: Inscrever Professor</h2>
      <form onSubmit={handleInscricaoProfessor}>
        <div className="form-group">
          <label>Nome:</label>
          <input
            type="text"
            value={formProfessor.nome}
            onChange={(e) =>
              setFormProfessor({ ...formProfessor, nome: e.target.value })
            }
            required
          />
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
          <label>Telefone:</label>
          <input
            type="tel"
            value={formProfessor.telefone}
            onChange={(e) =>
              setFormProfessor({ ...formProfessor, telefone: e.target.value })
            }
            required
          />
        </div>
        <div className="form-group">
          <label>Especialidade (ex: Matemática):</label>
          <input
            type="text"
            value={formProfessor.especialidade}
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
          <label>Estado:</label>
          <select
            value={formProfessor.estado}
            onChange={(e) =>
              setFormProfessor({ ...formProfessor, estado: e.target.value })
            }
            required
          >
            <option value="Ativo">Ativo</option>
            <option value="Inativo">Inativo</option>
            <option value="Férias">Férias</option>
          </select>
        </div>
        <div className="form-group">
          <label>Nível Académico:</label>
          <select
            value={formProfessor.nivel_academico}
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
            <option value="Mestrado">Mestrado</option>
          </select>
        </div>
        <div className="form-group">
          <label>Documento de Identificação (Scan PDF):</label>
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
        <button type="submit">Finalizar Inscrição</button>
      </form>
      <hr />
      <div className="lista-professores">
        <h3>📋 Professores Cadastrados</h3>
        <ul style={{ listStyle: "none", padding: 0 }}>
          {listaProfessores.map((prof) => (
            <li key={prof.id} className="professor-item">
              <div className="professor-info">
                <div className="professor-nome">{prof.nome}</div>
                <div className="professor-detalhes">
                  <span>📧 {prof.email}</span>
                  <span>📱 {prof.telefone}</span>
                  <span>🎓 {prof.especialidade}</span>
                </div>
              </div>
              <button
                onClick={() => handleDeletarProfessor(prof.id)}
                className="btn-delete"
              >
                🗑️ Remover
              </button>
            </li>
            
          ))}
        </ul>
      </div>
      {mensagem && <div className="alerta">{mensagem}</div>}
    </div>
  );
};

export default DiretorDashboard;
