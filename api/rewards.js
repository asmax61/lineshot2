const { Pool } = require('pg');
const nodemailer = require('nodemailer');
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
const hash = value => crypto.createHash('sha256').update(value).digest('hex');

async function sendWelcome(email, points) {
  const user = String(process.env.GMAIL_USER || '').trim();
  const pass = String(process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  if (!user || !pass) throw new Error('Service courriel non configuré');
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com', port: 465, secure: true, auth: { user, pass }
  });
  await transporter.sendMail({
    from: { name: 'LINE$HOT', address: user },
    to: email,
    subject: 'Bienvenue au Club LINE$HOT 🎉',
    text: 'Bienvenue au Club LINE$HOT ! Ton compte est créé et tu reçois ' + points + ' points de bienvenue. Connecte-toi sur https://lineshot-shop-v2.vercel.app/ pour consulter tes points et tes récompenses.',
    html: '<!doctype html><html lang="fr"><body style="font-family:Arial,sans-serif;color:#111"><h1>LINE$HOT</h1><h2>Bienvenue au Club LINE$HOT</h2><p>Ton compte est créé avec succès.</p><p>Nous t’offrons <b>' + points + ' points</b> de bienvenue.</p><p><a href="https://lineshot-shop-v2.vercel.app/">Consulter mon compte</a></p></body></html>'
  });
}

let initPromise;
function init() {
  return initPromise ||= pool.query(`CREATE TABLE IF NOT EXISTS ls_customers (
    id bigserial PRIMARY KEY, email text UNIQUE NOT NULL, pass text NOT NULL,
    salt text NOT NULL, points integer NOT NULL DEFAULT 50, created_at timestamptz DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS ls_sessions (
    token text PRIMARY KEY, customer_id bigint REFERENCES ls_customers(id), expires timestamptz NOT NULL
  );
  CREATE TABLE IF NOT EXISTS ls_reward_redemptions (
    order_id bigint PRIMARY KEY, customer_id bigint REFERENCES ls_customers(id), points integer NOT NULL
  );
  CREATE TABLE IF NOT EXISTS ls_reward_events (
    id bigserial PRIMARY KEY, customer_id bigint REFERENCES ls_customers(id),
    delta integer NOT NULL, reason text NOT NULL, created_at timestamptz DEFAULT now()
  );`).catch(error => { initPromise = null; throw error; });
}

