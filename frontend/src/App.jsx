import {
  BrowserRouter as Router,
  Routes,
  Route,
  NavLink,
  Navigate,
} from "react-router-dom";

// Ícones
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
  FaSignOutAlt,
  FaHistory,
  FaFileInvoiceDollar,
} from "react-icons/fa";

// Páginas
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
import HistoricoAcademico from "./pages/HistoricoAcademico";
import MeusPagamentos from "./pages/MeusPagamentos";
import HistoricoAluno from "./pages/HistoricoAluno";
import AlterarSenha from "./pages/TrocarSenhaObrigatoria";
import EsqueciSenha from "./pages/EsqueciSenha";
import RedefinirSenha from "./pages/RedefinirSenha";

import "./App.css";

function App() {
  const userJson = localStorage.getItem("usuario");
  const user = userJson ? JSON.parse(userJson) : null;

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
          <NavLink to="/" className="nav-link"><FaHome style={iconStyle} /> Início</NavLink>
          <NavLink to="/inscricao" className="nav-link"><FaUserPlus style={iconStyle} /> Inscrição</NavLink>
          <NavLink to="/login" className="nav-link"><FaLock style={iconStyle} /> Login</NavLink>
        </nav>
      )}

      {/* Menu Principal (Privado) */}
      {user && (
        <nav className="navbar no-print">
          {user.role === "configuracoes" && (
            <NavLink to="/configuracoes" className="nav-link"><FaCogs style={iconStyle} /> Estrutura</NavLink>
          )}

          {(user.role === "admin" || user.role === "diretor") && (
            <>
              <NavLink to="/diretor" className="nav-link"><FaChartBar style={iconStyle} /> Painel Direção</NavLink>
              {/* <NavLink to="/diretor/matriculas" className="nav-link"><FaBell style={iconStyle} /> Pendências</NavLink> */}
            </>
          )}

          {(user.role === "matricula" || user.role === "admin") && (
            <>
              <NavLink to="/diretor/matriculas" className="nav-link"><FaClipboardList style={iconStyle} /> Gestão de Matrículas</NavLink>
              <NavLink to="/diretor/historicoAluno" className="nav-link"><FaHistory style={iconStyle} /> Histórico Acadêmico</NavLink>
            </>
          )}

          {user.role === "professor" && (
            <NavLink to="/professor" className="nav-link"><FaChalkboardTeacher style={iconStyle} /> Meu Diário</NavLink>
          )}

          {(user.role === "propina" || user.role === "admin") && (
            <NavLink to="/propinas" className="nav-link"><FaMoneyBillWave style={iconStyle} /> Gestão Financeira</NavLink>
          )}

          {user.role === "aluno" && (
            <>
              <NavLink to="/dashboard-aluno" className="nav-link"><FaUserGraduate style={iconStyle} /> Painel Geral</NavLink>
              <NavLink to="/historico-academico" className="nav-link"><FaHistory style={iconStyle} /> Notas e Faltas</NavLink>
              <NavLink to="/meus-pagamentos" className="nav-link"><FaFileInvoiceDollar style={iconStyle} /> Minhas Propinas</NavLink>
            </>
          )}

          {/* Link comum para alterar senha quando logado */}
          <NavLink to="/alterar-senha" className="nav-link">
            <FaLock style={iconStyle} /> Alterar Senha
          </NavLink>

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
          {/* Rotas Públicas */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/inscricao" element={<Inscricao />} />
          <Route path="/esqueceu-senha" element={<EsqueciSenha />} />
          <Route path="/redefinir-senha/:token" element={<RedefinirSenha />} />

          {/* Alterar Senha (Logado) - Adicionado roles que faltavam */}
          <Route
            path="/alterar-senha"
            element={
              <ProtectedRoute allowedRoles={["aluno", "configuracoes", "admin", "matricula", "propina", "professor", "diretor"]}>
                <AlterarSenha usuarioId={user?.id} />
              </ProtectedRoute>
            }
          />

          {/* Rota Pendente */}
          <Route
            path="/status-matricula"
            element={
              <ProtectedRoute allowedRoles={["pendente", "aluno"]}>
                <StatusMatricula usuarioId={user?.id} />
              </ProtectedRoute>
            }
          />

          {/* Áreas Privadas */}
          <Route path="/dashboard-aluno" element={<ProtectedRoute allowedRoles={["aluno"]}><DashboardAluno /></ProtectedRoute>} />
          <Route path="/historico-academico" element={<ProtectedRoute allowedRoles={["aluno", "admin"]}><HistoricoAcademico /></ProtectedRoute>} />
          <Route path="/meus-pagamentos" element={<ProtectedRoute allowedRoles={["aluno"]}><MeusPagamentos /></ProtectedRoute>} />
          <Route path="/propinas" element={<ProtectedRoute allowedRoles={["propina", "admin"]}><PainelPropinas /></ProtectedRoute>} />
          <Route path="/diretor/matriculas" element={<ProtectedRoute allowedRoles={["matricula", "admin", "diretor"]}><GestaoMatriculas /></ProtectedRoute>} />
          <Route path="/diretor/historicoAluno" element={<ProtectedRoute allowedRoles={["matricula", "admin", "diretor"]}><HistoricoAluno /></ProtectedRoute>} />
          <Route path="/diretor" element={<ProtectedRoute allowedRoles={["admin", "diretor"]}><DiretorDashboard /></ProtectedRoute>} />
          <Route path="/professor" element={<ProtectedRoute allowedRoles={["professor"]}><PainelProfessor professorId={user?.contextoId} /></ProtectedRoute>} />
          <Route path="/configuracoes" element={<ProtectedRoute allowedRoles={["configuracoes", "admin"]}><Configuracoes /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;