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
  
  // 🔥 NOVO: Estados para os documentos
  const [documentosAtuais, setDocumentosAtuais] = useState([]);
  const [novoDocumentoFicheiro, setNovoDocumentoFicheiro] = useState(null);
  const [novoDocumentoTipo, setNovoDocumentoTipo] = useState("");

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
      // 1. Procurar o aluno na lista já baixada para pegar os documentos
      const alunoCompleto = alunos.find((a) => a.id === idAluno);

      // 2. Buscar os dados detalhados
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

      // 🔥 NOVO: Preencher a lista de documentos do aluno
      // Usa os documentosExtras vindos da buscaGlobal ou fallback
      if (alunoCompleto && alunoCompleto.documentosExtras) {
        setDocumentosAtuais(alunoCompleto.documentosExtras);
      } else {
        setDocumentosAtuais([]);
      }
      
      // Limpar campos de novo ficheiro
      setNovoDocumentoFicheiro(null);
      setNovoDocumentoTipo("");

      setModalAberto(true);
    } catch (error) {
      setMensagem({ texto: "⚠️ Erro ao carregar dados do aluno.", tipo: "erro" });
    }
  };

  const salvarEdicao = async (e) => {
    e.preventDefault();
    try {
      // 🔥 NOVO: Mudar de JSON para FormData porque agora pode ter Ficheiro
      const dadosEnvio = new FormData();
      
      // Adicionar campos de texto
      Object.keys(formData).forEach(key => {
        dadosEnvio.append(key, formData[key]);
      });

      // Validar e adicionar o ficheiro se houver
      if (novoDocumentoFicheiro) {
        if (!novoDocumentoTipo) {
          setMensagem({ texto: "❌ Selecione o Tipo do novo documento que está anexar.", tipo: "erro" });
          return;
        }
        dadosEnvio.append("arquivo_documento", novoDocumentoFicheiro);
        dadosEnvio.append("tipo_documento", novoDocumentoTipo);
      }

      // Enviar (o axios define o Content-Type como multipart automaticamente com FormData)
      const res = await api.put(`/matricula/editar-dados/${alunoSelecionado}`, dadosEnvio);
      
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

      {/* Tabela de Alunos */}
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
                
                {/* ... (Seus campos normais) ... */}
                <div className="form-group form-group-full">
                  <label>Número de Matrícula (ID):</label>
                  <input type="text" maxLength={5} value={formData.numero_matricula} onChange={(e) => setFormData({ ...formData, numero_matricula: e.target.value.replace(/\D/g, "") })} required />
                </div>
                <div className="form-group form-group-full">
                  <label>Nome Completo:</label>
                  <input type="text" value={formData.nome} onChange={(e) => setFormData({ ...formData, nome: e.target.value })} required />
                </div>
                <div className="form-group form-group-full">
                  <label>Contacto Pessoal:</label>
                  <input type="text" value={formData.contacto} onChange={(e) => setFormData({ ...formData, contacto: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Tipo Sanguíneo:</label>
                  <select value={formData.tipo_sanguineo} onChange={(e) => setFormData({ ...formData, tipo_sanguineo: e.target.value })}>
                    <option value="">Desconhecido</option><option value="A+">A+</option><option value="A-">A-</option><option value="B+">B+</option><option value="B-">B-</option><option value="AB+">AB+</option><option value="AB-">AB-</option><option value="O+">O+</option><option value="O-">O-</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Alergias:</label>
                  <input type="text" value={formData.alergias} onChange={(e) => setFormData({ ...formData, alergias: e.target.value })} placeholder="Ex: Nenhuma, Penicilina..." />
                </div>
                <div className="form-group">
                  <label>Nome (Emergência):</label>
                  <input type="text" value={formData.contato_nome} onChange={(e) => setFormData({ ...formData, contato_nome: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Telefone (Emergência):</label>
                  <input type="text" value={formData.telefone_emergencia} onChange={(e) => setFormData({ ...formData, telefone_emergencia: e.target.value })} />
                </div>

                {/* 🔥 NOVA ÁREA: Exibição e Envio de Documentos */}
                <div className="form-group form-group-full" style={{ borderTop: "1px solid #ddd", paddingTop: "15px", marginTop: "10px" }}>
                  <h4>📄 Documentos do Aluno</h4>
                  
                  {/* Lista de Documentos Existentes */}
                  {documentosAtuais.length > 0 ? (
                    <ul style={{ paddingLeft: "20px", marginBottom: "15px" }}>
                      {documentosAtuais.map((doc) => (
                        <li key={doc.id} style={{ marginBottom: "8px" }}>
                          <strong>{doc.tipo_documento}:</strong>{" "}
                          <a href={doc.url_arquivo} target="_blank" rel="noopener noreferrer" style={{ color: "#007bff", textDecoration: "underline" }}>
                            Ver Ficheiro ↗
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p style={{ color: "gray", fontSize: "0.9em" }}>Nenhum documento extra na base de dados.</p>
                  )}

                  {/* Upload de Novo Documento */}
                  <div style={{ background: "#f8f9fa", padding: "10px", borderRadius: "8px", marginTop: "10px" }}>
                    <h5>➕ Anexar Novo Documento</h5>
                    <div style={{ display: "flex", gap: "10px", marginTop: "8px", flexWrap: "wrap" }}>
                      <select 
                        value={novoDocumentoTipo} 
                        onChange={(e) => setNovoDocumentoTipo(e.target.value)}
                        style={{ padding: "8px", borderRadius: "4px", border: "1px solid #ccc", flex: 1, minWidth: "150px" }}
                      >
                        <option value="">Selecione o Tipo...</option>
                        <option value="BI">Bilhete de Identidade</option>
                        <option value="Certificado">Certificado de Habilitações</option>
                        <option value="Foto">Foto Tipo Passe</option>
                        <option value="Outro">Outro Documento</option>
                      </select>
                      
                      <input 
                        type="file" 
                        onChange={(e) => setNovoDocumentoFicheiro(e.target.files[0])}
                        style={{ flex: 2, minWidth: "200px" }}
                      />
                    </div>
                  </div>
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