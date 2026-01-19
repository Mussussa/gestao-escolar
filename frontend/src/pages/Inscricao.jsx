import React, { useState , useEffect } from "react";
import api from "../api/api";
import "../styler/inscricao.css";

const Inscricao = () => {
  const [cursos, setCursos] = useState([]);
  const [formData, setFormData] = useState({
    nome: "",
    username: "",
    senha: "",
    email: "",
    cursoId: "",
    ultima_classe: "",
    telefone_emergencia: "",
    contato_nome: "",
    tipo_sanguineo: ""
    
  });

  const [arquivo, setArquivo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [mensagem, setMensagem] = useState({ tipo: "", texto: "" });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Preparando o FormData para envio de arquivo + texto
    const data = new FormData();
    Object.keys(formData).forEach((key) => data.append(key, formData[key]));
    if (arquivo) data.append("documento", arquivo);

    try {
      const response = await api.post("/matricula/inscrever", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setMensagem({ tipo: "sucesso", texto: response.data.mensagem });
      // Redirecionar após 3 segundos para o login
      setTimeout(() => (window.location.href = "/login"), 3000);
    } catch (error) {
      setMensagem({
        tipo: "erro",
        texto: error.response?.data?.erro || "Erro ao enviar inscrição",
      });
    } finally {
      setLoading(false);
    }
  };
  const buscarcursos = async () => {
    try {
      const [resCursos] = await Promise.all([
        api.get("/matricula/cursos"),
        // Agora está no lugar certo!
      ]);

      setCursos(resCursos.data || []);
    } catch (err) {
      console.error("Erro ao carregar dados", err);
    }
  };
  useEffect(() => {
    buscarcursos();
  }, []);

  return (
    <div className="inscricao-container">
      <form className="inscricao-form" onSubmit={handleSubmit}>
        <h2>Formulário de Pré-Inscrição</h2>
        <p>
          Preencha os dados abaixo e anexe seu documento (PDF) para iniciar a
          matrícula.
        </p>

        {mensagem.texto && (
          <div className={`alert ${mensagem.tipo}`}>{mensagem.texto}</div>
        )}

        <div className="form-grid">
          <div className="input-group">
            <label>Nome Completo *</label>
            <input type="text" name="nome" required onChange={handleChange} />
          </div>

          <div className="input-group">
            <label>Nome de Usuário (Login) *</label>
            <input
              type="text"
              name="username"
              required
              onChange={handleChange}
            />
          </div>
          <div className="input-group">
            <label>Curso Pretendido *</label>
            <select
              name="cursoId"
              required
              onChange={handleChange}
              value={formData.cursoId}
            >
              <option value="">Selecione um curso</option>
              {cursos.map((curso) => (
                <option key={curso.id} value={curso.id}>
                  {curso.nome}
                </option>
              ))}
            </select>
          </div>

          <div className="input-group">
            <label>Senha*</label>
            <input
              type="password"
              name="senha"
              required
              onChange={handleChange}
            />
          </div>

          <div className="input-group">
            <label>Email *</label>
            <input type="text" name="email" required onChange={handleChange} />
          </div>

          <div className="input-group">
            <label>Última Classe Concluída *</label>
            <select name="ultima_classe" onChange={handleChange}>
              <option value="">Selecione</option>
              <option value="10º classe">10º classe</option>
              <option value="12º classe">12º classe</option>
              <option value="Outro">Outro</option>
            </select>
          </div>

          <div className="input-group">
            <label>Telefone de Emergência *</label>
            <input
              type="text"
              name="telefone_emergencia"
              required
              onChange={handleChange}
            />
          </div>

          <div className="input-group">
            <label>Nome do Contato de Emergência *</label>
            <input
              type="text"
              name="contato_nome"
              required
              onChange={handleChange}
            />
          </div>

          <div className="input-group">
            <label>Tipo Sanguíneo</label>
            <select name="tipo_sanguineo" onChange={handleChange}>
              <option value="">Selecione</option>
              <option value="A+">A+</option>
              <option value="A-">A-</option>
              <option value="B+">B+</option>
              <option value="B-">B-</option>
              <option value="O+">O+</option>
              <option value="O-">O-</option>
              <option value="AB+">AB+</option>
              <option value="AB-">AB-</option>
            </select>
          </div>
        </div>

        <div className="input-group full-width">
          <label>Documento de Candidatura (PDF ou Imagem) *</label>
          <input
            type="file"
            accept=".pdf,image/*"
            onChange={(e) => setArquivo(e.target.files[0])}
            required
          />
        </div>

        <button type="submit" disabled={loading} className="btn-enviar">
          {loading ? "Processando..." : "Enviar Inscrição"}
        </button>
      </form>
    </div>
  );
};

export default Inscricao;
