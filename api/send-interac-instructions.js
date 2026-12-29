const nodemailer = require("nodemailer");
const { Pool } = require("pg");
const crypto = require("crypto");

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

function safeEqual(left, right) {
  const a = Buffer.from(String(left || ""));
  const b = Buffer.from(String(right || ""));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée" });

  const adminPassword = String(process.env.ADMIN_PASSWORD || "");
  if (!adminPassword || !safeEqual(req.body?.password, adminPassword)) {
    return res.status(401).json({ error: "Accès refusé" });
  }

  const id = Number(req.body?.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Numéro de commande invalide" });
  }

  const gmailUser = String(process.env.GMAIL_USER || "").trim();
  const gmailPassword = String(process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
  const answer = String(process.env.INTERAC_SECURITY_ANSWER || "").trim();
  if (!process.env.DATABASE_URL || !gmailUser || !gmailPassword || !answer) {
    return res.status(503).json({ error: "Configuration manquante : base de données, Gmail ou réponse Interac" });
  }

  let claimed = false;
  try {
    const found = await pool.query(
      "SELECT id, customer_name, customer_email, payment, total_cents, status, items, interac_instructions_sent_at FROM lineshot_orders WHERE id = $1",
      [id]
    );
    if (!found.rowCount) return res.status(404).json({ error: "Commande introuvable" });
    const order = found.rows[0];

    if (order.payment !== "Interac") return res.status(200).json({ ok: true, skipped: true });
    if (order.status !== "Prête") return res.status(409).json({ error: "La commande doit être au statut « Prête » avant l'envoi." });
    if (!order.customer_email) return res.status(409).json({ error: "Adresse e-mail absente. Le client doit d'abord enregistrer son e-mail lors de la commande." });
    if (order.interac_instructions_sent_at) return res.status(200).json({ ok: true, alreadySent: true });

    const claim = await pool.query(
      "UPDATE lineshot_orders SET interac_instructions_sent_at = now() WHERE id = $1 AND status = 'Prête' AND payment = 'Interac' AND customer_email IS NOT NULL AND interac_instructions_sent_at IS NULL RETURNING id",
      [id]
    );
    if (!claim.rowCount) {
      const latest = await pool.query("SELECT interac_instructions_sent_at FROM lineshot_orders WHERE id = $1", [id]);
      if (latest.rows[0]?.interac_instructions_sent_at) return res.status(200).json({ ok: true, alreadySent: true });
      return res.status(409).json({ error: "La commande a changé; actualise la page et réessaie." });
    }
    claimed = true;

    const amount = (Number(order.total_cents) / 100).toLocaleString("fr-CA", { style: "currency", currency: "CAD" });
    const items = Array.isArray(order.items) ? order.items : [];
    const itemRows = items.map(item => {
      const itemName = escapeHtml(String(item.name || "Article").slice(0, 120));
      const quantity = Math.max(1, Math.min(99, Number(item.quantity) || 1));
      return "<li>" + itemName + " × " + quantity + "</li>";
    }).join("");
    const orderUrl = "https://lineshot-shop-v2.vercel.app/tracking.html?id=" + encodeURIComponent(String(id));
    const html = "<!doctype html><html lang=\"fr\"><body style=\"margin:0;background:#f5f5f5;padding:24px;font-family:Arial,sans-serif;color:#171717\">" +
      "<div style=\"max-width:600px;margin:auto;background:#fff;padding:28px;border-radius:14px\">" +
      "<h1 style=\"letter-spacing:2px\">LINE$HOT</h1>" +
      "<h2>Instructions de virement Interac · #" + id + "</h2>" +
      "<p>Salut " + escapeHtml(order.customer_name) + ", ta commande est prête à être payée.</p>" +
      "<p><b>Montant exact à envoyer :</b> " + amount + "</p>" +
      (itemRows ? "<p><b>Articles :</b></p><ul>" + itemRows + "</ul>" : "") +
      "<hr>" +
      "<p><b>Adresse Interac :</b> Zakoshopbuissnes@gmail.com</p>" +
      "<p><b>Question de sécurité :</b> Zako</p>" +
      "<p><b>Réponse :</b> " + escapeHtml(answer) + "</p>" +
      "<p>Ajoute la référence <b>#" + id + "</b> au message du virement. Vérifie le montant et l'adresse avant de confirmer l'envoi.</p>" +
      "<p>Suivi de commande : <a href=\"" + orderUrl + "\">voir ma commande</a>.</p>" +
      "<p style=\"color:#777;font-size:12px\">LINE$HOT · Canada</p></div></body></html>";
    const text = "LINE$HOT — Instructions Interac pour la commande #" + id + "\n" +
      "Montant exact : " + amount + "\n" +
      "Adresse : Zakoshopbuissnes@gmail.com\n" +
      "Question : Zako\n" +
      "Réponse : " + answer + "\n" +
      "Référence à ajouter : #" + id + "\n" +
      "Suivi : " + orderUrl;

    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: gmailUser, pass: gmailPassword }
    });
    const info = await transporter.sendMail({
      from: { name: "LINE$HOT", address: gmailUser },
      to: order.customer_email,
      subject: "Instructions de virement Interac — LINE$HOT #" + id,
      text,
      html
    });
    return res.status(200).json({ ok: true, sent: true, messageId: info.messageId || null });
  } catch (error) {
    if (claimed) {
      try {
        await pool.query("UPDATE lineshot_orders SET interac_instructions_sent_at = NULL WHERE id = $1", [id]);
      } catch (resetError) {
        console.error("Interac email claim reset error", resetError);
      }
    }
    console.error("Interac instruction email error", error);
    return res.status(502).json({ error: "L'e-mail Interac n'a pas pu être envoyé. Tu peux réessayer." });
  }
};
