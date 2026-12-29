const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const root = __dirname;
const out = path.join(root, "dist");
fs.mkdirSync(out, { recursive: true });

for (const page of ["index", "admin", "information", "tracking"]) {
  const packed = fs.readFileSync(path.join(root, page + ".html.gz"));
  let html = zlib.gunzipSync(packed).toString("utf8");


  if (page === "tracking") {
    const trackingStyles = `
      <style id="lineshot-tracking-refresh">
        :root{color-scheme:light;--ls-ink:#171923;--ls-muted:#737887;--ls-line:#e7e9ef;--ls-paper:#fff;--ls-bg:#f4f5f8;--ls-accent:#171923;--ls-green:#16845b;--ls-green-bg:#e8f6ef;--ls-orange:#a85d12;--ls-orange-bg:#fff3e5;--ls-red:#b42318;--ls-radius:20px}
        *{box-sizing:border-box}
        html{min-height:100%;background:var(--ls-bg)}
        body{min-height:100vh;margin:0;padding:34px 18px 56px;background:radial-gradient(ellipse at 50% -15%,#fff 0%,#f4f5f8 58%);color:var(--ls-ink);font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;font-size:15px;line-height:1.55;-webkit-font-smoothing:antialiased}
        body>header,body>main,body>section,main,header,.container,.page,.wrapper,#app,#root{width:min(100%,760px);margin-left:auto;margin-right:auto}
        body>header,header{margin-bottom:24px}
        h1{font-size:clamp(27px,5vw,38px);line-height:1.12;letter-spacing:-1.15px;font-weight:850;margin:0 0 9px}
        h2{font-size:20px;line-height:1.25;letter-spacing:-.35px;font-weight:780;margin:0 0 14px}
        h3{font-size:16px;font-weight:750;margin:0 0 10px}
        p{color:#555b69}
        small,.muted,.subtitle,.description{color:var(--ls-muted)}
        a{color:inherit;text-underline-offset:3px}
        main,.container,.page,.wrapper,#app,#root{background:var(--ls-paper);border:1px solid rgba(22,26,37,.07);border-radius:26px;padding:clamp(20px,5vw,36px);box-shadow:0 16px 48px rgba(25,31,45,.07)}
        section,article,.card,[class*="card"],[class*="panel"],[class*="order"],[class*="tracking"]{border-radius:var(--ls-radius)}
        .card,[class*="card"],[class*="panel"],[class*="order"],[class*="tracking"]{border:1px solid var(--ls-line);background:#fff;padding:18px}
        hr{border:0;border-top:1px solid var(--ls-line);margin:22px 0}
        label{display:block;color:#343947;font-size:13px;font-weight:700;margin:0 0 8px}
        input,select,textarea{display:block;width:100%;min-height:48px;margin-top:7px;padding:12px 14px;border:1px solid #dfe2e9;border-radius:12px;background:#fff;color:var(--ls-ink);font:inherit;outline:none;transition:border-color .18s,box-shadow .18s}
        input:focus,select:focus,textarea:focus{border-color:#777f91;box-shadow:0 0 0 4px rgba(71,82,105,.10)}
        button,.button,[type=submit]{min-height:48px;border:0;border-radius:13px;padding:12px 19px;background:#171923;color:#fff;font:700 14px inherit;cursor:pointer;box-shadow:0 5px 14px rgba(20,24,35,.12);transition:transform .15s,opacity .15s,box-shadow .15s}
        button:hover,.button:hover,[type=submit]:hover{transform:translateY(-1px);box-shadow:0 8px 18px rgba(20,24,35,.16)}
        button:disabled{opacity:.5;cursor:not-allowed;transform:none}
        [class*="status"],.status{display:inline-flex;align-items:center;gap:7px;width:max-content;max-width:100%;padding:7px 12px;border-radius:999px;background:#eef0f4;color:#343947;font-size:12px;font-weight:800;letter-spacing:.01em}
        [class*="success"],[class*="complete"],[class*="paid"]{color:var(--ls-green);background:var(--ls-green-bg)}
        [class*="pending"],[class*="waiting"],[class*="confirm"]{color:var(--ls-orange);background:var(--ls-orange-bg)}
        [class*="error"],[class*="cancel"],[class*="refund"]{color:var(--ls-red);background:#fff0ef}
        ul,ol{padding-left:21px}
        li{padding-left:3px;margin:6px 0}
        table{width:100%;border-collapse:collapse}
        th,td{padding:12px 10px;border-bottom:1px solid var(--ls-line);text-align:left;font-size:14px}
        th{color:var(--ls-muted);font-size:11px;text-transform:uppercase;letter-spacing:.07em}
        @media(max-width:560px){body{padding:18px 12px 36px}main,.container,.page,.wrapper,#app,#root{padding:21px 17px;border-radius:20px}h1{font-size:29px}button,.button,[type=submit]{width:100%}table{display:block;overflow-x:auto}}
        @media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;transition:none!important}}
      </style>`;
    if (!html.includes("</head>")) throw new Error("Balise head introuvable dans la page de suivi.");
    html = html.replace("</head>", trackingStyles + "</head>");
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
  toast(emailSent?'Commande confirmée ! Vérifiez vos courriels ainsi que vos courriers indésirables (spams) pour retrouver les instructions de paiement.':'Commande reçue, mais e-mail non envoyé. Consulte le suivi de ta commande.');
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
