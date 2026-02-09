const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");
const extenso = require("extenso");
const QRCode = require("qrcode");

exports.gerarReciboOficial = (pagamento, aluno) => {
  return new Promise(async (resolve, reject) => {
    try {
      const dirPath = path.join(__dirname, "../uploads/comprovativos");
      if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });

      const logoPath = path.join(__dirname, "../public/logo.jpeg");
      const carimboPath = path.join(
        __dirname,
        "../public/carimbo_assinatura.png",
      );
      const fileName = `recibo_${pagamento.referencia}.pdf`;
      const filePath = path.join(dirPath, fileName);

      const doc = new PDFDocument({
        size: "A6",
        layout: "landscape",
        margin: 10,
        info: {
          Title: `Recibo ${pagamento.referencia}`,
          Author: "HILA SISTEMA",
        },
      });
      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      // --- LÓGICA DE SEGURANÇA (QR CODE) ---
      /// Substitua 5000 pela porta real que o seu BACKEND está usando
const linkValidacao = `https://ubuntu-web-solution-sige-hila.vercel.app/${pagamento.referencia}`;
      const qrCodeDataUrl = await QRCode.toDataURL(linkValidacao, {
        margin: 1,
      });

      // --- LÓGICA DE VALOR POR EXTENSO ---
      const valorTotal = parseFloat(pagamento.valor_pago);
      const extensoMZN = extenso(valorTotal, { mode: "currency" })
        .replace(/reais/g, "meticais")
        .replace(/real/g, "metical");

      // 1. MARCA D'ÁGUA
      doc.save().opacity(0.3);
      const centerX = doc.page.width / 2;
      const centerY = doc.page.height / 2;
      if (fs.existsSync(logoPath)) {
        doc.image(logoPath, centerX - 50, centerY - 60, { width: 100 });
      }
      doc
        .fontSize(18)
        .fillColor("#003366")
        .rotate(-30, { origin: [centerX, centerY] })
        .text("DOCUMENTO ORIGINAL HILA - HINSTEC", 0, centerY + 25, {
          align: "center",
        });
      doc.restore();

      // 2. MOLDURA E CABEÇALHO
      doc
        .rect(5, 5, doc.page.width - 10, doc.page.height - 10)
        .lineWidth(1)
        .stroke("#003366");
      if (fs.existsSync(logoPath)) {
        doc.image(logoPath, doc.page.width / 2 - 18, 10, { width: 36 });
      }
      doc
        .fontSize(8)
        .fillColor("#003366")
        .text("HILA - INSTITUTO POLITÉCNICO", 0, 50, {
          align: "center",
          bold: true,
        });
      doc
        .fontSize(9)
        .fillColor("#000")
        .text("RECIBO DE PAGAMENTO", { align: "center", underline: true });

      // 3. GRID DE DADOS (Lado Esquerdo)
      const gridTop = 75;
      const startX = 20;

      doc.rect(startX, gridTop, 250, 20).stroke();
      doc
        .fontSize(6)
        .fillColor("#666")
        .text("ESTUDANTE:", startX + 5, gridTop + 3);
      doc
        .fontSize(8)
        .fillColor("#000")
        .text(aluno.nome.toUpperCase(), startX + 5, gridTop + 10);

      doc
        .rect(startX, gridTop + 25, 250, 22)
        .fill("#f2f2f2")
        .stroke("#ccc");
      doc
        .fontSize(6)
        .fillColor("#666")
        .text("IMPORTÂNCIA DE:", startX + 5, gridTop + 28);
      doc
        .fontSize(7)
        .fillColor("#000")
        .font("Helvetica-BoldOblique")
        .text(
          `${extensoMZN.toUpperCase()} *********************************`,
          startX + 5,
          gridTop + 36,
          { width: 240 },
        );

      doc.font("Helvetica").fontSize(7).fillColor("#000");
      doc.text(`CURSO: ${aluno.Curso?.nome || "GERAL"}`, startX, gridTop + 55);
      doc.text(`REFERÊNCIA: ${pagamento.referencia}`, startX, gridTop + 65);
      doc.text(
        `MÊS REFERENTE: ${pagamento.mes}/${pagamento.ano}`,
        startX,
        gridTop + 75,
      );

      // 4. CAIXA DE VALOR (Lado Direito)
      const valorBoxX = doc.page.width - 105;
      doc
        .rect(valorBoxX, gridTop, 85, 45)
        .lineWidth(1.5)
        .fillAndStroke("#003366", "#003366");
      doc
        .fontSize(7)
        .fillColor("#fff")
        .text("VALOR PAGO", valorBoxX, gridTop + 10, { align: "center" });
      doc
        .fontSize(11)
        .text(`${valorTotal.toLocaleString()} MT`, valorBoxX, gridTop + 25, {
          align: "center",
          bold: true,
        });

      // 5. QR CODE (ABAIXO DO VALOR)
      const qrSize = 45;
      // Centraliza o QR Code em relação à caixa de valor acima dele
      const qrX = valorBoxX + 85 / 2 - qrSize / 2;
      doc.image(qrCodeDataUrl, qrX, gridTop + 50, { width: qrSize });
      doc
        .fontSize(5)
        .fillColor("#666")
        .text("AUTENTICIDADE", qrX, gridTop + 50 + qrSize + 2, {
          align: "center",
          width: qrSize,
        });

      // 6. ASSINATURA E CARIMBO (Centralizado ou à esquerda, conforme espaço)
      if (fs.existsSync(carimboPath)) {
        doc.image(carimboPath, startX + 50, doc.page.height - 65, {
          width: 90,
        });
      }
      doc
        .moveTo(startX, doc.page.height - 25)
        .lineTo(startX + 150, doc.page.height - 25)
        .lineWidth(0.5)
        .stroke("#000");
      doc
        .fontSize(6)
        .fillColor("#000")
        .text(
          "ASSINATURA E CARIMBO (SECRETARIA)",
          startX,
          doc.page.height - 22,
          { align: "center", width: 150 },
        );

      doc.end();
      stream.on("finish", () => resolve(`/comprovativos/${fileName}`));
      stream.on("error", (err) => reject(err));
    } catch (err) {
      reject(err);
    }
  });
};
