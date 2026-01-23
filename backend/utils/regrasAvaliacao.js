/**
 * Calcula a média ponderada e define a situação do aluno
 * @param {Array} notas - Ex: [{ valor: 14, peso: 30 }, { valor: 10, peso: 70 }]
 * @param {Number} notaExame - Nota do exame (se houver)
 */
const calcularResultadoFinal = (notas, notaExame = null) => {
    // 1. Calcular a Média de Frequência (MF)
    // Multiplica cada nota pelo seu peso e divide por 100
    let mf = 0;
    if (notas && notas.length > 0) {
        mf = notas.reduce((acc, n) => acc + (n.valor * (n.peso / 100)), 0);
    }

    mf = parseFloat(mf.toFixed(2)); // Arredonda para 2 casas decimais

    let situacao = "";
    let mediaFinal = mf;

    // 2. Lógica de Aprovação (Exemplo padrão escolar)
    // Se MF >= 14: Dispensado (Aprovado direto)
    // Se MF < 7: Reprovado direto
    // Se 7 <= MF < 14: Admitido a Exame

    if (mf >= 13.5) { // Arredondamento para 14
        situacao = "Dispensado";
    } else if (mf < 7) {
        situacao = "Reprovado";
    } else {
        situacao = "Admitido a Exame";

        // 3. Se tiver nota de exame, calcula a média final do exame
        if (notaExame !== null && notaExame !== undefined && notaExame > 0) {
            // Média de Exame geralmente é (MF + Exame) / 2
            mediaFinal = (mf + notaExame) / 2;
            
            if (mediaFinal >= 9.5) { // Arredondamento para 10
                situacao = "Aprovado";
            } else {
                situacao = "Reprovado no Exame";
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