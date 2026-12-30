const {Pool}=require('pg');
const nodemailer=require('nodemailer');
const crypto=require('node:crypto');
const {promisify}=require('node:util');
const scrypt=promisify(crypto.scrypt);
const pool=new Pool({connectionString:process.env.DATABASE_URL,max:2});
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
async function sendWelcome(email,points){
const user=String(process.env.GMAIL_USER||'').trim(),pass=String(process.env.GMAIL_APP_PASSWORD||'').replace(/\\s+/g,'');
if(!user||!pass)throw Error('Service courriel non configuré');
const transporter=nodemailer.createTransport({host:'smtp.gmail.com',port:465,secure:true,auth:{user,pass}});
await transporter.sendMail({from:{name:'LINE$HOT',address:user},to:email,subject:'Bienvenue au Club LINE$HOT 🎉',text:'Bienvenue au Club LINE$HOT ! Ton compte est créé et tu reçois '+points+' points de bienvenue. Connecte-toi sur https://lineshot-shop-v2.vercel.app/ pour consulter tes points et tes récompenses.',html:'<!doctype html><html lang="fr"><body style="margin:0;background:#f4f4f4;padding:24px;font-family:Arial,sans-serif;color:#111"><div style="max-width:560px;margin:auto;background:#fff;padding:28px;border-radius:16px"><h1 style="letter-spacing:2px">LINE$HOT</h1><h2>Bienvenue au Club LINE$HOT</h2><p>Ton compte est créé avec succès.</p><p>Pour te souhaiter la bienvenue, nous t’offrons <b>'+points+' points</b>.</p><p>Connecte-toi sur <a href="https://lineshot-shop-v2.vercel.app/">LINE$HOT</a> pour consulter ton solde et utiliser tes récompenses.</p><p style="color:#777;font-size:12px">LINE$HOT · Canada</p></div></body></html>'});
}
let ready;
function init(){return ready ||= pool.query(`CREATE TABLE IF NOT EXISTS ls_customers(id bigserial PRIMARY KEY,email text UNIQUE NOT NULL,pass text NOT NULL,salt text NOT NULL,points integer NOT NULL DEFAULT 50,created_at timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS ls_sessions(token text PRIMARY KEY,customer_id bigint REFERENCES ls_customers(id),expires timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS ls_reward_redemptions(order_id bigint PRIMARY KEY,customer_id bigint REFERENCES ls_customers(id),points integer NOT NULL);
CREATE TABLE IF NOT EXISTS ls_reward_events(id bigserial PRIMARY KEY,customer_id bigint REFERENCES ls_customers(id),delta integer NOT NULL,reason text NOT NULL,created_at timestamptz DEFAULT now());`).catch(e=>{ready=null;throw e});}
// Award only once when an order is confirmed, including if its email is saved later.
async function installAwards(){
const db=await pool.connect();
try{
await db.query('BEGIN');
await db.query('SELECT pg_advisory_xact_lock(724190326)');
await db.query('CREATE TABLE IF NOT EXISTS ls_reward_awards(order_id bigint PRIMARY KEY,customer_id bigint REFERENCES ls_customers(id),points integer NOT NULL)');
await db.query(`CREATE OR REPLACE FUNCTION ls_award_confirmed() RETURNS trigger LANGUAGE plpgsql AS $func$
DECLARE cid bigint; pts integer;
BEGIN
IF lower(trim(coalesce(NEW.status,''))) NOT IN ('confirmée','confirmé','terminée','terminé','payée','payé','paid','completed','confirmed') OR NEW.customer_email IS NULL THEN RETURN NEW; END IF;
SELECT id INTO cid FROM ls_customers WHERE email=lower(trim(NEW.customer_email));
IF cid IS NULL THEN RETURN NEW; END IF;
pts := greatest(0, floor(NEW.total_cents::numeric/10)::integer);
INSERT INTO ls_reward_awards(order_id,customer_id,points) VALUES(NEW.id,cid,pts) ON CONFLICT DO NOTHING;
IF FOUND THEN
UPDATE ls_customers SET points=points+pts WHERE id=cid;
INSERT INTO ls_reward_events(customer_id,delta,reason) VALUES(cid,pts,'Commande confirmée # '||NEW.id);
END IF;
RETURN NEW;
END $funcconst {Pool}=require('pg');
const nodemailer=require('nodemailer');
const crypto=require('node:crypto');
const {promisify}=require('node:util');
const scrypt=promisify(crypto.scrypt);
const pool=new Pool({connectionString:process.env.DATABASE_URL,max:2});
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
async function sendWelcome(email,points){
const user=String(process.env.GMAIL_USER||'').trim(),pass=String(process.env.GMAIL_APP_PASSWORD||'').replace(/\\s+/g,'');
if(!user||!pass)throw Error('Service courriel non configuré');
const transporter=nodemailer.createTransport({host:'smtp.gmail.com',port:465,secure:true,auth:{user,pass}});
await transporter.sendMail({from:{name:'LINE$HOT',address:user},to:email,subject:'Bienvenue au Club LINE$HOT 🎉',text:'Bienvenue au Club LINE$HOT ! Ton compte est créé et tu reçois '+points+' points de bienvenue. Connecte-toi sur https://lineshot-shop-v2.vercel.app/ pour consulter tes points et tes récompenses.',html:'<!doctype html><html lang="fr"><body style="margin:0;background:#f4f4f4;padding:24px;font-family:Arial,sans-serif;color:#111"><div style="max-width:560px;margin:auto;background:#fff;padding:28px;border-radius:16px"><h1 style="letter-spacing:2px">LINE$HOT</h1><h2>Bienvenue au Club LINE$HOT</h2><p>Ton compte est créé avec succès.</p><p>Pour te souhaiter la bienvenue, nous t’offrons <b>'+points+' points</b>.</p><p>Connecte-toi sur <a href="https://lineshot-shop-v2.vercel.app/">LINE$HOT</a> pour consulter ton solde et utiliser tes récompenses.</p><p style="color:#777;font-size:12px">LINE$HOT · Canada</p></div></body></html>'});
}
let ready;
function init(){return ready ||= pool.query(`CREATE TABLE IF NOT EXISTS ls_customers(id bigserial PRIMARY KEY,email text UNIQUE NOT NULL,pass text NOT NULL,salt text NOT NULL,points integer NOT NULL DEFAULT 50,created_at timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS ls_sessions(token text PRIMARY KEY,customer_id bigint REFERENCES ls_customers(id),expires timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS ls_reward_redemptions(order_id bigint PRIMARY KEY,customer_id bigint REFERENCES ls_customers(id),points integer NOT NULL);
CREATE TABLE IF NOT EXISTS ls_reward_events(id bigserial PRIMARY KEY,customer_id bigint REFERENCES ls_customers(id),delta integer NOT NULL,reason text NOT NULL,created_at timestamptz DEFAULT now());`).catch(e=>{ready=null;throw e});}
// Award only once when an order is confirmed, including if its email is saved later.
);
await db.query('DROP TRIGGER IF EXISTS ls_award_confirmed_trigger ON lineshot_orders');
await db.query('CREATE TRIGGER ls_award_confirmed_trigger AFTER INSERT OR UPDATE OF status,customer_email ON lineshot_orders FOR EACH ROW EXECUTE FUNCTION ls_award_confirmed()');
await db.query('COMMIT');
}catch(e){await db.query('ROLLBACK');throw e}finally{db.release()}
}
let awardsReady;
function awards(){return awardsReady ||= installAwards().catch(e=>{awardsReady=null;throw e})}
async function password(p,s){return (await scrypt(p,s,64)).toString('hex')}
module.exports=async(req,res)=>{
res.setHeader('Cache-Control','no-store');
if(req.method!=='POST')return res.status(405).json({error:'Méthode non autorisée'});
if(req.headers.origin && new URL(req.headers.origin).host!==req.headers.host)return res.status(403).json({error:'Origine refusée'});
if(!process.env.DATABASE_URL)return res.status(503).json({error:'Base non configurée'});
try{
await init();await awards();
const b=req.body||{}, action=b.action;
const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('ls_session='))?.slice(11)||'';
const session=token?(await pool.query('SELECT c.id,c.email,c.points FROM ls_sessions s JOIN ls_customers c ON c.id=s.customer_id WHERE s.token=$1 AND s.expires>now()',[hash(token)])).rows[0]:null;
if(action==='redeem'){
if(!session)return res.status(401).json({error:'Connecte-toi.'});
const id=String(b.orderId||''),points=Number(b.points);
if(!/^\d+$/.test(id)||![500,1000,2000].includes(points))return res.status(400).json({error:'Récompense invalide.'});
const db=await pool.connect();
try{
await db.query('BEGIN');
const order=(await db.query('SELECT * FROM lineshot_orders WHERE id=$1 FOR UPDATE',[id])).rows[0];
if(!order||order.customer_name!==String(b.name||'')||order.contact!==String(b.contact||'')||String(order.customer_email||'').toLowerCase()!==session.email||!['À confirmer','Commande reçue','En attente de confirmation','En attente','Nouvelle',''].includes(String(order.status||'')))throw Error('Commande non admissible.');
const prior=await db.query('SELECT 1 FROM ls_reward_redemptions WHERE order_id=$1',[id]);if(prior.rowCount)throw Error('Récompense déjà utilisée.');
const cents=points; if(Number(order.total_cents)<cents)throw Error('Panier trop petit.');
const updated=await db.query('UPDATE ls_customers SET points=points-$1 WHERE id=$2 AND points >= $1 RETURNING points',[points,session.id]);if(!updated.rowCount)throw Error('Points insuffisants.');
await db.query('INSERT INTO ls_reward_redemptions(order_id,customer_id,points) VALUES($1,$2,$3)',[id,session.id,points]);
await db.query('UPDATE lineshot_orders SET total_cents=total_cents-$1 WHERE id=$2',[cents,id]);
await db.query('INSERT INTO ls_reward_events(customer_id,delta,reason) VALUES($1,$2,$3)',[session.id,-points,'Récompense commande #'+id]);
await db.query('COMMIT');return res.json({discount_cents:cents,total_cents:Number(order.total_cents)-cents});
}catch(e){await db.query('ROLLBACK');return res.status(400).json({error:e.message});}finally{db.release()}
}
if(action==='me')return res.json({customer:session||null});
if(action==='logout'){if(token)await pool.query('DELETE FROM ls_sessions WHERE token=$1',[hash(token)]);res.setHeader('Set-Cookie','ls_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0');return res.json({ok:true})}
if(action==='register'||action==='login'){
const email=String(b.email||'').trim().toLowerCase(),p=String(b.password||'');
if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||p.length<8||p.length>128)return res.status(400).json({error:'Courriel valide et mot de passe de 8 à 128 caractères requis.'});
let c;
if(action==='register'){
const salt=crypto.randomBytes(16).toString('hex'),pass=await password(p,salt);
try{c=(await pool.query('INSERT INTO ls_customers(email,pass,salt) VALUES($1,$2,$3) RETURNING id,email,points',[email,pass,salt])).rows[0]}catch(e){if(e.code==='23505')return res.status(409).json({error:'Compte déjà existant.'});throw e}
}else{
const row=(await pool.query('SELECT * FROM ls_customers WHERE email=$1',[email])).rows[0];
if(!row||!crypto.timingSafeEqual(Buffer.from(await password(p,row.salt),'hex'),Buffer.from(row.pass,'hex')))return res.status(401).json({error:'Identifiants incorrects.'});
c={id:row.id,email:row.email,points:row.points};
}
const t=crypto.randomBytes(32).toString('hex');await pool.query("INSERT INTO ls_sessions(token,customer_id,expires) VALUES($1,$2,now()+interval '30 days')",[hash(t),c.id]);
res.setHeader('Set-Cookie','ls_session='+t+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000');
let welcomeEmailSent=null;
if(action==='register'){
try{await sendWelcome(c.email,c.points);welcomeEmailSent=true}
catch(mailError){welcomeEmailSent=false;console.error('Welcome email failed',mailError)}
}
return res.json({customer:c,welcomeEmailSent});
}
return res.status(400).json({error:'Action inconnue'});
}catch(e){console.error('Rewards API',e);return res.status(500).json({error:'Service temporairement indisponible.'})}
};