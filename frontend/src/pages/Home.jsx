import { FaGraduationCap, FaUserShield, FaClipboardCheck } from 'react-icons/fa';
import '../styler/home.css';

const Home = () => (
  <div className="container-home">
    <div>
      <FaGraduationCap size="10vw" color="#3498db" />
    </div>
    <h1>UBUMTU - SIGE</h1>
    <h1>Bem-vindo ao Portal Acadêmico</h1>

    <p>
      Sua plataforma completa para gestão escolar, matrículas e acompanhamento financeiro.
    </p>

    <div className="hero-cards">
      <div className="hero-card">
        <FaUserShield size={30} />
        <br />
        Segurança
      </div>

      <div className="hero-card">
        <FaClipboardCheck size={30} />
        <br />
        Agilidade
      </div>
    </div>
  </div>
);

export default Home;
