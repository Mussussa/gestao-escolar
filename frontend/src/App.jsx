import {
  BrowserRouter as Router,
  Routes,
  Route,
  NavLink,
  useParams,
} from "react-router-dom";

import Configuracoes from "./pages/Configuracoes";
import DiretorDashboard from "./pages/DiretorDashboard";



import "./App.css";



function App() {
  return (
    <Router>
      <nav className="navbar no-print">
        
        <NavLink to="/configuracoes" className="nav-link">
          Configurações
        </NavLink>
        <NavLink to="/diretor" className="nav-link">
          Diretor
        </NavLink>
        hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh
        
      
      </nav>

      <div className="content">
        <Routes>
          
          <Route path="/configuracoes" element={<Configuracoes />} />
          <Route path="/diretor" element={<DiretorDashboard />} />
      
        </Routes>
      </div>
    </Router>
  );
}

export default App;
