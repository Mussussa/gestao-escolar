import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/api";
import "../styler/professor.css"; // Reaproveitando estilos base ou crie um login.css

const Login = () => {
  const [username, setUsername] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErro("");

    try {
      const response = await api.post("/auth/login", { username, senha });

      const { token, usuario } = response.data;

      // Salva no localStorage para o sistema reconhecer o acesso
      localStorage.setItem("token", token);
      localStorage.setItem("usuario", JSON.stringify(usuario));

      // Redirecionamento baseado no papel (Role)
      if (usuario.role === "configuracoes") {
        navigate("/configuracoes");
      } else if (usuario.role === "admin") {
        navigate("/diretor");
      } else if (usuario.role === "pendente") {
        navigate("/status-matricula");
      } else if (usuario.role === "matricula") {
        navigate("/diretor/matriculas");
      } else if (usuario.role === "aluno") {
        navigate("/dashboard-aluno");
      }  else if (usuario.role === "propina") {
        navigate("/propinas");
      } else {
        navigate("/professor");
      }

      // Recarrega a página para atualizar a Navbar no App.jsx
      window.location.reload();
    } catch (err) {
      setErro(
        err.response?.data?.erro ||
          "Falha na autenticação. Verifique os dados.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container" style={styles.container}>
      <div className="login-card" style={styles.card}>
        <h2 style={styles.title}>Sistema Escolar</h2>
        <p style={styles.subtitle}>Entre com suas credenciais</p>

        {erro && <div style={styles.error}>{erro}</div>}

        <form onSubmit={handleLogin} style={styles.form}>
          <div style={styles.inputGroup}>
            <label>Usuário:</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              style={styles.input}
              placeholder="Digite seu username"
            />
          </div>

          <div style={styles.inputGroup}>
            <label>Senha:</label>
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
              style={styles.input}
              placeholder="********"
            />
          </div>

          <button type="submit" disabled={loading} style={styles.button}>
            {loading ? "Verificando..." : "Entrar no Sistema"}
          </button>
        </form>
      </div>
    </div>
  );
};

// Estilos rápidos para teste (você pode mover para um .css depois)
const styles = {
  container: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    height: "100vh",
    backgroundColor: "#f4f7f6",
  },
  card: {
    background: "white",
    padding: "40px",
    borderRadius: "12px",
    boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
    width: "100%",
    maxWidth: "400px",
    textAlign: "center",
  },
  title: { margin: "0 0 10px 0", color: "#2c3e50" },
  subtitle: { color: "#7f8c8d", marginBottom: "25px" },
  form: { textAlign: "left" },
  inputGroup: { marginBottom: "20px" },
  input: {
    width: "100%",
    padding: "12px",
    marginTop: "5px",
    borderRadius: "6px",
    border: "1px solid #ddd",
    boxSizing: "border-box",
  },
  button: {
    width: "100%",
    padding: "12px",
    backgroundColor: "#2c3e50",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    fontWeight: "bold",
  },
  error: {
    backgroundColor: "#fadbd8",
    color: "#e74c3c",
    padding: "10px",
    borderRadius: "6px",
    marginBottom: "20px",
    fontSize: "14px",
  },
};

export default Login;
