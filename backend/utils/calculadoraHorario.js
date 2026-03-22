// backend/utils/calculadoraHorarios.js

const temposPorPeriodo = {
  "Manhã": { 
    1: "07:55", 
    2: "10:45" 
  },
  "Tarde": { 
    1: "13:30", 
    2: "16:15" 
  },
  "Noite": { 
    1: "18:30", 
    2: "20:40" 
  }
};

const gerarHoraInicio = (periodo, ordemTempo) => {
  // Busca a configuração do período (Manhã, Tarde ou Noite)
  const config = temposPorPeriodo[periodo] || temposPorPeriodo["Manhã"];
  
  // Retorna a hora exata do bloco (1 ou 2)
  const hora = config[ordemTempo] || config[1]; 
  
  return `${hora}:00`;
};

module.exports = { gerarHoraInicio };