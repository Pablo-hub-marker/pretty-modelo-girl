const PRODUCTS = {
  "YL2802": { title: "Abrigo Animal Print YL2802", price: 540, sizes: ["CH", "M", "G", "EG"], colors: ["Café oscuro", "Beige", "Camel"] },
  "1AK7486-1": { title: "Abrigo BREBBIA 1AK7486-1", price: 600, sizes: ["CH", "M", "G", "EG"], colors: ["Camel", "Negro", "Café (Brown)"] },
  "LF75": { title: "Suéter Navideño LF75", price: 250, sizes: ["TU"], colors: ["Rojo (6 piezas)", "Verde (2 piezas)", "Beige (2 piezas)", "Azul (2 piezas)"] }
};

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return reply(405, { error: "Método no permitido." });
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) return reply(503, { error: "Falta configurar MP_ACCESS_TOKEN en Netlify." });

  let body;
  try { body = JSON.parse(event.body || "{}"); } catch { return reply(400, { error: "Solicitud inválida." }); }
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 30) {
    return reply(400, { error: "El carrito no contiene artículos válidos." });
  }

  const items = [];
  for (const row of body.items) {
    const product = PRODUCTS[String(row.id || "")];
    const quantity = Number(row.quantity);
    const size = String(row.size || "");
    const color = String(row.color || "");
    if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 20 ||
        !product.sizes.includes(size) || !product.colors.includes(color)) {
      return reply(400, { error: "Un producto tiene opciones o cantidad no válidas. Revisa tu carrito." });
    }
    items.push({
      id: row.id,
      title: `${product.title} · Talla ${size} · ${color}`,
      quantity,
      currency_id: "MXN",
      unit_price: product.price
    });
  }

  const site = (process.env.URL || process.env.DEPLOY_PRIME_URL || "").replace(/\/$/, "");
  if (!site || !site.startsWith("https://")) return reply(503, { error: "Configura la URL HTTPS del sitio en Netlify." });

  const preference = {
    items,
    external_reference: `PMG-${Date.now()}`,
    statement_descriptor: "PRETTY MODELO GIRL",
    back_urls: {
      success: `${site}/resultado-pago.html?resultado=success`,
      pending: `${site}/resultado-pago.html?resultado=pending`,
      failure: `${site}/resultado-pago.html?resultado=failure`
    },
    auto_return: "approved",
    notification_url: `${site}/.netlify/functions/mercadopago-webhook`
  };

  try {
    const mp = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(preference)
    });
    const data = await mp.json();
    if (!mp.ok) return reply(502, { error: "Mercado Pago no aceptó la solicitud de pago.", detail: data.message || data.error || "Revisa las credenciales y la aplicación." });
    return reply(200, { init_point: data.init_point, sandbox_init_point: data.sandbox_init_point });
  } catch (error) {
    return reply(502, { error: "No se pudo contactar a Mercado Pago." });
  }
};

function reply(statusCode, body) {
  return { statusCode, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }, body: JSON.stringify(body) };
}
