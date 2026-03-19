import React, { useEffect, useState } from "react";
import api from "../api/api";
import "../styler/matricula.css"; // Usa os mesmos estilos da sua gestão
import { FaEdit, FaSearch, FaTimes, FaSave } from "react-icons/fa";

const EdicaoAlunos = () => {
  const [alunos, setAlunos] = useState([]);
  const [busca, setBusca] = useState("");
  const [mensagem, setMensagem] = useState({ texto: "", tipo: "" });

  // --- ESTADOS DO MODAL DE EDIÇÃO ---
  const [modalAberto, setModalAberto] = useState(false);
  const [alunoSelecionado, setAlunoSelecionado] = useState(null);
  
  // Estado para guardar os dados do formulário
  const [formData, setFormData] = useState({
    numero_matricula: "",
    nome: "",
    contacto: "",
    tipo_sanguineo: "",
    alergias: "",
    telefone_emergencia: "",
    contato_nome: ""
  });

  // --- CARREGAR ALUNOS ---
  // Vamos reaproveitar a sua rota de busca global ou criar uma simples
  const pesquisarAlunos = async () => {
    try {
      const res = await api.get(`/matricula/busca-global?q=${busca}`);
      setAlunos(res.data);
    } catch (error) {
      console.error("Erro ao buscar alunos:", error);
    }
  };

  useEffect(() => {
    pesquisarAlunos(); // Carrega os dados iniciais
  }, []);

  useEffect(() => {
    if (mensagem.texto) {
      const timer = setTimeout(() => setMensagem({ texto: "", tipo: "" }), 4000);
      return () => clearTimeout(timer);
    }
  }, [mensagem]);

  // --- ABRIR MODAL COM OS DADOS DO ALUNO ---
  const abrirModalEditar = async (idAluno) => {
    try {
      // Busca os dados completos do aluno no backend
      const res = await api.get(`/matricula/aluno/${idAluno}`);
      const dados = res.data;

      setAlunoSelecionado(dados.id);
      setFormData({
        numero_matricula: dados.numero_matricula || "",
        nome: dados.nome || "",
        contacto: dados.contacto || "",
        tipo_sanguineo: dados.tipo_sanguineo || "",
        alergias: dados.alergias || "",
        telefone_emergencia: dados.telefone_emergencia || "",
        contato_nome: dados.contato_nome || ""
      });
      setModalAberto(true);
    } catch (error) {
      setMensagem({ texto: "⚠️ Erro ao carregar dados do aluno.", tipo: "erro" });
    }
  };

  // --- SALVAR ALTERAÇÕES ---
  const salvarEdicao = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put(`/matricula/editar-dados/${alunoSelecionado}`, formData);
      setMensagem({ texto: `✅ ${res.data.mensagem}`, tipo: "sucesso" });
      setModalAberto(false);
      pesquisarAlunos(); // Recarrega a tabela para mostrar os novos dados
    } catch (error) {
      const erroServidor = error.response?.data?.erro || "Erro ao salvar alterações.";
      setMensagem({ texto: `❌ ${erroServidor}`, tipo: "erro" });
    }
  };

  return (
    <div className="admin-container" style={{ marginTop: "20px" }}>
      {mensagem.texto && (
        <div className={`alerta-sistema ${mensagem.tipo}`}>
          {mensagem.texto}
        </div>
      )}

      <h2>✏️ Edição de Dados Biométricos e Matrícula</h2>
      
      {/* Barra de Pesquisa */}
      <div style={{ marginBottom: "20px", display: "flex", gap: "10px" }}>
        <input
          type="text"
          placeholder="Buscar por nome ou matrícula..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          style={{ padding: "10px", width: "300px", borderRadius: "5px", border: "1px solid #ccc" }}
          onKeyPress={(e) => e.key === "Enter" && pesquisarAlunos()}
        />
        <button className="btn-primary" onClick={pesquisarAlunos}>
          <FaSearch /> Buscar
        </button>
      </div>

      {/* Tabela de Alunos */}
      <table className="admin-table">
        <thead>
          <tr>
            <th>Matrícula</th>
            <th>Nome Completo</th>
            <th>Curso</th>
            <th>Ação</th>
          </tr>
        </thead>
        <tbody>
          {alunos.map((aluno) => (
            <tr key={aluno.id}>
              <td>{aluno.numero_matricula || "Sem Matrícula"}</td>
              <td>{aluno.nome}</td>
              <td>{aluno.curso || "N/A"}</td>
              <td>
                <button
                  className="btn-validar"
                  style={{ backgroundColor: "#f39c12", border: "none" }}
                  onClick={() => abrirModalEditar(aluno.id)}
                >
                  <FaEdit /> Editar Dados
                </button>
              </td>
            </tr>
          ))}
          {alunos.length === 0 && (
            <tr>
              <td colSpan="4" style={{ textAlign: "center", padding: "20px" }}>Nenhum aluno encontrado.</td>
            </tr>
          )}
        </tbody>
      </table>

      {/* MODAL DE EDIÇÃO */}
      {modalAberto && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: "600px" , maxHeight: "70%" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3>Editar Dados do Aluno</h3>
              <button onClick={() => setModalAberto(false)} className="btn-remove-small">
                <FaTimes />
              </button>
            </div>
            
            <form onSubmit={salvarEdicao} style={{ marginTop: "15px", display: "grid", gap: "10px" }}>
              
              <div className="form-group">
                <label>Número de Matrícula:</label>
                <input
                  type="text"
                  maxLength={5}
                  value={formData.numero_matricula}
                  onChange={(e) => setFormData({ ...formData, numero_matricula: e.target.value.replace(/\D/g, "") })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Nome Completo:</label>
                <input
                  type="text"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Contacto Pessoal:</label>
                <input
                  type="text"
                  value={formData.contacto}
                  onChange={(e) => setFormData({ ...formData, contacto: e.target.value })}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div className="form-group">
                  <label>Tipo Sanguíneo:</label>
                  <select
                    value={formData.tipo_sanguineo}
                    onChange={(e) => setFormData({ ...formData, tipo_sanguineo: e.target.value })}
                  >
                    <option value="">Desconhecido</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Alergias:</label>
                  <input
                    type="text"
                    value={formData.alergias}
                    onChange={(e) => setFormData({ ...formData, alergias: e.target.value })}
                    placeholder="Ex: Nenhuma, Penicilina..."
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div className="form-group">
                  <label>Nome (Emergência):</label>
                  <input
                    type="text"
                    value={formData.contato_nome}
                    onChange={(e) => setFormData({ ...formData, contato_nome: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Telefone (Emergência):</label>
                  <input
                    type="text"
                    value={formData.telefone_emergencia}
                    onChange={(e) => setFormData({ ...formData, telefone_emergencia: e.target.value })}
                  />
                </div>
              </div>

              <div className="modal-actions" style={{ marginTop: "20px" }}>
                <button type="button" className="btn-cancel" onClick={() => setModalAberto(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-save">
                  <FaSave /> Salvar Alterações
                </button>
              </div>
            </form>

          </div>
        </div>
      )}
    </div>
  );
};

export default EdicaoAlunos;