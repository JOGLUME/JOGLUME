(() => {
  "use strict";
  const path = location.pathname.split("/").filter(Boolean).pop() || "index.html";
  const inPages = location.pathname.includes("/paginas/");
  const home = inPages ? "../index.html" : "index.html";
  const pageItems = [
    ["gba.html","🕹️","Emulador GBA"],
    ["gba-multiplayer.html","👥","GBA Multiplayer"],
    ["snes.html","🟣","Emulador SNES"],
    ["megadrive.html","🔵","Emulador Mega Drive"],
    ["psx.html","💿","Emulador PS1"],
    ["psp.html","🎮","Emulador PSP"],
    ["ps2.html","💿","Emulador PS2"]
  ];
  const pageNames = {
    "gba.html":"Game Boy Advance","gba-multiplayer.html":"GBA Multiplayer",
    "snes.html":"Super Nintendo","megadrive.html":"Mega Drive",
    "psx.html":"PlayStation 1","psp.html":"PlayStation Portable",
    "ps2.html":"PlayStation 2","fontes.html":"Gerenciador de fontes"
  };
  function link(href, icon, label, active) {
    return '<a class="nav-item'+(active?' active':'')+'" href="'+href+'"'+(active?' aria-current="page"':'')+'><span aria-hidden="true">'+icon+'</span>'+label+'</a>';
  }
  function setup() {
    const skip = document.createElement("a");
    skip.className = "skip-link";
    skip.href = "#conteudo-principal";
    skip.textContent = "Pular para o conteúdo";
    document.body.prepend(skip);
    const sidebar = document.getElementById("sidebar");
    const logo = sidebar?.querySelector(".logo");
    if (logo && logo.tagName !== "A") {
      const anchor = document.createElement("a");
      anchor.className = "logo";
      anchor.href = home;
      anchor.setAttribute("aria-label","Joglume — voltar ao início");
      logo.replaceWith(anchor);
      while (logo.firstChild) anchor.appendChild(logo.firstChild);
    }
    const brand = document.querySelector(".breadcrumb > span:first-child");
    if (brand && brand.tagName !== "A") {
      const anchor = document.createElement("a");
      anchor.className = "breadcrumb-brand";
      anchor.href = home;
      anchor.textContent = brand.textContent.trim();
      anchor.setAttribute("aria-label","Voltar para a página inicial do Joglume");
      brand.replaceWith(anchor);
    }
    const nav = sidebar?.querySelector(".navigation");
    if (nav && inPages) {
      const homeLink = "../index.html";
      const pageLink = (name) => "../index.html#joglume-page=" + name;
      const categoryLink = (name) => "../index.html#joglume-category=" + name;
      const categories = [
        ["mundo-aberto","🌍","Mundo aberto"],
        ["luta","🥊","Luta"],
        ["acao","⚔","Ação"],
        ["futebol","⚽","Futebol"],
        ["esportes","🏆","Esportes"],
        ["aventura","🗺","Aventura"],
        ["rpg","🛡","RPG"],
        ["corrida","🏎","Corrida"],
        ["tiro","🎯","Tiro"],
        ["dois-jogadores","👥","2 jogadores"],
        ["plataforma","🕹️","Plataforma"],
        ["terror","👻","Terror"],
        ["estrategia","♟️","Estratégia"],
        ["puzzle","🧩","Puzzle"],
        ["simulacao","🏗️","Simulação"],
        ["defesa","🛡️","Defesa"]
      ];
      const emulators = pageItems.map(([file,icon,label]) =>
        link(file,icon,label,path===file)
      ).join("");
      nav.setAttribute("aria-label","Navegação principal");
      nav.innerHTML =
        '<div class="nav-section"><span class="nav-title">MENU PRINCIPAL</span>'+
        link(homeLink,"⌂","Início",false)+
        link(pageLink("library"),"▤","Biblioteca",false)+
        link(pageLink("favorites"),"♡","Favoritos",false)+
        link(pageLink("recent"),"◷","Recentemente jogados",false)+
        link("fontes.html","◈","Gerenciador de fontes",path==="fontes.html")+
        '</div><div class="nav-section"><span class="nav-title">CATEGORIAS</span>'+
        categories.map(([key,icon,label]) => link(categoryLink(key),icon,label,false)).join("")+
        '</div><div class="nav-section"><span class="nav-title">EMULADORES</span>'+
        link("../index.html#joglume-page=flash","⚡","Jogos Flash",false)+emulators+
        '</div>';
      const bottom = sidebar.querySelector(".sidebar-bottom");
      if (bottom) {
        bottom.innerHTML =
          link(pageLink("add-game"),"＋","Adicionar jogo",false)+
          link(pageLink("backup"),"⇅","Backup da biblioteca",false)+
          '<div class="sidebar-version">JOGLUME<span>VERSÃO 3.0</span></div>';
      }
    } else if (nav) {
      nav.setAttribute("aria-label","Navegação principal");
    }
    // Painéis recolhíveis para Categorias e Emuladores.
    sidebar?.querySelectorAll(".nav-section").forEach(section => {
      const title = section.querySelector(":scope > .nav-title");
      if (!title) return;
      const label = title.textContent.trim().toLocaleLowerCase("pt-BR");
      if (label !== "categorias" && label !== "emuladores") return;
      const storageKey = "joglume_sidebar_" + label;
      const expanded = localStorage.getItem(storageKey) !== "closed";
      const toggleButton = document.createElement("button");
      toggleButton.type = "button";
      toggleButton.className = "nav-title nav-section-toggle";
      toggleButton.setAttribute("aria-expanded", String(expanded));
      toggleButton.innerHTML = '<span class="nav-section-label">' + title.textContent + '</span><span class="nav-section-chevron" aria-hidden="true">⌄</span>';
      const items = document.createElement("div");
      items.className = "nav-section-items";
      while (title.nextSibling) items.appendChild(title.nextSibling);
      title.replaceWith(toggleButton);
      section.appendChild(items);
      section.classList.toggle("is-collapsed", !expanded);
      items.hidden = !expanded;
      toggleButton.addEventListener("click", () => {
        const next = toggleButton.getAttribute("aria-expanded") !== "true";
        toggleButton.setAttribute("aria-expanded", String(next));
        section.classList.toggle("is-collapsed", !next);
        items.hidden = !next;
        localStorage.setItem(storageKey, next ? "open" : "closed");
      });
    });
    const main = document.querySelector(".main-content");
    if (main && !main.id) main.id = "conteudo-principal";
    const page = document.querySelector(".page.active");
    if (page && !page.id && path !== "index.html") page.id = "conteudo-pagina";
    const toggle = document.getElementById("menu-toggle");
    toggle?.setAttribute("aria-label","Abrir ou fechar menu");
    if (!inPages) {
      window.addEventListener("load", () => {
        const hash = decodeURIComponent(location.hash.slice(1));
        const pageMatch = hash.match(/^joglume-page=(home|library|favorites|recent|flash|add-game|backup)$/);
        const categoryMatch = hash.match(/^joglume-category=(mundo-aberto|luta|acao|futebol|esportes|aventura|rpg|corrida|tiro|dois-jogadores|plataforma|terror|estrategia|puzzle|simulacao|defesa)$/);
        if (pageMatch) {
          document.querySelector('[data-page="' + pageMatch[1] + '"]')?.click();
        } else if (categoryMatch) {
          document.querySelector('[data-category="' + categoryMatch[1] + '"]')?.click();
        } else if (hash === "biblioteca") {
          document.querySelector('[data-page="library"]')?.click();
        }
      }, { once: true });
    }
    document.querySelectorAll('a[target="_blank"]').forEach(a => {
      if (!a.rel.includes("noopener")) a.rel = (a.rel+" noopener noreferrer").trim();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",setup,{once:true});
  else setup();
})();