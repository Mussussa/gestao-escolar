export const calcularStatusAluno = (notas, configuracoes, notaExame = null) => {
  // 1. Calcular Média de Frequência (MF) baseada nos pesos
  let somaPonderada = 0;
  
  configuracoes.forEach(conf => {
    const nota = notas.find(n => n.configuracaoId === conf.id);
    if (nota) {
      somaPonderada += (parseFloat(nota.valor) * (conf.peso / 100));
    }
  });

  const mf = parseFloat(somaPonderada.toFixed(2));
  let situacao = mf >= 10 ? "Admitido" : "Excluído";
  
  // 2. Regra de Exame
  let statusFinal = situacao;
  if (situacao === "Admitido" && notaExame !== null) {
    statusFinal = notaExame >= 10 ? "Aprovado" : "Reprovado";
  }

  return { mf, situacao, statusFinal };
};