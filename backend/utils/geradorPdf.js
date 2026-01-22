const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

exports.gerarReciboOficial = (pagamento, aluno) => {
    return new Promise((resolve, reject) => {
        // 1. Garantir que a pasta exista antes de gerar o arquivo
        const dirPath = path.join(__dirname, '../uploads/comprovativos');
        if (!fs.existsSync(dirPath)) {
            fs.mkdirSync(dirPath, { recursive: true });
        }

        const doc = new PDFDocument({ size: 'A6', margin: 20 }); // Reduzi a margem para caber mais info
        const fileName = `recibo_${pagamento.referencia}.pdf`;
        const filePath = path.join(dirPath, fileName);
        const stream = fs.createWriteStream(filePath);

        doc.pipe(stream);

        // --- INÍCIO DO LOGOTIPO ---
        // Certifique-se de que a imagem está na pasta assets ou public/images
        const logoPath = path.join(__dirname, '../public/logo.jpeg'); 

        if (fs.existsSync(logoPath)) {
            doc.image(logoPath, {
                fit: [50, 50],   // Tamanho da imagem (largura, altura)
                align: 'center',
                x: 125           // Ajuste conforme necessário para centralizar no A6
            });
            doc.moveDown(4);     // Espaço após o logo
        } else {
            // Se não houver logo, apenas desce um pouco
            doc.moveDown(1);
        }
        // --- FIM DO LOGOTIPO ---

        // Cabeçalho da Escola
        doc.fontSize(12).text('SISTEMA ESCOLAR INTEGRADO', { align: 'center', bold: true });
        doc.fontSize(8).text('Recibo de Pagamento Oficial', { align: 'center' }).moveDown(1);

        // Linha Divisória
        doc.moveTo(20, doc.y).lineTo(278, doc.y).stroke().moveDown(1); // Ajustado para largura A6

        // Dados do Aluno e Pagamento
        doc.fontSize(9).text(`Nº RECIBO: ${pagamento.id.substring(0, 8).toUpperCase()}`);
        doc.text(`DATA DE EMISSÃO: ${new Date().toLocaleDateString('pt-BR')}`);
        doc.moveDown(0.5);
        doc.text(`ALUNO: ${aluno.nome.toUpperCase()}`);
        doc.text(`REFERÊNCIA: ${pagamento.referencia}`);
        doc.text(`MÊS REFERENTE: ${pagamento.mes.toUpperCase()} / ${pagamento.ano}`);
        doc.moveDown(1);

        // Valores
        doc.fontSize(11).text(`VALOR PAGO: ${parseFloat(pagamento.valor_pago).toFixed(2)} MT`, { 
            underline: true,
            align: 'right' 
        });
        
        doc.moveDown(2);
        doc.fontSize(7).text('Este documento é um comprovativo eletrônico de quitação.', { align: 'center', oblique: true });
        doc.text('Confirmado por: Direção Financeira', { align: 'center' });

        doc.end();

        stream.on('finish', () => resolve(`/comprovativos/${fileName}`));
        stream.on('error', (err) => reject(err));
    });
};