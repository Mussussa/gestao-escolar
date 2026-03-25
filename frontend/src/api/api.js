import axios from 'axios';

const api = axios.create({
  // A tua URL de produção
  // baseURL: 'https://ubuntu-web-solution-hila.onrender.com/api', 
  baseURL: '/api',
  
  // Isto diz ao navegador para enviar o Cookie com o token automaticamente em todas as requisições
  withCredentials: true 
});

// --- INTERCEPTOR DE RESPOSTA ---
// Ele "escuta" o que o backend responde. Se o backend disser "Erro 401 (Sessão Expirada)", ele age.
api.interceptors.response.use(
  (response) => {
    // Se a requisição deu certo (status 200, 201, etc.), apenas devolve a resposta para o componente
    return response;
  },
  (error) => {
    // Se a requisição falhou e o erro for 401 (Token expirado ou inválido)
    if (error.response && error.response.status === 401) {
      console.warn("⚠️ Sessão expirada. A redirecionar para o login...");
      
      // Limpa os dados do utilizador (como o nome e o role) que ficaram "presos" no navegador
      localStorage.clear();
      
      // Redireciona imediatamente para a página de login, tirando a pessoa da tela "congelada"
      window.location.href = "/login";
    }
    
    // Continua a rejeitar o erro para que os teus 'catch' nos componentes ainda funcionem
    return Promise.reject(error);
  }
);

export default api;