let awardsPromise;
async function installAwards() {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    await db.query('SELECT pg_advisory_xact_lock(724190326)');
    await db.query('CREATE TABLE IF NOT EXISTS ls_reward_awards (order_id bigint PRIMARY KEY, customer_id bigint REFERENCES ls_customers(id), points integer NOT NULL)');
    await db.query(`CREATE OR REPLACE FUNCTION ls_award_confirmed() RETURNS trigger LANGUAGE plpgsql AS $func$
    DECLARE cid bigint; pts integer;
    BEGIN
      IF lower(trim(coalesce(NEW.status,''))) NOT IN ('confirmée','confirmé','terminée','terminé','payée','payé','paid','completed','confirmed')
        OR NEW.customer_email IS NULL THEN RETURN NEW; END IF;
      SELECT id INTO cid FROM ls_customers WHERE email=lower(trim(NEW.customer_email));
      IF cid IS NULL THEN RETURN NEW; END IF;
      pts := greatest(0, floor(NEW.total_cents::numeric / 10)::integer);
      INSERT INTO ls_reward_awards(order_id,customer_id,points)
        VALUES(NEW.id,cid,pts) ON CONFLICT DO NOTHING;
      IF FOUND THEN
        UPDATE ls_customers SET points=points+pts WHERE id=cid;
        INSERT INTO ls_reward_events(customer_id,delta,reason)
          VALUES(cid,pts,'Commande confirmée #' || NEW.id);
      END IF;
      RETURN NEW;
    END;
    $func$`);
    await db.query('DROP TRIGGER IF EXISTS ls_award_confirmed_trigger ON lineshot_orders');
    await db.query('CREATE TRIGGER ls_award_confirmed_trigger AFTER INSERT OR UPDATE OF status,customer_email ON lineshot_orders FOR EACH ROW EXECUTE FUNCTION ls_award_confirmed()');
    await db.query('COMMIT');
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    db.release();
  }
}
function awards() {
  return awardsPromise ||= installAwards().catch(error => { awardsPromise = null; throw error; });
}
async function password(value, salt) {
  return (await scrypt(value, salt, 64)).toString('hex');
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)
    return res.status(403).json({ error: 'Origine refusée' });
  if (!process.env.DATABASE_URL) return res.status(503).json({ error: 'Base non configurée' });

  try {
    await init();
    await awards();
    const body = req.body || {};
    const action = body.action;
    if (action === 'admin_list' || action === 'admin_adjust') {
      const configured = String(process.env.ADMIN_PASSWORD || '');
      const supplied = String(body.adminPassword || '');
      const a = Buffer.from(configured);
      const b = Buffer.from(supplied);
      if (!configured || a.length !== b.length || !crypto.timingSafeEqual(a, b))
        return res.status(403).json({ error: 'Code administrateur invalide.' });
      if (action === 'admin_list') {
        const members = await pool.query(
          'SELECT id,email,points,created_at FROM ls_customers ORDER BY created_at DESC LIMIT 500'
        );
        return res.json({ members: members.rows });
      }
      const email = String(body.email || '').trim().toLowerCase();
      const delta = Number(body.delta);
      const reason = String(body.reason || '').trim().slice(0, 160);
      if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) ||
          !Number.isSafeInteger(delta) || delta === 0 || Math.abs(delta) > 10000 || !reason)
        return res.status(400).json({ error: 'Membre, nombre de points ou motif invalide.' });
      const db = await pool.connect();
      try {
        await db.query('BEGIN');
        const updated = await db.query(
          'UPDATE ls_customers SET points=points+$1 WHERE email=$2 AND points+$1>=0 RETURNING id,email,points,created_at',
          [delta, email]
        );
        if (!updated.rowCount) {\n          const exists = await db.query('SELECT points FROM ls_customers WHERE email=$1',[email]);\n          throw new Error(exists.rowCount ? 'Ce membre n’a pas assez de points.' : 'Membre introuvable.');\n        }
        await db.query(
          'INSERT INTO ls_reward_events(customer_id,delta,reason) VALUES($1,$2,$3)',
          [updated.rows[0].id, delta, reason]
        );
        await db.query('COMMIT');
        return res.json({ member: updated.rows[0] });
      } catch (error) {
        await db.query('ROLLBACK');
        return res.status(400).json({ error: error.message });
      } finally { db.release(); }
    }
    const token = (req.headers.cookie || '').split(';').map(x => x.trim())
      .find(x => x.startsWith('ls_session='))?.slice(11) || '';
    const session = token ? (await pool.query(
      'SELECT c.id,c.email,c.points FROM ls_sessions s JOIN ls_customers c ON c.id=s.customer_id WHERE s.token=$1 AND s.expires>now()',
      [hash(token)]
    )).rows[0] : null;

    if (action === 'me') return res.json({ customer: session || null });
    if (action === 'logout') {
      if (token) await pool.query('DELETE FROM ls_sessions WHERE token=$1', [hash(token)]);
      res.setHeader('Set-Cookie', 'ls_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0');
      return res.json({ ok: true });
    }

    if (action === 'register' || action === 'login') {
      const email = String(body.email || '').trim().toLowerCase();
      const p = String(body.password || '');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || p.length < 8 || p.length > 128)
        return res.status(400).json({ error: 'Courriel valide et mot de passe de 8 à 128 caractères requis.' });
      let customer;
      if (action === 'register') {
        const salt = crypto.randomBytes(16).toString('hex');
        const pass = await password(p, salt);
        try {
          customer = (await pool.query(
            'INSERT INTO ls_customers(email,pass,salt) VALUES($1,$2,$3) RETURNING id,email,points',
            [email, pass, salt]
          )).rows[0];
        } catch (error) {
          if (error.code === '23505') return res.status(409).json({ error: 'Compte déjà existant.' });
          throw error;
        }
      } else {
        const row = (await pool.query('SELECT * FROM ls_customers WHERE email=$1', [email])).rows[0];
        if (!row) return res.status(401).json({ error: 'Identifiants incorrects.' });
        const candidate = Buffer.from(await password(p, row.salt), 'hex');
        const stored = Buffer.from(row.pass, 'hex');
        if (candidate.length !== stored.length || !crypto.timingSafeEqual(candidate, stored))
          return res.status(401).json({ error: 'Identifiants incorrects.' });
        customer = { id: row.id, email: row.email, points: row.points };
      }
      const sessionToken = crypto.randomBytes(32).toString('hex');
      await pool.query(
        "INSERT INTO ls_sessions(token,customer_id,expires) VALUES($1,$2,now()+interval '30 days')",
        [hash(sessionToken), customer.id]
      );
      res.setHeader('Set-Cookie', 'ls_session=' + sessionToken + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000');
      let welcomeEmailSent = null;
      if (action === 'register') {
        try { await sendWelcome(customer.email, customer.points); welcomeEmailSent = true; }
        catch (mailError) { welcomeEmailSent = false; console.error('Welcome email failed', mailError); }
      }
      return res.json({ customer, welcomeEmailSent });
    }

    if (action === 'redeem') {
      if (!session) return res.status(401).json({ error: 'Connecte-toi.' });
      const id = String(body.orderId || '');
      const points = Number(body.points);
      if (!/^\d+$/.test(id) || ![500, 1000, 2000].includes(points))
        return res.status(400).json({ error: 'Récompense invalide.' });
      const db = await pool.connect();
      try {
        await db.query('BEGIN');
        const order = (await db.query('SELECT * FROM lineshot_orders WHERE id=$1 FOR UPDATE', [id])).rows[0];
        if (!order || order.customer_name !== String(body.name || '') ||
          order.contact !== String(body.contact || '') ||
          String(order.customer_email || '').toLowerCase() !== session.email ||
          !['À confirmer','Commande reçue','En attente de confirmation','En attente','Nouvelle',''].includes(String(order.status || '')))
          throw new Error('Commande non admissible.');
        const prior = await db.query('SELECT 1 FROM ls_reward_redemptions WHERE order_id=$1', [id]);
        if (prior.rowCount) throw new Error('Récompense déjà utilisée.');
        if (Number(order.total_cents) < points) throw new Error('Panier trop petit.');
        const updated = await db.query(
          'UPDATE ls_customers SET points=points-$1 WHERE id=$2 AND points >= $1 RETURNING points',
          [points, session.id]
        );
        if (!updated.rowCount) throw new Error('Points insuffisants.');
        await db.query('INSERT INTO ls_reward_redemptions(order_id,customer_id,points) VALUES($1,$2,$3)', [id, session.id, points]);
        await db.query('UPDATE lineshot_orders SET total_cents=total_cents-$1 WHERE id=$2', [points, id]);
        await db.query('INSERT INTO ls_reward_events(customer_id,delta,reason) VALUES($1,$2,$3)', [session.id, -points, 'Récompense commande #' + id]);
        await db.query('COMMIT');
        return res.json({ discount_cents: points, total_cents: Number(order.total_cents) - points });
      } catch (error) {
        await db.query('ROLLBACK');
        return res.status(400).json({ error: error.message });
      } finally { db.release(); }
    }

    return res.status(400).json({ error: 'Action inconnue' });
  } catch (error) {
    console.error('Rewards API', error);
    return res.status(500).json({ error: 'Service temporairement indisponible.' });
  }
};
