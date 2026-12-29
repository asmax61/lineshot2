const nodemailer = require("nodemailer");
const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 2,
  connectionTimeoutMillis: 8000
});

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée" });

  const gmailUser = String(process.env.GMAIL_USER || "").trim();
  const gmailPassword = String(process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
  if (!gmailUser || !gmailPassword) {
    return res.status(503).json({ error: "Service Gmail non configuré" });
  }
  if (!process.env.DATABASE_URL) {
    return res.status(503).json({ error: "Base de données non configurée" });
  }

  const body = req.body || {};
  const email = String(body.email || "").trim().slice(0, 254);
  const name = String(body.name || "").trim().slice(0, 100);
  const contact = String(body.contact || "").trim().slice(0, 120);
  const orderId = String(body.orderId || "").trim();
  const payment = String(body.payment || "").trim();
  const total = Number(body.total_cents);
  const items = Array.isArray(body.items) ? body.items.slice(0, 30) : [];

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name || !contact ||
      !/^\d+$/.test(orderId) || !["Cash", "Interac"].includes(payment) ||
      !Number.isFinite(total) || total < 0) {
    return res.status(400).json({ error: "Informations de commande invalides" });
  }

  try {
    const saved = await pool.query(
      "UPDATE lineshot_orders SET customer_email = $1 WHERE id = $2 AND customer_name = $3 AND contact = $4 RETURNING id",
      [email, Number(orderId), name, contact]
    );
    if (saved.rowCount !== 1) {
      return res.status(409).json({ error: "Commande introuvable ou informations client différentes; e-mail non enregistré" });
    }
  } catch (error) {
    console.error("Order email save error", error);
    return res.status(502).json({ error: "Impossible d'enregistrer l'adresse e-mail de la commande" });
  }

  const amount = (total / 100).toLocaleString("fr-CA", { style: "currency", currency: "CAD" });
  const itemRows = items.map(item => {
    const itemName = escapeHtml(String(item.name || "Article").slice(0, 120));
    const quantity = Math.max(1, Math.min(99, Number(item.quantity) || 1));
    return "<li>" + itemName + " × " + quantity + "</li>";
  }).join("");

  const paymentMessage = payment === "Interac"
    ? "<p>Ta commande est enregistrée. Attends le prochain e-mail de LINE$HOT avant d'envoyer un virement. Les instructions de paiement seront envoyées séparément lorsque ta commande sera prête.</p>"
    : "<p>Le paiement cash sera organisé avec toi par l'équipe LINE$HOT.</p>";

  const html = "<!doctype html><html lang=\"fr\"><body style=\"margin:0;background:#f5f5f5;padding:24px;font-family:Arial,sans-serif;color:#171717\">" +
    "<div style=\"max-width:600px;margin:auto;background:#fff;padding:28px;border-radius:14px\">" +
    "<h1 style=\"letter-spacing:2px\">LINE$HOT</h1>" +
    "<h2>Commande reçue · #" + escapeHtml(orderId) + "</h2>" +
    "<p>Salut " + escapeHtml(name) + ", ta demande de commande a bien été enregistrée.</p>" +
    "<p><b>Total :</b> " + amount + "</p>" +
    (itemRows ? "<p><b>Articles :</b></p><ul>" + itemRows + "</ul>" : "") +
    paymentMessage +
    "<p>Tu peux suivre ta commande ici : <a href=\"https://lineshot-shop-v2.vercel.app/tracking.html?id=" + encodeURIComponent(orderId) + "\">Suivre ma commande</a>.</p>" +
    "<p style=\"color:#777;font-size:12px\">LINE$HOT · Canada</p></div></body></html>";

  try {
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: gmailUser, pass: gmailPassword }
    });
    const info = await transporter.sendMail({
      from: { name: "LINE$HOT", address: gmailUser },
      to: email,
      subject: "Confirmation — commande LINE$HOT #" + orderId,
      html
    });
    return res.status(200).json({ ok: true, messageId: info.messageId || null });
  } catch (error) {
    console.error("Gmail SMTP error", error);
    return res.status(502).json({ error: "L'e-mail n'a pas pu être envoyé" });
  }
};
