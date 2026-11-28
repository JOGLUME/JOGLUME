(() => {
"use strict";

const cache = new Map();
const normalize = value => String(value || "")
    .replace(/\\.[^.]+$/, "")
    .replace(/\\s*\\([^)]*\\)/g, " ")
    .replace(/\\[[^\\]]*\\]/g, " ")
    .normalize("NFD").replace(/[\\u0300-\\u036f]/g, "")
    .toLowerCase().replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/\\s+/g, " ");

async function getIndex(platform) {
    if (!cache.has(platform)) {
        cache.set(platform, fetch(`../capas/${platform}/capa.txt`, { cache: "force-cache" })
            .then(response => {
                if (!response.ok) throw new Error("Lista de capas indisponível");
                return response.text();
            })
            .then(text => text.split(/\\r?\\n/).map(line => {
                const index = line.indexOf(":");
                if (index < 1) return null;
                const name = line.slice(0, index).trim();
                const url = line.slice(index + 1).trim();
                return name && /^(https?:\\/\\/|\\/capas\\/arquivos\\/)/i.test(url) ? { name, url, key: normalize(name) } : null;
            }).filter(Boolean)));
        cache.get(platform).catch(() => cache.delete(platform));
    }
    return cache.get(platform);
}

async function find(game, platform) {
    const target = normalize(game?.name);
    if (!target) return null;
    const entries = await getIndex(platform);
    const exact = entries.find(entry => entry.key === target);
    if (exact) return exact;
    const families = entries.filter(entry => entry.key.length >= 5 && target.startsWith(entry.key + " "));
    if (families.length) return families.sort((a, b) => b.key.length - a.key.length)[0];
    return null;
}

function hydrate(container, games, platform) {
    if (!container || !Array.isArray(games) || !games.length) return;
    const cards = [...container.querySelectorAll("[data-cover-index]")];
    const load = async card => {
        if (card.dataset.coverLoaded === "true") return;
        card.dataset.coverLoaded = "true";
        const game = games[Number(card.dataset.coverIndex)];
        if (!game) return;
        try {
            const cover = await find(game, platform);
            if (!cover) return;
            const img = document.createElement("img");
            img.alt = "Capa de " + game.name;
            img.loading = "lazy";
            img.decoding = "async";
            img.referrerPolicy = "no-referrer";
            img.onload = () => {
                card.classList.add("has-cover");
                const placeholder = card.querySelector(".emulator-cover-placeholder");
                if (placeholder) placeholder.hidden = true;
            };
            img.onerror = () => img.remove();
            img.src = cover.url;
            card.appendChild(img);
        } catch {}
    };
    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                observer.unobserve(entry.target);
                load(entry.target);
            });
        }, { rootMargin: "240px" });
        cards.forEach(card => observer.observe(card));
    } else {
        cards.forEach(load);
    }
}

window.JoglumeEmulatorCovers = { hydrate };
})();