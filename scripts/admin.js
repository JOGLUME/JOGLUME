(() => {
  const API = "/api";
  let account = null;
  let authMode = "login";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  async function request(path, options={}) {
    const token = localStorage.getItem("joglume_auth_token");
    const response = await fetch(API + path, {credentials:"same-origin", cache:"no-store", ...options,
      headers:{"Content-Type":"application/json", ...(token ? {Authorization:"Bearer "+token} : {}), ...(options.headers||{})}});
    const data = await response.json().catch(()=>({}));
    if (!response.ok) throw new Error(data.error || "Não foi possível concluir a operação.");
    return data;
  }
  function addShell() {
    const actions = document.querySelector(".topbar-actions");
    if (actions && !document.getElementById("joglume-account-open")) {
      const button = document.createElement("button");
      button.id = "joglume-account-open"; button.className = "icon-button admin-account-button";
      button.type = "button"; button.setAttribute("aria-label","Minha conta"); button.title="Minha conta"; button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"></circle><path d="M4.5 21a7.5 7.5 0 0 1 15 0"></path></svg>'; button.addEventListener("click", openAccount);
      actions.appendChild(button);
    }
    if (!document.getElementById("joglume-account-layer")) {
      const layer = document.createElement("div");
      layer.id = "joglume-account-layer"; layer.className = "jgl-layer hidden";
      layer.innerHTML = '<section class="jgl-dialog" role="dialog" aria-modal="true" aria-labelledby="jgl-account-title"><button class="jgl-close" data-close>×</button><span class="section-subtitle">CONTA JOGLUME</span><h2 id="jgl-account-title">Entrar ou criar conta</h2><div id="jgl-account-content"></div></section>';
      layer.addEventListener("click", e => { if(e.target===layer || e.target.closest("[data-close]")) layer.classList.add("hidden"); });
      document.body.appendChild(layer);
    }
    if (!document.getElementById("jgl-admin-page")) {
      const main = document.querySelector(".main-content");
      if (!main) return;
      const page = document.createElement("section");
      page.id="jgl-admin-page"; page.className="page";
      page.innerHTML = '<div class="page-header"><span class="section-subtitle">ÁREA RESTRITA</span><h1>Painel de administração</h1><p>Gerencie a comunidade e acompanhe a atividade do Joglume.</p></div><div id="jgl-admin-content" class="jgl-admin-grid"><p>Carregando painel...</p></div>';
      main.appendChild(page);
    }
  }
  function openAccount() {
    const layer=document.getElementById("joglume-account-layer");
    layer.classList.remove("hidden");
    renderAccount();
  }
  function setPage(page) {
    document.querySelectorAll(".page").forEach(x=>x.classList.remove("active"));
    const target=document.getElementById(page==="admin"?"jgl-admin-page":"page-"+page);
    if(target) target.classList.add("active");
    document.querySelectorAll(".nav-item").forEach(x=>x.classList.remove("active"));
    const crumb=document.getElementById("current-page-name");
    if(crumb) crumb.textContent=page==="admin"?"Administração":"Conta";
    if(page==="admin") loadAdmin();
  }
  async function refreshAccount(retries=0) {
    account=await request("/account/session");
    if (!account.signedIn && retries > 0) {
      await new Promise(resolve=>setTimeout(resolve,250));
      return refreshAccount(retries-1);
    }
    const button=document.getElementById("joglume-account-open");
    if(button) { button.dataset.signedIn=account.signedIn?"true":"false"; button.setAttribute("aria-label",account.signedIn ? (account.displayName || account.email || "Minha conta") : "Entrar"); button.title=account.signedIn ? (account.displayName || account.email || "Minha conta") : "Entrar"; if(account.avatarData){button.innerHTML='<img class="jgl-top-avatar" alt="" src="'+account.avatarData+'">';}else{button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"></circle><path d="M4.5 21a7.5 7.5 0 0 1 15 0"></path></svg>';} }
    let nav=document.getElementById("jgl-admin-nav");
    if(account.signedIn && ["owner","admin"].includes(account.role)) {
      if(!nav) {
        nav=document.createElement("button"); nav.id="jgl-admin-nav"; nav.className="nav-item";
        nav.innerHTML='<span>♛</span> Painel administrativo';
        nav.addEventListener("click",()=>setPage("admin"));
        const bottom=document.querySelector(".sidebar-bottom"); if(bottom) bottom.prepend(nav);
      }
      nav.style.display="";
    } else if(nav) nav.remove();
  }
  function renderAccount(message="") {
    const root=document.getElementById("jgl-account-content");
    if(!root)return;
    const layer=document.getElementById("joglume-account-layer");
    const title=document.getElementById("jgl-account-title");
    if(account?.signedIn) {
      if(title) title.textContent="Sua conta";
      const initial=String(account.displayName||account.email||"J").trim().charAt(0).toUpperCase();
      const role=account.role==="owner"?"Proprietário":account.role==="admin"?"Administrador":"Membro";
      root.innerHTML='<div class="jgl-profile"><div class="jgl-profile-avatar">'+(account.avatarData?'<img alt="" src="'+account.avatarData+'">':esc(initial))+'</div><div class="jgl-profile-copy"><span class="jgl-online"><i></i> CONECTADO</span><h3>'+esc(account.displayName||"Usuário Joglume")+'</h3><p>'+esc(account.email||"")+'</p></div></div><form id="jgl-profile-form" class="jgl-profile-form"><label>Nome de exibição<input name="displayName" maxlength="60" required value="'+esc(account.displayName||"")+'"></label><label>Foto de perfil<input name="avatar" type="file" accept="image/png,image/jpeg,image/webp"></label><div class="jgl-avatar-preview">'+(account.avatarData?'<img alt="Prévia da foto" src="'+account.avatarData+'">':'<span>Prévia da foto</span>')+'</div><button class="jgl-submit" type="submit"><span>Salvar perfil</span><b>✓</b></button></form><div class="jgl-profile-details"><div><span>Tipo de conta</span><strong>'+esc(role)+'</strong></div><div><span>Login</span><strong>'+esc(account.provider==="google"?"Google":"E-mail e senha")+'</strong></div></div>'+(account.role==="owner"||account.role==="admin"?'<button class="jgl-open-admin" id="jgl-open-admin">Abrir painel administrativo <span>→</span></button>':'')+'<p class="jgl-feedback jgl-feedback-success">'+esc(message)+'</p><button class="jgl-logout" id="jgl-logout"><span>↪</span> Sair da conta</button>';
      const profileForm=root.querySelector("#jgl-profile-form");
      const avatarInput=profileForm.querySelector('input[name="avatar"]');
      avatarInput.onchange=()=>{const file=avatarInput.files?.[0];if(!file)return;const url=URL.createObjectURL(file);root.querySelector(".jgl-avatar-preview").innerHTML='<img alt="Prévia da foto" src="'+url+'">';};
      profileForm.onsubmit=async e=>{e.preventDefault();const save=profileForm.querySelector("button[type=submit]");save.disabled=true;try{let avatarData=null;const file=avatarInput.files?.[0];if(file){if(!/^image\\/(jpeg|png|webp)$/.test(file.type))throw new Error("Escolha uma imagem JPG, PNG ou WebP.");const image=await createImageBitmap(file);const canvas=document.createElement("canvas");const scale=Math.min(1,512/Math.max(image.width,image.height));canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));canvas.getContext("2d").drawImage(image,0,0,canvas.width,canvas.height);image.close();let quality=.82;do{avatarData=canvas.toDataURL("image/jpeg",quality);quality-=.08;}while(avatarData.length>260000&&quality>=.5);if(avatarData.length>280000)throw new Error("A foto ficou muito grande.");}const updated=await request("/account/profile",{method:"POST",body:JSON.stringify({displayName:profileForm.elements.displayName.value,avatarData})});account.displayName=updated.displayName;account.avatarData=updated.avatarData;await refreshAccount();renderAccount("Perfil atualizado.");}catch(err){save.disabled=false;const note=document.createElement("p");note.className="jgl-feedback jgl-feedback-error";note.textContent=err.message;profileForm.prepend(note);}};
      root.querySelector("#jgl-logout").onclick=async()=>{
        const button=root.querySelector("#jgl-logout");button.disabled=true;
        try{await request("/account/logout",{method:"POST",body:"{}"});localStorage.removeItem("joglume_auth_token");account={signedIn:false,role:"guest"};await refreshAccount();renderAccount("Você saiu da conta.");window.dispatchEvent(new CustomEvent("joglume-account-changed"));}
        catch(err){button.disabled=false;renderAccount(err.message);}
      };
      root.querySelector("#jgl-open-admin")?.addEventListener("click",()=>{layer.classList.add("hidden");setPage("admin");});
      return;
    }
    if(title) title.textContent="Acesse sua conta";
    root.innerHTML='<div class="jgl-auth-intro"><div class="jgl-auth-mark"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"></circle><path d="M4.5 21a7.5 7.5 0 0 1 15 0"></path></svg></div><h3>Bem-vindo ao Joglume</h3><p>Entre para manter seus dados e saves vinculados à sua conta.</p></div><p class="jgl-feedback jgl-feedback-error">'+esc(message)+'</p><div class="jgl-auth-tabs"><button class="jgl-auth-tab active" data-mode="login">Entrar</button><button class="jgl-auth-tab" data-mode="register">Criar conta</button></div><form id="jgl-auth-form"><label>E-mail<input name="email" type="email" required maxlength="254" autocomplete="email" placeholder="voce@exemplo.com"></label><label>Senha<input name="password" type="password" required minlength="8" maxlength="200" autocomplete="current-password" placeholder="Mínimo de 8 caracteres"></label><button class="jgl-submit" type="submit"><span>Entrar</span><b>→</b></button></form><div class="jgl-auth-divider"><span>ou continue com</span></div><div class="jgl-auth-google"><div id="jgl-google-signin-button" class="jgl-google-rendered"></div></div><small class="jgl-auth-footnote">Cadastro imediato, sem confirmação de e-mail.</small>';
    root.querySelectorAll("[data-mode]").forEach(b=>{
      b.classList.toggle("active",b.dataset.mode===authMode);
      if(b.dataset.mode===authMode) root.querySelector("#jgl-auth-form button[type=submit] span").textContent=authMode==="login"?"Entrar":"Criar minha conta";
    });
    root.querySelector("#jgl-auth-form input[name=password]").autocomplete=authMode==="login"?"current-password":"new-password";
    root.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{
      authMode=b.dataset.mode;
      root.querySelectorAll("[data-mode]").forEach(x=>x.classList.toggle("active",x===b));
      const submit=root.querySelector("#jgl-auth-form button[type=submit] span");
      submit.textContent=authMode==="login"?"Entrar":"Criar minha conta";
      root.querySelector("#jgl-auth-form input[name=password]").autocomplete=authMode==="login"?"current-password":"new-password";
    });
    root.querySelector("#jgl-auth-form").onsubmit=async e=>{
      e.preventDefault();
      const form=new FormData(e.currentTarget),button=e.currentTarget.querySelector("button");
      button.disabled=true;button.querySelector("span").textContent=authMode==="login"?"Entrando...":"Criando conta...";
      try{
        const authResult=await request("/account/"+(authMode==="login"?"login":"register"),{method:"POST",body:JSON.stringify({email:form.get("email"),password:form.get("password")})});
        if(!authResult.sessionToken) throw new Error("O servidor não retornou uma sessão segura. Tente novamente.");
        localStorage.setItem("joglume_auth_token",authResult.sessionToken);
        await refreshAccount(3);
        if(!account?.signedIn) throw new Error(authMode==="login" ? "O servidor aceitou o login, mas não confirmou a sessão segura. Tente novamente." : "O cadastro foi recebido, mas a sessão não foi reconhecida. A conta pode ter sido criada; tente entrar pela aba Entrar antes de cadastrar novamente.");
        renderAccount(authMode==="login"?"Login realizado com sucesso.":"Sua conta foi criada com sucesso.");
        window.dispatchEvent(new CustomEvent("joglume-account-changed"));
      }catch(err){renderAccount(err.message);}
    };
    window.JoglumeSaveCloud.startGoogleLogin().catch(err=>{
      const target=root.querySelector("#jgl-google-signin-button");
      if(target) target.innerHTML='<p class="jgl-feedback jgl-feedback-error">'+esc(err.message)+'</p>';
    });
  }

  async function loadAdmin() {
    const root=document.getElementById("jgl-admin-content"); if(!root)return;
    root.innerHTML="<p>Carregando informações...</p>";
    try {
      const [overview, users, announcements]=await Promise.all([request("/admin/overview"),request("/admin/users"),request("/admin/announcements")]);
      const owner=overview.role==="owner";
      root.innerHTML='<div class="jgl-metrics"><article><span>Contas cadastradas</span><strong>'+overview.metrics.users+'</strong></article><article><span>Ativas nos últimos 30 dias</span><strong>'+overview.metrics.active30d+'</strong></article><article><span>Saves na nuvem</span><strong>'+overview.metrics.saves+'</strong></article></div>'+
      '<section class="jgl-admin-card"><h2>Fontes globais</h2><p>Fontes publicadas aqui serão adicionadas à biblioteca de todos os usuários.</p><form id="jgl-source-form"><div class="jgl-catalog-fields"><label>ID único<input name="id" maxlength="80" required placeholder="minha-fonte"></label><label>Nome exibido<input name="name" maxlength="120" required></label><label>Proprietário GitHub<input name="owner" maxlength="100" required></label><label>Repositório<input name="repo" maxlength="100" required></label><label>Branch<input name="branch" maxlength="100" placeholder="main"></label><label>Pasta dentro do repositório<input name="path" maxlength="300" placeholder="games/"></label><label>Plataforma<input name="platform" maxlength="30" value="auto" placeholder="flash, gba, html5..."></label><label>Extensões separadas por vírgula<input name="extensions" placeholder="swf, html, zip"></label></div><label class="jgl-check"><input type="checkbox" name="enabled" checked> Ativar para todos</label><label class="jgl-check"><input type="checkbox" name="recursive" checked> Incluir subpastas</label><button class="primary-button" type="submit">Salvar fonte global</button></form><div id="jgl-global-sources-list"></div></section>' +
      '<section class="jgl-admin-card"><h2>Catálogo global</h2><p>As alterações ficam compartilhadas com todos os usuários, sem misturar favoritos, histórico ou saves pessoais.</p><label>Jogo<select id="jgl-game-select"><option value="">Carregando biblioteca...</option></select></label><div class="jgl-catalog-fields"><label>Novo nome<input id="jgl-game-name" maxlength="200" placeholder="Manter nome atual"></label><label>URL da capa<input id="jgl-game-cover" type="url" maxlength="2000" placeholder="https://..."></label><label>Categoria<select id="jgl-game-category"><option value="">Manter atual</option><option value="acao">Ação</option><option value="aventura">Aventura</option><option value="mundo-aberto">Mundo aberto</option><option value="luta">Luta</option><option value="futebol">Futebol</option><option value="esportes">Esportes</option><option value="rpg">RPG</option><option value="corrida">Corrida</option><option value="tiro">Tiro</option><option value="dois-jogadores">2 jogadores</option><option value="plataforma">Plataforma</option><option value="terror">Terror</option><option value="estrategia">Estratégia</option><option value="puzzle">Puzzle</option><option value="simulacao">Simulação</option><option value="defesa">Defesa</option><option value="outros">Outros</option></select></label></div><label class="jgl-check"><input id="jgl-game-hidden" type="checkbox"> Ocultar jogo para todos</label><div class="jgl-actions"><button id="jgl-game-save" class="primary-button">Salvar alterações globais</button><button id="jgl-game-reset">Remover personalização</button></div><small id="jgl-game-status">Escolha um jogo para editar.</small></section>' +
      '<section class="jgl-admin-card"><h2>Usuários</h2><div class="jgl-table-wrap"><table><thead><tr><th>Conta</th><th>Tipo</th><th>Status</th><th>Ações</th></tr></thead><tbody>'+users.users.map(u=>'<tr><td><strong>'+esc(u.display_name||"Usuário")+'</strong><small>'+esc(u.email||"")+'</small></td><td>'+esc(u.role||"user")+'</td><td>'+(u.suspended?"Suspensa":"Ativa")+'</td><td>'+(owner?'<div class="jgl-actions">'+(u.role==="admin"?'<button data-user-action="demote" data-user="'+esc(u.id)+'">Rebaixar</button>':'<button data-user-action="promote" data-user="'+esc(u.id)+'">Tornar admin</button>')+(u.suspended?'<button data-user-action="reactivate" data-user="'+esc(u.id)+'">Reativar</button>':'<button data-user-action="suspend" data-user="'+esc(u.id)+'">Suspender</button>')+'</div>':'—')+'</td></tr>').join("")+'</tbody></table></div></section>'+
      (owner?'<section class="jgl-admin-card"><h2>Comunicado global</h2><form id="jgl-announcement-form"><label>Título<input name="title" maxlength="120" required></label><label>Mensagem<textarea name="message" maxlength="1000" required></textarea></label><button class="primary-button">Publicar aviso</button></form><div class="jgl-announcements">'+announcements.announcements.map(a=>'<article><strong>'+esc(a.title)+'</strong><p>'+esc(a.message)+'</p><button data-announcement-delete="'+a.id+'">Excluir</button></article>').join("")+'</div></section>':'')+
      '<section class="jgl-admin-card"><h2>Registro de atividades</h2><div class="jgl-audit-list">'+overview.audit.map(a=>'<div><strong>'+esc(a.action)+'</strong><span>'+esc(a.email||a.actor_id)+' · '+new Date(a.created_at*1000).toLocaleString("pt-BR")+'</span></div>').join("")+'</div></section>';
      const sourceList=root.querySelector("#jgl-global-sources-list");
      const sourceData=await request("/admin/sources");
      sourceList.innerHTML=(sourceData.sources||[]).map(x=>'<article class="jgl-global-source"><div><strong>'+esc(x.name)+'</strong><small>'+esc(x.owner+'/'+x.repo+(x.path?'/'+x.path:""))+'</small></div><button data-global-source-delete="'+esc(x.id)+'">Remover</button></article>').join("")||"<p>Nenhuma fonte global cadastrada.</p>";
      root.querySelector("#jgl-source-form").onsubmit=async e=>{
        e.preventDefault();const f=new FormData(e.currentTarget);
        const payload={id:f.get("id"),name:f.get("name"),owner:f.get("owner"),repo:f.get("repo"),branch:f.get("branch"),path:f.get("path"),platform:f.get("platform"),extensions:String(f.get("extensions")||"").split(",").map(x=>x.trim()).filter(Boolean),enabled:f.has("enabled"),recursive:f.has("recursive")};
        try{await request("/admin/source",{method:"POST",body:JSON.stringify(payload)});loadAdmin();}
        catch(err){alert(err.message);}
      };
      sourceList.querySelectorAll("[data-global-source-delete]").forEach(b=>b.onclick=async()=>{
        if(!confirm("Remover esta fonte global de todos os usuários?"))return;
        try{await request("/admin/source",{method:"POST",body:JSON.stringify({action:"delete",id:b.dataset.globalSourceDelete})});loadAdmin();}
        catch(err){alert(err.message);}
      });
      const gameSelect=root.querySelector("#jgl-game-select");
      const localGames=window.JoglumeCatalogAdmin?.list?.() || [];
      const overrideData=await request("/admin/games");
      const overrideMap=new Map((overrideData.overrides||[]).map(item=>[String(item.game_id),item]));
      gameSelect.innerHTML='<option value="">Selecione um jogo</option>'+localGames.sort((a,b)=>a.name.localeCompare(b.name,"pt-BR")).map(g=>'<option value="'+esc(g.id)+'">'+esc(g.name)+' · '+esc(g.type)+'</option>').join("");
      function fillGameEditor(){
        const game=localGames.find(g=>String(g.id)===gameSelect.value);
        const saved=overrideMap.get(String(gameSelect.value));
        root.querySelector("#jgl-game-name").value=saved?.display_name||"";
        root.querySelector("#jgl-game-cover").value=saved?.cover_url||game?.coverUrl||"";
        root.querySelector("#jgl-game-category").value=saved?.category||"";
        root.querySelector("#jgl-game-hidden").checked=Boolean(saved?.hidden);
        root.querySelector("#jgl-game-status").textContent=game?("ID: "+game.id+" · "+game.type):"Escolha um jogo.";
      }
      gameSelect.onchange=fillGameEditor;
      root.querySelector("#jgl-game-save").onclick=async()=>{
        const game=localGames.find(g=>String(g.id)===gameSelect.value);
        if(!game){alert("Selecione um jogo.");return;}
        try{
          await request("/admin/game",{method:"POST",body:JSON.stringify({
            gameId:game.id,gameName:game.name,gameType:game.type,
            displayName:root.querySelector("#jgl-game-name").value,
            coverUrl:root.querySelector("#jgl-game-cover").value,
            category:root.querySelector("#jgl-game-category").value,
            hidden:root.querySelector("#jgl-game-hidden").checked
          })});
          root.querySelector("#jgl-game-status").textContent="Salvo para todos os usuários. Atualize a página para visualizar.";
          loadAdmin();
        }catch(err){alert(err.message);}
      };
      root.querySelector("#jgl-game-reset").onclick=async()=>{
        const game=localGames.find(g=>String(g.id)===gameSelect.value);
        if(!game)return;
        try{
          await request("/admin/game",{method:"POST",body:JSON.stringify({action:"delete",gameId:game.id,gameName:game.name,gameType:game.type})});
          root.querySelector("#jgl-game-status").textContent="Personalização removida.";
          loadAdmin();
        }catch(err){alert(err.message);}
      };
      if(gameSelect.options.length>1){gameSelect.selectedIndex=1;fillGameEditor();}
      root.querySelectorAll("[data-user-action]").forEach(b=>b.onclick=async()=>{if(!confirm("Confirmar esta alteração?"))return;try{await request("/admin/user",{method:"POST",body:JSON.stringify({userId:b.dataset.user,action:b.dataset.userAction})});loadAdmin();}catch(e){alert(e.message);}});
      root.querySelector("#jgl-announcement-form")?.addEventListener("submit",async e=>{e.preventDefault();const f=new FormData(e.currentTarget);try{await request("/admin/announcement",{method:"POST",body:JSON.stringify({title:f.get("title"),message:f.get("message")})});loadAdmin();}catch(err){alert(err.message);}});
      root.querySelectorAll("[data-announcement-delete]").forEach(b=>b.onclick=async()=>{try{await request("/admin/announcement/delete",{method:"POST",body:JSON.stringify({id:Number(b.dataset.announcementDelete)})});loadAdmin();}catch(e){alert(e.message);}});
    } catch(e){root.innerHTML='<p class="jgl-error">'+esc(e.message)+'</p>';}
  }
  window.addEventListener("joglume-account-changed",()=>refreshAccount().then(()=>{if(!document.getElementById("joglume-account-layer").classList.contains("hidden"))renderAccount();}));
  window.addEventListener("joglume-google-login-error",event=>{const message=event.detail?.message||"Não foi possível entrar com o Google.";if(!document.getElementById("joglume-account-layer")?.classList.contains("hidden"))renderAccount(message);});
  async function loadPublicAnnouncements() {
    try {
      const response=await fetch("/api/announcements",{cache:"no-store"});
      if(!response.ok)return;
      const data=await response.json();
      const items=data.announcements||[];
      if(!items.length)return;
      const top=document.querySelector(".main-content");
      if(!top||document.getElementById("jgl-public-announcements"))return;
      const banner=document.createElement("section");
      banner.id="jgl-public-announcements";
      banner.className="jgl-public-announcements";
      banner.innerHTML='<strong>Comunicados do Joglume</strong>'+items.map(a=>'<article><b>'+esc(a.title)+'</b><p>'+esc(a.message)+'</p></article>').join("");
      top.prepend(banner);
    }catch(e){}
  }
  window.JoglumeAccount={canManageCatalog:()=>Boolean(account?.signedIn&&["owner","admin"].includes(account.role)),editGame:async gameId=>{if(!window.JoglumeAccount.canManageCatalog())return;const game=(window.JoglumeCatalogAdmin?.list?.()||[]).find(item=>String(item.id)===String(gameId));if(!game)return;const name=prompt("Nome do jogo:",game.name);if(name===null)return;const cover=prompt("URL da capa (vazio remove a capa personalizada):",game.coverUrl||"");if(cover===null)return;try{await request("/admin/game",{method:"POST",body:JSON.stringify({gameId:game.id,gameName:game.name,gameType:game.type,displayName:name,coverUrl:cover,category:""})});await window.JoglumeCatalogAdmin.refresh();const toast=document.createElement("div");toast.className="jgl-library-toast";toast.textContent="Nome e capa atualizados para todos os usuários.";document.body.appendChild(toast);setTimeout(()=>toast.remove(),2600);}catch(error){alert(error.message);}}};
  document.addEventListener("DOMContentLoaded",async()=>{addShell();try{await refreshAccount();await loadPublicAnnouncements();}catch(e){}});
  window.JoglumeAdmin={refresh:refreshAccount,open:openAccount};
})();