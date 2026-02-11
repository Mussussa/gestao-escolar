import { useState } from "react";
import api from "../api/api";
import "../styler/senha.css";

const TrocarSenhaObrigatoria = ({ onSucesso }) => {
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [erro, setErro] = useState("");

  // Função de Validação
  const validarSenhaForte = (senha) => {
    // Critérios: Mínimo 8 caracteres, letras maiúsculas, minúsculas, números e símbolos
    const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return regex.test(senha);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro(""); // Limpa erros anteriores

    // 1. Validação de coincidência
    if (novaSenha !== confirmar) {
      return setErro("As senhas não coincidem.");
    }

    // 2. Validação de força
    if (!validarSenhaForte(novaSenha)) {
      return setErro(
        "A senha deve ter pelo menos 8 caracteres, incluindo letras maiúsculas, minúsculas, números e um símbolo."
      );
    }

    try {
      await api.post("/auth/alterar-senha-obrigatoria", { 
        senhaAtual, 
        novaSenha 
      });

      const user = JSON.parse(localStorage.getItem("usuario"));
      user.deve_alterar_senha = false;
      localStorage.setItem("usuario", JSON.stringify(user));

      alert("Senha alterada com sucesso!");
      onSucesso();
    } catch (err) {
      console.error("Erro ao trocar senha:", err);
      setErro(err.response?.data?.erro || "Erro ao trocar senha.");
    }
  };

  return (
    <div className="senha-overlay">
      <div className="senha-modal card-animado">
        <h3>Primeiro Acesso: Troca de Senha</h3>
        <p>Por segurança, use uma senha forte.</p>

        <form onSubmit={handleSubmit}>
          <input
            type="password"
            placeholder="Senha Atual"
            value={senhaAtual}
            onChange={(e) => setSenhaAtual(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Nova Senha"
            step={{
              board : '5px'
            }}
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

          {erro && <p className="error-text" style={{ color: 'red', fontSize: '0.8rem' }}>{erro}</p>}

          <button type="submit" className="btn-save-all">
            Salvar Nova Senha
          </button>
        </form>
      </div>
    </div>
  );
};

export default TrocarSenhaObrigatoria;