export const calcularStatusAluno = (
  notas = [], 
  configuracoes = [], 
  totalPresencas = 0, 
  aulasPlanejadas = 30
) => {
  const aulas = Number(aulasPlanejadas) || 1; 
  const percPresenca = (Number(totalPresencas) / aulas) * 100;
  const reprovadoPorFaltas = percPresenca < 50;

  let somaPonderada = 0;
  let statusFinal = "";
  let situacao = "Alcançou";
  let falhouDefinitivo = false;
  let testesPendentes = 0;

  // Objeto para guardar os detalhes de cada teste (ajuda o Frontend a desenhar as caixas)
  const detalhesTestes = {};

  configuracoes.forEach(conf => {
    // Pegar todas as notas referentes a ESTE teste específico
    const notasDoTeste = notas.filter(n => n.configuracaoId === conf.id);
    
    const notaNormal = notasDoTeste.find(n => !n.tipo || n.tipo === "TESTE")?.valor;
    const notaR1 = notasDoTeste.find(n => n.tipo === "REAVALIACAO_1")?.valor;
    const notaR2 = notasDoTeste.find(n => n.tipo === "REAVALIACAO_2")?.valor;

    const normalVal = notaNormal !== undefined && notaNormal !== null ? Number(notaNormal) : null;
    const r1Val = notaR1 !== undefined && notaR1 !== null ? Number(notaR1) : null;
    const r2Val = notaR2 !== undefined && notaR2 !== null ? Number(notaR2) : null;

    if (normalVal === null) {
      testesPendentes++;
    }

    // A nota válida para a média é a maior entre as tentativas daquele teste
    let melhorNota = normalVal || 0;
    if (r1Val !== null && r1Val > melhorNota) melhorNota = r1Val;
    if (r2Val !== null && r2Val > melhorNota) melhorNota = r2Val;

    let precisaR1 = false;
    let precisaR2 = false;

    // Lógica de Reprovação por Teste
    if (normalVal !== null && normalVal < 80) {
      if (r1Val === null) {
        precisaR1 = true;
        situacao = "Não alcançou"; // Pendente de fazer a R1
      } else if (r1Val < 80) {
        if (r2Val === null) {
          precisaR2 = true;
          situacao = "Não alcançou"; // Pendente de fazer a R2
        } else if (r2Val < 80) {
          falhouDefinitivo = true; // Chumbou no teste, na R1 e na R2.
        }
      }
    }

    somaPonderada += (melhorNota * (Number(conf.peso) / 100));

    detalhesTestes[conf.id] = {
      normal: normalVal,
      r1: r1Val,
      r2: r2Val,
      melhorNota,
      precisaR1,
      precisaR2
    };
  });

  const mf = somaPonderada;

  // Definir Status Final Global
  if (reprovadoPorFaltas) {
    situacao = "Excluído (Faltas)";
    statusFinal = `Não alcançou (Faltas ${100 - percPresenca.toFixed(0)}%)`;
  } else if (testesPendentes > 0) {
    situacao = "Pendente";
    statusFinal = `Pendente (${mf.toFixed(0)}%)`;
  } else if (falhouDefinitivo) {
    situacao = "Permanente";
    statusFinal = "Permanente (Reprovou R2)";
  } else if (situacao === "Não alcançou") {
    statusFinal = `Não alcançou (Falta Reavaliação)`;
  } else {
    situacao = "Alcançou";
    statusFinal = `Alcançou (${mf.toFixed(0)}%)`;
  }

  return { 
    mf: mf.toFixed(0), 
    situacao, 
    statusFinal, 
    percPresenca: percPresenca.toFixed(0),
    detalhesTestes // Passamos isto para o UI renderizar corretamente as caixas
  };
};