function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée" });

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "Service e-mail non configuré" });

  const body = req.body || {};
  const email = String(body.email || "").trim();
  const name = String(body.name || "").trim().slice(0, 100);
  const orderId = String(body.orderId || "").trim().slice(0, 80);
  const payment = String(body.payment || "").trim();
  const total = Number(body.total_cents);
  const items = Array.isArray(body.items) ? body.items.slice(0, 30) : [];
  const securityAnswer = String(process.env.INTERAC_SECURITY_ANSWER || "").trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name || !orderId ||
      !["Cash", "Interac"].includes(payment) || !Number.isFinite(total) || total < 0) {
    return res.status(400).json({ error: "Informations de commande invalides" });
  }
  if (payment === "Interac" && !securityAnswer) {
    return res.status(503).json({ error: "Instructions Interac non configurées" });
  }

  const amount = (total / 100).toLocaleString("fr-CA", { style: "currency", currency: "CAD" });
  const itemRows = items.map(item => {
    const itemName = escapeHtml(String(item.name || "Article").slice(0, 120));
    const quantity = Math.max(1, Math.min(99, Number(item.quantity) || 1));
    return "<li>" + itemName + " × " + quantity + "</li>";
  }).join("");

  const interacBlock = payment === "Interac"
    ? "<h2>Instructions Interac</h2>" +
      "<p><b>Adresse de virement :</b> Zakoshopbuissnes@gmail.com</p>" +
      "<p><b>Question de sécurité :</b> Zako</p>" +
      "<p><b>Réponse :</b> " + escapeHtml(securityAnswer) + "</p>" +
      "<p><b>Montant exact :</b> " + amount + "</p>" +
      "<p>Garde ces informations privées. L'équipe LINE$HOT te contactera dans les prochaines heures pour confirmer ta commande et le moment du paiement. Attends sa confirmation avant d'envoyer le virement.</p>"
    : "<p>Le paiement cash sera organisé avec toi par l'équipe LINE$HOT.</p>";

  const from = process.env.RESEND_FROM_EMAIL || "LINE$HOT <onboarding@resend.dev>";
  const html = "<!doctype html><html lang=\"fr\"><body style=\"margin:0;background:#f5f5f5;padding:24px;font-family:Arial,sans-serif;color:#171717\">" +
    "<div style=\"max-width:600px;margin:auto;background:#fff;padding:28px;border-radius:14px\">" +
    "<h1 style=\"letter-spacing:2px\">LINE$HOT</h1>" +
    "<h2>Commande reçue · #" + escapeHtml(orderId) + "</h2>" +
    "<p>Salut " + escapeHtml(name) + ", ta demande de commande a bien été enregistrée.</p>" +
    "<p><b>Total :</b> " + amount + "</p>" +
    (itemRows ? "<p><b>Articles :</b></p><ul>" + itemRows + "</ul>" : "") +
    interacBlock +
    "<p>Tu peux suivre ta commande ici : <a href=\"https://lineshot-shop-v2.vercel.app/tracking.html?id=" + encodeURIComponent(orderId) + "\">Suivre ma commande</a>.</p>" +
    "<p style=\"color:#777;font-size:12px\">LINE$HOT · Canada</p></div></body></html>";

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [email],
        subject: payment === "Interac"
          ? "Instructions Interac — commande LINE$HOT #" + orderId
          : "Confirmation — commande LINE$HOT #" + orderId,
        html
      })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("Resend error", result);
      return res.status(502).json({ error: "L'e-mail n'a pas pu être envoyé" });
    }
    return res.status(200).json({ ok: true, id: result.id || null });
  } catch (error) {
    console.error("Resend request failed", error);
    return res.status(502).json({ error: "Service e-mail temporairement indisponible" });
  }
};
