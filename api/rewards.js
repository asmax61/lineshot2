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
  );
  CREATE TABLE IF NOT EXISTS ls_referrals (
    id bigserial PRIMARY KEY,
    referrer_id bigint NOT NULL REFERENCES ls_customers(id) ON DELETE CASCADE,
    referred_id bigint UNIQUE REFERENCES ls_customers(id) ON DELETE CASCADE,
    referral_code text UNIQUE NOT NULL,
    status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','completed','rejected')),
    created_at timestamptz NOT NULL DEFAULT now(),
    completed_at timestamptz
  );
  CREATE TABLE IF NOT EXISTS ls_referral_rewards (
    id bigserial PRIMARY KEY,
    customer_id bigint NOT NULL REFERENCES ls_customers(id) ON DELETE CASCADE,
    referral_id bigint NOT NULL UNIQUE REFERENCES ls_referrals(id) ON DELETE CASCADE,
    discount_percent integer NOT NULL DEFAULT 20 CHECK(discount_percent=20),
    used_order_id bigint UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now(),
    used_at timestamptz
  );
  CREATE TABLE IF NOT EXISTS ls_referral_order_discounts (
    order_id bigint PRIMARY KEY REFERENCES lineshot_orders(id) ON DELETE CASCADE,
    customer_id bigint NOT NULL REFERENCES ls_customers(id),
    referral_id bigint NOT NULL REFERENCES ls_referrals(id),
    discount_cents integer NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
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
    $funcconst { Pool } = require('pg');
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
  );
  CREATE TABLE IF NOT EXISTS ls_referrals (
    id bigserial PRIMARY KEY,
    referrer_id bigint NOT NULL REFERENCES ls_customers(id) ON DELETE CASCADE,
    referred_id bigint UNIQUE REFERENCES ls_customers(id) ON DELETE CASCADE,
    referral_code text UNIQUE NOT NULL,
    status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','completed','rejected')),
    created_at timestamptz NOT NULL DEFAULT now(),
    completed_at timestamptz
  );
  CREATE TABLE IF NOT EXISTS ls_referral_rewards (
    id bigserial PRIMARY KEY,
    customer_id bigint NOT NULL REFERENCES ls_customers(id) ON DELETE CASCADE,
    referral_id bigint NOT NULL UNIQUE REFERENCES ls_referrals(id) ON DELETE CASCADE,
    discount_percent integer NOT NULL DEFAULT 20 CHECK(discount_percent=20),
    used_order_id bigint UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now(),
    used_at timestamptz
  );
  CREATE TABLE IF NOT EXISTS ls_referral_order_discounts (
    order_id bigint PRIMARY KEY REFERENCES lineshot_orders(id) ON DELETE CASCADE,
    customer_id bigint NOT NULL REFERENCES ls_customers(id),
    referral_id bigint NOT NULL REFERENCES ls_referrals(id),
    discount_cents integer NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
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
);
    await db.query(`CREATE OR REPLACE FUNCTION ls_complete_referral() RETURNS trigger LANGUAGE plpgsql AS $f$
DECLARE cid bigint; rid bigint; referrer bigint;
BEGIN
 IF lower(trim(coalesce(NEW.status,''))) NOT IN ('confirmée','confirmé','terminée','terminé','payée','payé','paid','completed','confirmed') OR NEW.customer_email IS NULL THEN RETURN NEW; END IF;
 SELECT id INTO cid FROM ls_customers WHERE email=lower(trim(NEW.customer_email));
 IF cid IS NULL THEN RETURN NEW; END IF;
 SELECT id,referrer_id INTO rid,referrer FROM ls_referrals WHERE referred_id=cid AND status='pending' FOR UPDATE;
 IF rid IS NOT NULL THEN
  UPDATE ls_referrals SET status='completed',completed_at=now() WHERE id=rid AND status='pending';
  IF FOUND THEN INSERT INTO ls_referral_rewards(customer_id,referral_id) VALUES(referrer,rid) ON CONFLICT(referral_id) DO NOTHING; END IF;
 END IF;
 RETURN NEW;
END;
$fconst { Pool } = require('pg');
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
  );
  CREATE TABLE IF NOT EXISTS ls_referrals (
    id bigserial PRIMARY KEY,
    referrer_id bigint NOT NULL REFERENCES ls_customers(id) ON DELETE CASCADE,
    referred_id bigint UNIQUE REFERENCES ls_customers(id) ON DELETE CASCADE,
    referral_code text UNIQUE NOT NULL,
    status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','completed','rejected')),
    created_at timestamptz NOT NULL DEFAULT now(),
    completed_at timestamptz
  );
  CREATE TABLE IF NOT EXISTS ls_referral_rewards (
    id bigserial PRIMARY KEY,
    customer_id bigint NOT NULL REFERENCES ls_customers(id) ON DELETE CASCADE,
    referral_id bigint NOT NULL UNIQUE REFERENCES ls_referrals(id) ON DELETE CASCADE,
    discount_percent integer NOT NULL DEFAULT 20 CHECK(discount_percent=20),
    used_order_id bigint UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now(),
    used_at timestamptz
  );
  CREATE TABLE IF NOT EXISTS ls_referral_order_discounts (
    order_id bigint PRIMARY KEY REFERENCES lineshot_orders(id) ON DELETE CASCADE,
    customer_id bigint NOT NULL REFERENCES ls_customers(id),
    referral_id bigint NOT NULL REFERENCES ls_referrals(id),
    discount_cents integer NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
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
);
    await db.query('DROP TRIGGER IF EXISTS ls_award_confirmed_trigger ON lineshot_orders');
    await db.query('CREATE TRIGGER ls_award_confirmed_trigger AFTER INSERT OR UPDATE OF status,customer_email ON lineshot_orders FOR EACH ROW EXECUTE FUNCTION ls_award_confirmed()');
    await db.query('DROP TRIGGER IF EXISTS ls_complete_referral_trigger ON lineshot_orders');
    await db.query('CREATE TRIGGER ls_complete_referral_trigger AFTER INSERT OR UPDATE OF status,customer_email ON lineshot_orders FOR EACH ROW EXECUTE FUNCTION ls_complete_referral()');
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
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
          !Number.isSafeInteger(delta) || delta === 0 || Math.abs(delta) > 10000 || !reason)
        return res.status(400).json({ error: 'Membre, nombre de points ou motif invalide.' });
      const db = await pool.connect();
      try {
        await db.query('BEGIN');
        const updated = await db.query(
          'UPDATE ls_customers SET points=points+$1 WHERE email=$2 AND points+$1>=0 RETURNING id,email,points,created_at',
          [delta, email]
        );
        if (!updated.rowCount) {
          const exists = await db.query('SELECT points FROM ls_customers WHERE email=$1',[email]);
          throw new Error(exists.rowCount ? 'Ce membre n’a pas assez de points.' : 'Membre introuvable.');
        }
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

    if (action === 'me') {
      if (!session) return res.json({ customer: null });
      const ownReferral = await pool.query("SELECT id FROM ls_referrals WHERE referrer_id=$1 AND referred_id IS NULL LIMIT 1",[session.id]);
      if (!ownReferral.rowCount) {
        const ownCode='LS'+Number(session.id).toString(36).toUpperCase()+crypto.randomBytes(3).toString('hex').toUpperCase();
        await pool.query('INSERT INTO ls_referrals(referrer_id,referral_code) VALUES($1,$2) ON CONFLICT DO NOTHING',[session.id,ownCode]);
      }
      const referral = await pool.query(`SELECT r.referral_code,
        (SELECT COUNT(*)::int FROM ls_referrals x WHERE x.referrer_id=$1 AND x.status='completed') AS completed,
        (SELECT COUNT(*)::int FROM ls_referrals x WHERE x.referrer_id=$1 AND x.status='pending' AND x.referred_id IS NOT NULL) AS pending,
        (SELECT COUNT(*)::int FROM ls_referral_rewards rw WHERE rw.customer_id=$1 AND rw.used_order_id IS NULL) AS available_rewards
        FROM ls_referrals r WHERE r.referrer_id=$1 AND r.referred_id IS NULL ORDER BY r.id DESC LIMIT 1`,[session.id]);
      return res.json({ customer: session, referral: referral.rows[0] || null });
    }
    if (action === 'apply_referral_discount') {
      if (!session) return res.status(401).json({error:'Connecte-toi.'});
      const orderId=String(body.orderId||'');
      if(!/^\\d{1,18}$/.test(orderId)) return res.status(400).json({error:'Commande invalide.'});
      const db=await pool.connect();
      try{
        await db.query('BEGIN');
        const order=(await db.query('SELECT * FROM lineshot_orders WHERE id=$1 FOR UPDATE',[orderId])).rows[0];
        if(!order || (String(order.customer_email||'').toLowerCase()!==session.email &&
          !( !order.customer_email && order.customer_name===String(body.name||'') && order.contact===String(body.contact||''))) ||
          !['À confirmer','Commande reçue','En attente de confirmation','En attente','Nouvelle',''].includes(String(order.status||'')))
          throw new Error('Commande non admissible.');
        if(!order.customer_email) await db.query('UPDATE lineshot_orders SET customer_email=$1 WHERE id=$2',[session.email,orderId]);
        if(Number(order.total_cents)<2500) throw new Error('Le parrainage est valide à partir de 25 $ d’achat.');
        const prior=await db.query('SELECT 1 FROM ls_referral_order_discounts WHERE order_id=$1',[orderId]);
        if(prior.rowCount) throw new Error('Réduction déjà appliquée.');
        const referral=(await db.query(`SELECT r.id,r.status FROM ls_referrals r WHERE r.referred_id=$1 AND r.status='pending' AND r.discount_order_id IS NULL`,[session.id])).rows[0];
        const reward=(await db.query('SELECT id,referral_id FROM ls_referral_rewards WHERE customer_id=$1 AND used_order_id IS NULL ORDER BY created_at LIMIT 1 FOR UPDATE',[session.id])).rows[0];
        let referralId=null,kind='';
        if(referral){referralId=referral.id;kind='first_order';}
        else if(reward){referralId=reward.referral_id;kind='referrer_reward';}
        else {await db.query('COMMIT');return res.json({applied:false});}
        const discount=Math.min(Number(order.total_cents),Math.floor(Number(order.total_cents)*0.20));
        if(discount<=0) throw new Error('Commande invalide.');
        await db.query('UPDATE lineshot_orders SET total_cents=total_cents-$1 WHERE id=$2',[discount,orderId]);
        await db.query('INSERT INTO ls_referral_order_discounts(order_id,customer_id,referral_id,discount_cents) VALUES($1,$2,$3,$4)',[orderId,session.id,referralId,discount]);
        if(kind==='first_order') await db.query('UPDATE ls_referrals SET discount_order_id=$1 WHERE id=$2 AND discount_order_id IS NULL',[orderId,referralId]);
        if(kind==='referrer_reward') await db.query('UPDATE ls_referral_rewards SET used_order_id=$1,used_at=now() WHERE id=$2',[orderId,reward.id]);
        await db.query('COMMIT');
        return res.json({applied:true,discount_cents:discount,discount_percent:20,kind});
      }catch(error){await db.query('ROLLBACK');return res.status(400).json({error:error.message});}
      finally{db.release();}
    }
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
        const referralCode = String(body.referralCode || '').trim().toUpperCase().slice(0,24);
        const salt = crypto.randomBytes(16).toString('hex');
        const pass = await password(p, salt);
        try {
          const db = await pool.connect();
          try {
            await db.query('BEGIN');
            customer = (await db.query(
              'INSERT INTO ls_customers(email,pass,salt) VALUES($1,$2,$3) RETURNING id,email,points',
              [email, pass, salt]
            )).rows[0];
            const ownCode = 'LS' + customer.id.toString(36).toUpperCase() + crypto.randomBytes(3).toString('hex').toUpperCase();
            await db.query('INSERT INTO ls_referrals(referrer_id,referral_code) VALUES($1,$2)',[customer.id,ownCode]);
            if (referralCode) {
              const ref = (await db.query("SELECT r.id,r.referrer_id FROM ls_referrals r JOIN ls_customers owner ON owner.id=r.referrer_id WHERE r.referral_code=$1 AND r.status='pending' AND owner.email<>$2",[referralCode,email])).rows[0];
              if (ref && Number(ref.referrer_id)!==Number(customer.id))
                await db.query('UPDATE ls_referrals SET referred_id=$1 WHERE id=$2 AND referred_id IS NULL',[customer.id,ref.id]);
            }
            await db.query('COMMIT');
          } catch(error) { await db.query('ROLLBACK'); throw error; }
          finally { db.release(); }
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
