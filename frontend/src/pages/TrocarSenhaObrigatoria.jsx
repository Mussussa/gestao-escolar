import { useState } from "react";
import api from "../api/api";
import "../styler/professor.css";

const TrocarSenhaObrigatoria = ({ onSucesso }) => {
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [erro, setErro] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (novaSenha !== confirmar) return setErro("As senhas não coincidem.");

    try {
      await api.post("/auth/alterar-senha-obrigatoria", { novaSenha });

      const user = JSON.parse(localStorage.getItem("usuario"));
      user.deve_alterar_senha = false;
      localStorage.setItem("usuario", JSON.stringify(user));

      alert("Senha alterada com sucesso!");
      onSucesso();
    } catch (err) {
      setErro("Erro ao trocar senha. Tente novamente.");
    }
  };

  return (
    <div className="senha-overlay">
      <div className="senha-modal card-animado">
        <h3>Primeiro Acesso: Troca de Senha</h3>
        <p>Por segurança, altere a senha temporária fornecida pela direção.</p>

        <form onSubmit={handleSubmit}>
          <input
            type="password"
            placeholder="Nova Senha"
            value={novaSenha}
            onChange={(e) => setNovaSenha(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Confirmar Nova Senha"
            value={confirmar}
            onChange={(e) => setConfirmar(e.target.value)}
            required
          />

          {erro && <p className="error-text">{erro}</p>}

          <button type="submit" className="btn-save-all">
            Salvar Nova Senha
          </button>
        </form>
      </div>
    </div>
  );
};

export default TrocarSenhaObrigatoria;
