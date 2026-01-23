export const calcularStatusAluno = (notas, configuracoes, notaExame = null, notaRecorrencia = null) => {
  // 1. FILTRAR E ELIMINAR NOTAS (Pega as melhores notas baseadas na quantidade de configurações)
  // Se você tem 2 configurações (Teste 1 e 2), mas lançou 3 notas, pegamos as 2 maiores.
  const notasOrdenadas = [...notas]
    .filter(n => n.valor !== null && n.valor !== undefined)
    .sort((a, b) => b.valor - a.valor); // Maior para menor

  let somaPonderada = 0;
  
  // 2. CÁLCULO DA MF (Média de Frequência)
  configuracoes.forEach((conf, index) => {
    // Pegamos a nota por posição (a melhor nota vai para o peso da primeira config, etc)
    const nota = notasOrdenadas[index]; 
    if (nota) {
      somaPonderada += (parseFloat(nota.valor) * (conf.peso / 100));
    }
  });

  const mf = somaPonderada; // Sem toFixed para não arredondar
  
  // Regras Moçambique
  let situacao = "Excluído";
  if (mf >= 14) situacao = "Dispensado";
  else if (mf >= 10) situacao = "Admitido";

  let statusFinal = situacao;
  let mediaExibicao = mf;

  // 3. LÓGICA DE EXAME / RECORRÊNCIA E EXIBIÇÃO DA MÉDIA
  if (situacao === "Admitido") {
    if (notaExame) {
      const mediaExame = (mf + parseFloat(notaExame)) / 2;
      mediaExibicao = mediaExame; // Atualiza o que vai aparecer no "Resultado"

      if (mediaExame >= 10) {
        statusFinal = `Aprovado (${mediaExame.toFixed(2)})`;
      } else if (notaRecorrencia) {
        const mediaRec = (mf + parseFloat(notaRecorrencia)) / 2;
        mediaExibicao = mediaRec;
        statusFinal = mediaRec >= 10 ? `Aprovado/Rec (${mediaRec.toFixed(2)})` : `Reprovado (${mediaRec.toFixed(2)})`;
      } else {
        statusFinal = `Admitido a Rec. (${mediaExame.toFixed(2)})`;
      }
    }
  } else if (situacao === "Dispensado") {
      statusFinal = `Aprovado (${mf.toFixed(2)})`;
  } else {
      statusFinal = `Reprovado (${mf.toFixed(2)})`;
  }

  return { mf: mf.toFixed(2), situacao, statusFinal };
};