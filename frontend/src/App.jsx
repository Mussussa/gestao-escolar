import { BrowserRouter as Router, Routes, Route, NavLink, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Configuracoes from "./pages/Configuracoes";
import DiretorDashboard from "./pages/DiretorDashboard";
import PainelProfessor from "./pages/PainelProfessor";
import Home from "./pages/Home";
import StatusMatricula from "./pages/StatusMatricula";
import GestaoMatriculas from "./pages/GestaoMatriculas";
import ProtectedRoute from "./components/ProtectedRoute";
import Inscricao from "./pages/Inscricao";
import "./App.css";

function App() {
  const userJson = localStorage.getItem("usuario");
  const user = userJson ? JSON.parse(userJson) : null;

  return (
    <Router>

                <NavLink to="/" className="nav-link">🏠 Início</NavLink>
          <NavLink to="/inscricao" className="nav-link">📝 Inscrição</NavLink>
          <NavLink to="/login" className="nav-link">🔐 Login</NavLink>

      {/* O Menu só aparece se houver usuário logado */}
      {user && (
        <nav className="navbar no-print">

          {user.role === "configuracoes" && (
            <NavLink to="/configuracoes" className="nav-link">⚙️ Estrutura</NavLink>
          )}

          {user.role === "admin" && (
            <>
              <NavLink to="/diretor" className="nav-link">📊 Painel Direção</NavLink>
              <NavLink to="/diretor/matriculas" className="nav-link">🔔 Pendências</NavLink>
            </>
          )}
          {user.role === "matricula" && (
            <>
              <NavLink to="/diretor/matriculas" className="nav-link">🔔 Pendências</NavLink>
            </>
          )}
  
          {user.role === "professor" && (
            <NavLink to="/professor" className="nav-link">📝 Meu Diário</NavLink>
          )}

          {/* Role corrigida para bater com seu backend */}
          {user.role === "aluno" && (
            <NavLink to="/status-matricula" className="nav-link">🎓 Minha Matrícula</NavLink>
          )}

          <button
            onClick={() => {
              localStorage.clear();
              window.location.href = "/";
            }}
            className="nav-link btn-sair"
            style={{ marginLeft: "auto", background: "transparent", border: "none", color: "white", cursor: "pointer" }}
          >
            Sair
          </button>
        </nav>
      )}

      <div className="content">
        <Routes>
          {/* ROTAS PÚBLICAS (Acessíveis sem login) */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/inscricao" element={<Inscricao />} />

          {/* ROTA DO ALUNO (PROTEGIDA) */}
          <Route
            path="/status-matricula"
            element={
              <ProtectedRoute allowedRoles={["pendente"]}>
                <StatusMatricula usuarioId={user?.id} />
              </ProtectedRoute>
            }
          />

          {/* ROTA DO DIRETOR (PROTEGIDA) */}
          <Route
            path="/diretor/matriculas"
            element={
              <ProtectedRoute allowedRoles={["matricula", "admin"]}>
                <GestaoMatriculas />
              </ProtectedRoute>
            }
          />

          <Route
            path="/diretor"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <DiretorDashboard />
              </ProtectedRoute>
            }
          />

          {/* ROTA DAS CONFIGURAÇÕES */}
          <Route
            path="/configuracoes"
            element={
              <ProtectedRoute allowedRoles={["configuracoes"]}>
                <Configuracoes />
              </ProtectedRoute>
            }
          />

          {/* ROTA DO PROFESSOR */}
          <Route
            path="/professor"
            element={
              <ProtectedRoute allowedRoles={["professor"]}>
                <PainelProfessor professorId={user?.contextoId} />
              </ProtectedRoute>
            }
          />

          {/* Redirecionamento se tentar acessar rota inexistente */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;