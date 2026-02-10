const PDFDocument = require("pdfkit");
const QRCode = require("qrcode");
const path = require("path");
const fs = require("fs");
const extenso = require("extenso");
const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase (Garanta que as variáveis estão no .env do Render)
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY; // Use a service_role key se tiver problemas de permissão, ou a anon key se a policy permitir
const supabase = createClient(supabaseUrl, supabaseKey);

exports.gerarReciboOficial = (pagamento, aluno) => {
  return new Promise(async (resolve, reject) => {
    try {
      // 1. Preparar caminhos dos Assets (Logo e Carimbo)
      // Nota: A pasta 'public' DEVE estar no seu GitHub para isso funcionar no Render
      const logoPath = path.join(__dirname, "../public/logo.jpeg"); 
      const carimboPath = path.join(__dirname, "../public/carimbo_assinatura.png");

      // 2. Criar o documento PDF
      const doc = new PDFDocument({
        size: "A6",
        layout: "landscape",
        margin: 10,
        info: {
          Title: `Recibo ${pagamento.referencia}`,
          Author: "HILA SISTEMA",
        },
      });

      // --- MÁGICA DO RENDER: Gravar em Memória (Buffer) em vez de Disco ---
      let buffers = [];
      doc.on("data", (buffers.push.bind(buffers)));
      
      // Quando o PDF terminar de ser desenhado, fazemos o upload
      doc.on("end", async () => {
        try {
            const pdfData = Buffer.concat(buffers);

            // 3. Upload para o Supabase Storage
            // Nome do arquivo organizado por pastas
            const fileName = `recibos/recibo-${pagamento.referencia}-${Date.now()}.pdf`;

            const { data, error } = await supabase.storage
            .from('documentos') // Usando o mesmo bucket 'documentos'
            .upload(fileName, pdfData, {
                contentType: 'application/pdf',
                upsert: false
            });

            if (error) {
                console.error("Erro no upload do recibo Supabase:", error);
                return reject(error);
            }

            // 4. Pegar a URL Pública para salvar no banco
            const { data: publicUrlData } = supabase.storage
            .from('documentos')
            .getPublicUrl(fileName);

            // Resolve a Promise devolvendo o Link da Internet
            resolve(publicUrlData.publicUrl);
            
        } catch (uploadErr) {
            reject(uploadErr);
        }
      });

      // --- INÍCIO DO DESENHO DO PDF (Visual igual ao seu) ---

      // Gerar QR Code (Aponta para o Frontend na Vercel)
      const linkValidacao = `https://ubuntu-web-solution-sige-hila.vercel.app/validar/${pagamento.referencia}`;
      const qrCodeDataUrl = await QRCode.toDataURL(linkValidacao, { margin: 1 });

      // Valor por extenso (Ajuste para Meticais)
      const valorTotal = parseFloat(pagamento.valor_pago);
      let extensoMZN = "Valor inválido";
      try {
        extensoMZN = extenso(valorTotal, { mode: "currency", currency: { type: 'BRL' } }) 
          .replace(/reais/g, "meticais")
          .replace(/real/g, "metical")
          .replace(/centavos/g, "centavos");
      } catch (e) { console.log("Erro no extenso", e) }

      // --- MARCA D'ÁGUA ---
      doc.save().opacity(0.1); 
      const centerX = doc.page.width / 2;
      const centerY = doc.page.height / 2;
      
      if (fs.existsSync(logoPath)) {
        doc.image(logoPath, centerX - 50, centerY - 50, { width: 100 });
      }
      
      doc.rotate(-30, { origin: [centerX, centerY] })
         .fontSize(18)
         .fillColor("#003366")
         .text("PAGO - HINSTEC", centerX - 80, centerY, { align: "center" });
      doc.restore();

      // --- MOLDURA ---
      doc.rect(5, 5, doc.page.width - 10, doc.page.height - 10)
         .lineWidth(1)
         .stroke("#003366");

      // --- CABEÇALHO ---
      if (fs.existsSync(logoPath)) {
        doc.image(logoPath, doc.page.width / 2 - 18, 10, { width: 36 });
      }

      doc.fontSize(8).fillColor("#003366").font("Helvetica-Bold")
         .text("HILA - INSTITUTO POLITÉCNICO", 0, 50, { align: "center" });
      
      doc.fontSize(9).fillColor("#000").font("Helvetica")
         .text("RECIBO DE PAGAMENTO", 0, 62, { align: "center", underline: true });

      // --- GRID DE DADOS (Lado Esquerdo) ---
      const gridTop = 75;
      const startX = 20;

      // Nome do Aluno
      doc.rect(startX, gridTop, 250, 20).stroke();
      doc.fontSize(6).fillColor("#666").text("ESTUDANTE:", startX + 5, gridTop + 3);
      doc.fontSize(8).fillColor("#000").text(aluno.nome.toUpperCase(), startX + 5, gridTop + 10);

      // Extenso
      doc.rect(startX, gridTop + 25, 250, 22).fill("#f2f2f2").stroke("#ccc");
      doc.fontSize(6).fillColor("#666").text("IMPORTÂNCIA DE:", startX + 5, gridTop + 28);
      doc.fontSize(7).fillColor("#000").font("Helvetica-BoldOblique")
         .text(`${extensoMZN.toUpperCase()} ***`, startX + 5, gridTop + 36, { width: 240 });

      // Detalhes
      doc.font("Helvetica").fontSize(7).fillColor("#000");
      doc.text(`CURSO: ${aluno.Curso?.nome || "GERAL"}`, startX, gridTop + 55);
      doc.text(`REFERÊNCIA: ${pagamento.referencia}`, startX, gridTop + 65);
      doc.text(`MÊS: ${pagamento.mes}/${pagamento.ano}`, startX, gridTop + 75);

      // --- CAIXA DE VALOR (Lado Direito) ---
      const valorBoxX = doc.page.width - 105;
      doc.rect(valorBoxX, gridTop, 85, 45).lineWidth(1.5).fillAndStroke("#003366", "#003366");
      doc.fontSize(7).fillColor("#fff").text("VALOR PAGO", valorBoxX, gridTop + 10, { align: "center", width: 85 });
      doc.fontSize(11).text(`${valorTotal.toLocaleString()} MT`, valorBoxX, gridTop + 25, { align: "center", bold: true, width: 85 });

      // --- QR CODE ---
      const qrSize = 45;
      const qrX = valorBoxX + 85 / 2 - qrSize / 2;
      doc.image(qrCodeDataUrl, qrX, gridTop + 50, { width: qrSize });
      doc.fillColor("#666").fontSize(5).text("AUTENTICIDADE", qrX, gridTop + 50 + qrSize + 2, { align: "center", width: qrSize });

      // --- RODAPÉ ---
      if (fs.existsSync(carimboPath)) {
        doc.image(carimboPath, startX + 50, doc.page.height - 65, { width: 90 });
      }
      doc.moveTo(startX, doc.page.height - 25).lineTo(startX + 150, doc.page.height - 25).lineWidth(0.5).stroke("#000");
      doc.fontSize(6).fillColor("#000").text("ASSINATURA (SECRETARIA)", startX, doc.page.height - 22, { align: "center", width: 150 });

      // Finaliza o PDF e dispara o upload
      doc.end();

    } catch (err) {
      console.log("erro a gerar recibo" , err)
      reject(err);
    }
  });
};