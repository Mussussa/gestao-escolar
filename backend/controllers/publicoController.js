const { Pagamento, Aluno } = require("../models");

exports.validarReciboPublico = async (req, res) => {
  try {
    const { referencia } = req.params;
    const pagamento = await Pagamento.findOne({
      where: { referencia: referencia, status: 'pago' },
      include: [{ model: Aluno, as: "aluno", attributes: ['nome'] }]
    });

    if (!pagamento) {
      return res.status(404).send(`
        <div style="text-align:center; font-family:sans-serif; margin-top:50px;">
          <h1 style="color:red;">❌ Recibo Inválido</h1>
          <p>Referência não encontrada ou pagamento pendente.</p>
        </div>
      `);
    }

    res.send(`
      <div style="text-align:center; font-family:sans-serif; margin-top:50px; border: 2px solid #003366; padding: 20px; display: inline-block;">
      
        <h1 style="color:green;">✅ Recibo Autêntico</h1>
        <p><strong>Referência:</strong> ${pagamento.referencia}</p>
        <p><strong>Estudante:</strong> ${pagamento.aluno.nome}</p>
        <p><strong>Data de Pagamento:</strong> ${new Date(pagamento.data_confirmacao).toLocaleDateString()}</p>
        <p><strong>Valor:</strong> ${pagamento.valor_pago} MT</p>
        <hr>
        <p style="font-size:12px; color:#666;">HILA - Instituto Politécnico</p>
      </div>
    `);
  } catch (error) {
    res.status(500).send("Erro interno ao validar.");
  }
};