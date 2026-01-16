import {
  BrowserRouter as Router,
  Routes,
  Route,
  NavLink,
  Navigate,
} from "react-router-dom";

// Importação das Páginas (Conforme sua estrutura de pastas)
import Login from "./pages/Login"; // Certifique-se de que este arquivo existe em /pages
import Configuracoes from "./pages/Configuracoes";
import DiretorDashboard from "./pages/DiretorDashboard";
import PainelProfessor from "./pages/PainelProfessor";
import Home from "./pages/Home";

// Importação de Componentes
import ProtectedRoute from "./components/ProtectedRoute";

import "./App.css";

function App() {
  // Recupera o usuário logado
  const userJson = localStorage.getItem("usuario");
  const user = userJson ? JSON.parse(userJson) : null;

  return (
    <Router>
      {user && (
        <nav className="navbar no-print">
          {/* VISÃO DO DONO DO SISTEMA: Acesso apenas ao módulo técnico */}
          {user.role === "configuracoes" && (
            <NavLink to="/configuracoes" className="nav-link">
              ⚙️ Estrutura do Sistema
            </NavLink>
          )}

          {/* VISÃO DO DIRETOR: Gestão da Escola */}
          {user.role === "admin" && (
            <NavLink to="/diretor" className="nav-link">
              📊 Painel Direção
            </NavLink>
          )}

          {/* VISÃO DO PROFESSOR: Diário de Classe */}
          {user.role === "professor" && (
            <NavLink to="/professor" className="nav-link">
              📝 Meu Diário
            </NavLink>
          )}

          <button
            onClick={() => {
              localStorage.clear();
              window.location.href = "/login";
            }}
            className="nav-link btn-sair"
            style={{
              marginLeft: "auto",
              background: "transparent",
              border: "none",
              color: "white",
              cursor: "pointer",
            }}
          >
            Sair
          </button>
        </nav>
      )}

      <div className="content">
        <Routes>
          {/* Rota Pública */}
          <Route path="/login" element={<Login />} />

          {/* ROTA DO DONO (CONFIGURAÇÕES TÉCNICAS) */}
          <Route
            path="/configuracoes"
            element={
              <ProtectedRoute allowedRoles={["configuracoes"]}>
                <Configuracoes />
              </ProtectedRoute>
            }
          />

          {/* ROTA DO DIRETOR (ADMINISTRAÇÃO ESCOLAR) */}
          <Route
            path="/diretor"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <DiretorDashboard />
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

          {/* Redirecionamento Inteligente no Início */}
          <Route
            path="/"
            element={user ? <Home /> : <Navigate to="/login" />}
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
