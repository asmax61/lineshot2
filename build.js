const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const root = __dirname;
const out = path.join(root, "dist");
fs.mkdirSync(out, { recursive: true });

for (const page of ["index", "admin", "information", "tracking"]) {
  const packed = fs.readFileSync(path.join(root, page + ".html.gz"));
  let html = zlib.gunzipSync(packed).toString("utf8");


  if (page !== "tracking") {
    const siteStyles = `
      <style id="lineshot-premium-refresh">
        :root{color-scheme:dark;--ls-bg:#080808;--ls-panel:#111;--ls-panel-2:#171717;--ls-text:#f7f7f7;--ls-muted:#a3a3a3;--ls-border:#2b2b2b;--ls-white:#fff}
        html{background:var(--ls-bg)}
        body{background:var(--ls-bg);color:var(--ls-text);font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;-webkit-font-smoothing:antialiased}
        header,nav{color:var(--ls-text)}
        h1,h2,h3,h4{color:var(--ls-white);letter-spacing:-.035em}
        p,small{color:#c5c5c5}
        a{color:inherit;text-underline-offset:3px}
        input,select,textarea{background:#151515!important;color:#fff!important;border:1px solid #353535!important;border-radius:12px!important}
        input::placeholder,textarea::placeholder{color:#858585}
        input:focus,select:focus,textarea:focus{outline:none;border-color:#aaa!important;box-shadow:0 0 0 3px rgba(255,255,255,.08)!important}
        button,.button,[type=submit]{border-radius:12px;transition:transform .16s ease,opacity .16s ease,background .16s ease}
        button:hover,.button:hover,[type=submit]:hover{transform:translateY(-1px)}
        button:focus-visible,a:focus-visible{outline:2px solid #fff;outline-offset:3px}
        [class*=card],[class*=panel],[class*=modal],[class*=drawer]{border-color:var(--ls-border)}
        hr{border-color:var(--ls-border)}
        table{border-collapse:collapse}
        th,td{border-bottom:1px solid var(--ls-border)}
        ::selection{background:#fff;color:#000}
        @media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;transition:none!important}}
      </style>`;
    if (html.includes("</body>")) html = html.replace("</body>", siteStyles + "</body>");
    else html += siteStyles;
  }

  if (page === "tracking") {
    const trackingStyles = `
      <style id="lineshot-tracking-refresh">
        :root{color-scheme:dark;--ls-ink:#f5f5f5;--ls-muted:#a1a1aa;--ls-line:#303030;--ls-paper:#101010;--ls-bg:#050505;--ls-accent:#fff;--ls-green:#75d6a5;--ls-green-bg:#10271c;--ls-orange:#ffc477;--ls-orange-bg:#302010;--ls-red:#ff8585;--ls-radius:20px}
        *{box-sizing:border-box}
        html{min-height:100%;background:var(--ls-bg)}
        body{min-height:100vh;margin:0;padding:34px 18px 56px;background:radial-gradient(ellipse at 50% -15%,#202020 0%,#050505 58%);color:var(--ls-ink);font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;font-size:15px;line-height:1.55;-webkit-font-smoothing:antialiased}
        body>header,body>main,body>section,main,header,.container,.page,.wrapper,#app,#root{width:min(100%,760px);margin-left:auto;margin-right:auto}
        body>header,header{margin-bottom:24px}
        h1{font-size:clamp(27px,5vw,38px);line-height:1.12;letter-spacing:-1.15px;font-weight:850;margin:0 0 9px}
        h2{font-size:20px;line-height:1.25;letter-spacing:-.35px;font-weight:780;margin:0 0 14px}
        h3{font-size:16px;font-weight:750;margin:0 0 10px}
        p{color:#d0d0d0}
        small,.muted,.subtitle,.description{color:var(--ls-muted)}
        a{color:inherit;text-underline-offset:3px}
        main,.container,.page,.wrapper,#app,#root{background:var(--ls-paper);border:1px solid #292929;border-radius:26px;padding:clamp(20px,5vw,36px);box-shadow:0 16px 48px rgba(0,0,0,.45)}
        section,article,.card,[class*="card"],[class*="panel"],[class*="order"],[class*="tracking"]{border-radius:var(--ls-radius)}
        .card,[class*="card"],[class*="panel"],[class*="order"],[class*="tracking"]{border:1px solid var(--ls-line);background:#171717;padding:18px}
        hr{border:0;border-top:1px solid var(--ls-line);margin:22px 0}
        label{display:block;color:#e5e5e5;font-size:13px;font-weight:700;margin:0 0 8px}
        input,select,textarea{display:block;width:100%;min-height:48px;margin-top:7px;padding:12px 14px;border:1px solid #3a3a3a;border-radius:12px;background:#1b1b1b;color:var(--ls-ink);font:inherit;outline:none;transition:border-color .18s,box-shadow .18s}
        input:focus,select:focus,textarea:focus{border-color:#777f91;box-shadow:0 0 0 4px rgba(71,82,105,.10)}
        button,.button,[type=submit]{min-height:48px;border:0;border-radius:13px;padding:12px 19px;background:#fff;color:#080808;font:700 14px inherit;cursor:pointer;box-shadow:0 5px 14px rgba(20,24,35,.12);transition:transform .15s,opacity .15s,box-shadow .15s}
        button:hover,.button:hover,[type=submit]:hover{transform:translateY(-1px);box-shadow:0 8px 18px rgba(20,24,35,.16)}
        button:disabled{opacity:.5;cursor:not-allowed;transform:none}
        [class*="status"],.status{display:inline-flex;align-items:center;gap:7px;width:max-content;max-width:100%;padding:7px 12px;border-radius:999px;background:#292929;color:#f0f0f0;font-size:12px;font-weight:800;letter-spacing:.01em}
        [class*="success"],[class*="complete"],[class*="paid"]{color:var(--ls-green);background:var(--ls-green-bg)}
        [class*="pending"],[class*="waiting"],[class*="confirm"]{color:var(--ls-orange);background:var(--ls-orange-bg)}
        [class*="error"],[class*="cancel"],[class*="refund"]{color:var(--ls-red);background:#351717}
        ul,ol{padding-left:21px}
        li{padding-left:3px;margin:6px 0}
        table{width:100%;border-collapse:collapse}
        th,td{padding:12px 10px;border-bottom:1px solid var(--ls-line);text-align:left;font-size:14px}
        th{color:var(--ls-muted);font-size:11px;text-transform:uppercase;letter-spacing:.07em}
        @media(max-width:560px){body{padding:18px 12px 36px}main,.container,.page,.wrapper,#app,#root{padding:21px 17px;border-radius:20px}h1{font-size:29px}button,.button,[type=submit]{width:100%}table{display:block;overflow-x:auto}}
        @media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;transition:none!important}}
      </style>`;
    if (html.includes("</body>")) html = html.replace("</body>", trackingStyles + "</body>");
    else html += trackingStyles;
  }

  if (page === "index") {
    const account = `
    <style>
    #ls-account-btn{position:fixed;top:16px;right:74px;bottom:auto;left:auto;z-index:9998;background:#fff;color:#111;border:1px solid #aaa;padding:10px 14px;border-radius:30px;font-weight:700;white-space:nowrap;cursor:pointer;box-shadow:0 4px 18px #0005}@media(max-width:480px){#ls-account-btn{top:12px;right:68px;padding:9px 11px;font-size:12px}}
    #ls-account-dialog{background:#111;color:#fff;border:1px solid #555;border-radius:22px;width:min(92vw,420px);padding:24px;box-sizing:border-box}
    #ls-account-dialog::backdrop{background:#000b}
    #ls-account-dialog input,#ls-account-dialog button{display:block;width:100%;box-sizing:border-box;margin:10px 0;padding:12px;border-radius:10px}
    #ls-account-dialog button{cursor:pointer;background:#fff;color:#111;border:0;font-weight:700}
    #ls-account-dialog .ls-close{background:#333;color:white}
    </style>
    <button id="ls-account-btn" type="button">Mon compte · Points</button>
    <script>
    (function(){
      const account=document.getElementById('ls-account-btn');
      if(!account)return;
      const findCart=()=>{
        const nodes=[...document.querySelectorAll('button,a,[role="button"],[aria-label],[title],[id*="cart" i],[class*="cart" i],[id*="panier" i],[class*="panier" i]')];
        const matches=nodes.filter(el=>{
          if(el===account||account.contains(el)||!el.getClientRects().length)return false;
          const label=[el.getAttribute('aria-label'),el.getAttribute('title'),el.id,typeof el.className==='string'?el.className:'',el.innerText].join(' ');
          return /panier|cart|basket|shopping.?bag|\bag\b|🛒/i.test(label);
        });
        return matches.sort((a,b)=>{
          const ar=a.getBoundingClientRect(),br=b.getBoundingClientRect();
          const af=(getComputedStyle(a).position==='fixed'?0:1000)+Math.abs(ar.top-20)+Math.abs(innerWidth-ar.right);
          const bf=(getComputedStyle(b).position==='fixed'?0:1000)+Math.abs(br.top-20)+Math.abs(innerWidth-br.right);
          return af-bf;
        })[0]||null;
      };
      const place=()=>{
        const cart=findCart();
        if(!cart){account.style.left='';account.style.right=innerWidth<=480?'68px':'74px';return;}
        const r=cart.getBoundingClientRect(),w=account.getBoundingClientRect().width;
        const gap=10;
        let left=r.left-w-gap;
        if(left<8){left=Math.min(innerWidth-w-8,Math.max(8,r.right+gap));}
        account.style.left=Math.round(left)+'px';
        account.style.right='auto';
        account.style.top=Math.max(6,Math.round(r.top+(r.height-account.offsetHeight)/2))+'px';
      };
      place();
      window.addEventListener('resize',place,{passive:true});
      window.addEventListener('scroll',place,{passive:true});
      new MutationObserver(place).observe(document.body,{childList:true,subtree:true,attributes:true});
      setTimeout(place,250);setTimeout(place,1000);
    })();
    </script>
    <dialog id="ls-account-dialog">
    <h2>Club LINE$HOT</h2>
    <div id="ls-account-content"></div>
    <p id="ls-account-msg" role="status"></p>
    <button class="ls-close" id="ls-account-close" type="button">Fermer</button>
    </dialog>
    <script>
    (function(){
      const d=document.getElementById('ls-account-dialog'), c=document.getElementById('ls-account-content'), msg=document.getElementById('ls-account-msg');
      async function api(action,data={}){
        const r=await fetch('/api/rewards',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data})});
        const j=await r.json();if(!r.ok)throw Error(j.error||'Erreur');return j;
      }
      function show(customer){
        msg.textContent='';
        if(customer){
          c.innerHTML='<p id="ls-email"></p><h3 id="ls-points"></h3><p>500 points = 5 $ · 1 000 = 10 $ · 2 000 = 20 $</p><p>Les récompenses sont à valider avec l’équipe.</p><button id="ls-logout">Déconnexion</button>';
          c.querySelector('#ls-email').textContent=customer.email;
          c.querySelector('#ls-points').textContent=customer.points+' points';
          c.querySelector('#ls-logout').onclick=async()=>{try{await api('logout');show(null)}catch(e){msg.textContent=e.message}};
        }else{
          c.innerHTML='<p>Crée ton compte et reçois 50 points de bienvenue.</p><form id="ls-auth"><input type="email" name="email" placeholder="Courriel" required autocomplete="email"><input type="password" name="password" placeholder="Mot de passe (8 caractères min.)" minlength="8" maxlength="128" required autocomplete="current-password"><button type="submit" value="login">Connexion</button><button type="submit" value="register">Créer un compte</button></form>';
          c.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const b=e.submitter;const buttons=c.querySelectorAll('button');buttons.forEach(x=>x.disabled=true);try{const j=await api(b?.value||'login',{email:f.get('email'),password:f.get('password')});show(j.customer);if(b?.value==='register')msg.textContent=j.welcomeEmailSent?'Un e-mail de bienvenue vient de t’être envoyé. Vérifie aussi tes spams.':'Compte créé, mais l’e-mail de bienvenue n’a pas pu être envoyé. Vérifie la configuration Gmail.';}catch(err){msg.textContent=err.message;buttons.forEach(x=>x.disabled=false)}};
        }
      }
      document.getElementById('ls-account-btn').onclick=async()=>{d.showModal();c.textContent='Chargement…';msg.textContent='';try{show((await api('me')).customer)}catch(e){c.textContent='';msg.textContent=e.message}};
      document.getElementById('ls-account-close').onclick=()=>d.close();
    })();
    </script>`;
    html=html.replace("</body>",account+"</body>");
  }
  if (page === "index") {
    const support = `
    <style id="lineshot-support-contact">
      #ls-support-contact{margin:42px auto 24px;padding:22px 18px;max-width:900px;background:#111;border:1px solid #303030;border-radius:18px;color:#fff;text-align:center}
      #ls-support-contact h2{margin:0 0 8px;font-size:21px}
      #ls-support-contact p{margin:0 0 16px;color:#aaa;font-size:13px}
      #ls-support-contact .ls-support-links{display:flex;justify-content:center;gap:12px;flex-wrap:wrap}
      #ls-support-contact a{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:11px 16px;border:1px solid #444;border-radius:11px;color:#fff;text-decoration:none;font-weight:700;font-size:14px}
      #ls-support-contact a:hover{background:#222}
    </style>
    <section id="ls-support-contact" aria-label="Contacter le support">
      <h2>Besoin d’aide ?</h2>
      <p>Le support LINE$HOT est disponible par e-mail, téléphone ou Instagram. Si ta demande concerne une commande, indique son numéro dans ton message.</p>
      <div class="ls-support-links">
        <a href="mailto:zakoshopbuissnes@gmail.com">✉ zakoshopbuissnes@gmail.com</a>
        <a href="tel:+14387936848">☎ +1 438-793-6848</a>
        <a href="https://www.instagram.com/plugdrip_mtl/" target="_blank" rel="noopener noreferrer">Instagram · @plugdrip_mtl</a>
      </div>
    </section>`;
    html = html.replace("</body>", support + "</body>");
  }

  if (page === "index") {
    const trackingButtonLayout = `
    <style id="ls-tracking-button-layout">
      #ls-inline-track-wrap{display:flex;justify-content:center;align-items:center;width:100%;margin:18px auto 26px;padding:0 16px;box-sizing:border-box}
      #ls-inline-track-wrap a,#ls-inline-track-wrap button{position:static!important;inset:auto!important;transform:none!important;display:inline-flex!important;align-items:center;justify-content:center;gap:8px;width:auto!important;min-width:0!important;min-height:38px!important;padding:9px 15px!important;border:1px solid #555!important;border-radius:999px!important;background:#fff!important;color:#111!important;font-size:13px!important;font-weight:700!important;line-height:1.2!important;box-shadow:0 3px 12px #0003!important;z-index:auto!important}
      #ls-inline-track-wrap a:hover,#ls-inline-track-wrap button:hover{background:#e8e8e8!important}
    </style>
    <script id="ls-tracking-button-relocate">
    (function(){
      function moveTrackingButton(){
        if(document.getElementById('ls-inline-track-wrap'))return;
        const nodes=[...document.querySelectorAll('a,button,[role="button"]')];
        const btn=nodes.find(el=>{
          if(el.closest('#ls-inline-track-wrap'))return false;
          const label=[el.innerText,el.getAttribute('aria-label'),el.getAttribute('title'),el.getAttribute('href'),el.id,typeof el.className==='string'?el.className:''].join(' ');
          return /suivre\\s*(votre\\s*)?commande|order[-_ ]?tracking|tracking/i.test(label);
        });
        if(!btn)return;
        const headings=[...document.querySelectorAll('h1,h2,h3,h4,[role="heading"]')];
        const faq=headings.find(el=>/faq|questions? fréquentes|foire aux questions/i.test(el.innerText||el.textContent||''));
        if(!faq)return;
        let faqSection=faq.closest('section,article,[id*="faq" i],[class*="faq" i]');
        if(!faqSection)faqSection=faq;
        const wrap=document.createElement('div');
        wrap.id='ls-inline-track-wrap';
        btn.parentNode.insertBefore(wrap,btn);
        wrap.appendChild(btn);
        faqSection.parentNode.insertBefore(wrap,faqSection);
      }
      moveTrackingButton();
      new MutationObserver(moveTrackingButton).observe(document.documentElement,{childList:true,subtree:true});
      document.addEventListener('DOMContentLoaded',moveTrackingButton);
      setTimeout(moveTrackingButton,400);
      setTimeout(moveTrackingButton,1200);
    })();
    </script>`;
    html = html.replace("</body>", trackingButtonLayout + "</body>");
  }

  if (page === "index") {
    // LS5 uses the existing $5 promotion and its server-side rules.
    const promoPayload = "body:JSON.stringify({action,...data})";
    if (!html.includes(promoPayload)) throw new Error("Validation promo introuvable.");
    html = html.replace(promoPayload, "body:JSON.stringify({action,...data,code:String(data.code||'').toUpperCase()==='LS5'?'NOEL5':data.code})");
    const oldField = '<label>Instagram ou numéro<input class="field" name="contact" required maxlength="120" placeholder="@instagram ou 514..."></label>';
    const newField = oldField + '<label>Adresse e-mail<input class="field" type="email" name="email" required maxlength="254" placeholder="ton@email.com" autocomplete="email"></label>';
    if (!html.includes(oldField)) throw new Error("Champ de contact introuvable; formulaire non modifié.");
    html = html.replace(oldField, newField);

    // Loyalty redemption is processed server-side after order creation.
    const rewardUI = `
    <label id="ls-reward-label">Récompense fidélité<select id="ls-reward-select"><option value="0">Aucune</option><option value="500">500 points — 5 $</option><option value="1000">1 000 points — 10 $</option><option value="2000">2 000 points — 20 $</option></select></label>
    <p class="small" id="ls-reward-info">Connecte-toi à ton compte pour utiliser tes points.</p>
    <script>
    document.addEventListener('DOMContentLoaded',async function(){
      try{
        const r=await fetch('/api/rewards',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'me'})});
        const j=await r.json(), c=j.customer;
        const sel=document.getElementById('ls-reward-select'), info=document.getElementById('ls-reward-info');
        if(!c){sel.disabled=true;return}
        info.textContent=c.points+' points disponibles. Utilise le même courriel pour la commande.';
        const email=document.querySelector('#orderForm input[name=email]');
        if(email){email.value=c.email;email.readOnly=true}
        Array.from(sel.options).forEach(o=>{if(Number(o.value)>c.points)o.disabled=true});
      }catch(e){document.getElementById('ls-reward-select').disabled=true}
    });
    </script>`;
    html=html.replace('<form id="orderForm">','<form id="orderForm">'+rewardUI);
    const rewardMarker="cart={};promoApplied=false;promoDiscount=0;";
    const rewardApply=`const rewardPoints=Number(document.getElementById('ls-reward-select')?.value||0);
if(rewardPoints){
  try{
    const rr=await fetch('/api/rewards',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'redeem',orderId:result.orderId,points:rewardPoints,name:f.get('name'),contact:f.get('contact')})});
    const rj=await rr.json();if(!rr.ok)throw Error(rj.error||'Récompense refusée');
    finalTotal=rj.total_cents;
  }catch(err){console.error('Récompense',err);alert('Commande créée, mais récompense non appliquée : '+err.message+' Contacte LINE$HOT avant de payer.');}
}`;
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
    html = html.replace(orderReset, rewardApply + mailSend + orderReset);
  }

  if (page === "index") {
    const old = "products.filter(p=>p.active).filter(p=>{";
    if (!html.includes(old)) throw new Error("Filtre catalogue introuvable");
    html = html.replace(old, "products.filter(p=>p.active && !/(lunette|montre|glasses|watches?)/i.test(Object.values(p||{}).filter(v=>typeof v==='string').join(' '))).filter(p=>{");
  }
  if (page === "admin") {
    const discontinuedCleanup = `<style id="ls-hide-discontinued-admin">.ls-discontinued-hidden{display:none!important}</style><script id="lineshot-remove-discontinued">(function(){const rx=/\\b(lunettes?|montres?|glasses|watches?)\\b/i;function clean(){const candidates=[...document.querySelectorAll("tr,li,article,[role=row],[data-product-id],[class*=product i],[class*=item i],[class*=card i],div")];for(const el of candidates){if(el.dataset.lsChecked==="1")continue;const t=(el.innerText||el.textContent||"").trim();if(!t||t.length>500||!rx.test(t))continue;let target=el;if(!/^(TR|LI|ARTICLE)$/i.test(el.tagName)&&!el.matches("[role=row],[data-product-id],[class*=product i],[class*=item i],[class*=card i]")){const p=el.closest("tr,li,article,[role=row],[data-product-id],[class*=product i],[class*=item i],[class*=card i]");if(p)target=p;}if(target!==document.body&&target!==document.documentElement){target.classList.add("ls-discontinued-hidden");target.dataset.lsChecked="1";}}}clean();new MutationObserver(clean).observe(document.documentElement,{childList:true,subtree:true});document.addEventListener("DOMContentLoaded",clean);setInterval(clean,1500)})();</script>`;
    const extra = `
    <style>
    #ls-admin-tools{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0}
    #ls-admin-tools input,#ls-admin-tools select{flex:1;min-width:150px;padding:10px}
    .ls-admin-note{color:#aaa;font-size:13px;margin:8px 0}
    </style>
    <script>
    (function(){
      const section=document.getElementById('ordersSection');
      const tools=document.createElement('div');tools.id='ls-admin-tools';
      tools.innerHTML='<input id="ls-order-search" placeholder="Rechercher une commande ou un client"><select id="ls-order-filter"><option value="">Tous les statuts</option><option>À confirmer</option><option>Commande reçue</option><option>En attente de confirmation</option><option>Confirmée</option><option>En préparation</option><option>Prête</option><option>Terminée</option><option>Annulée</option></select>';
      section.querySelector('h2').after(tools);
      const apply=()=>{const q=document.getElementById('ls-order-search').value.toLowerCase();const status=document.getElementById('ls-order-filter').value;document.querySelectorAll('#orders .order').forEach(el=>{const select=el.querySelector('select');el.style.display=(!q||el.textContent.toLowerCase().includes(q))&&(!status||select?.value===status)?'':'none';});};
      tools.addEventListener('input',apply);tools.addEventListener('change',apply);
      const original=refresh;refresh=async function(){await original();apply();};
    })();
    </script>`;

    const statusEmails = `
    <script id="lineshot-status-email-automation">
    (function(){
      const getOrderId=card=>{
        if(!card)return null;
        const direct=card.dataset.orderId||card.dataset.id||card.getAttribute('data-order-id')||card.id;
        const directMatch=String(direct||'').match(/(?:order|commande)?[-_ ]?(\\d{1,18})/i);
        if(directMatch)return directMatch[1];
        const text=card.innerText||card.textContent||'';
        const match=text.match(/(?:commande|order)\\s*#?\\s*(\\d{1,18})|#\\s*(\\d{1,18})/i);
        return match&&(match[1]||match[2])||null;
      };
      document.addEventListener('change',event=>{
        const select=event.target;
        if(!(select instanceof HTMLSelectElement))return;
        const card=select.closest('#orders .order');
        if(!card)return;
        const orderId=getOrderId(card),status=select.value;
        if(!orderId||!status)return;
        let attempts=0;
        const notify=async()=>{
          attempts++;
          try{
            const response=await fetch('/api/send-status-email',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({orderId,status})});
            if(response.status===409&&attempts<4){setTimeout(notify,900);return;}
            if(!response.ok){const data=await response.json().catch(()=>({}));console.warn('LINE$HOT statut: e-mail non envoyé',data.error||response.status);}
          }catch(error){console.warn('LINE$HOT statut: e-mail non envoyé',error);}
        };
        setTimeout(notify,1100);
      },true);
    })();
    </script>`;
    const membersLink = '<a href="/admin-members.html" style="display:inline-flex;margin:12px 0;padding:11px 16px;border:1px solid #555;border-radius:12px;color:#fff;text-decoration:none;font-weight:700">Gestion des membres et des points</a>';
    html = html.replace("</body>", membersLink + discontinuedCleanup + extra + statusEmails + "</body>");
  }
  fs.writeFileSync(path.join(out, page + ".html"), html);
}

fs.copyFileSync(path.join(root, "admin-members.html"), path.join(out, "admin-members.html"));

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
