exports.handler = async (event) => {
  const token = process.env.MP_ACCESS_TOKEN;
  const paymentId = event.queryStringParameters?.['data.id'] || event.queryStringParameters?.id;
  if (!token || !paymentId) return { statusCode: 200, body: "ok" };
  try {
    // Consulta el pago directamente a Mercado Pago; no se confía en el contenido del webhook.
    const response = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (response.ok) {
      const payment = await response.json();
      console.log("Mercado Pago payment notification", {
        id: payment.id,
        status: payment.status,
        external_reference: payment.external_reference,
        transaction_amount: payment.transaction_amount,
        currency_id: payment.currency_id
      });
    }
  } catch (error) {
    console.error("Webhook verification error", error.message);
  }
  return { statusCode: 200, body: "ok" };
};
