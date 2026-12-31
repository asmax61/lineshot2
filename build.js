const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const root = __dirname;
const out = path.join(root, "dist");
fs.mkdirSync(out, { recursive: true });

for (const page of ["index", "admin", "information", "tracking"]) {
  const packed = fs.readFileSync(path.join(root, page + ".html.gz"));
  let html = zlib.gunzipSync(packed).toString("utf8");
  const legacyApiBase = "https://lineshot-shop-v2-8feg3et22-monoziyadi-3092s-projects.vercel.app";
  html = html.replaceAll(legacyApiBase, "");
  if (page === "admin") {
    html = html.replace(" · Contact : '+esc(o.contact)+' · Paiement : '+esc(o.payment)", " · Contact : '+esc(o.contact)+' · E-mail : '+esc(o.customer_email||'—')+' · Paiement : '+esc(o.payment)");
  }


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
    <style id="ls-account-premium">
      #ls-account-btn{position:static!important;inset:auto!important;transform:none!important;display:inline-flex!important;align-items:center;justify-content:center;width:auto!important;min-width:0!important;min-height:38px;margin:0;z-index:auto;background:#fff;color:#111;border:1px solid #aaa;padding:10px 14px;border-radius:30px;font-weight:750;white-space:nowrap;cursor:pointer;box-shadow:0 4px 18px #0005}
      @media(max-width:480px){#ls-account-btn{padding:9px 11px;font-size:12px}}
      #ls-account-dialog{width:min(94vw,480px);max-width:480px;max-height:88vh;overflow:auto;padding:0;border:1px solid #363636;border-radius:24px;background:#090909;color:#f7f7f7;box-shadow:0 24px 90px #000b}
      #ls-account-dialog::backdrop{background:rgba(0,0,0,.78);backdrop-filter:blur(7px)}
      #ls-account-dialog *{box-sizing:border-box}
      #ls-account-dialog .ls-account-head{padding:23px 23px 17px;background:linear-gradient(135deg,#242424,#0b0b0b);border-bottom:1px solid #292929}
      #ls-account-dialog .ls-eyebrow{font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:#aaa;font-weight:800}
      #ls-account-dialog h2{margin:7px 0 0;font-size:25px;letter-spacing:-.8px;color:#fff}
      #ls-account-dialog .ls-account-body{padding:20px 23px 23px}
      #ls-account-dialog .ls-points-card{padding:20px;border:1px solid #444;border-radius:18px;background:linear-gradient(145deg,#242424,#101010)}
      #ls-account-dialog .ls-points-label{font-size:11px;color:#bdbdbd;text-transform:uppercase;letter-spacing:.12em;font-weight:800}
      #ls-account-dialog .ls-points-number{font-size:42px;line-height:1.1;font-weight:850;letter-spacing:-1.8px;margin:8px 0 4px;color:#fff}
      #ls-account-dialog .ls-points-caption{font-size:12px;color:#aaa}
      #ls-account-dialog .ls-progress-track{height:7px;border-radius:20px;background:#3b3b3b;overflow:hidden;margin:15px 0 8px}
      #ls-account-dialog .ls-progress-fill{height:100%;background:#fff;border-radius:20px;transition:width .25s ease}
      #ls-account-dialog .ls-progress-copy{display:flex;justify-content:space-between;gap:10px;font-size:11px;color:#bcbcbc}
      #ls-account-dialog .ls-section-title{font-size:13px;font-weight:800;margin:22px 0 10px;color:#f5f5f5}
      #ls-account-dialog .ls-rewards-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
      #ls-account-dialog .ls-reward{padding:12px 9px;border:1px solid #333;border-radius:14px;background:#151515;min-width:0}
      #ls-account-dialog .ls-reward strong{display:block;font-size:18px;color:#fff}
      #ls-account-dialog .ls-reward span{display:block;font-size:10px;color:#aaa;margin-top:4px;line-height:1.35}
      #ls-account-dialog .ls-reward em{display:block;font-size:9px;font-style:normal;color:#ddd;margin-top:8px;font-weight:800}
      #ls-account-dialog .ls-account-note{font-size:11px;line-height:1.55;color:#999;margin:12px 0 0}
      #ls-account-dialog .ls-account-email{font-size:12px;color:#aaa;overflow-wrap:anywhere;margin:0 0 14px}
      #ls-account-dialog input{display:block;width:100%;margin:9px 0;padding:13px 14px;min-height:46px;border:1px solid #393939;border-radius:12px;background:#151515;color:#fff;font:inherit}
      #ls-account-dialog input:focus{outline:2px solid #777;outline-offset:1px}
      #ls-account-dialog button{font:inherit;cursor:pointer}
      #ls-account-dialog .ls-primary{width:100%;padding:13px 15px;border:0;border-radius:12px;background:#fff;color:#080808;font-weight:850;margin-top:8px}
      #ls-account-dialog .ls-secondary{width:100%;padding:12px 15px;border:1px solid #414141;border-radius:12px;background:#171717;color:#fff;font-weight:700;margin-top:9px}
      #ls-account-dialog button:disabled{opacity:.5;cursor:wait}
      #ls-account-dialog .ls-close{width:34px;height:34px;border:1px solid #454545;border-radius:50%;background:#191919;color:#fff;font-size:18px;line-height:1}
      #ls-account-dialog .ls-head-row{display:flex;align-items:center;justify-content:space-between;gap:12px}
      #ls-account-msg{min-height:18px;margin:12px 0 0;color:#ddd;font-size:12px;line-height:1.45}
      @media(max-width:390px){#ls-account-dialog .ls-account-body{padding:16px}#ls-account-dialog .ls-account-head{padding:19px 16px 15px}#ls-account-dialog .ls-rewards-grid{gap:6px}#ls-account-dialog .ls-reward{padding:10px 7px}#ls-account-dialog .ls-reward strong{font-size:16px}}
      @media(prefers-reduced-motion:reduce){#ls-account-dialog .ls-progress-fill{transition:none}}
    </style>
    <div id="ls-account-bar" style="display:flex;justify-content:center;align-items:center;gap:8px;padding:10px 12px;background:#080808;border-bottom:1px solid #292929"><button id="ls-account-btn" type="button" aria-haspopup="dialog" aria-controls="ls-account-dialog">Mon compte · Points</button></div>
    <dialog id="ls-account-dialog" aria-labelledby="ls-account-title">
      <div class="ls-account-head"><div class="ls-head-row"><span class="ls-eyebrow">LINE$HOT MEMBERS CLUB</span><button class="ls-close" id="ls-account-close" type="button" aria-label="Fermer">×</button></div><h2 id="ls-account-title">Ton espace membre</h2></div>
      <div class="ls-account-body"><div id="ls-account-content"></div><p id="ls-account-msg" role="status" aria-live="polite"></p></div>
    </dialog>
    <script>
    (function(){
      const bar=document.getElementById('ls-account-bar');const header=document.querySelector('header');if(header&&bar)header.insertAdjacentElement('afterend',bar);
      const d=document.getElementById('ls-account-dialog'),c=document.getElementById('ls-account-content'),msg=document.getElementById('ls-account-msg'),openBtn=document.getElementById('ls-account-btn');
      async function api(action,data){
        const r=await fetch('/api/rewards',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({action:action},data||{}))});
        const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'Une erreur est survenue.');return j;
      }
      function rewards(points){
        const grid=document.createElement('div');grid.className='ls-rewards-grid';
        [{points:500,value:'5 $'},{points:1000,value:'10 $'},{points:2000,value:'20 $'}].forEach(function(item){
          const card=document.createElement('div');card.className='ls-reward';
          const amount=document.createElement('strong');amount.textContent=item.value;
          const cost=document.createElement('span');cost.textContent=item.points.toLocaleString('fr-CA')+' points';
          const state=document.createElement('em');state.textContent=points>=item.points?'DISPONIBLE':'À DÉBLOQUER';
          card.append(amount,cost,state);grid.appendChild(card);
        });return grid;
      }
      function show(customer){
        msg.textContent='';c.replaceChildren();
        if(customer){
          const points=Math.max(0,Number(customer.points)||0),levels=[500,1000,2000],next=levels.find(function(n){return points<n;}),target=next||2000,pct=Math.min(100,Math.round(points/target*100));
          const email=document.createElement('p');email.className='ls-account-email';email.textContent=customer.email;
          const card=document.createElement('section');card.className='ls-points-card';
          const label=document.createElement('div');label.className='ls-points-label';label.textContent='Ton solde fidélité';
          const number=document.createElement('div');number.className='ls-points-number';number.textContent=points.toLocaleString('fr-CA');
          const caption=document.createElement('div');caption.className='ls-points-caption';caption.textContent='points LINE$HOT';
          const track=document.createElement('div');track.className='ls-progress-track';
          const fill=document.createElement('div');fill.className='ls-progress-fill';fill.style.width=pct+'%';track.appendChild(fill);
          const progress=document.createElement('div');progress.className='ls-progress-copy';
          const left=document.createElement('span');left.textContent=next?(next-points).toLocaleString('fr-CA')+' points avant '+(next/100)+' $':'Toutes les récompenses sont débloquées';
          const right=document.createElement('span');right.textContent=pct+'%';progress.append(left,right);
          card.append(label,number,caption,track,progress);
          const title=document.createElement('h3');title.className='ls-section-title';title.textContent='Tes récompenses';
          const note=document.createElement('p');note.className='ls-account-note';note.textContent='Utilise tes points au moment de passer commande. 500 points = 5 $ de réduction. Les récompenses sont soumises aux conditions de la boutique.';
          const logout=document.createElement('button');logout.type='button';logout.className='ls-secondary';logout.textContent='Se déconnecter';
          logout.addEventListener('click',async function(){logout.disabled=true;try{await api('logout');show(null);msg.textContent='Tu es déconnecté.';}catch(error){msg.textContent=error.message;logout.disabled=false;}});
          c.append(email,card,title,rewards(points),note,logout);
        }else{
          const intro=document.createElement('p');intro.className='ls-account-note';intro.textContent='Connecte-toi pour consulter ton solde et utiliser tes points. Nouveau ici ? Crée ton compte et reçois 50 points de bienvenue.';
          const form=document.createElement('form');form.id='ls-auth';
          const email=document.createElement('input');email.type='email';email.name='email';email.placeholder='Adresse e-mail';email.required=true;email.maxLength=254;email.autocomplete='email';
          const password=document.createElement('input');password.type='password';password.name='password';password.placeholder='Mot de passe (8 caractères minimum)';password.minLength=8;password.maxLength=128;password.required=true;password.autocomplete='current-password';
          const login=document.createElement('button');login.type='submit';login.value='login';login.className='ls-primary';login.textContent='Se connecter';
          const register=document.createElement('button');register.type='submit';register.value='register';register.className='ls-secondary';register.textContent='Créer mon compte · +50 points';
          form.append(email,password,login,register);
          form.addEventListener('submit',async function(event){
            event.preventDefault();const action=event.submitter&&event.submitter.value==='register'?'register':'login',buttons=form.querySelectorAll('button');
            buttons.forEach(function(button){button.disabled=true;});msg.textContent='Connexion en cours…';
            try{const result=await api(action,{email:email.value,password:password.value,referralCode:(sessionStorage.getItem('ls_referral_code')||new URLSearchParams(location.search).get('ref')||'').toUpperCase()});show(result.customer);if(action==='register')msg.textContent=result.welcomeEmailSent?'Compte créé ! Ton e-mail de bienvenue a été envoyé.':'Compte créé ! L’e-mail de bienvenue n’a pas pu être envoyé; vérifie la configuration Gmail.';}
            catch(error){msg.textContent=error.message;buttons.forEach(function(button){button.disabled=false;});}
          });
          c.append(intro,form);
        }
      }
      openBtn.addEventListener('click',async function(event){event.preventDefault();event.stopPropagation();if(!d.open){try{d.showModal();}catch(e){d.setAttribute('open','');d.style.position='fixed';d.style.inset='0';d.style.margin='auto';d.style.zIndex='2147483647';}}c.textContent='Chargement du compte…';msg.textContent='';try{show((await api('me')).customer);}catch(error){c.textContent='Impossible de charger le compte.';msg.textContent=error.message;}});
      document.getElementById('ls-account-close').addEventListener('click',function(){if(typeof d.close==='function')d.close();else d.removeAttribute('open');});
      d.addEventListener('click',function(event){if(event.target===d)d.close();});
    })();
    </script>`;
    // Dedicated account page, no modal on the storefront.
    const barStart=account.indexOf('<div id="ls-account-bar"');
    const barEnd=account.indexOf('</div>',barStart)+6;
    let member=account.slice(0,barStart)+account.slice(barEnd);
    member=member.replace('<dialog id="ls-account-dialog"','<main id="ls-account-dialog"').replace('</dialog>','</main>');
    member=member.replace("const bar=document.getElementById('ls-account-bar');const header=document.querySelector('header');if(header&&bar)header.insertAdjacentElement('afterend',bar);","");
    member=member.replace(",openBtn=document.getElementById('ls-account-btn')","");
    const start=member.indexOf("openBtn.addEventListener('click',async function(event)");
    const end=member.indexOf("      document.getElementById('ls-account-close')",start);
    if(start<0||end<0)throw Error("handler missing");
    member=member.slice(0,start)+`(async function(){c.textContent='Chargement du compte…';msg.textContent='';try{show((await api('me')).customer);}catch(error){c.textContent='Impossible de charger le compte.';msg.textContent=error.message;}})();
      `+member.slice(end);
    member=member.replace("document.getElementById('ls-account-close').addEventListener('click',function(){if(typeof d.close==='function')d.close();else d.removeAttribute('open');});","document.getElementById('ls-account-close').addEventListener('click',function(){location.href='/#shop';});");
    member=member.replace("d.addEventListener('click',function(event){if(event.target===d)d.close();});","");
    const layout=`<style>
      *{box-sizing:border-box}
      html{background:#080808;color:#f5f5f5;color-scheme:dark}
      body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 50% 0%,#292929 0%,#080808 60%);font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;padding:0 16px 48px}
      .member-nav{max-width:760px;margin:auto;display:flex;align-items:center;justify-content:space-between;padding:20px 0;border-bottom:1px solid #353535}
      .member-nav a{color:#fff;text-decoration:none;font-size:14px;font-weight:700}
      .member-brand{font-size:22px!important;letter-spacing:-1px}
      .member-menu-btn{width:42px;height:42px;display:grid;place-items:center;border:1px solid #414141;border-radius:13px;background:#151515;color:#fff;font-size:22px;line-height:1;cursor:pointer}
      .member-nav{position:relative}
      .member-drawer{position:fixed;z-index:10000;inset:0;visibility:hidden;pointer-events:none}
      .member-drawer.is-open{visibility:visible;pointer-events:auto}
      .member-drawer-backdrop{position:absolute;inset:0;background:#000b;opacity:0;transition:opacity .22s}
      .member-drawer.is-open .member-drawer-backdrop{opacity:1}
      .member-drawer-panel{position:absolute;inset:0 auto 0 0;width:min(86vw,340px);padding:24px 20px;background:#101010;border-right:1px solid #383838;transform:translateX(-102%);transition:transform .25s ease;box-shadow:20px 0 60px #0008}
      .member-drawer.is-open .member-drawer-panel{transform:translateX(0)}
      .member-drawer-head{display:flex;align-items:center;justify-content:space-between;padding-bottom:22px;border-bottom:1px solid #333;margin-bottom:14px}
      .member-drawer-head strong{font-size:18px;letter-spacing:-.5px}
      .member-drawer-close{width:36px;height:36px;border:1px solid #444;border-radius:50%;background:#1b1b1b;color:#fff;font-size:22px;cursor:pointer}
      .member-drawer a,.member-drawer .member-soon{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px 10px;border-bottom:1px solid #292929;color:#f5f5f5;text-decoration:none;font-size:14px;font-weight:700}
      .member-drawer .member-soon{color:#777;cursor:default}
      .member-drawer small{font-size:9px;letter-spacing:.1em;color:#888}
      body.member-menu-open{overflow:hidden}
      .member-intro{max-width:520px;margin:32px auto 0}
      .member-intro small{font-size:11px;letter-spacing:.22em;color:#aaa;font-weight:700}
      .member-intro h1{font-size:clamp(32px,8vw,48px);letter-spacing:-.06em;line-height:1.05;margin:10px 0}
      .member-intro p{color:#aaa;line-height:1.5;margin:0}
      #ls-account-dialog{display:block;position:static;width:min(100%,520px);max-width:none;max-height:none;margin:24px auto;overflow:visible;padding:0;border:1px solid #383838;border-radius:24px;background:#101010;color:#fff;box-shadow:0 20px 60px #0008}
      #ls-account-dialog .ls-account-head{padding:22px 24px;background:linear-gradient(135deg,#292929,#101010);border-radius:24px 24px 0 0}
      #ls-account-dialog .ls-account-body{padding:24px}
      #ls-account-dialog .ls-close{display:none}
      #ls-account-dialog button{cursor:pointer;font-size:15px}
      #ls-account-dialog .ls-primary,#ls-account-dialog .ls-secondary{width:100%;min-height:48px}
      #ls-account-dialog .ls-points-card{background:linear-gradient(135deg,#303030,#111);border:1px solid #444}
      #ls-account-dialog input{width:100%;font-size:16px;min-height:50px}
      #ls-account-dialog .ls-account-note{font-size:14px;line-height:1.5}
      #ls-account-dialog .ls-reward{padding:14px 10px}
      #ls-account-dialog .ls-reward span,#ls-account-dialog .ls-reward em{font-size:11px}
      #ls-account-dialog .ls-head-row{margin-bottom:4px}
      #ls-account-dialog .ls-primary{background:#fff;color:#080808}
      #ls-account-dialog .ls-secondary{background:#191919;color:#fff;border:1px solid #444}
      @media(max-width:480px){body{padding:0 12px 28px}.member-intro{margin-top:24px}#ls-account-dialog{margin:18px auto;border-radius:20px}#ls-account-dialog .ls-account-head,#ls-account-dialog .ls-account-body{padding:18px}}
    </style>`;
    const nav='<nav class="member-nav"><button class="member-menu-btn" id="member-menu-open" type="button" aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="member-drawer">☰</button><a class="member-brand" href="/#shop">LINE$HOT</a><a href="/#shop">← Boutique</a></nav><div class="member-drawer" id="member-drawer" aria-hidden="true"><div class="member-drawer-backdrop" data-menu-close></div><aside class="member-drawer-panel" role="dialog" aria-modal="true" aria-label="Menu de navigation"><div class="member-drawer-head"><strong>MENU LINE$HOT</strong><button class="member-drawer-close" type="button" data-menu-close aria-label="Fermer le menu">×</button></div><a href="#member-top">Mon espace</a><a href="#ls-account-dialog">Points &amp; récompenses</a><a href="/member-features.html#favorites">Favoris</a><a href="/member-features.html#alerts">Alertes de stock</a><a href="/member-features.html#reviews">Avis clients</a><a href="/member-features.html#referrals">Parrainage</a><a href="/#shop">Retour à la boutique <span>↗</span></a></aside></div><section class="member-intro" id="member-top"><small>MEMBERS CLUB</small><h1>Mon espace</h1><p>Retrouve tes points et tes récompenses LINE$HOT.</p></section><script>(function(){const drawer=document.getElementById("member-drawer"),open=document.getElementById("member-menu-open");if(!drawer||!open)return;function close(){drawer.classList.remove("is-open");drawer.setAttribute("aria-hidden","true");open.setAttribute("aria-expanded","false");document.body.classList.remove("member-menu-open");}function show(){drawer.classList.add("is-open");drawer.setAttribute("aria-hidden","false");open.setAttribute("aria-expanded","true");document.body.classList.add("member-menu-open");const closeBtn=drawer.querySelector(".member-drawer-close");if(closeBtn)closeBtn.focus();}open.addEventListener("click",show);drawer.querySelectorAll("[data-menu-close]").forEach(el=>el.addEventListener("click",close));drawer.querySelectorAll("a").forEach(el=>el.addEventListener("click",close));document.addEventListener("keydown",e=>{if(e.key==="Escape")close();});})();</script>';
    fs.writeFileSync(path.join(out,'account.html'),'<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mon compte · LINE$HOT</title>'+layout+'</head><body>'+nav+member+'</body></html>');
    const link=`<style id="ls-member-nav-style">
      #ls-account-bar{display:flex;justify-content:flex-end;align-items:center;position:static!important;inset:auto!important;transform:none!important;width:100%;padding:10px 16px;background:#080808;border-bottom:1px solid #292929;box-sizing:border-box}
      #ls-account-bar a{display:inline-flex;align-items:center;justify-content:center;gap:8px;position:static!important;inset:auto!important;transform:none!important;background:#fff;color:#111;padding:10px 16px;border-radius:999px;text-decoration:none;font-weight:750;font-size:14px;min-height:42px}
    </style><div id="ls-account-bar"><a href="/account.html" aria-label="Ouvrir mon compte et mes points"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></svg> Mon compte · Points</a></div><script>(function(){const bar=document.getElementById("ls-account-bar"),header=document.querySelector("header");if(bar&&header)header.insertAdjacentElement("afterend",bar);})();</script>`;
    html=html.replace("</body>",link+"</body>");

    const storeMenu = `
      <style id="ls-store-menu-style">
        #ls-store-menu-button{position:fixed;top:14px;left:14px;z-index:10001;width:44px;height:44px;border:1px solid #444;border-radius:13px;background:#111;color:#fff;font-size:23px;line-height:1;box-shadow:0 5px 22px #0008;cursor:pointer}
        #ls-store-menu{position:fixed;inset:0;z-index:10000;visibility:hidden;pointer-events:none}
        #ls-store-menu.is-open{visibility:visible;pointer-events:auto}
        #ls-store-menu .ls-store-backdrop{position:absolute;inset:0;background:#000b;opacity:0;transition:opacity .2s}
        #ls-store-menu.is-open .ls-store-backdrop{opacity:1}
        #ls-store-menu .ls-store-panel{position:absolute;inset:0 auto 0 0;width:min(86vw,340px);padding:24px 20px;background:#101010;border-right:1px solid #383838;transform:translateX(-102%);transition:transform .23s;box-shadow:20px 0 60px #0008;overflow:auto}
        #ls-store-menu.is-open .ls-store-panel{transform:translateX(0)}
        #ls-store-menu .ls-store-head{display:flex;justify-content:space-between;align-items:center;padding-bottom:20px;border-bottom:1px solid #333;margin-bottom:12px;color:#fff;font-weight:850}
        #ls-store-menu .ls-store-close{width:36px;height:36px;border:1px solid #444;border-radius:50%;background:#1b1b1b;color:#fff;font-size:22px}
        #ls-store-menu a{display:flex;justify-content:space-between;gap:10px;padding:14px 8px;border-bottom:1px solid #292929;color:#f5f5f5;text-decoration:none;font-size:14px;font-weight:700}
        body.ls-store-menu-open{overflow:hidden}
        @media(max-width:480px){#ls-store-menu-button{top:10px;left:10px;width:42px;height:42px}}
      </style>
      <button id="ls-store-menu-button" type="button" aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="ls-store-menu">☰</button>
      <div id="ls-store-menu" aria-hidden="true">
        <div class="ls-store-backdrop" data-ls-menu-close></div>
        <aside class="ls-store-panel" role="dialog" aria-modal="true" aria-label="Menu LINE$HOT">
          <div class="ls-store-head"><span>MENU LINE$HOT</span><button class="ls-store-close" type="button" data-ls-menu-close aria-label="Fermer">×</button></div>
          <a href="#shop">Boutique</a><a href="/tracking.html">Suivre ma commande</a><a href="/information.html">FAQ &amp; informations</a>
          <a href="/account.html">Mon compte &amp; fidélité</a><a href="/member-features.html#favorites">Mes favoris</a>
          <a href="/member-features.html#alerts">Alertes de stock</a><a href="/member-features.html#reviews">Laisser un avis</a>
          <a href="/member-features.html#referrals">Parrainage</a><a href="mailto:zakoshopbuissnes@gmail.com">Contacter le support</a>
        </aside>
      </div>
      <script id="ls-store-menu-script">(function(){
        const button=document.getElementById('ls-store-menu-button'),drawer=document.getElementById('ls-store-menu');
        if(!button||!drawer)return;
        function close(){drawer.classList.remove('is-open');drawer.setAttribute('aria-hidden','true');button.setAttribute('aria-expanded','false');document.body.classList.remove('ls-store-menu-open');}
        function open(){drawer.classList.add('is-open');drawer.setAttribute('aria-hidden','false');button.setAttribute('aria-expanded','true');document.body.classList.add('ls-store-menu-open');}
        button.addEventListener('click',()=>drawer.classList.contains('is-open')?close():open());
        drawer.querySelectorAll('[data-ls-menu-close],a').forEach(el=>el.addEventListener('click',close));
        document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
        const ref=new URLSearchParams(location.search).get('ref');if(ref)try{sessionStorage.setItem('ls_referral_code',ref.toUpperCase());}catch(e){}
      })();</script>`;
    html=html.replace("</body>",storeMenu+"</body>");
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
    html = html.replace(promoPayload, "body:JSON.stringify({action,...data,code:String(data.code||'').toUpperCase()==='LS5'?'NOEL5':data.code,referralCode:(new URLSearchParams(location.search).get('ref')||sessionStorage.getItem('ls_referral_code')||'').toUpperCase()})");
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
    const rewardApply=`try{
  const referralResponse=await fetch('/api/rewards',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'apply_referral_discount',orderId:result.orderId,name:f.get('name'),contact:f.get('contact')})});
  const referralResult=await referralResponse.json();
  if(referralResponse.ok && referralResult.applied){finalTotal=Math.max(0,finalTotal-Number(referralResult.discount_cents||0));toast('Réduction parrainage de 20 % appliquée !');}
  else if(!referralResponse.ok) console.warn('Réduction parrainage',referralResult.error);
}catch(referralError){console.warn('Réduction parrainage indisponible',referralError);}
const rewardPoints=Number(document.getElementById('ls-reward-select')?.value||0);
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
            const response=await fetch('/api/send-status-email',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({orderId,status,password:pass})});
            if(response.status===409&&attempts<4){setTimeout(notify,900);return;}
            if(!response.ok){const data=await response.json().catch(()=>({}));console.warn('LINE$HOT statut: e-mail non envoyé',data.error||response.status);}
          }catch(error){console.warn('LINE$HOT statut: e-mail non envoyé',error);}
        };
        setTimeout(notify,1100);
      },true);
    })();
    </script>`;
    const membersLink = '<a href="/admin-members.html" style="display:inline-flex;margin:12px 0;padding:11px 16px;border:1px solid #555;border-radius:12px;color:#fff;text-decoration:none;font-weight:700">Gestion des membres et des points</a> <a href="/admin-member-dashboard.html" style="display:inline-flex;margin:12px 0;padding:11px 16px;border:1px solid #555;border-radius:12px;color:#fff;text-decoration:none;font-weight:700">Tableau de bord membres &amp; avis</a>';
    html = html.replace("</body>", membersLink + discontinuedCleanup + extra + statusEmails + "</body>");
  }
  if (page === "index") html = html.replace("Commande confirmée ! Vérifiez vos courriels", "Demande envoyée — en attente de confirmation. Vérifie tes courriels");
  fs.writeFileSync(path.join(out, page + ".html"), html);
}

fs.copyFileSync(path.join(root, "admin-members.html"), path.join(out, "admin-members.html"));
fs.copyFileSync(path.join(root, "member-features.html"), path.join(out, "member-features.html"));
fs.copyFileSync(path.join(root, "admin-member-dashboard.html"), path.join(out, "admin-member-dashboard.html"));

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
