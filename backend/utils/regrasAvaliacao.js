/**
 * Calcula a média ponderada e define a situação do aluno (Moçambique)
 * @param {Array} notas - Ex: [{ valor: 14, peso: 30 }, { valor: 10, peso: 70 }]
 * @param {Number} notaExame - Nota do 1º Exame
 * @param {Number} notaRecorrencia - Nota da Recorrência
 */
const calcularResultadoFinal = (notas, notaExame = null, notaRecorrencia = null) => {
    // 1. Calcular a Média de Frequência (MF)
    let mf = 0;
    if (notas && notas.length > 0) {
        mf = notas.reduce((acc, n) => acc + (n.valor * (n.peso / 100)), 0);
    }
    mf = parseFloat(mf.toFixed(2));

    let situacao = "";
    let mediaFinal = mf;

    // 2. CRITÉRIOS DE FREQUÊNCIA
    if (mf >= 14) { 
        situacao = "Dispensado"; // Aprovado sem exame
    } else if (mf < 10) {
        situacao = "Excluído"; // Reprovado por nota de frequência baixa
    } else {
        situacao = "Admitido a Exame";

        // 3. LÓGICA DO EXAME NORMAL
        if (notaExame !== null && notaExame !== undefined && notaExame > 0) {
            mediaFinal = (mf + notaExame) / 2;
            
            if (mediaFinal >= 10) {
                situacao = "Aprovado";
            } else {
                situacao = "Admitido a Recorrência"; // Falhou no 1º exame

                // 4. LÓGICA DA RECORRÊNCIA
                if (notaRecorrencia !== null && notaRecorrencia !== undefined && notaRecorrencia > 0) {
                    // Na recorrência, a média geralmente mantém o peso da frequência
                    mediaFinal = (mf + notaRecorrencia) / 2;

                    if (mediaFinal >= 10) {
                        situacao = "Aprovado (Recorrência)";
                    } else {
                        situacao = "Reprovado";
                    }
                }
            }
        }
    }

    return {
        mf: mf,
        mediaFinal: parseFloat(mediaFinal.toFixed(2)),
        situacao: situacao
    };
};

module.exports = { calcularResultadoFinal };