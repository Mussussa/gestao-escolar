import React, { useEffect, useState } from "react";
import api from "../api/api";
import "../styler/edicao-alunos.css"; // <-- IMPORTANTE: O novo CSS
import { FaEdit, FaSearch, FaTimes, FaSave } from "react-icons/fa";

const EdicaoAlunos = () => {
  const [alunos, setAlunos] = useState([]);
  const [busca, setBusca] = useState("");
  const [mensagem, setMensagem] = useState({ texto: "", tipo: "" });

  const [modalAberto, setModalAberto] = useState(false);
  const [alunoSelecionado, setAlunoSelecionado] = useState(null);
  
  const [formData, setFormData] = useState({
    numero_matricula: "",
    nome: "",
    contacto: "",
    tipo_sanguineo: "",
    alergias: "",
    telefone_emergencia: "",
    contato_nome: ""
  });

  const pesquisarAlunos = async () => {
    try {
      const res = await api.get(`/matricula/busca-global?q=${busca}`);
      setAlunos(res.data);
    } catch (error) {
      console.error("Erro ao buscar alunos:", error);
    }
  };

  useEffect(() => {
    pesquisarAlunos(); 
  }, []);

  useEffect(() => {
    if (mensagem.texto) {
      const timer = setTimeout(() => setMensagem({ texto: "", tipo: "" }), 4000);
      return () => clearTimeout(timer);
    }
  }, [mensagem]);

  const abrirModalEditar = async (idAluno) => {
    try {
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

  const salvarEdicao = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put(`/matricula/editar-dados/${alunoSelecionado}`, formData);
      setMensagem({ texto: `✅ ${res.data.mensagem}`, tipo: "sucesso" });
      setModalAberto(false);
      pesquisarAlunos(); 
    } catch (error) {
      const erroServidor = error.response?.data?.erro || "Erro ao salvar alterações.";
      setMensagem({ texto: `❌ ${erroServidor}`, tipo: "erro" });
    }
  };

  return (
    <div className="edicao-container">
      {mensagem.texto && (
        <div className={`alerta-sistema ${mensagem.tipo}`}>
          {mensagem.texto}
        </div>
      )}

      <h2>✏️ Edição de Dados Biométricos e Matrícula</h2>
      
      {/* Barra de Pesquisa */}
      <div className="search-bar-wrapper">
        <input
          type="text"
          className="input-busca"
          placeholder="Buscar por nome ou matrícula..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && pesquisarAlunos()}
        />
        <button className="btn-primary" onClick={pesquisarAlunos}>
          <FaSearch /> Buscar
        </button>
      </div>

      {/* Tabela de Alunos com Wrapper para Responsividade */}
      <div className="table-wrapper">
        <table className="edicao-table">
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
                <td><strong>{aluno.numero_matricula || "Sem Matrícula"}</strong></td>
                <td>{aluno.nome}</td>
                <td>{aluno.curso || "N/A"}</td>
                <td>
                  <button className="btn-editar" onClick={() => abrirModalEditar(aluno.id)}>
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
      </div>

      {/* MODAL DE EDIÇÃO */}
      {modalAberto && (
        <div className="modal-overlay">
          <div className="modal-content-custom">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3>Editar Dados do Aluno</h3>
              <button onClick={() => setModalAberto(false)} className="btn-remove-small">
                <FaTimes />
              </button>
            </div>
            
            <form onSubmit={salvarEdicao}>
              <div className="form-grid" style={{ marginTop: "15px" }}>
                
                <div className="form-group form-group-full">
                  <label>Número de Matrícula (ID):</label>
                  <input
                    type="text"
                    maxLength={5}
                    value={formData.numero_matricula}
                    onChange={(e) => setFormData({ ...formData, numero_matricula: e.target.value.replace(/\D/g, "") })}
                    required
                  />
                </div>

                <div className="form-group form-group-full">
                  <label>Nome Completo:</label>
                  <input
                    type="text"
                    value={formData.nome}
                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group form-group-full">
                  <label>Contacto Pessoal:</label>
                  <input
                    type="text"
                    value={formData.contacto}
                    onChange={(e) => setFormData({ ...formData, contacto: e.target.value })}
                  />
                </div>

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

              <div className="modal-actions">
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