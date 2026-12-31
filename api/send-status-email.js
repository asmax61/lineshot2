const {Pool}=require("pg");
const crypto=require("node:crypto");
const safeEqual=(a,b)=>{const x=Buffer.from(String(a||"")),y=Buffer.from(String(b||""));return x.length>0&&x.length===y.length&&crypto.timingSafeEqual(x,y)};
const nodemailer=require("nodemailer");
const pool=new Pool({connectionString:process.env.DATABASE_URL,max:2,connectionTimeoutMillis:8000});
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const messages={
"À confirmer":"Ta commande a bien été reçue et attend la vérification de l’équipe.",
"Commande reçue":"Ta commande a bien été reçue par LINE$HOT.",
"En attente de confirmation":"Ta commande est en attente de confirmation.",
"Confirmée":"Ta commande a été confirmée.",
"En préparation":"Ta commande est en préparation.",
"Prête":"Ta commande est prête. L’équipe te contactera pour la suite.",
"Terminée":"Ta commande est terminée. Merci d’avoir commandé chez LINE$HOT.",
"Annulée":"Ta commande a été annulée. Contacte le support si tu as des questions."
};
module.exports=async(req,res)=>{
res.setHeader("Cache-Control","no-store");
if(req.method!=="POST")return res.status(405).json({error:"Méthode non autorisée"});
const adminPassword=String(process.env.ADMIN_PASSWORD||"");
if(!adminPassword||!safeEqual(req.body?.password,adminPassword))return res.status(401).json({error:"Accès refusé"});
if(!process.env.DATABASE_URL)return res.status(503).json({error:"Base de données non configurée"});
const orderId=Number(req.body?.orderId),requested=String(req.body?.status||"");
if(!Number.isSafeInteger(orderId)||orderId<=0||!messages[requested])return res.status(400).json({error:"Commande ou statut invalide"});
const user=String(process.env.GMAIL_USER||"").trim(),pass=String(process.env.GMAIL_APP_PASSWORD||"").replace(/\s+/g,"");
if(!user||!pass)return res.status(503).json({error:"Service Gmail non configuré"});
let claimed=false;
try{
await pool.query("CREATE TABLE IF NOT EXISTS ls_order_status_emails(order_id bigint NOT NULL,status text NOT NULL,sent_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(order_id,status))");
const found=await pool.query("SELECT id,customer_name,customer_email,status FROM lineshot_orders WHERE id=$1",[orderId]);
if(!found.rowCount)return res.status(404).json({error:"Commande introuvable"});
const order=found.rows[0];
if(order.status!==requested)return res.status(409).json({error:"Le statut de la commande n’est pas encore synchronisé."});
if(!order.customer_email)return res.status(409).json({error:"Aucun courriel client enregistré."});
const claim=await pool.query("INSERT INTO ls_order_status_emails(order_id,status) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING order_id",[orderId,requested]);
if(!claim.rowCount)return res.status(200).json({ok:true,alreadySent:true});
claimed=true;
const url="https://lineshot-shop-v2.vercel.app/tracking.html?id="+encodeURIComponent(String(orderId));
const text="Bonjour "+order.customer_name+",\n\n"+messages[requested]+"\n\nSuivre la commande : "+url+"\n\nLINE$HOT";
const html='<!doctype html><html lang="fr"><body style="margin:0;background:#f5f5f5;padding:24px;font-family:Arial,sans-serif;color:#171717"><div style="max-width:600px;margin:auto;background:#fff;padding:28px;border-radius:14px"><h1>LINE$HOT</h1><h2>Mise à jour de ta commande #'+orderId+'</h2><p>Bonjour '+esc(order.customer_name)+',</p><p>'+esc(messages[requested])+'</p><p><a href="'+url+'">Suivre ma commande</a></p><p style="color:#777;font-size:12px">LINE$HOT · Canada</p></div></body></html>';
const transporter=nodemailer.createTransport({host:"smtp.gmail.com",port:465,secure:true,auth:{user,pass}});
await transporter.sendMail({from:{name:"LINE$HOT",address:user},to:order.customer_email,subject:"Mise à jour de ta commande LINE$HOT #"+orderId,text,html});
return res.status(200).json({ok:true,sent:true});
}catch(e){
if(claimed)try{await pool.query("DELETE FROM ls_order_status_emails WHERE order_id=$1 AND status=$2",[orderId,requested])}catch(_){}
console.error("Status email error",e);return res.status(502).json({error:"E-mail de mise à jour non envoyé."});
}
};