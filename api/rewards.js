const {Pool}=require('pg');
const crypto=require('node:crypto');
const {promisify}=require('node:util');
const scrypt=promisify(crypto.scrypt);
const pool=new Pool({connectionString:process.env.DATABASE_URL,max:2});
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
let ready;
function init(){return ready ||= pool.query(`CREATE TABLE IF NOT EXISTS ls_customers(id bigserial PRIMARY KEY,email text UNIQUE NOT NULL,pass text NOT NULL,salt text NOT NULL,points integer NOT NULL DEFAULT 50,created_at timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS ls_sessions(token text PRIMARY KEY,customer_id bigint REFERENCES ls_customers(id),expires timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS ls_reward_events(id bigserial PRIMARY KEY,customer_id bigint REFERENCES ls_customers(id),delta integer NOT NULL,reason text NOT NULL,created_at timestamptz DEFAULT now());`).catch(e=>{ready=null;throw e});}
async function password(p,s){return (await scrypt(p,s,64)).toString('hex')}
module.exports=async(req,res)=>{
res.setHeader('Cache-Control','no-store');
if(req.method!=='POST')return res.status(405).json({error:'Méthode non autorisée'});
if(req.headers.origin && new URL(req.headers.origin).host!==req.headers.host)return res.status(403).json({error:'Origine refusée'});
if(!process.env.DATABASE_URL)return res.status(503).json({error:'Base non configurée'});
try{
await init();
const b=req.body||{}, action=b.action;
const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('ls_session='))?.slice(11)||'';
const session=token?(await pool.query('SELECT c.id,c.email,c.points FROM ls_sessions s JOIN ls_customers c ON c.id=s.customer_id WHERE s.token=$1 AND s.expires>now()',[hash(token)])).rows[0]:null;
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
res.setHeader('Set-Cookie','ls_session='+t+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000');return res.json({customer:c});
}
return res.status(400).json({error:'Action inconnue'});
}catch(e){console.error('Rewards API',e);return res.status(500).json({error:'Service temporairement indisponible.'})}
};