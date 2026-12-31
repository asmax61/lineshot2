const { Pool } = require("pg");
const crypto = require("node:crypto");

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 3, connectionTimeoutMillis: 8000 });
const STATUSES = ["À confirmer", "Commande reçue", "En attente de confirmation", "Confirmée", "En préparation", "Prête", "Terminée", "Annulée"];
const AVAILABILITY = ["Disponible", "Indisponible", "Restock bientôt"];
const esc = v => String(v ?? "").slice(0, 1000);
function json(res, status, body) { res.setHeader("Cache-Control", "no-store"); return res.status(status).json(body); }
function safeEqual(a, b) {
  const x = Buffer.from(String(a || "")), y = Buffer.from(String(b || ""));
  return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
}
function admin(req) { return Boolean(process.env.ADMIN_PASSWORD) && safeEqual(req.body?.password, process.env.ADMIN_PASSWORD); }
function cors(req, res) {
  const origin = req.headers.origin;
  if (!origin) return true;
  let host;
  try { host = new URL(origin).hostname; } catch { return false; }
  if (host !== "lineshot-shop-v2.vercel.app" && !/^lineshot-shop-v2-[a-z0-9-]+-monoziyadi-3092s-projects\.vercel\.app$/.test(host)) return false;
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  return true;
}
module.exports = async (req, res) => {
  if (!cors(req, res)) return json(res, 403, { error: "Origine refusée." });
  if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
  if (!process.env.DATABASE_URL) return json(res, 503, { error: "Base de données non configurée." });
  const action = String(req.query?.action || "");
  try {
    if (req.method === "GET" && action === "catalog") {
      const q = await pool.query("SELECT id,name,price_cents,stock,image,active,availability FROM lineshot_products ORDER BY id");
      return json(res, 200, { products: q.rows });
    }
    if (req.method === "GET" && action === "track") {
      const raw = String(req.query?.id || "").trim().replace(/^#/, "");
      if (!/^\d{1,18}$/.test(raw)) return json(res, 400, { error: "Numéro de commande invalide." });
      const q = await pool.query("SELECT id,items,total_cents,status,created_at FROM lineshot_orders WHERE id=$1", [raw]);
      if (!q.rowCount) return json(res, 404, { error: "Commande introuvable." });
      return json(res, 200, { order: q.rows[0] });
    }
    if (req.method !== "POST") return json(res, 405, { error: "Méthode non autorisée." });
    const body = req.body || {};
    if (action === "login") {
      if (!admin(req)) return json(res, 401, { error: "Code incorrect." });
      return json(res, 200, { ok: true });
    }
    if (action === "order") {
      const name = String(body.name || "").trim().slice(0, 100);
      const contact = String(body.contact || "").trim().slice(0, 120);
      const payment = String(body.payment || "");
      const items = Array.isArray(body.items) ? body.items : [];
      if (!name || !contact || !["Cash", "Interac"].includes(payment) || !items.length || items.length > 20)
        return json(res, 400, { error: "Informations de commande invalides." });
      const normalized = new Map();
      for (const item of items) {
        const id = String(item?.id || "");
        const quantity = Number(item?.quantity);
        if (!/^[a-z0-9][a-z0-9_-]{0,79}$/i.test(id) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 20)
          return json(res, 400, { error: "Article ou quantité invalide." });
        normalized.set(id, (normalized.get(id) || 0) + quantity);
      }
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const lines = [];
        let subtotal = 0;
        for (const [id, quantity] of normalized) {
          const found = await client.query("SELECT id,name,price_cents,stock,active,availability FROM lineshot_products WHERE id=$1 FOR UPDATE", [id]);
          const p = found.rows[0];
          if (!p || !p.active || p.availability !== "Disponible" || p.stock < quantity)
            throw new Error("Un article n’est plus disponible ou le stock est insuffisant.");
          lines.push({ id: p.id, name: p.name, quantity, price_cents: p.price_cents });
          subtotal += p.price_cents * quantity;
        }
        if (!Number.isSafeInteger(subtotal) || subtotal < 1) throw new Error("Total de commande invalide.");
        const inserted = await client.query(
          "INSERT INTO lineshot_orders(customer_name,contact,payment,items,total_cents,subtotal_cents,status) VALUES($1,$2,$3,$4::jsonb,$5,$5,'À confirmer') RETURNING id,created_at",
          [name, contact, payment, JSON.stringify(lines), subtotal]
        );
        for (const [id, quantity] of normalized) {
          const updated = await client.query("UPDATE lineshot_products SET stock=stock-$1 WHERE id=$2 AND stock >= $1 RETURNING id", [quantity, id]);
          if (!updated.rowCount) throw new Error("Stock modifié pendant la commande. Réessaie.");
        }
        await client.query("COMMIT");
        return json(res, 201, { ok: true, orderId: inserted.rows[0].id, createdAt: inserted.rows[0].created_at, subtotal_cents: subtotal, total_cents: subtotal });
      } catch (error) {
        await client.query("ROLLBACK");
        return json(res, 409, { error: error.message || "Impossible d’enregistrer la commande." });
      } finally { client.release(); }
    }
    if (!admin(req)) return json(res, 401, { error: "Accès refusé." });
    if (action === "admin") {
      const [products, orders] = await Promise.all([
        pool.query("SELECT id,name,price_cents,stock,image,active,availability FROM lineshot_products ORDER BY id"),
        pool.query("SELECT id,customer_name,contact,payment,items,total_cents,status,created_at,customer_email FROM lineshot_orders ORDER BY created_at DESC LIMIT 300")
      ]);
      return json(res, 200, { products: products.rows, orders: orders.rows });
    }
    if (action === "update") {
      const id = String(body.id || "");
      const price = Number(body.price), stock = Number(body.stock), availability = String(body.availability || "");
      if (!id || !Number.isFinite(price) || price < 0 || price > 100000 || !Number.isSafeInteger(stock) || stock < 0 || stock > 100000 || !AVAILABILITY.includes(availability))
        return json(res, 400, { error: "Prix, stock ou disponibilité invalide." });
      const q = await pool.query("UPDATE lineshot_products SET price_cents=$1,stock=$2,availability=$3 WHERE id=$4 RETURNING id", [Math.round(price * 100), stock, availability, id]);
      if (!q.rowCount) return json(res, 404, { error: "Produit introuvable." });
      return json(res, 200, { ok: true });
    }
    if (action === "visibility") {
      const id = String(body.id || "");
      const q = await pool.query("UPDATE lineshot_products SET active=NOT active WHERE id=$1 RETURNING active", [id]);
      if (!q.rowCount) return json(res, 404, { error: "Produit introuvable." });
      return json(res, 200, { ok: true, active: q.rows[0].active });
    }
    if (action === "create") {
      const name = String(body.name || "").trim().slice(0, 120);
      const price = Number(body.price), stock = Number(body.stock), image = String(body.image || "").trim().slice(0, 2000);
      if (!name || !Number.isFinite(price) || price <= 0 || price > 100000 || !Number.isSafeInteger(stock) || stock < 0 || stock > 100000 || !image || !/^(https:\/\/|\/)/i.test(image))
        return json(res, 400, { error: "Nom, prix, stock ou image invalide." });
      const base = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 55) || "article";
      const id = base + "-" + crypto.randomBytes(3).toString("hex");
      await pool.query("INSERT INTO lineshot_products(id,name,price_cents,stock,image,active,availability) VALUES($1,$2,$3,$4,$5,true,$6)", [id, name, Math.round(price * 100), stock, image, stock ? "Disponible" : "Indisponible"]);
      return json(res, 201, { ok: true, id });
    }
    if (action === "status") {
      const id = String(body.id || "").replace(/^#/, "");
      const status = String(body.status || "");
      if (!/^\d{1,18}$/.test(id) || !STATUSES.includes(status)) return json(res, 400, { error: "Commande ou statut invalide." });
      const q = await pool.query("UPDATE lineshot_orders SET status=$1 WHERE id=$2 RETURNING id", [status, id]);
      if (!q.rowCount) return json(res, 404, { error: "Commande introuvable." });
      return json(res, 200, { ok: true });
    }
    if (action === "delete") {
      const id = String(body.id || "").replace(/^#/, "");
      if (!/^\d{1,18}$/.test(id)) return json(res, 400, { error: "Numéro de commande invalide." });
      const q = await pool.query("DELETE FROM lineshot_orders WHERE id=$1 RETURNING id", [id]);
      if (!q.rowCount) return json(res, 404, { error: "Commande introuvable." });
      return json(res, 200, { ok: true });
    }
    return json(res, 400, { error: "Action inconnue." });
  } catch (error) {
    console.error("LINE$HOT shop API:", error);
    return json(res, 500, { error: "Erreur serveur. Réessaie plus tard." });
  }
};
