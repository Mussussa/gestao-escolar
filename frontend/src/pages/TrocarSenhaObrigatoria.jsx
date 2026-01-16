import { useState } from "react";
import api from "../api/api";

const TrocarSenhaObrigatoria = ({ onSucesso }) => {
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [erro, setErro] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (novaSenha !== confirmar) return setErro("As senhas não coincidem.");

    try {
      await api.post("/auth/alterar-senha-obrigatoria", { novaSenha });
      
      // Atualiza o localStorage para o sistema saber que já trocou
      const user = JSON.parse(localStorage.getItem("usuario"));
      user.deve_alterar_senha = false;
      localStorage.setItem("usuario", JSON.stringify(user));
      
      alert("Senha alterada com sucesso!");
      onSucesso(); // Função para recarregar ou liberar o painel
    } catch (err) {
      setErro("Erro ao trocar senha. Tente novamente.");
    }
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <h3>🔒 Primeiro Acesso: Troca de Senha</h3>
        <p>Por segurança, você deve alterar a senha temporária criada pela direção.</p>
        <form onSubmit={handleSubmit}>
          <input 
            type="password" 
            placeholder="Nova Senha" 
            value={novaSenha} 
            onChange={e => setNovaSenha(e.target.value)} 
            required 
            style={styles.input}
          />
          <input 
            type="password" 
            placeholder="Confirme a Nova Senha" 
            value={confirmar} 
            onChange={e => setConfirmar(e.target.value)} 
            required 
            style={styles.input}
          />
          {erro && <p style={{color: 'red'}}>{erro}</p>}
          <button type="submit" style={styles.btn}>Salvar Nova Senha</button>
        </form>
      </div>
    </div>
  );
};

const styles = {
  overlay: { position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
  modal: { background: 'white', padding: '30px', borderRadius: '8px', maxWidth: '400px', textAlign: 'center' },
  input: { width: '100%', padding: '10px', margin: '10px 0', borderRadius: '4px', border: '1px solid #ccc' },
  btn: { width: '100%', padding: '10px', backgroundColor: '#27ae60', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }
};

export default TrocarSenhaObrigatoria;