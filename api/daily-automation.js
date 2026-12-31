const {Pool}=require("pg");
const nodemailer=require("nodemailer");
const pool=new Pool({connectionString:process.env.DATABASE_URL,max:2,connectionTimeoutMillis:8000});
const OWNER_EMAIL="zakoshopbuissnes@gmail.com";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
module.exports=async(req,res)=>{
res.setHeader("Cache-Control","no-store");
if(req.method!=="GET"&&req.method!=="POST")return res.status(405).json({error:"Méthode non autorisée"});
const secret=String(process.env.CRON_SECRET||"");
if(!secret||req.headers.authorization!=="Bearer "+secret)return res.status(401).json({error:"Accès refusé"});
const user=String(process.env.GMAIL_USER||"").trim(),pass=String(process.env.GMAIL_APP_PASSWORD||"").replace(/\s+/g,"");
if(!process.env.DATABASE_URL||!user||!pass)return res.status(503).json({error:"Configuration base de données ou Gmail manquante"});
try{
await pool.query("CREATE TABLE IF NOT EXISTS ls_stock_alerts(product_id text PRIMARY KEY,alerted_at timestamptz NOT NULL DEFAULT now())");
const low=await pool.query("SELECT id,name,stock FROM lineshot_products WHERE active=true AND stock<=2 ORDER BY stock ASC,name ASC");
await pool.query("DELETE FROM ls_stock_alerts a WHERE NOT EXISTS(SELECT 1 FROM lineshot_products p WHERE p.id=a.product_id AND p.active=true AND p.stock<=2)");
const fresh=[];
for(const p of low.rows){
const r=await pool.query("INSERT INTO ls_stock_alerts(product_id) VALUES($1) ON CONFLICT DO NOTHING RETURNING product_id",[p.id]);
if(r.rowCount)fresh.push(p);
}
const sales=await pool.query(`SELECT
COUNT(*)::int AS orders,
COUNT(*) FILTER(WHERE lower(status) IN ('terminée','terminé','payée','payé','paid','completed'))::int AS completed,
COALESCE(SUM(total_cents) FILTER(WHERE lower(status) IN ('terminée','terminé','payée','payé','paid','completed')),0)::bigint AS gross_cents,
COUNT(*) FILTER(WHERE lower(status) NOT IN ('annulée','annulee','annulé','cancelled','canceled'))::int AS active_orders,
COUNT(*) FILTER(WHERE lower(status) IN ('annulée','annulee','annulé','cancelled','canceled'))::int AS cancelled
FROM lineshot_orders
WHERE (created_at AT TIME ZONE 'America/Toronto')::date=(now() AT TIME ZONE 'America/Toronto')::date-1`);
const s=sales.rows[0],day=(await pool.query("SELECT to_char((now() AT TIME ZONE 'America/Toronto')::date-1,'DD/MM/YYYY') AS day")).rows[0].day;
const lowText=low.rows.length?low.rows.map(p=>p.name+" : "+p.stock+" restant(s)").join("\n"):"Aucun produit sous le seuil de 3 unités.";
const lowHtml=low.rows.length?'<ul>'+low.rows.map(p=>'<li>'+esc(p.name)+' : <b>'+p.stock+'</b> restant(s)</li>').join("")+'</ul>':'<p>Aucun produit sous le seuil de 3 unités.</p>';
const amount=(Number(s.gross_cents||0)/100).toLocaleString("fr-CA",{style:"currency",currency:"CAD"});
const text="LINE$HOT — Rapport quotidien du "+day+"\nCommandes reçues : "+s.orders+"\nCommandes actives : "+s.active_orders+"\nCommandes terminées/payées : "+s.completed+"\nVentes brutes encaissées/déclarées : "+amount+"\nCommandes annulées : "+s.cancelled+"\n\nStock bas :\n"+lowText+"\n\nCe rapport ne calcule pas le bénéfice net.";
const html='<!doctype html><html lang="fr"><body style="margin:0;background:#f5f5f5;padding:24px;font-family:Arial,sans-serif;color:#171717"><div style="max-width:600px;margin:auto;background:#fff;padding:28px;border-radius:14px"><h1>LINE$HOT</h1><h2>Rapport quotidien · '+day+'</h2><p>Commandes reçues : <b>'+s.orders+'</b></p><p>Commandes actives : <b>'+s.active_orders+'</b></p><p>Commandes terminées/payées : <b>'+s.completed+'</b></p><p>Ventes brutes déclarées : <b>'+amount+'</b></p><p>Commandes annulées : <b>'+s.cancelled+'</b></p><hr><h3>Alertes de stock</h3>'+lowHtml+'<p style="color:#777;font-size:12px">Le chiffre des ventes est brut; il ne représente pas le bénéfice net.</p></div></body></html>';
const transporter=nodemailer.createTransport({host:"smtp.gmail.com",port:465,secure:true,auth:{user,pass}});
await pool.query("ALTER TABLE lineshot_orders ADD COLUMN IF NOT EXISTS review_invited_at timestamptz");
let reviewInvitesSent=0,restockEmailsSent=0;
const inviteOrders=await pool.query(`SELECT o.id,o.customer_name,o.customer_email FROM lineshot_orders o
WHERE o.customer_email IS NOT NULL AND o.review_invited_at IS NULL
AND lower(o.status) IN ('terminée','terminé','payée','payé','paid','completed')
AND o.created_at>now()-interval '90 days'
AND NOT EXISTS(SELECT 1 FROM ls_reviews r WHERE r.order_id=o.id)
ORDER BY o.created_at ASC LIMIT 50`);
for(const order of inviteOrders.rows){
  try{
    await transporter.sendMail({from:{name:"LINE$HOT",address:user},to:order.customer_email,
      subject:"Ton avis compte — commande LINE$HOT #"+order.id,
      text:"Salut "+order.customer_name+", ta commande LINE$HOT est terminée. Laisse ton avis ici : https://lineshot-shop-v2.vercel.app/member-features.html?orderId="+order.id+"#reviews",
      html:'<div style="font-family:Arial,sans-serif;color:#171717;max-width:560px;margin:auto;padding:24px"><h1>LINE$HOT</h1><h2>Ton avis compte</h2><p>Salut '+esc(order.customer_name)+', ta commande <b>#'+esc(order.id)+'</b> est terminée.</p><p>Partage ton expérience et, si tu veux, ajoute une photo.</p><p><a href="https://lineshot-shop-v2.vercel.app/member-features.html?orderId='+encodeURIComponent(order.id)+'#reviews">Laisser un avis</a></p></div>'});
    await pool.query("UPDATE lineshot_orders SET review_invited_at=now() WHERE id=$1 AND review_invited_at IS NULL",[order.id]);
    reviewInvitesSent++;
  }catch(mailError){console.error("Review invitation failed",order.id,mailError);}
}
const readyAlerts=await pool.query(`SELECT s.id,s.customer_id,c.email,p.name,p.id AS product_id
FROM ls_restock_subscriptions s JOIN ls_customers c ON c.id=s.customer_id
JOIN lineshot_products p ON p.id=s.product_id
WHERE p.active=true AND p.stock>0 AND s.notified_at IS NULL
ORDER BY s.created_at ASC LIMIT 100`);
for(const alert of readyAlerts.rows){
  const claimed=await pool.query("UPDATE ls_restock_subscriptions SET notified_at=now() WHERE id=$1 AND notified_at IS NULL RETURNING id",[alert.id]);
  if(!claimed.rowCount)continue;
  try{
    await transporter.sendMail({from:{name:"LINE$HOT",address:user},to:alert.email,
      subject:"De retour en stock — "+alert.name,
      text:"Bonne nouvelle : "+alert.name+" est de nouveau disponible sur LINE$HOT. https://lineshot-shop-v2.vercel.app/#shop",
      html:'<div style="font-family:Arial,sans-serif;color:#171717;max-width:560px;margin:auto;padding:24px"><h1>LINE$HOT</h1><h2>De retour en stock</h2><p><b>'+esc(alert.name)+'</b> est de nouveau disponible.</p><p><a href="https://lineshot-shop-v2.vercel.app/#shop">Voir la boutique</a></p></div>'});
    restockEmailsSent++;
  }catch(mailError){
    await pool.query("UPDATE ls_restock_subscriptions SET notified_at=NULL WHERE id=$1",[alert.id]);
    console.error("Restock alert failed",alert.id,mailError);
  }
}
await transporter.sendMail({from:{name:"LINE$HOT",address:user},to:OWNER_EMAIL,subject:"LINE$HOT — Rapport quotidien du "+day,text,html});
return res.status(200).json({ok:true,reportSent:true,lowStockProducts:low.rows.length,newStockAlerts:fresh.length,reviewInvitesSent,restockEmailsSent});
}catch(e){console.error("Daily automation error",e);return res.status(500).json({error:"Automatisation quotidienne en échec."})}
};