import {
  BrowserRouter as Router,
  Routes,
  Route,
  NavLink,
  Navigate,
} from "react-router-dom";

// Ícones Profissionais
import {
  FaHome,
  FaUserPlus,
  FaLock,
  FaCogs,
  FaChartBar,
  FaBell,
  FaClipboardList,
  FaChalkboardTeacher,
  FaMoneyBillWave,
  FaUserGraduate,
  FaCalendarAlt,
  FaSignOutAlt,
} from "react-icons/fa";

import Login from "./pages/Login";
import Configuracoes from "./pages/Configuracoes";
import DiretorDashboard from "./pages/DiretorDashboard";
import PainelProfessor from "./pages/PainelProfessor";
import Home from "./pages/Home";
import StatusMatricula from "./pages/StatusMatricula";
import GestaoMatriculas from "./pages/GestaoMatriculas";
import ProtectedRoute from "./components/ProtectedRoute";
import Inscricao from "./pages/Inscricao";
import DashboardAluno from "./pages/DashboardAluno";
import PainelPropinas from "./pages/PainelPropinas";
import "./App.css";

function App() {
  const userJson = localStorage.getItem("usuario");
  const user = userJson ? JSON.parse(userJson) : null;

  // Estilo auxiliar para alinhar ícone e texto
  const iconStyle = {
    marginRight: "8px",
    fontSize: "1.1em",
    verticalAlign: "middle",
  };

  return (
    <Router>
      {/* Navbar Pública */}
      {!user && (
      <nav className="navbar-public no-print">
        <NavLink to="/" className="nav-link">
          <FaHome style={iconStyle} /> Início
        </NavLink>
        <NavLink to="/inscricao" className="nav-link">
          <FaUserPlus style={iconStyle} /> Inscrição
        </NavLink>
        
          <NavLink to="/login" className="nav-link">
            <FaLock style={iconStyle} /> Login
          </NavLink>
        
      </nav>
      )}

      {/* O Menu Principal (Privado) */}
      {user && (
        <nav className="navbar no-print">
          {user.role === "configuracoes" && (
            <NavLink to="/configuracoes" className="nav-link">
              <FaCogs style={iconStyle} /> Estrutura
            </NavLink>
          )}

          {(user.role === "admin" || user.role === "diretor") && (
            <>
              <NavLink to="/diretor" className="nav-link">
                <FaChartBar style={iconStyle} /> Painel Direção
              </NavLink>
              <NavLink to="/diretor/matriculas" className="nav-link">
                <FaBell style={iconStyle} /> Pendências
              </NavLink>
            </>
          )}

          {(user.role === "matricula" || user.role === "admin") && (
            <NavLink to="/diretor/matriculas" className="nav-link">
              <FaClipboardList style={iconStyle} /> Gestão de Matrículas
            </NavLink>
          )}

          {user.role === "professor" && (
            <NavLink to="/professor" className="nav-link">
              <FaChalkboardTeacher style={iconStyle} /> Meu Diário
            </NavLink>
          )}

          {/* AJUSTE AQUI: Role 'propina' ou 'admin' podem ver o financeiro */}
          {(user.role === "propina" || user.role === "admin") && (
            <NavLink to="/propinas" className="nav-link">
              <FaMoneyBillWave style={iconStyle} /> Gestão Financeira
            </NavLink>
          )}

          {user.role === "aluno" && (
            <>
              <NavLink to="/dashboard-aluno" className="nav-link">
                <FaUserGraduate style={iconStyle} /> Meu Painel
              </NavLink>
              <NavLink to="/meu-horario" className="nav-link">
                <FaCalendarAlt style={iconStyle} /> Horário
              </NavLink>
            </>
          )}

          <button
            onClick={() => {
              localStorage.clear();
              window.location.href = "/";
            }}
            className="nav-link btn-sair"
          >
            <FaSignOutAlt /> Sair
          </button>
        </nav>
      )}

      <div className="content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/inscricao" element={<Inscricao />} />

          {/* ROTA DO ALUNO PENDENTE */}
          <Route
            path="/status-matricula"
            element={
              <ProtectedRoute allowedRoles={["pendente"]}>
                <StatusMatricula usuarioId={user?.id} />
              </ProtectedRoute>
            }
          />

          {/* GESTÃO DE MATRÍCULAS */}
          <Route
            path="/diretor/matriculas"
            element={
              <ProtectedRoute allowedRoles={["matricula", "admin"]}>
                <GestaoMatriculas />
              </ProtectedRoute>
            }
          />

          {/* DASHBOARD DO ALUNO */}
          <Route
            path="/dashboard-aluno"
            element={
              <ProtectedRoute allowedRoles={["aluno"]}>
                <DashboardAluno />
              </ProtectedRoute>
            }
          />

          {/* PAINEL DE PROPINAS */}
          <Route
            path="/propinas"
            element={
              <ProtectedRoute allowedRoles={["propina", "admin"]}>
                <PainelPropinas />
              </ProtectedRoute>
            }
          />

          {/* PAINEL DA DIREÇÃO */}
          <Route
            path="/diretor"
            element={
              <ProtectedRoute allowedRoles={["admin", "diretor"]}>
                <DiretorDashboard />
              </ProtectedRoute>
            }
          />

          {/* CONFIGURAÇÕES DO SISTEMA */}
          <Route
            path="/configuracoes"
            element={
              <ProtectedRoute allowedRoles={["configuracoes", "admin"]}>
                <Configuracoes />
              </ProtectedRoute>
            }
          />

          {/* PAINEL DO PROFESSOR */}
          <Route
            path="/professor"
            element={
              <ProtectedRoute allowedRoles={["professor"]}>
                <PainelProfessor professorId={user?.contextoId} />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
