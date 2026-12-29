const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const root = __dirname;
const out = path.join(root, "dist");
fs.mkdirSync(out, { recursive: true });

for (const page of ["index", "admin", "information", "tracking"]) {
  const packed = fs.readFileSync(path.join(root, page + ".html.gz"));
  let html = zlib.gunzipSync(packed).toString("utf8");

  if (page === "admin") {
    const oldStatusHandler = "async function setStatus(id){await api('status',{id,status:document.getElementById('status-'+id).value});await refresh()}";
    const newStatusHandler = `async function setStatus(id){
  const status=document.getElementById('status-'+id).value;
  await api('status',{id,status});
  if(status==='Prête'){
    try{
      const response=await fetch('/api/send-interac-instructions',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id,password:pass})
      });
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Envoi impossible');
      if(result.sent)alert('Instructions Interac envoyées au client par e-mail.');
      else if(result.alreadySent)alert('Les instructions Interac ont déjà été envoyées pour cette commande.');
    }catch(error){
      alert('Statut mis à jour, mais e-mail Interac non envoyé : '+error.message);
    }
  }
  await refresh();
}`;
    if (!html.includes(oldStatusHandler)) throw new Error("Fonction setStatus introuvable dans admin.");
    html = html.replace(oldStatusHandler, newStatusHandler);
  }

  if (page === "index") {
    const oldField = '<label>Instagram ou numéro<input class="field" name="contact" required maxlength="120" placeholder="@instagram ou 514..."></label>';
    const newField = oldField + '<label>Adresse e-mail<input class="field" type="email" name="email" required maxlength="254" placeholder="ton@email.com" autocomplete="email"></label>';
    if (!html.includes(oldField)) throw new Error("Champ de contact introuvable; formulaire non modifié.");
    html = html.replace(oldField, newField);

    const orderReset = "cart={};promoApplied=false;promoDiscount=0;";
    const mailSend = `let emailSent=false;
try {
  const mailResponse=await fetch('/api/send-order-email',{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({
      email:f.get('email'),
      name:f.get('name'),
      contact:f.get('contact'),
      payment:f.get('payment'),
      orderId:result.orderId,
      total_cents:finalTotal,
      items:Object.entries(cart).map(([id,quantity])=>{
        const product=products.find(x=>x.id===id);
        return {name:product?.name||id,quantity};
      })
    })
  });
  emailSent=mailResponse.ok;
  toast(emailSent?'Commande confirmée ! Vérifie ta boîte courriel et tes courriers indésirables (spams).':'Commande reçue, mais e-mail non envoyé. Consulte le suivi de ta commande.');
} catch(mailError) {
  console.error('E-mail client non envoyé',mailError);
  toast('Commande reçue, mais e-mail non envoyé');
}`;
    if (!html.includes(orderReset)) throw new Error("Point d'insertion de l'e-mail introuvable.");
    html = html.replace(orderReset, mailSend + orderReset);
  }

  fs.writeFileSync(path.join(out, page + ".html"), html);
}

async function download(url, filename) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Asset download failed: " + filename + " (" + response.status + ")");
  fs.writeFileSync(path.join(out, filename), Buffer.from(await response.arrayBuffer()));
}

async function main() {
  await download(
    "https://lineshot-shop-v2.vercel.app/logo-lineshot.png",
    "logo-lineshot.png"
  );
  await download(
    "https://lineshot-shop-v2-8feg3et22-monoziyadi-3092s-projects.vercel.app/watch-drop-002.webp",
    "watch-drop-002.webp"
  );
  console.log("LINE$HOT build ready:", fs.readdirSync(out).join(", "));
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
