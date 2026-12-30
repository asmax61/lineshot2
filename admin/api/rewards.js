const {Pool}=require("pg");
const pool=new Pool({connectionString:process.env.DATABASE_URL,max:2});
module.exports=async(req,res)=>{
res.setHeader("Cache-Control","no-store");
if(req.headers["x-workspace-key"]!==process.env.WORKSPACE_KEY)return res.status(401).json({error:"Clé invalide"});
if(!process.env.DATABASE_URL)return res.status(503).json({error:"Base non configurée"});
try{
if(req.method==="GET"){
const q=String(req.query?.q||"").trim().toLowerCase();
const result=await pool.query(`SELECT c.id,c.email,c.points,c.created_at,
(SELECT count(*)::int FROM ls_reward_events e WHERE e.customer_id=c.id) AS activity_count
FROM ls_customers c
WHERE ($1='' OR c.email ILIKE '%'||$1||'%')
ORDER BY c.created_at DESC LIMIT 500`,[q]);
return res.status(200).json({members:result.rows});
}
if(req.method==="POST"){
const email=String(req.body?.email||"").trim().toLowerCase();
const points=Number(req.body?.points);
const reason=String(req.body?.reason||"Bonus de l'équipe LINE$HOT").trim().slice(0,120);
if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!Number.isSafeInteger(points)||points<1||points>100000)return res.status(400).json({error:"Courriel ou nombre de points invalide."});
const db=await pool.connect();
try{
await db.query("BEGIN");
const updated=await db.query("UPDATE ls_customers SET points=points+$1 WHERE email=$2 RETURNING id,email,points",[points,email]);
if(!updated.rowCount)throw Error("Aucun membre trouvé avec ce courriel.");
await db.query("INSERT INTO ls_reward_events(customer_id,delta,reason) VALUES($1,$2,$3)",[updated.rows[0].id,points,reason||"Bonus de l'équipe LINE$HOT"]);
await db.query("COMMIT");
return res.status(200).json({member:updated.rows[0]});
}catch(e){await db.query("ROLLBACK");return res.status(400).json({error:e.message});}
finally{db.release()}
}
return res.status(405).json({error:"Méthode non autorisée"});
}catch(e){console.error("Admin rewards",e);return res.status(500).json({error:"Erreur de gestion des membres."})}
};