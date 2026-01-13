import { useState, useEffect } from 'react';
import api from '../api/api';
import '../styler/Diretor.css';

const DiretorDashboard = () => {
  const [cursos, setCursos] = useState([]);
  const [professores, setProfessores] = useState([]);
  const [mensagem, setMensagem] = useState('');

  // Dentro do seu componente DiretorDashboard
const [formTurma, setFormTurma] = useState({
  nome: '',
  cursoId: '',     // Vai guardar o UUID do curso
  professorId: '', // Vai guardar o UUID do professor
  turno: 'Manhã',
  ano_lectivo: 2026
});

// A função de criar turma deve usar o formTurma que definimos acima
const handleCriarTurma = async (e) => {
  e.preventDefault();
  try {
    const res = await api.post('/diretor/turmas', formTurma); // Enviando o estado correto
    setMensagem(`Turma ${res.data.nome} criada com sucesso!`);
  } catch (err) {
    setMensagem("Erro: " + (err.response?.data?.erro || "Erro na conexão"));
  }
};

  // 1. Carregar Cursos e Professores assim que a página abrir
  useEffect(() => {
    const buscarDadosIniciais = async () => {
      try {
        const [resCursos, resProfs] = await Promise.all([
          api.get('/diretor/cursos'),
          api.get('/diretor/professores')
        ]);
        setCursos(resCursos.data);
        setProfessores(resProfs.data);
      } catch (err) {
        console.error("Erro ao carregar dados para o formulário", err);
      }
    };
    buscarDadosIniciais();
  }, []);

 

  return (
    <div className="diretor-container">
      <h2>🔨Diretor: Criar Nova Turma</h2>

      <form onSubmit={handleCriarTurma}>
        <div className="form-group">
          <label>Nome da Turma:</label>
          <input 
            type="text" 
            onChange={e => setFormTurma({...formTurma, nome: e.target.value})} 
            required 
          />
        </div>

        <div className="form-group">
          <label>Vincular a um Curso:</label>
          <select 
            onChange={e => setFormTurma({...formTurma, cursoId: e.target.value})} 
            required
          >
            <option value="">Selecione o Curso...</option>
            {cursos.map(curso => (
              <option key={curso.id} value={curso.id}>
                {curso.nome} {/* Exibe o Nome, mas o valor é o UUID */}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Designar Professor Regente:</label>
          <select 
            onChange={e => setFormTurma({...formTurma, professorId: e.target.value})}
          >
            <option value="">Selecione o Professor...</option>
            {professores.map(prof => (
              <option key={prof.id} value={prof.id}>
                {prof.nome}
              </option>
            ))}
          </select>
        </div>

        <button type="submit">Finalizar Criação de Turma</button>
      </form>
      
      {mensagem && <p className="status-msg">{mensagem}</p>}
    </div>
  );
};

export default DiretorDashboard;