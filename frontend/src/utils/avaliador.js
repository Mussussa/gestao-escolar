export const calcularStatusAluno = (
  notas, 
  configuracoes, 
  totalPresencas = 0, 
  aulasPlanejadas = 30
) => {
  // 1. Cálculo da Frequência
  const aulas = Number(aulasPlanejadas) || 1; 
  const percPresenca = (Number(totalPresencas) / aulas) * 100;
  const reprovadoPorFaltas = percPresenca < 50;

  // 2. Separar notas normais das reavaliações
  const notasNormais = notas.filter(n => !n.tipo || n.tipo === "TESTE");
  const notaReav1 = notas.find(n => n.tipo === "REAVALIACAO_1")?.valor;
  const notaReav2 = notas.find(n => n.tipo === "REAVALIACAO_2")?.valor;

  // 3. Cálculo da MF (Média em Percentagem) apenas com notas normais
  const notasOrdenadas = [...notasNormais]
    .filter(n => n.valor !== null && n.valor !== undefined && n.valor !== "")
    .sort((a, b) => Number(b.valor) - Number(a.valor));

  let somaPonderada = 0;
  configuracoes.forEach((conf, index) => {
    const nota = notasOrdenadas[index]; 
    if (nota) {
      somaPonderada += (Number(nota.valor) * (Number(conf.peso) / 100));
    }
  });

  const mf = somaPonderada; 
  
  // Verifica se há alguma nota normal abaixo de 80%
  const temNotaBaixa = notasNormais.some(n => Number(n.valor) < 80);
  // Verifica se o professor já lançou todas as notas normais
  const faltamTestes = notasNormais.length < configuracoes.length;

  // 4. Critérios de Aprovação com Reavaliações
  let situacao = "";
  let statusFinal = "";
  let precisaReavaliacao = false;

  if (reprovadoPorFaltas) {
    situacao = "Excluído (Faltas)";
    statusFinal = `Não alcançou (Faltas ${100 - percPresenca.toFixed(0)}%)`;
  } 
  else if (faltamTestes) {
    // Se ainda faltam lançar testes, mostramos apenas a média parcial
    situacao = "Pendente";
    statusFinal = `Pendente (${mf.toFixed(0)}%)`;
  } 
  else {
    // Se fez todos os testes, não teve notas baixas e a média é >= 80
    if (!temNotaBaixa && mf >= 80) {
      situacao = "Alcançou";
      statusFinal = `Alcançou (${mf.toFixed(0)}%)`;
    } else {
      // Se caiu aqui, teve nota < 80 ou média < 80. Precisa de Reavaliação!
      precisaReavaliacao = true;
      situacao = "Não alcançou";

      if (notaReav2 !== undefined) {
        if (Number(notaReav2) >= 80) {
          statusFinal = `Alcançou (2ª Reav: ${Number(notaReav2).toFixed(0)}%)`;
        } else {
          situacao = "Permanente";
          statusFinal = "Permanente";
        }
      } else if (notaReav1 !== undefined) {
        if (Number(notaReav1) >= 80) {
          statusFinal = `Alcançou (1ª Reav: ${Number(notaReav1).toFixed(0)}%)`;
        } else {
          statusFinal = "Não alcançou (Falta 2ª Reav)";
        }
      } else {
        statusFinal = "Não alcançou (Falta 1ª Reav)";
      }
    }
  }

  return { 
    mf: mf.toFixed(0), 
    situacao, 
    statusFinal, 
    percPresenca: percPresenca.toFixed(0),
    precisaReavaliacao // Flag para o Frontend saber se deve abrir as caixas de reavaliação
  };
};