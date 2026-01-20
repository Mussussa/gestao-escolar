const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

exports.gerarReciboOficial = (pagamento, aluno) => {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ size: 'A6', margin: 30 });
        const fileName = `recibo_${pagamento.referencia}.pdf`;
        const filePath = path.join(__dirname, '../public/comprovativos', fileName);
        const stream = fs.createWriteStream(filePath);

        doc.pipe(stream);

        // Cabeçalho da Escola
        doc.fontSize(16).text('SISTEMA ESCOLAR INTEGRADO', { align: 'center' }).moveDown(0.5);
        doc.fontSize(10).text('Recibo de Pagamento Oficial', { align: 'center' }).moveDown(2);

        // Linha Divisória
        doc.moveTo(30, doc.y).lineTo(390, doc.y).stroke().moveDown(1);

        // Dados do Aluno e Pagamento
        doc.fontSize(10).text(`Nº RECIBO: ${pagamento.id.substring(0, 8).toUpperCase()}`);
        doc.text(`DATA DE EMISSÃO: ${new Date().toLocaleDateString('pt-BR')}`);
        doc.moveDown();
        doc.text(`ALUNO: ${aluno.nome.toUpperCase()}`);
        doc.text(`REFERÊNCIA: ${pagamento.referencia}`);
        doc.text(`MÊS REFERENTE: ${pagamento.mes.toUpperCase()} / ${pagamento.ano}`);
        doc.moveDown();

        // Valores
        doc.fontSize(12).text(`VALOR PAGO: ${parseFloat(pagamento.valor_pago).toFixed(2)} MT`, { underline: true });
        
        doc.moveDown(2);
        doc.fontSize(8).text('Este documento é um comprovativo eletrônico de quitação.', { align: 'center', oblique: true });
        doc.text('Confirmado por: Direção Financeira', { align: 'center' });

        doc.end();

        stream.on('finish', () => resolve(`/comprovativos/${fileName}`));
        stream.on('error', (err) => reject(err));
    });
};