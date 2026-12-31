const { Pool } = require("pg");
const crypto = require("node:crypto");
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 3, connectionTimeoutMillis: 8000 });
const hash = value => crypto.createHash("sha256").update(value).digest("hex");
let initPromise;
function init() {
  return initPromise ||= (async () => {
    const db = await pool.connect();
    try {
      await db.query('BEGIN');
      await db.query('SELECT pg_advisory_xact_lock(724190327)');
      await db.query(`
        CREATE TABLE IF NOT EXISTS ls_favorites (
          customer_id bigint NOT NULL REFERENCES ls_customers(id) ON DELETE CASCADE,
          product_id text NOT NULL,
          created_at timestamptz NOT NULL DEFAULT now(),
          PRIMARY KEY(customer_id, product_id)
        );
        CREATE TABLE IF NOT EXISTS ls_restock_subscriptions (
          id bigserial PRIMARY KEY,
          customer_id bigint NOT NULL REFERENCES ls_customers(id) ON DELETE CASCADE,
          product_id text NOT NULL,
          created_at timestamptz NOT NULL DEFAULT now(),
          notified_at timestamptz,
          UNIQUE(customer_id, product_id)
        );
        CREATE TABLE IF NOT EXISTS ls_reviews (
          id bigserial PRIMARY KEY,
          customer_id bigint NOT NULL REFERENCES ls_customers(id) ON DELETE CASCADE,
          order_id bigint NOT NULL UNIQUE,
          rating integer NOT NULL CHECK(rating BETWEEN 1 AND 5),
          comment text NOT NULL,
          photo_data text,
          status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
          created_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS ls_reviews_status_created_idx ON ls_reviews(status, created_at DESC);
        CREATE TABLE IF NOT EXISTS ls_referrals (
          id bigserial PRIMARY KEY,
          referrer_id bigint NOT NULL REFERENCES ls_customers(id) ON DELETE CASCADE,
          referred_id bigint UNIQUE REFERENCES ls_customers(id) ON DELETE CASCADE,
          referral_code text UNIQUE NOT NULL,
          status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','completed','rejected')),
          created_at timestamptz NOT NULL DEFAULT now(),
          completed_at timestamptz,
          discount_order_id bigint UNIQUE
        );
        ALTER TABLE ls_referrals ADD COLUMN IF NOT EXISTS discount_order_id bigint UNIQUE;
        CREATE TABLE IF NOT EXISTS ls_referral_rewards (
          id bigserial PRIMARY KEY,
          customer_id bigint NOT NULL REFERENCES ls_customers(id) ON DELETE CASCADE,
          referral_id bigint NOT NULL UNIQUE REFERENCES ls_referrals(id) ON DELETE CASCADE,
          discount_percent integer NOT NULL DEFAULT 20 CHECK(discount_percent=20),
          used_order_id bigint UNIQUE,
          created_at timestamptz NOT NULL DEFAULT now(),
          used_at timestamptz
        );
      `);
      await db.query('COMMIT');
    } catch (e) {
      await db.query('ROLLBACK');
      initPromise = null;
      throw e;
    } finally {
      db.release();
    }
  })();
}
function sameSecret(a, b) {
  const x = Buffer.from(String(a || "")), y = Buffer.from(String(b || ""));
  return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
}
async function customer(req) {
  const token = (req.headers.cookie || "").split(";").map(x => x.trim()).find(x => x.startsWith("ls_session="))?.slice(11) || "";
  if (!token) return null;
  return (await pool.query(
    "SELECT c.id,c.email,c.points FROM ls_sessions s JOIN ls_customers c ON c.id=s.customer_id WHERE s.token=$1 AND s.expires>now()",
    [hash(token)]
  )).rows[0] || null;
}
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée" });
  if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)
    return res.status(403).json({ error: "Origine refusée" });
  if (!process.env.DATABASE_URL) return res.status(503).json({ error: "Base non configurée" });
  try {
    await init();
    const body = req.body || {}, action = String(body.action || "");
    if (action.startsWith("admin_")) {
      if (!sameSecret(process.env.ADMIN_PASSWORD, body.adminPassword))
        return res.status(403).json({ error: "Code administrateur invalide." });
      if (action === "admin_dashboard") {
        const [orders, members, reviews, products, referrals, referralRewards] = await Promise.all([
          pool.query(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER(WHERE lower(status) IN ('terminée','terminé','payée','payé','paid','completed'))::int AS completed, COALESCE(SUM(total_cents) FILTER(WHERE lower(status) IN ('terminée','terminé','payée','payé','paid','completed')),0)::bigint AS sales_cents FROM lineshot_orders`),
          pool.query("SELECT COUNT(*)::int AS total FROM ls_customers"),
          pool.query("SELECT COUNT(*) FILTER(WHERE status='pending')::int AS pending, COUNT(*) FILTER(WHERE status='approved')::int AS approved FROM ls_reviews"),
          pool.query("SELECT COUNT(*) FILTER(WHERE active=true)::int AS active, COALESCE(SUM(stock),0)::int AS units FROM lineshot_products"),
          pool.query("SELECT COUNT(*) FILTER(WHERE status='completed')::int AS completed, COUNT(*) FILTER(WHERE status='pending' AND referred_id IS NOT NULL)::int AS pending FROM ls_referrals"),
          pool.query("SELECT COUNT(*) FILTER(WHERE used_order_id IS NULL)::int AS available, COUNT(*) FILTER(WHERE used_order_id IS NOT NULL)::int AS used FROM ls_referral_rewards")
        ]);
        return res.json({ orders: orders.rows[0], members: members.rows[0], reviews: reviews.rows[0], products: products.rows[0], referrals: referrals.rows[0], referralRewards: referralRewards.rows[0] });
      }
      if (action === "admin_reviews") {
        const r = await pool.query("SELECT r.id,r.order_id,r.rating,r.comment,r.photo_data,r.status,r.created_at,c.email FROM ls_reviews r JOIN ls_customers c ON c.id=r.customer_id ORDER BY r.created_at DESC LIMIT 200");
        return res.json({ reviews: r.rows });
      }
      if (action === "admin_moderate_review") {
        const id = Number(body.reviewId), status = String(body.status || "");
        if (!Number.isSafeInteger(id) || id < 1 || !["approved","rejected"].includes(status))
          return res.status(400).json({ error: "Modification invalide." });
        const r = await pool.query("UPDATE ls_reviews SET status=$1 WHERE id=$2 RETURNING id,status", [status,id]);
        if (!r.rowCount) return res.status(404).json({ error: "Avis introuvable." });
        return res.json({ review: r.rows[0] });
      }
      return res.status(400).json({ error: "Action administrateur inconnue." });
    }
    if (action === "reviews_list") {
      const r = await pool.query("SELECT r.id,r.rating,r.comment,r.photo_data,r.created_at,c.email FROM ls_reviews r JOIN ls_customers c ON c.id=r.customer_id WHERE r.status='approved' ORDER BY r.created_at DESC LIMIT 100");
      return res.json({ reviews: r.rows });
    }
    const me = await customer(req);
    if (action === "catalog") {
      const r = await pool.query("SELECT id,name,price_cents,stock,image,active FROM lineshot_products WHERE active=true ORDER BY name");
      return res.json({ products: r.rows });
    }
    if (!me) return res.status(401).json({ error: "Connecte-toi à ton compte LINE$HOT." });
    if (action === "favorites_list") {
      const r = await pool.query("SELECT p.id,p.name,p.price_cents,p.stock,p.image FROM ls_favorites f JOIN lineshot_products p ON p.id=f.product_id WHERE f.customer_id=$1 ORDER BY f.created_at DESC", [me.id]);
      return res.json({ products: r.rows });
    }
    if (action === "favorite_toggle") {
      const productId = String(body.productId || "").slice(0,100);
      const exists = await pool.query("SELECT 1 FROM lineshot_products WHERE id=$1 AND active=true", [productId]);
      if (!exists.rowCount) return res.status(404).json({ error: "Produit introuvable." });
      const r = await pool.query("DELETE FROM ls_favorites WHERE customer_id=$1 AND product_id=$2 RETURNING product_id", [me.id,productId]);
      if (!r.rowCount) await pool.query("INSERT INTO ls_favorites(customer_id,product_id) VALUES($1,$2) ON CONFLICT DO NOTHING", [me.id,productId]);
      return res.json({ favorite: !r.rowCount });
    }
    if (action === "alerts_list") {
      const r = await pool.query("SELECT s.product_id,p.name,p.stock,s.created_at,s.notified_at FROM ls_restock_subscriptions s JOIN lineshot_products p ON p.id=s.product_id WHERE s.customer_id=$1 ORDER BY s.created_at DESC", [me.id]);
      return res.json({ alerts: r.rows });
    }
    if (action === "alert_toggle") {
      const productId = String(body.productId || "").slice(0,100);
      const product = (await pool.query("SELECT id,stock,active FROM lineshot_products WHERE id=$1", [productId])).rows[0];
      if (!product || !product.active) return res.status(404).json({ error: "Produit introuvable." });
      const r = await pool.query("DELETE FROM ls_restock_subscriptions WHERE customer_id=$1 AND product_id=$2 RETURNING id", [me.id,productId]);
      if (!r.rowCount) {
        if (Number(product.stock) > 0) return res.status(409).json({ error: "Ce produit est déjà disponible." });
        await pool.query("INSERT INTO ls_restock_subscriptions(customer_id,product_id) VALUES($1,$2) ON CONFLICT(customer_id,product_id) DO UPDATE SET notified_at=NULL", [me.id,productId]);
      }
      return res.json({ subscribed: !r.rowCount });
    }
    if (action === "review_submit") {
      const orderId = String(body.orderId || "");
      const rating = Number(body.rating);
      const comment = String(body.comment || "").trim().slice(0,1200);
      const photo = String(body.photoData || "");
      if (!/^\d{1,18}$/.test(orderId) || !Number.isInteger(rating) || rating < 1 || rating > 5 || comment.length < 10)
        return res.status(400).json({ error: "Numéro de commande, note et commentaire (10 caractères minimum) requis." });
      if (photo && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photo) || photo.length > 2100000))
        return res.status(400).json({ error: "Photo invalide ou trop volumineuse (maximum 1,5 Mo)." });
      const order = (await pool.query("SELECT id,status,customer_email FROM lineshot_orders WHERE id=$1", [orderId])).rows[0];
      const completed = order && ["terminée","terminé","payée","payé","paid","completed"].includes(String(order.status || "").toLowerCase());
      if (!completed || String(order.customer_email || "").toLowerCase() !== me.email)
        return res.status(403).json({ error: "Seul le client d'une commande terminée peut laisser un avis." });
      try {
        const r = await pool.query("INSERT INTO ls_reviews(customer_id,order_id,rating,comment,photo_data) VALUES($1,$2,$3,$4,$5) RETURNING id,status", [me.id,orderId,rating,comment,photo || null]);
        return res.status(201).json({ review: r.rows[0], message: "Avis envoyé pour modération." });
      } catch (e) {
        if (e.code === "23505") return res.status(409).json({ error: "Un avis existe déjà pour cette commande." });
        throw e;
      }
    }
    return res.status(400).json({ error: "Action inconnue." });
  } catch (error) {
    console.error("Member features API", error);
    return res.status(500).json({ error: "Service temporairement indisponible." });
  }
};
