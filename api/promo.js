const { Pool } = require("pg");
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2, connectionTimeoutMillis: 8000 });
const cleanCode = value => String(value || "").trim().toUpperCase() === "LS5" ? "NOEL5" : String(value || "").trim().toUpperCase();
const validEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || ""));
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée." });
  if (!process.env.DATABASE_URL) return res.status(503).json({ error: "Base de données non configurée." });
  const body = req.body || {}, action = String(body.action || "");
  const code = cleanCode(body.code);
  if (!code || code.length > 32) return res.status(400).json({ error: "Entre un code promo valide." });
  try {
    if (action === "validate") {
      const subtotal = Number(body.subtotal_cents);
      if (!Number.isSafeInteger(subtotal) || subtotal < 0) return res.status(400).json({ error: "Total invalide." });
      const q = await pool.query("SELECT code,discount_cents,min_subtotal_cents FROM lineshot_promos WHERE code=$1 AND active=true", [code]);
      const promo = q.rows[0];
      if (!promo) return res.status(404).json({ error: "Code promo invalide ou expiré." });
      if (subtotal < promo.min_subtotal_cents) return res.status(400).json({ error: "Le minimum d’achat pour ce code n’est pas atteint." });
      return res.status(200).json({ ok: true, code: promo.code, discount_cents: Math.min(promo.discount_cents, subtotal), total_cents: Math.max(0, subtotal - promo.discount_cents) });
    }
    if (action === "apply") {
      const id = String(body.orderId || "").replace(/^#/, "");
      const name = String(body.name || "").trim().slice(0, 100);
      const contact = String(body.contact || "").trim().slice(0, 120);
      if (!/^\d{1,18}$/.test(id) || !name || !contact) return res.status(400).json({ error: "Informations de commande invalides." });
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const orderQ = await client.query("SELECT id,customer_name,contact,subtotal_cents,total_cents,promo_code FROM lineshot_orders WHERE id=$1 FOR UPDATE", [id]);
        const order = orderQ.rows[0];
        if (!order || order.customer_name !== name || order.contact !== contact) throw new Error("Commande introuvable ou informations différentes.");
        if (order.promo_code) {
          if (order.promo_code !== code) throw new Error("Un code promo est déjà appliqué à cette commande.");
          await client.query("COMMIT");
          return res.status(200).json({ ok: true, alreadyApplied: true, total_cents: order.total_cents, discount_cents: (order.subtotal_cents || order.total_cents) - order.total_cents });
        }
        const promoQ = await client.query("SELECT code,discount_cents,min_subtotal_cents FROM lineshot_promos WHERE code=$1 AND active=true", [code]);
        const promo = promoQ.rows[0];
        if (!promo) throw new Error("Code promo invalide ou expiré.");
        const subtotal = Number(order.subtotal_cents ?? order.total_cents);
        if (subtotal < promo.min_subtotal_cents) throw new Error("Le minimum d’achat pour ce code n’est pas atteint.");
        const discount = Math.min(Number(promo.discount_cents), subtotal);
        const total = Math.max(0, subtotal - discount);
        await client.query("UPDATE lineshot_orders SET promo_code=$1,subtotal_cents=$2,total_cents=$3 WHERE id=$4", [promo.code, subtotal, total, id]);
        await client.query("COMMIT");
        return res.status(200).json({ ok: true, code: promo.code, discount_cents: discount, total_cents: total });
      } catch (error) {
        await client.query("ROLLBACK");
        return res.status(400).json({ error: error.message || "Code promo refusé." });
      } finally { client.release(); }
    }
    return res.status(400).json({ error: "Action promo inconnue." });
  } catch (error) {
    console.error("LINE$HOT promo API:", error);
    return res.status(500).json({ error: "Erreur serveur. Réessaie plus tard." });
  }
};
