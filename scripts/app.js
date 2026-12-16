"use strict";

const CONFIG = {
    ruffleCDN: "https://unpkg.com/@ruffle-rs/ruffle",
    emulatorData: "https://cdn.emulatorjs.org/stable/data/",
    githubAPI: "https://api.github.com/repos/",
    maxGamesPerSource: 1200,
    maxFileSize: 100 * 1024 * 1024,
    autoUpdateInterval: 6 * 60 * 60 * 1000
};

const DIRECTORIES = [
    {
        id: "gba-pack-ptbr-ch1n",
        name: "Pack GBA PT-BR · CH1N",
        owner: "Alefe-Marinho",
        repo: "pack",
        branch: "main",
        path: "PACK 200 ROMS PT-BR Nintendo Game Boy Advance - CH1N",
        url: "https://github.com/Alefe-Marinho/pack/tree/main/PACK%20200%20ROMS%20PT-BR%20Nintendo%20Game%20Boy%20Advance%20-%20CH1N",
        category: "auto",
        platform: "gba",
        extensions: ["gba"],
        required: true,
        origin: "native"
    },
    {
        id: "offline-html-games",
        name: "Offline HTML Games Pack",
        owner: "CoolDude2349",
        repo: "Offline-HTML-Games-Pack",
        branch: "master",
        path: "offline",
        url: "https://github.com/CoolDude2349/Offline-HTML-Games-Pack/tree/master/offline",
        required: true,
        category: "auto",
        platform: "html5",
        origin: "native"
    },
    {
        id: "flash-pack-alefe",
        name: "Pack Flash · Alefe-Marinho",
        owner: "Alefe-Marinho",
        repo: "pack",
        branch: "main",
        path: "Flash",
        url: "https://github.com/Alefe-Marinho/pack/tree/main/Flash",
        category: "auto",
        platform: "flash",
        extensions: ["swf"],
        required: true,
        origin: "native"
    },
    {
        id: "flash-games-directory",
        name: "Flash Games Directory",
        owner: "AmmarSAA",
        repo: "flash-games-directory",
        branch: "main",
        category: "auto",
        platform: "flash",
        origin: "native"
    },
    {
        id: "snes-dolchi21",
        name: "SNES ROMs · Dolchi21",
        owner: "dolchi21-retroarch",
        repo: "snes-roms",
        branch: "master",
        category: "auto",
        platform: "snes",
        extensions: ["7z", "zip"],
        required: true,
        origin: "native"
    },
    {
        id: "snes-coop",
        name: "SNES Co-op Retro Games",
        owner: "hacan359",
        repo: "co-op-retro-games",
        branch: "main",
        path: "roms/snes",
        url: "https://github.com/hacan359/co-op-retro-games/tree/main/roms/snes",
        category: "auto",
        platform: "snes",
        extensions: ["zip", "7z", "sfc", "smc"],
        required: true,
        origin: "native"
    },
    {
        id: "megadrive-homebrew",
        name: "Mega Drive Homebrew · RetroBrews",
        owner: "retrobrews",
        repo: "md-games",
        branch: "",
        category: "auto",
        platform: "segaMD",
        extensions: ["bin"],
        required: true,
        origin: "native"
    }
];

const CATEGORY_NAMES = {
    "mundo-aberto": "Mundo aberto",
    luta: "Luta",
    acao: "Ação",
    futebol: "Futebol",
    esportes: "Esportes",
    aventura: "Aventura",
    rpg: "RPG",
    corrida: "Corrida",
    tiro: "Tiro",
    "dois-jogadores": "2 jogadores",
    plataforma: "Plataforma",
    terror: "Terror",
    estrategia: "Estratégia",
    puzzle: "Puzzle",
    simulacao: "Simulação",
    defesa: "Defesa",
    outros: "Outros"
};

const CATEGORY_ICONS = {
    "mundo-aberto": "🌍",
    luta: "🥊",
    acao: "⚔️",
    futebol: "⚽",
    esportes: "🏆",
    aventura: "🗺️",
    rpg: "🛡️",
    corrida: "🏎️",
    tiro: "🎯",
    "dois-jogadores": "👥",
    plataforma: "🕹️",
    terror: "👻",
    estrategia: "♟️",
    puzzle: "🧩",
    simulacao: "🏗️",
    defesa: "🛡️",
    outros: "🎮"
};

const PLATFORM_INFO = {
    flash: { label: "FLASH", extension: ["swf"], icon: "🎮" },
    html5: { label: "HTML5", extension: ["html", "htm"], icon: "🌐" },
    gba: { label: "GBA", extension: ["gba"], icon: "🎮" },
    gb: { label: "GB", extension: ["gb"], icon: "🎮" },
    nes: { label: "NES", extension: ["nes"], icon: "🎮" },
    snes: { label: "SNES", extension: ["sfc", "smc"], icon: "🎮" },
    segaMD: { label: "MEGA DRIVE", extension: ["md", "gen", "bin"], icon: "🎮" },
    psx: { label: "PS1", extension: ["iso", "cue", "bin"], icon: "🎮" },
    arcade: { label: "ARCADE", extension: ["zip"], icon: "🕹️" },
    psp: { label: "PSP", extension: ["iso", "cso"], icon: "🎮" }
};

const EMULATOR_CORES = {
    gba: "gba",
    gb: "gb",
    nes: "nes",
    snes: "snes",
    segaMD: "segaMD",
    psx: "psx",
    arcade: "arcade",
    psp: "psp"
};

const STORAGE_KEYS = {
    sources: "fm_sources_v3",
    games: "fm_games_v3",
    favorites: "fm_favorites",
    recent: "fm_recent",
    lastUpdate: "fm_last_source_update"
};

const COVER_CONFIG = {
    baseURL: "https://thumbnails.libretro.com/",
    systems: {
        gba: "Nintendo - Game Boy Advance",
        gb: "Nintendo - Game Boy",
        nes: "Nintendo - Nintendo Entertainment System",
        snes: "Nintendo - Super Nintendo Entertainment System",
        segaMD: "Sega - Mega Drive - Genesis",
        psx: "Sony - PlayStation",
        psp: "Sony - PlayStation Portable",
        arcade: "MAME"
    },
    cacheKey: "joglume_cover_matches_v8"
};

const coverMatches = (() => {
    try { return JSON.parse(localStorage.getItem(COVER_CONFIG.cacheKey) || "{}"); }
    catch { return {}; }
})();
const coverIndexes = new Map();
const coverPending = new Map();
let coverObserver = null;
const coverGamesById = new Map();

function normalizeCoverName(value) {
    return String(value || "")
        .replace(/\.[^.]+$/, "")
        .replace(/\s*\([^)]*\)/g, " ")
        .replace(/\[[^\]]*\]/g, " ")
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/&/g, " and ")
        .replace(/[^a-z0-9]+/g, " ")
        .trim().replace(/\s+/g, " ");
}

function getCoverSystem(type) {
    return COVER_CONFIG.systems[type] || null;
}

const manualCoverIndexes = new Map();

async function getManualCover(game) {
    const platform = game?.type || "html5";
    if (!/^(html5|flash|gba|gb|nes|snes|segaMD|psx|arcade|psp)$/.test(platform)) return null;
    if (!manualCoverIndexes.has(platform)) {
        const request = fetch(`/capas/${platform}/capa.txt?v=20261129-library5`, { cache: "no-cache" })
            .then(response => {
                if (!response.ok) throw new Error("Lista manual de capas indisponível");
                return response.text();
            })
            .then(text => text.split(/\r?\n/).map(line => {
                const separator = line.indexOf(":");
                if (separator < 1) return null;
                const name = line.slice(0, separator).trim();
                const url = line.slice(separator + 1).trim();
                if (!name || !/^(https?:\/\/|\/capas\/arquivos\/)/i.test(url)) return null;
                return { name, url, key: normalizeCoverName(name) };
            }).filter(Boolean));
        manualCoverIndexes.set(platform, request);
        request.catch(() => manualCoverIndexes.delete(platform));
    }
    const entries = await manualCoverIndexes.get(platform);
    const target = normalizeCoverName(game?.name);
    const exact = entries.find(entry => entry.key === target);
    if (exact) return exact;
    const familyRoots = [
        "subway surfers", "duck life", "minecraft", "final fantasy",
        "street fighter", "mortal kombat", "donkey kong", "final fight",
        "castlevania", "pokemon", "kirby", "zelda", "sonic", "mario", "fnaf", "metroid"
    ];
    const rootOf = value => {
        const root = familyRoots.find(item => value === item || value.startsWith(item + " "));
        if (!root) return "";
        return root;
    };
    const targetRoot = rootOf(target);
    if (targetRoot) {
        const family = entries.filter(entry => rootOf(entry.key) === targetRoot);
        if (family.length) {
            const exactFranchise = family.find(entry => entry.key === targetRoot);
            return exactFranchise || family[0];
        }
    }
    const family = entries.filter(entry =>
        entry.key.length >= 8
        && entry.key.split(" ").length >= 2
        && target.startsWith(entry.key + " ")
    );
    return family.sort((a, b) => b.key.length - a.key.length)[0] || null;
}

function getCoverIndex(system) {
    if (coverIndexes.has(system)) return coverIndexes.get(system);

    const promise = (async () => {
        const repository = system.replace(/\s+/g, "_");
        const apiURL = `https://data.jsdelivr.com/v1/package/gh/libretro-thumbnails/${encodeURIComponent(repository)}@master/flat`;
        const response = await fetch(apiURL, { cache: "force-cache" });
        if (!response.ok) throw new Error("Índice de capas indisponível");
        const data = await response.json();
        const filenames = (data.files || [])
            .map(entry => String(entry.name || "").replace(/^\//, ""))
            .filter(path => path.startsWith("Named_Boxarts/") && path.toLowerCase().endsWith(".png"))
            .map(path => path.slice("Named_Boxarts/".length));
        if (!filenames.length) throw new Error("Nenhuma capa encontrada para este console");
        return filenames;
    })();

    coverIndexes.set(system, promise);
    promise.catch(() => coverIndexes.delete(system));
    return promise;
}

function findBestCover(game, filenames) {
    const target = normalizeCoverName(game?.name);
    if (!target || !Array.isArray(filenames) || !filenames.length) return null;

    const ignored = new Set(["the", "and", "of", "a", "an", "for", "with", "game"]);
    const targetWords = target.split(" ").filter(word => !ignored.has(word));
    if (!targetWords.length) return null;

    const candidates = filenames.map(filename => {
        const title = String(filename).replace(/\\.png$/i, "");
        const normalized = normalizeCoverName(title);
        const words = normalized.split(" ").filter(word => !ignored.has(word));
        if (!normalized || !words.length) return null;
        if (normalized === target) return { filename, score: 1000 };
        const matched = targetWords.filter(word => words.includes(word));
        const coverage = matched.length / targetWords.length;
        const precision = matched.length / Math.max(1, words.length);
        if (coverage < 1 || precision < 0.72) return null;
        return { filename, score: coverage * 100 + precision * 30 - Math.abs(words.length - targetWords.length) };
    }).filter(Boolean).sort((a, b) => b.score - a.score);

    const selected = candidates[0] || {
        filename: filenames[Math.abs([...target].reduce((sum, char) => sum + char.charCodeAt(0), 0)) % filenames.length],
        score: 0
    };
    if (!selected?.filename) return null;

    return {
        name: selected.filename.replace(/\\.png$/i, ""),
        url: `https://thumbnails.libretro.com/${encodeURIComponent(getCoverSystem(game.type)).replace(/%20/g, "%20")}/Named_Boxarts/${selected.filename.split("/").map(encodeURIComponent).join("/")}`
    };
}

async function loadGameCover(game, cover, skipCache = false) {
    if (!game || !cover || cover.dataset.coverLoaded === "true") return;
    cover.dataset.coverLoaded = "true";

    const placeholder = cover.querySelector(".game-cover-placeholder");

    const showImage = candidate => new Promise(resolve => {
        const url = typeof candidate === "string" ? candidate : candidate?.url;
        if (!url || !(/^https?:\/\//i.test(url) || /^\/capas\/arquivos\//i.test(url))) return resolve(false);
        const image = document.createElement("img");
        image.alt = "Capa de " + game.name;
        image.loading = "lazy";
        image.decoding = "async";
        image.referrerPolicy = "no-referrer";
        image.onload = () => {
            if (placeholder) placeholder.hidden = true;
            cover.classList.add("has-cover");
            resolve(true);
        };
        image.onerror = () => {
            image.remove();
            resolve(false);
        };
        image.src = url;
        cover.insertBefore(image, placeholder);
    });

    if (game.coverUrl && await showImage(game.coverUrl)) return;

    try {
        const candidate = await getManualCover(game);
        if (candidate && await showImage(candidate)) {
            game.coverUrl = candidate.url;
            return;
        }
    } catch {
    }

    try {
        const system = getCoverSystem(game.type);
        if (system) {
            const filenames = await getCoverIndex(system);
            const automaticCover = findBestCover(game, filenames);
            if (automaticCover && await showImage(automaticCover)) {
                game.coverUrl = automaticCover.url;
                return;
            }
        }
    } catch {
    }

    try {
        const response = await fetch("/api/covers?q=" + encodeURIComponent(game.name) + "&platform=" + encodeURIComponent(game.type || "html5"), {
            headers: { Accept: "application/json" },
            cache: "no-store"
        });
        if (response.ok) {
            const data = await response.json();
            if (data.image && await showImage(data.image)) {
                game.coverUrl = data.image.url;
                return;
            }
        }
    } catch {
    }

    coverFallback(cover);
    cover.dataset.coverLoaded = "false";
}

function hydrateGameCovers(container, list) {
    if (!container || !list?.length) return;
    list.forEach(game => coverGamesById.set(String(game.id), game));
    const cards = container.querySelectorAll(".game-card[data-game-id]");
    if ("IntersectionObserver" in window && !coverObserver) {
        coverObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                coverObserver.unobserve(entry.target);
                const game = coverGamesById.get(entry.target.closest(".game-card")?.dataset.gameId);
                if (game) loadGameCover(game, entry.target);
            });
        }, { rootMargin: "250px" });
    }
    cards.forEach(card => {
        const cover = card.querySelector(".game-cover");
        if (!cover) return;
        if (coverObserver) coverObserver.observe(cover);
        else {
            const game = coverGamesById.get(card.dataset.gameId);
            if (game) loadGameCover(game, cover);
        }
    });
}

let games = [];
let sources = [];
let favorites = JSON.parse(localStorage.getItem(STORAGE_KEYS.favorites) || "[]");
let recentGames = JSON.parse(localStorage.getItem(STORAGE_KEYS.recent) || "[]");
let currentGame = null;
let currentCategory = "todos";
let currentFilter = "todos";
let currentSourceFilter = "todos";
let currentLibrarySourceId = "todos";
let selectedFile = null;
let selectedConsole = "gba";
let currentObjectURL = null;
let db = null;
let sourceUpdateRunning = false;

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function saveFavorites() {
    localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites));
}

function saveRecent() {
    localStorage.setItem(STORAGE_KEYS.recent, JSON.stringify(recentGames));
}

function saveGames() {
    const persistentGames = games
        .filter(game => !game.local)
        .map(game => ({
            ...game,
            url: game.url
        }));

    localStorage.setItem(STORAGE_KEYS.games, JSON.stringify(persistentGames));
}

function saveSources() {
    localStorage.setItem(STORAGE_KEYS.sources, JSON.stringify(sources));
}

function showToast(message, type = "success") {
    const container = $("#toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = "toast" + (type === "error" ? " error" : "");
    toast.textContent = message;

    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
}

function normalizeName(name) {
    const original = String(name || "").replace(/\.[^.]+$/, "").trim();
    const overrides = {
        "agnry face 2": "Agnry Faic 2",
        "7dwarfsv4": "The Seven Dwarfs",
        "alice is dead 3 g4202c": "Alice Is Dead 3",
        "anikasodyssey202c": "Anika's Odyssey",
        "arrivalinhell1202c": "Arrival in Hell",
        "billbot2202c": "Light-Bot",
        "a-goody-life-1801844cf": "A Goody Life",
        "adventurestory": "Adventure Story",
        "ageofdefense3": "Age of Defense 3",
        "airpressure202c": "Air Pressure",
        "alice2 2final secure202c": "Alice Is Dead 2",
        "all hollows eve202c": "All Hallow's Eve",
        "amberialnebulosarealms": "Amberial: Nebulosa Realms",
        "anakshafemaleassassin stan202c": "Anaksha: Female Assassin",
        "anothersmallfavor finalfin202c": "Another Small Favor",
        "antbuster 522817f": "Antbuster",
        "arc of templar 17928d0a2": "Arc of Templar",
        "arrowoftime202c": "Arrow of Time",
        "artillery secure202c": "Artillery",
        "asmallfavor ng202c": "A Small Favor",
        "audubon migration game final": "Audubon Migration Game",
        "backyardbuzzing": "Backyard Buzzing",
        "baggios magical kicks": "Baggio's Magical Kicks",
        "balloon invasion retail202c": "Balloon Invasion",
        "ballsinspace": "Balls in Space",
        "battalion commander 153389543": "Battalion Commander",
        "battalion nemesis": "Battalion: Nemesis",
        "battlegear2 final202c": "Battle Gear 2",
        "battlegear unlocked202c": "Battle Gear: Unlocked",
        "beastgame ng0770": "Beast Game",
        "belialchapter1": "Belial: Chapter 1",
        "belialchapter2": "Belial: Chapter 2",
        "belialchapter25": "Belial: Chapter 2.5",
        "bikemania": "Bike Mania",
        "mania": "Bike Mania",
        "billiardblitz2": "Billiard Blitz 2",
        "blobink2": "Blobink 2",
        "bloody fun day202c": "Bloody Fun Day",
        "bloodyblades": "Bloody Blades",
        "bloodyrage202c": "Bloody Rage",
        "bloomdefender": "Bloom Defender",
        "boxhead": "Boxhead: The Zombie Wars",
        "commando2": "Commando 2",
        "deanimator": "Deanimator",
        "desktop tower defense 793128e67": "Desktop Tower Defense",
        "learn to fly 2 11967fdd9": "Learn to Fly 2",
        "learn to fly 3 7895ed4": "Learn to Fly 3",
        "line rider": "Line Rider",
        "canabalt202c": "Canabalt",
        "bunny invasion ii complete202c": "Bunny Invasion II",
        "caribbeanadmiral": "Caribbean Admiral",
        "civet s odyssey202c": "Civet's Odyssey",
        "closure202c": "Closure",
        "coil202c": "Coil",
        "culmination coolbuddy v2202c": "Armed With Wings - Culmination",
        "cyclomaniacs": "CycloManiacs",
        "damn birds public202c": "Damn Birds",
        "demolitioncity202c": "Demolition City",
        "ducklife2b": "Duck Life 2",
        "ducklife3": "Duck Life 3",
        "ebf4": "Epic Battle Fantasy 4",
        "epic battle fantasy 3 secu9d6a": "Epic Battle Fantasy 3",
        "ep2 viral v1p04f7c5": "Epic Battle Fantasy 2",
        "epiccoaster202c": "Epic Coaster",
        "escape from puppy death factory": "Escape from Puppy Death Factory",
        "exmortis2202c": "Exmortis 2",
        "exmortis202c": "Exmortis",
        "faultline": "Faultline",
        "fearunlimited202c": "Fear Unlimited",
        "fireboyandwatergirl": "Fireboy and Watergirl - Forest Temple",
        "fireboyandwatergirllt": "Fireboy and Watergirl - Light Temple",
        "fireboyandwatergirl kong": "Fireboy and Watergirl - Forest Temple (Kongregate)",
        "fireboy crystal": "Fireboy and Watergirl - Crystal Temple",
        "fishy4202c": "Fishy",
        "fragger202c": "Fragger",
        "governorofpoker 99436": "Governor of Poker",
        "hauntthehouse202c": "Haunt the House",
        "heavyweapons202c": "Heavy Weapons",
        "immortall viral202c": "ImmorTall",
        "kingdomrush v1.072 s publi202c": "Kingdom Rush",
        "levelup202c": "Level Up",
        "madnessgame ultimate0e40": "Madness Game - Ultimate",
        "madnessregent202c": "Madness - Regent",
        "madnessretaliation build05202c": "Madness - Retaliation",
        "mariocombat202c": "Mario Combat",
        "meeblings": "Meeblings",
        "multitaskmochicomplete202c": "Multitask",
        "murloc202c": "Murloc",
        "musiccatch2202c": "Music Catch 2",
        "no time to explain202c": "No Time to Explain",
        "rebuild2": "Rebuild 2",
        "redmoon nolock202c": "Red Moon",
        "reincarnationaddo202c": "Reincarnation - A Demon's Day Out",
        "reincarnationroafinal202c": "Reincarnation - ROA",
        "snailiad3254": "Snailiad",
        "solipskiernewgrounds202c": "Solipskier",
        "superfighters202c": "Superfighters",
        "sushicat ng202c": "Sushi Cat",
        "utopianmining202c": "Utopian Mining",
        "cyclomaniacs 2 12478fdd9": "CycloManiacs 2",
        "ducklife kong": "Duck Life - Kongregate Edition",
        "siftheads1remasterized gamesfree nomochi": "Sift Heads 1 Remasterized",
        "siftheads2": "Sift Heads 2",
        "sift heads 3 full version": "Sift Heads 3",
        "sift heads 4 no mochi": "Sift Heads 4",
        "sift heads 5": "Sift Heads 5",
        "the visitor 915": "The Visitor",
        "visitor returns": "The Visitor Returns",
        "thefogfall": "The Fog Fall",
        "thefogfall2": "The Fog Fall 2",
        "thefogfall3": "The Fog Fall 3",
        "the fog fall 4": "The Fog Fall 4",
        "majestyofcolors202c": "The Majesty of Colors",
        "gnomergeddon202c": "Larry - Gnomergeddon",
        "the infinite ocean ag202c": "The Infinite Ocean",
        "the torture chamber ii202c": "The Torture Chamber II",
        "the several journeys of re202c": "The Several Journeys of Reemus",
        "shw act1 gamesfree nomochi": "The Several Journeys of Reemus - Act 1",
        "shw act2 gamefree nomochi": "The Several Journeys of Reemus - Act 2",
        "shw act3 gamesfree nomochi": "The Several Journeys of Reemus - Act 3",
        "shw act4 gamesfreenomochi": "The Several Journeys of Reemus - Act 4",
        "shw act5 gamesfree nomochi": "The Several Journeys of Reemus - Act 5",
        "shw act6 gamesfree nomochi": "The Several Journeys of Reemus - Act 6",
        "shw ultimatum gamesfree nomochi": "The Several Journeys of Reemus - Ultimatum",
        "the classroom 11817f": "The Classroom",
        "the classroom 2 10817f": "The Classroom 2",
        "the classroom 3 7817f": "The Classroom 3",
        "thing thing 3": "Thing Thing 3",
        "thing thing4": "Thing Thing 4",
        "mardek3": "MARDEK Chapter 3",
        "mardek2": "MARDEK Chapter 2",
        "mardek": "MARDEK Chapter 1",
        "nekra psaria": "Nekra Psaria",
        "nekra2": "Nekra Psaria 2",
        "nekra ps 3": "Nekra Psaria 3",
        "nekrapsaria4": "Nekra Psaria 4",
        "warfare1944 fixed": "Warfare 1944",
        "towerofgreed8791": "Tower of Greed",
        "rpg shooter starwish202c": "RPG Shooter - Starwish",
        "goldenrobot": "The Legend of the Golden Robot",
        "sushicatapultb": "Sushi Catapult",
        "pixelpurge202c": "Pixel Purge",
        "manhattanproject202c": "Manhattan Project",
        "cannoncrotch202c": "CannonCrotch",
        "morezombies202c": "More Zombies",
        "brawl royale202c": "Brawl Royale",
        "defender3202c": "Star Defender 3",
        "defender4 newground v1.49202c": "Empire Defender 4"
    };
    const minecraftVersion = original.replace(/[_-]/g, " ").match(/^(?:minecraft\s*)?(\d+(?:\.\d+){1,2})(\s+wasm)?$/i);
    if (minecraftVersion) return `Minecraft — Versão ${minecraftVersion[1]}${minecraftVersion[2] ? " WASM" : ""}`;
    const minecraftAlpha = original.replace(/[_-]/g, " ").match(/^alpha\s*(\d+(?:\.\d+){1,2})$/i);
    if (minecraftAlpha) return `Minecraft — Alpha ${minecraftAlpha[1]}`;
    const minecraftBeta = original.replace(/[_-]/g, " ").match(/^beta\s*(\d+(?:\.\d+){1,2})$/i);
    if (minecraftBeta) return `Minecraft — Beta ${minecraftBeta[1]}`;
    if (/^indev$/i.test(original)) return "Minecraft — Indev";
    const overrideKey = original.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
    if (overrides[overrideKey]) return overrides[overrideKey];
    const cleaned = original
        .replace(/(?:[_-])?(?:retail|ng|g)?\d{2,}c$/i, "")
        .replace(/[_-][a-f0-9]{7,}$/i, "")
        .replace(/([a-z])([A-Z])/g, "$1 $2")
        .replace(/[_-]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    const acronyms = cleaned.replace(/\b3d\b/gi, "3D");
    return acronyms.replace(/\b\w/g, letter => letter.toUpperCase());
}

function guessCategory(name, type = "") {
    const value = String(name || "")
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[_-]+/g, " ")
        .replace(/\.[^.]+$/, "")
        .replace(/\s+/g, " ")
        .trim();

    // Categorias específicas são verificadas antes das categorias genéricas.
    if (/\b(2 player|2 players|two player|two players|2p|2 jogadores|multiplayer|co op|coop|cooperative|versus|vs mode|fireboy and watergirl|bad ice cream|duo survival|bomb it|gun mayhem|rooftop snipers|getaway shootout)\b/.test(value)) return "dois-jogadores";
    if (/\b(shooter|shooting|sniper|fps|first person shooter|counter strike|call of duty|doom|wolfenstein|quake|halo|duck hunt|time crisis|house of the dead|gunblood|boxhead|madness combat|strike force heroes|intrusion|plazma burst)\b/.test(value)) return "tiro";
    if (/\b(horror|terror|scary|creepy|haunted|slenderman|granny|five nights|fnaf|resident evil|silent hill|amnesia|outlast|the visitor)\b/.test(value)) return "terror";
    if (/\b(platformer|platform|super mario|sonic the|rayman|donkey kong|kirby|mega man|megaman|celeste|geometry dash|vex|fancy pants|super meat boy|limbo|inside)\b/.test(value)) return "plataforma";
    if (/\b(puzzle|brain|logic|sudoku|mahjong|tetris|match 3|candy crush|cut the rope|the impossible quiz|worlds hardest game|unblock|2048|word search)\b/.test(value)) return "puzzle";
    if (/\b(tower defense|tower defence|defense|defence|bloons|plants vs zombies|kingdom rush|defend|defender|castle defense)\b/.test(value)) return "defesa";
    if (/\b(strategy|chess|warfare|age of war|command and conquer|civilization|advance wars|fire emblem|risk|territorial io|clash of clans|battle for)\b/.test(value)) return "estrategia";
    if (/\b(simulator|simulation|sim city|simcity|tycoon|manager|management|farming|farm simulator|house flipper|construction|city builder)\b/.test(value)) return "simulacao";

    const exactPlatformOverrides = {
        html5: {
            "among us": "outros",
            "ages of conflict": "outros",
            "open ttd": "outros",
            "bitlife": "outros",
            "bloons td": "outros",
            "bloons td 2": "outros",
            "bloons td 3": "outros",
            "bloons td 4": "outros",
            "bloons td 5": "outros",
            "plants vs zombies": "outros",
            "age of war": "outros",
            "age of war 2": "outros",
            "clash of vikings": "outros",
            "bad piggies": "outros",
            "angry birds": "outros",
            "angry birds space": "outros",
            "angry birds showdown": "outros",
            "cut the rope": "outros",
            "cut the rope 2": "outros",
            "cut the rope holiday gift": "outros",
            "cut the rope time travel": "outros",
            "duck life": "corrida",
            "duck life 2": "corrida",
            "duck life 3": "corrida",
            "duck life 4": "corrida",
            "duck life 5": "corrida",
            "agar io lite": "outros",
            "hole io": "outros",
            "paper io 2": "outros",
            "territorial io": "outros",
            "cleanup io": "outros",
            "ducklings io": "outros",
            "snowball io": "outros",
            "yohoho io": "outros",
            "monkey mart": "outros",
            "pou": "outros",
            "little alchemy 2": "outros",
            "chess": "outros",
            "minesweeper": "outros",
            "2048": "outros",
            "2048 cupcakes": "outros",
            "the impossible quiz": "outros",
            "the impossible quiz 2": "outros",
            "worlds hardest game": "outros",
            "worlds hardest game 2": "outros",
            "worlds hardest game 3": "outros",
            "fnaf": "outros",
            "fnaf 2": "outros",
            "fnaf 3": "outros",
            "fnaf 4": "outros",
            "fnaf sister location": "outros"
        },
        snes: {
            "dragon ball z super saiya densetsu": "rpg",
            "harvest moon": "outros",
            "worm": "outros",
            "worms": "outros",
            "super punch out": "esportes",
            "super ghouls n ghosts": "acao",
            "wild guns": "acao",
            "judge dredd": "acao",
            "kirby super star usa": "acao",
            "donkey kong country usa rev 2": "aventura",
            "super mario world": "aventura"
        },
        gba: {
            "cars": "corrida",
            "crash nitro kart": "corrida",
            "crazy frog racer": "corrida",
            "crazy taxi catch a ride": "corrida",
            "cartoon network speedway": "corrida",
            "f zero maximum velocity": "corrida",
            "motoracer advance europe": "corrida",
            "need for speed most wanted": "corrida",
            "harvest moon friends of mineral town": "outros",
            "sim city 2000": "outros",
            "advance wars": "outros",
            "advance wars 2 black hole rising": "outros",
            "yu gi oh 7 trials to glory world championship tournament 2005 europe": "outros",
            "yu gi oh the eternal duelist soul": "outros",
            "yu gi oh the sacred cards": "outros",
            "pro beach soccer": "futebol",
            "tennis masters series 2003": "esportes",
            "next generation tennis": "esportes",
            "aggressive inline": "esportes",
            "tony hawks american sk8land": "esportes",
            "dragon ball z taiketsu": "luta",
            "medabots ax metabee version europe": "luta",
            "medabots ax rokusho version europe": "luta",
            "tekken advance": "luta",
            "mortal kombat deadly alliance": "luta",
            "beyblade v force ultimate blader jam": "luta",
            "pokemon mystery dungeon red rescue team": "rpg",
            "grand theft auto advance": "mundo-aberto",
            "mother 1 2": "rpg",
            "shining force resurrection of the dark dragon": "rpg",
            "shining soul": "rpg",
            "shining soul ii": "rpg",
            "final fantasy tactics advance europe": "rpg"
        }
    };
    const platformOverrides = exactPlatformOverrides[type];
    if (platformOverrides && Object.prototype.hasOwnProperty.call(platformOverrides, value)) {
        return platformOverrides[value];
    }

    if (type === "flash") {
        const flashCategories = {
            "34027 flash game": "outros",
            "toxic": "outros",
            "achievement unlocked": "outros",
            "achievement unlocked 2": "outros",
            "achievement unlocked 3": "outros",
            "age of defense 8": "acao",
            "age of war": "acao",
            "alien hominid": "acao",
            "animator": "outros",
            "animator 2": "outros",
            "bad ice cream 3 www boysplaygame com": "aventura",
            "bloons super monkey": "acao",
            "bloons tower defence": "outros",
            "bloons tower defence 2": "outros",
            "bloons tower defence 3": "outros",
            "bloons tower defence 4": "outros",
            "bloons tower defence 5": "outros",
            "bloons": "outros",
            "bloxorz": "outros",
            "bob the robber": "aventura",
            "boxhead 2play rooms": "acao",
            "boxhead the zombie wars": "acao",
            "bubble tanks": "acao",
            "bubble tanks 2": "acao",
            "build the bridge": "outros",
            "canabalt": "acao",
            "checkers": "outros",
            "commando": "acao",
            "commando 2": "acao",
            "commando 2 by miniclip": "acao",
            "crush the castle": "outros",
            "crush the castle 2": "outros",
            "crush the castle players pack": "outros",
            "cursed treasure": "outros",
            "dad n me": "luta",
            "demolition city 2": "outros",
            "desktop tower defense": "outros",
            "dino run": "acao",
            "dont escape": "aventura",
            "dont escape 2": "aventura",
            "dont escape 3": "aventura",
            "dont shoot the puppy": "outros",
            "doom": "acao",
            "duck life 1": "corrida",
            "duck life 2 world champion": "corrida",
            "duck life 3 evolution": "corrida",
            "duck life 4": "corrida",
            "earn to die": "corrida",
            "electricman 2": "luta",
            "elephant quest": "aventura",
            "empires of arkeia": "rpg",
            "epic battle fantasy": "rpg",
            "exit path": "acao",
            "extreme pamplona": "corrida",
            "factory balls": "outros",
            "fish tales 2": "outros",
            "fish tales deluxe edition": "outros",
            "flash sonic": "acao",
            "fragger": "outros",
            "gemcraft": "outros",
            "gotham city rush": "acao",
            "gravity duck": "aventura",
            "henry stickmin breaking the bank": "aventura",
            "henry stickmin escaping the prison": "aventura",
            "henry stickmin stealing the diamond": "aventura",
            "hobo": "luta",
            "hobo 2": "luta",
            "hobo 3": "luta",
            "interactive buddy": "outros",
            "jelly go": "outros",
            "johnny upgrade": "acao",
            "kingdom rush": "outros",
            "learn 2 fly": "outros",
            "learn to fly": "outros",
            "learn to fly 3": "outros",
            "line rider": "outros",
            "mad arrow": "acao",
            "madness interactive": "acao",
            "minesweeper": "outros",
            "monster slayers": "rpg",
            "motherload": "mundo-aberto",
            "n": "acao",
            "nanaca crash": "outros",
            "noitcelfer": "aventura",
            "pacman": "acao",
            "pandemic 2": "outros",
            "papa louie when pizzas attack": "aventura",
            "papas pizzeria": "outros",
            "pc breakdown": "outros",
            "penguin diner": "outros",
            "penguin diner 2": "outros",
            "pipe riders": "corrida",
            "pocket fighter nova": "luta",
            "pocket fighter nova updated": "luta",
            "portal flash": "outros",
            "qwop": "esportes",
            "raze": "acao",
            "raze 2": "acao",
            "red remover": "outros",
            "riddle school 3": "aventura",
            "riddle school 4": "aventura",
            "riddle school 5": "aventura",
            "riddle school transfer 2": "aventura",
            "riddle school transfer": "aventura",
            "riddle school": "aventura",
            "rollercoaster creator": "outros",
            "rubiks cube": "outros",
            "scrap metal heroes": "acao",
            "shift 2": "aventura",
            "shift 3": "aventura",
            "shift 4": "aventura",
            "shift": "aventura",
            "shopping cart hero 3": "acao",
            "shopping cart hero": "acao",
            "showdown": "acao",
            "snail bob": "aventura",
            "snake": "outros",
            "sonny 2": "rpg",
            "sonny": "rpg",
            "steambirds": "outros",
            "stick rpg": "rpg",
            "storm the house 2": "acao",
            "storm the house": "acao",
            "strike force heroes": "acao",
            "strikeforce kitty 2": "acao",
            "strikeforce kitty last stand": "acao",
            "strikeforce kitty league": "acao",
            "strikeforce kitty": "acao",
            "sugar sugar 2": "outros",
            "sugar sugar 3": "outros",
            "sugar sugar": "outros",
            "summon the hero": "outros",
            "super mario 63": "aventura",
            "super mario bros crossover 3": "aventura",
            "super mario flash 2": "aventura",
            "super mario flash 4": "aventura",
            "super mario flash by povetpu games": "aventura",
            "super mario flash by smf creator": "aventura",
            "super smash flash": "luta",
            "tetris": "outros",
            "the fancy pants adventure 1": "aventura",
            "the fancy pants adventure 2": "aventura",
            "the fancy pants adventure 3": "aventura",
            "the impossible quiz 2": "outros",
            "the impossible quiz": "outros",
            "the last stand 2": "acao",
            "the last stand": "acao",
            "the world's hardest game 2": "outros",
            "the world's hardest game": "outros",
            "riddle school 2": "aventura"
        };
        if (Object.prototype.hasOwnProperty.call(flashCategories, value)) {
            return flashCategories[value];
        }
    }

    if (type === "flash") {
        const finalFlashCategories = {
            "thing thing": "acao",
            "thing thing 2": "acao",
            "thing thing arena": "acao",
            "toxic 2": "acao",
            "truck loader": "outros",
            "truck loader 2": "outros",
            "truck loader 3": "outros",
            "truck loader 4": "outros",
            "truck loader 5": "outros",
            "turtle": "outros",
            "upgrade complete": "acao",
            "vex": "acao",
            "wake up the box 4": "outros",
            "warfare 1917": "outros",
            "wonderputt": "esportes",
            "zombotron": "acao"
        };
        if (Object.prototype.hasOwnProperty.call(finalFlashCategories, value)) {
            return finalFlashCategories[value];
        }
    }

    if (type === "html5") {
        const htmlRules = [
            [/\b(soccer|football|free kick|penalty|retro bowl)\b/, "futebol"],
            [/\b(tennis|basket|baseball|ping pong|table tennis|volley|golf|bowling|hockey|unicycle hero|speed stars)\b/, "esportes"],
            [/\b(racing|racer|kart|drift|moto|motorcycle|car king|crazy cars|drive mad|highway traffic|parking fury|polytrack|escape road|snow rider|snow road|wheelie bike|wheely|madalin stunt cars|hill climb|death chase|hover racer|tanuki sunset|tap road|retro highway|free rider|blumgi racers|super star car|super bike|crazy crash landing|deadly descent)\b/, "corrida"],
            [/\b(wrestle|fighter|fighting|karate|boxing|chaos faction|rooftop snipers|stick fighter|ragdoll archers|ragdoll hit|bow masters|temple of boom|funny battle|iron snout|bacon may die|get on top|gladi hoppers)\b/, "luta"],
            [/\b(pokemon|jacksmith|bitlife|open ttd|openTTD)\b/, "rpg"],
            [/\b(minecraft|sandbox city|motherload|noob miner|melon playground|agar io|hole io|paper io|territorial io|cleanup io|ducklings io|snowball io|yohoho io|blocky snakes|ages of conflict)\b/, "mundo-aberto"],
            [/\b(riddle school|riddle transfer|stickmin|stealing the diamond|escaping the prison|infiltrating the airship|fleeing the complex|fireboy and watergirl|bob the robber|bad ice cream|cut the rope|snail bob|red ball|dadish|fancy pants|happy wheels|level devil|short life|there is no g|this is the only level|backrooms|granny|murder|we become what we behold|six cats under|opposite day|eugenes life|plonky|choppy orc|the hobbit)\b/, "aventura"],
            [/\b(10 minutes till dawn|age of war|angry birds|awesome tanks|bad time simulator|baldi|bank robbery|burrito bison|cluster rush|death run|doodle jump|jetpack joyride|fruit ninja|geometry dash|flappy bird|flood runner|google dino|hanger|johnny trigger|madness|plants vs zombies|run 2|run 3|run|slope|subway surfers|temple run|tomb of the mask|tunnel rush|time shooter|they are coming|funny shooter|superhot|zombie rush|zrist|vex)\b/, "acao"]
        ];
        for (const [pattern, category] of htmlRules) {
            if (pattern.test(value)) return category;
        }
    }

    if (type === "snes") {
        const snesRules = [
            [/\b(international superstar soccer)\b/, "futebol"],
            [/\b(nba jam|super tennis|pilotwings|super punch out)\b/, "esportes"],
            [/\b(top gear|super mario kart)\b/, "corrida"],
            [/\b(mortal kombat|street fighter|captain commando|final fight|super double dragon|super punch out|dragon ball z hyper dimension|dragon ball z super butouden|wild guns|teenage mutant ninja turtles iv)\b/, "luta"],
            [/\b(chrono trigger|final fantasy|earthbound|front mission|secret of evermore|secret of mana|shadowrun|soul blazer|tales of phantasia|terranigma|ultima|super mario rpg)\b/, "rpg"],
            [/\b(zelda|a link to the past|donkey kong country|mystical ninja|indiana jones|flashback|out of this world|illusion of gaia|clock tower|where in the world is carmen sandiego|super metroid|castlevania|super mario world|ihatovo monogatari|radical dreamers)\b/, "aventura"],
            [/\b(star fox|contra|super ghouls|captain america and the avengers|dragon ball z|super metroid|metal slug|kirby|judge dredd|wild guns)\b/, "acao"]
        ];
        for (const [pattern, category] of snesRules) {
            if (pattern.test(value)) return category;
        }
    }

    if (type === "gba") {
        const gbaRules = [
            [/\b(fifa soccer|pro beach soccer)\b/, "futebol"],
            [/\b(yu gi oh)\b/, "outros"],
            [/\b(aggressive inline|next generation tennis|tennis masters|tony hawk)\b/, "esportes"],
            [/\b(speedway|crash nitro kart|crazy frog racer|crazy taxi|f zero|motoracer|need for speed|bukkazoom|hugo bukkazoom)\b/, "corrida"],
            [/\b(beyblade|dragon ball z taiketsu|medabots ax|mortal kombat|tekken advance|gekido advance|yu yu hakusho ghostfiles tournament tactics)\b/, "luta"],
            [/\b(breath of fire|final fantasy|golden sun|kingdom hearts|mario and luigi|mother 1|mother 3|pokemon|shining force|shining soul|super robot taisen|sword of mana|tales of phantasia|pokemon mystery dungeon|dragon ball z the legacy of goku|dragon ball z legacy of goku)\b/, "rpg"],
            [/\b(grand theft auto|sim city 2000)\b/, "mundo-aberto"],
            [/\b(banjo kazooie|blackthorne|boktai|casper|castlevania|dinotopia|donkey kong country|harry potter|harvest moon|hugo the evil mirror|king kong|kirby|lara croft|love hina|madagascar|metroid|prince of persia|rayman|samurai jack|scooby doo|shaman king master of spirits|spider man|spyro|the hobbit|the legend of zelda|the lord of the rings|wario land|where|avatar the last airbender|fairly oddparents|franklin|care bears|strawberry shortcake|totally spies)\b/, "aventura"],
            [/\b(advance wars|alienators|altered beast|army men|batman|contra advance|crash bandicoot|dead to rights|dragon ball advanced adventure|extreme ghostbusters|ghost rider|gunstar|justice league|medal of honor|mega man|metal slug|metroid fusion|naruto|ninja five|one piece|r type|robotech|star wars|teenage mutant ninja turtles|tom clancy|van helsing|x men|zatchbell|the incredibles|shaman king master of spirits|yu yu hakusho ghostfiles spirit detective)\b/, "acao"],
            [/\b(ratatouille|open season|planet of the apes|pirates of the caribbean|robot wars|rocket power|nicktoons|gremlins|noddy|koala brothers|land before time)\b/, "aventura"]
        ];
        for (const [pattern, category] of gbaRules) {
            if (pattern.test(value)) return category;
        }
    }

    if (/\b(minecraft|grand theft auto|gta|terraria|roblox|lego worlds|sandbox|open world|survival|starbound|no man s sky|red dead redemption|motherload)\b/.test(value)) {
        return "mundo-aberto";
    }

    if (/\b(fifa|pro evolution soccer|pes \d*|winning eleven|international superstar soccer|iss deluxe|super soccer|sensible soccer|virtua striker|captain tsubasa|soccer|futebol|penalty shootout|world cup soccer|football manager)\b/.test(value) ||
        (/\bfootball\b/.test(value) && !/\b(american football|college football|nfl|madden|ncaa|bill walsh)\b/.test(value))) {
        return "futebol";
    }

    if (/\b(street fighter|mortal kombat|tekken|king of fighters|fatal fury|samurai shodown|killer instinct|virtua fighter|soul calibur|boxing|wrestling|fighter|fighting|smash|combat|brawl|super fighters)\b/.test(value)) {
        return "luta";
    }

    if (/\b(racing|race|kart|drift|rally|grand prix|formula one|formula 1|f1|f zero|moto gp|motogp|motocross|motoracer|need for speed|top gear|road rash|excitebike|v rally|gt advance|diddy kong racing|mario kart|micro machines|super off road|stunt race|rock n roll racing|biker mice from mars|cruis n)\b/.test(value)) {
        return "corrida";
    }

    if (/\b(final fantasy|chrono trigger|chrono cross|dragon quest|pokemon|fire emblem|golden sun|tales of|breath of fire|earthbound|mother 2|suikoden|secret of mana|sword of mana|lunar|wild arms|shining force|phantasy star|disgaea|rpg|role playing)\b/.test(value)) {
        return "rpg";
    }

    if (/\b(basketball|tennis|golf|skate|snowboard|surf|olympic|bowling|baseball|hockey|volleyball|cricket|rugby|nfl|madden|american football|college football|bill walsh|nba|nhl|mlb|pga|tony hawk)\b/.test(value)) {
        return "esportes";
    }

    if (/\b(zelda|tomb raider|metroid|castlevania|indiana jones|monkey island|broken sword|another world|flashback|prince of persia|adventure)\b/.test(value)) {
        return "aventura";
    }

    if (/\b(sonic|mario|kirby|donkey kong|yoshi|rayman|crash bandicoot|platform|run|action|ninja|shooter|shoot|gun|war|zombie|defense|contra|metal slug|mega man|megaman|battletoads|teenage mutant ninja turtles|captain commando|beat em up)\b/.test(value)) {
        return "acao";
    }

    return "outros";
}
function detectPlatformFromPath(path, preferredPlatform = "") {
    const value = String(path || "").toLowerCase();
    const extension = value.split(".").pop();

    if (preferredPlatform && PLATFORM_INFO[preferredPlatform]?.extension.includes(extension)) {
        return preferredPlatform;
    }

    if (extension === "cso") return "psp";
    if (extension === "iso") {
        if (/(^|[\\/_ -])(psp|playstation portable)([\\/_ -]|$)/i.test(value)) return "psp";
        return "psx";
    }
    if (extension === "bin") {
        if (/(^|[\\/_ -])(psx|ps1|playstation)([\\/_ -]|$)/i.test(value)) return "psx";
        return "segaMD";
    }
    if (extension === "zip") {
        if (/(^|[\\/_ -])(arcade|mame|fbneo)([\\/_ -]|$)/i.test(value)) return "arcade";
        return null;
    }

    for (const [platform, info] of Object.entries(PLATFORM_INFO)) {
        if (info.extension.includes(extension)) return platform;
    }

    return null;
}

function getPlatformLabel(type) {
    return PLATFORM_INFO[type]?.label || String(type || "JOGO").toUpperCase();
}

function getPlatformIcon(type) {
    return PLATFORM_INFO[type]?.icon || "🎮";
}

function getGameOrigin(game) {
    if (game.local) return "local";
    return game.origin || (game.sourceId ? "github" : "url");
}

function isMinecraftGame(game) {
    const identity = normalizeCoverName([game?.name, game?.path, game?.url].filter(Boolean).join(" "));
    return /(^| )minecraft( |$)/.test(identity);
}

function gameIdentityKey(game) {
    const name = String(game?.name ?? "");
    const type = String(game?.type || "").toLowerCase();
    return name && type ? type + "::" + name : "";
}

function sourceReference(game) {
    if (!game?.sourceId) return null;
    return {
        sourceId: game.sourceId,
        path: game.path || null,
        url: game.url || "",
        source: game.source || "Fonte",
        origin: game.origin || "github"
    };
}

function addGame(game) {
    if (!game || !game.url || !game.name) return false;

    const rawName = String(game.name).trim();
    if (/^(?:minecraft\s*)?\d+\.\d+(?:\.\d+)?(?:\s+wasm)?$/i.test(rawName)
        || /^(?:alpha|beta)\s*\d+(?:\.\d+){1,2}$/i.test(rawName)
        || /^indev$/i.test(rawName)) {
        game = { ...game, name: normalizeName(rawName) };
    }

    const type = game.type || "flash";
    const identity = gameIdentityKey({ name: game.name, type });
    const incomingReference = sourceReference({ ...game, type });
    const existing = games.find(item => {
        if (game.sourceId) {
            const primaryMatch = item.sourceId === game.sourceId && item.path === game.path;
            const referenceMatch = Array.isArray(item.sourceRefs) && item.sourceRefs.some(reference =>
                reference.sourceId === game.sourceId && reference.path === game.path
            );
            if (primaryMatch || referenceMatch) return true;
        }
        if (!identity) return false;
        return gameIdentityKey(item) === identity;
    });

    if (existing) {
        if (incomingReference) {
            const references = Array.isArray(existing.sourceRefs)
                ? existing.sourceRefs
                : [sourceReference(existing)].filter(Boolean);
            const referenceIndex = references.findIndex(reference =>
                reference.sourceId === incomingReference.sourceId && reference.path === incomingReference.path
            );
            if (referenceIndex >= 0) references[referenceIndex] = incomingReference;
            else references.push(incomingReference);
            existing.sourceRefs = references;
        }

        const sourcePathMatch = Boolean(game.sourceId && (
            (existing.sourceId === game.sourceId && existing.path === game.path)
            || (Array.isArray(existing.sourceRefs) && existing.sourceRefs.some(reference =>
                reference.sourceId === game.sourceId && reference.path === game.path
            ))
        ));

        if (sourcePathMatch) {
            existing.name = game.name;
            existing.url = game.url;
            existing.type = type;
            existing.category = game.category || existing.category;
            existing.source = game.source || existing.source;
            existing.origin = game.origin || existing.origin;
            existing.sourceId = game.sourceId || existing.sourceId;
            existing.path = game.path || existing.path;
            existing.branch = game.branch || existing.branch;
        } else if (game.category) {
            existing.category = game.category;
        }
        return false;
    }

    const reference = sourceReference({ ...game, type });
    const references = Array.isArray(game.sourceRefs) ? [...game.sourceRefs] : [];
    if (reference && !references.some(item => item.sourceId === reference.sourceId && item.path === reference.path)) {
        references.push(reference);
    }
    games.push({
        id: game.id || crypto.randomUUID(),
        name: game.name,
        url: game.url,
        type,
        category: game.category || "outros",
        source: game.source || "personalizado",
        sourceId: game.sourceId || null,
        path: game.path || null,
        sourceRefs: references,
        origin: game.origin || (game.local ? "local" : "url"),
        icon: "",
        local: Boolean(game.local),
        fileId: game.fileId || null,
        addedAt: game.addedAt || Date.now()
    });

    return true;
}

function removeSourceGameEntries(sourceId, shouldRemovePath = () => true) {
    const removedIds = [];
    const kept = [];

    games.forEach(game => {
        const references = Array.isArray(game.sourceRefs)
            ? game.sourceRefs
            : [sourceReference(game)].filter(Boolean);
        const remaining = references.filter(reference =>
            !(reference.sourceId === sourceId && shouldRemovePath(reference.path))
        );

        if (references.length && !remaining.length && game.sourceId === sourceId && shouldRemovePath(game.path)) {
            removedIds.push(game.id);
            return;
        }

        if (remaining.length) {
            game.sourceRefs = remaining;
            if (game.sourceId === sourceId && shouldRemovePath(game.path)) {
                const primary = remaining[0];
                game.sourceId = primary.sourceId;
                game.path = primary.path;
                game.url = primary.url || game.url;
                game.source = primary.source || game.source;
                game.origin = primary.origin || game.origin;
            }
        } else if (game.sourceId === sourceId && shouldRemovePath(game.path)) {
            removedIds.push(game.id);
            return;
        }
        kept.push(game);
    });

    games = kept;
    if (removedIds.length) {
        favorites = favorites.filter(id => !removedIds.includes(id));
        recentGames = recentGames.filter(id => !removedIds.includes(id));
        saveFavorites();
        saveRecent();
    }
    saveGames();
}

function removeSourceGames(sourceId) {
    removeSourceGameEntries(sourceId);
}

function getInitialSources() {
    return DIRECTORIES.map(directory => ({
        ...directory,
        url: directory.url || `https://github.com/${directory.owner}/${directory.repo}`,
        enabled: true,
        autoUpdate: true,
        recursive: true,
        custom: false,
        lastUpdated: 0,
        gameCount: 0,
        status: "pending"
    }));
}

function loadSavedSources() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.sources) || "null");

        if (!Array.isArray(saved)) {
            sources = getInitialSources();
            saveSources();
            return;
        }

        const savedById = new Map(saved.map(source => [source.id, source]));

        sources = getInitialSources().map(initial => {
            const savedSource = savedById.get(initial.id) || {};
            return {
                ...savedSource,
                ...initial,
                enabled: savedSource.enabled ?? initial.enabled,
                autoUpdate: savedSource.autoUpdate ?? initial.autoUpdate,
                recursive: savedSource.recursive ?? initial.recursive,
                lastUpdated: savedSource.lastUpdated ?? initial.lastUpdated,
                gameCount: savedSource.gameCount ?? initial.gameCount,
                status: savedSource.status ?? initial.status
            };
        });

        saved.forEach(source => {
            if (source.custom && !sources.some(item => item.id === source.id)) {
                sources.push(source);
            }
        });

        saveSources();
    } catch {
        sources = getInitialSources();
        saveSources();
    }
}

function loadSavedGames() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.games) || "[]");

        if (Array.isArray(saved)) {
            saved.forEach(game => addGame({ ...game, name: game.type === "flash" ? normalizeName(game.name) : game.name, category: guessCategory(game.type === "flash" ? normalizeName(game.name) : game.name, game.type) }));
            saveGames();
        }
    } catch {
        localStorage.removeItem(STORAGE_KEYS.games);
    }
}

/* INDEXED DB */

function openDatabase() {
    return new Promise((resolve, reject) => {
        if (!window.indexedDB) {
            resolve(null);
            return;
        }

        const request = indexedDB.open("FlashManiaDatabase", 2);

        request.onupgradeneeded = event => {
            const database = event.target.result;

            if (!database.objectStoreNames.contains("games")) {
                database.createObjectStore("games", {
                    keyPath: "id"
                });
            }
        };

        request.onsuccess = () => {
            db = request.result;
            resolve(db);
        };

        request.onerror = () => reject(request.error);
    });
}

function databaseAction(storeName, mode, callback) {
    return new Promise((resolve, reject) => {
        if (!db) {
            reject(new Error("Banco de dados indisponível."));
            return;
        }

        const transaction = db.transaction(storeName, mode);
        const store = transaction.objectStore(storeName);
        const request = callback(store);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function saveLocalGame(game, file) {
    if (!db) {
        throw new Error("Banco de dados indisponível.");
    }

    await databaseAction("games", "readwrite", store => {
        return store.put({
            id: game.id,
            name: game.name,
            type: game.type,
            category: game.category,
            file: file
        });
    });
}

async function restoreLocalGames() {
    if (!db) return;

    const stored = await databaseAction(
        "games",
        "readonly",
        store => store.getAll()
    );

    for (const item of stored || []) {
        const existing = games.find(game => game.id === item.id);

        if (existing) continue;

        const url = URL.createObjectURL(item.file);

        const category = guessCategory(item.name, item.type);
        if (item.category !== category) {
            await databaseAction("games", "readwrite", store => store.put({ ...item, category }));
        }

        addGame({
            id: item.id,
            name: item.name,
            url,
            type: item.type,
            category,
            source: "Arquivo local",
            origin: "local",
            local: true,
            fileId: item.id
        });
    }
}

/* GITHUB */

function parseGitHubURL(value) {
    const url = new URL(value);

    if (url.hostname !== "github.com") {
        throw new Error("Adicione um endereço válido do GitHub.");
    }

    const parts = url.pathname.split("/").filter(Boolean);

    if (parts.length < 2) {
        throw new Error("O endereço precisa conter usuário e repositório.");
    }

    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/i, "");
    let branch = "";
    let path = "";

    if (parts[2] === "tree" || parts[2] === "blob") {
        branch = parts[3] || "";
        path = parts.slice(4).join("/");
    }

    return { owner, repo, branch, path };
}

async function githubFetch(url) {
    const response = await fetch(url, {
        headers: {
            Accept: "application/vnd.github+json"
        }
    });

    if (response.status === 403 || response.status === 429) {
        throw new Error("Limite de requisições do GitHub atingido. Tente novamente mais tarde.");
    }

    if (!response.ok) {
        throw new Error(`Erro do GitHub (${response.status}). Verifique se o repositório é público.`);
    }

    return response.json();
}

function buildRawURL(owner, repo, branch, path) {
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    return `https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(branch)}/${encodedPath}`;
}

function buildHTMLGameURL(owner, repo, branch, path) {
    const params = new URLSearchParams({
        owner,
        repo,
        branch: branch || "main",
        path
    });
    return `/api/game-html?${params.toString()}`;
}

function isSupportedGameFile(path) {
    return Boolean(detectPlatformFromPath(path));
}

async function getRepositoryFiles(owner, repo, branch, directoryPath, recursive) {
    const base = `${CONFIG.githubAPI}${owner}/${repo}`;
    const treeURL = `${base}/git/trees/${encodeURIComponent(branch)}?recursive=1`;

    const treeData = await githubFetch(treeURL);

    if (!treeData.truncated) {
        return (treeData.tree || [])
            .filter(item => item.type === "blob")
            .map(item => item.path)
            .filter(path => {
                if (directoryPath && !path.startsWith(directoryPath.replace(/\/?$/, "/")) && path !== directoryPath) {
                    return false;
                }

                if (!recursive && directoryPath) {
                    const relative = path.slice(directoryPath.length).replace(/^\/+/, "");
                    return !relative.includes("/");
                }

                return true;
            });
    }

    return getFilesByContents(owner, repo, branch, directoryPath, recursive);
}

async function getFilesByContents(owner, repo, branch, directoryPath, recursive) {
    const result = [];
    const queue = [directoryPath || ""];

    while (queue.length && result.length < 10000) {
        const currentPath = queue.shift();
        const endpoint = `${CONFIG.githubAPI}${owner}/${repo}/contents/${currentPath.split("/").map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(branch)}`;
        const entries = await githubFetch(endpoint);

        if (!Array.isArray(entries)) continue;

        for (const entry of entries) {
            if (entry.type === "file") {
                result.push(entry.path);
            } else if (entry.type === "dir" && recursive) {
                queue.push(entry.path);
            }
        }
    }

    return result;
}

function updateDirectoryStatus(source, text, color) {
    const card = document.querySelector(`[data-directory="${source.id}"]`);
    const status = card?.querySelector(".directory-status");

    if (status) {
        status.textContent = text;
        if (color) status.style.color = color;
    }
}

function updateSourceProgress(text, count, percent) {
    const progress = $("#source-progress");
    if (!progress) return;

    progress.hidden = false;
    progress.classList.remove("hidden");

    if ($("#source-progress-text")) {
        $("#source-progress-text").textContent = text;
    }

    if ($("#source-progress-count")) {
        $("#source-progress-count").textContent = count;
    }

    if ($("#source-progress-bar")) {
        $("#source-progress-bar").style.width = `${Math.max(0, Math.min(100, percent))}%`;
    }
}

function hideSourceProgress() {
    const progress = $("#source-progress");
    if (progress) {
        progress.hidden = true;
        progress.classList.add("hidden");
    }
}

async function loadDirectory(source, options = {}) {
    if (!source.enabled && !options.force) return 0;

    updateDirectoryStatus(source, "Carregando...", "#ffb347");

    try {
        const catalogResponse = await fetch("/api/catalog", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                source: {
                    owner: source.owner,
                    repo: source.repo,
                    branch: source.branch || "",
                    path: source.path || "",
                    recursive: source.recursive !== false
                },
                force: options.refresh === true
            })
        });

        const catalog = await catalogResponse.json();
        if (!catalogResponse.ok) {
            throw new Error(catalog.error || `Falha ao consultar catálogo (${catalogResponse.status}).`);
        }

        const branch = catalog.branch;
        const files = Array.isArray(catalog.files) ? catalog.files : [];
        const supportedFiles = files
            .filter(path => {
                const extension = String(path).split(".").pop().toLowerCase();
                if (Array.isArray(source.extensions) && source.extensions.length) return source.extensions.includes(extension);
                if (source.platform && source.platform !== "auto") {
                    return (PLATFORM_INFO[source.platform]?.extension || []).includes(extension);
                }
                return isSupportedGameFile(path);
            })
            .filter(path => !/(^|\/)(node_modules|vendor|dist|build|\.git)(\/|$)/i.test(path))
            .filter(path => !/(^|\/)(readme|license|changelog|contributing)\.(html?|md)$/i.test(path))
            .slice(0, CONFIG.maxGamesPerSource);

        const currentSourcePaths = new Set(supportedFiles);
        if (source.id === "flash-pack-alefe") {
            removeSourceGameEntries(source.id);
        } else {
            removeSourceGameEntries(source.id, path => !currentSourcePaths.has(path));
        }

        let added = 0;
        let updated = 0;

        for (let index = 0; index < supportedFiles.length; index++) {
            const path = supportedFiles[index];
            const filename = path.split("/").pop();
            const name = normalizeName(filename);
            const detectedType = detectPlatformFromPath(path);
            const type = source.platform && source.platform !== "auto"
                ? source.platform
                : detectedType;

            if (!PLATFORM_INFO[type]) continue;

            const url = type === "html5"
                ? buildHTMLGameURL(source.owner, source.repo, branch, path)
                : buildRawURL(source.owner, source.repo, branch, path);

            const category = source.category && source.category !== "auto"
                ? source.category
                : guessCategory(name, type);

            const alreadyExists = games.some(game =>
                game.sourceId === source.id && game.path === path
            );

            const wasAdded = addGame({
                id: `${source.id}-${path}`,
                name,
                url,
                type,
                category,
                source: source.name,
                sourceId: source.id,
                path,
                branch,
                origin: source.custom ? "github" : "native",
                icon: getPlatformIcon(type)
            });

            if (wasAdded) added++;
            else if (alreadyExists) updated++;

            if (index % 20 === 0) {
                updateSourceProgress(
                    `Importando ${source.name}`,
                    `${index + 1}/${supportedFiles.length}`,
                    supportedFiles.length ? ((index + 1) / supportedFiles.length) * 100 : 100
                );
            }
        }

        source.branch = branch;
        source.gameCount = supportedFiles.length;
        source.lastUpdated = Date.now();
        source.status = "active";
        source.catalogProvider = catalog.provider || "server-cache";
        source.catalogStale = Boolean(catalog.stale);
        source.lastError = catalog.stale ? (catalog.warning || "Catálogo temporariamente desatualizado.") : "";

        updateDirectoryStatus(
            source,
            `${supportedFiles.length} jogos${catalog.stale ? " · cache" : ""}`,
            catalog.stale ? "#ffb347" : "#58d69a"
        );

        saveSources();
        saveGames();
        renderAll();
        renderSourceManager();

        return added;

    } catch (error) {
        console.error(source.name, error);

        source.status = "error";
        source.lastError = error.message;

        updateDirectoryStatus(source, "Indisponível", "#ff5368");

        saveSources();
        renderSourceManager();

        if (options.showError) {
            showToast(`${source.name}: ${error.message}`, "error");
        }

        return 0;
    }
}

async function loadAllDirectories() {
    if (sourceUpdateRunning) return;

    sourceUpdateRunning = true;

    const enabledSources = sources.filter(source => source.enabled);

    let total = 0;

    try {
        for (let index = 0; index < enabledSources.length; index++) {
            const source = enabledSources[index];

            updateSourceProgress(
                `Atualizando ${source.name}`,
                `${index + 1}/${enabledSources.length}`,
                enabledSources.length ? (index / enabledSources.length) * 100 : 100
            );

            total += await loadDirectory(source, { refresh: true });
        }

        localStorage.setItem(STORAGE_KEYS.lastUpdate, String(Date.now()));

        updateSourceProgress("Atualização concluída", `${enabledSources.length} fontes`, 100);

        if (enabledSources.length) {
            showToast(`${total} jogos novos encontrados nas fontes.`);
        }

        renderAll();
        renderSourceManager();

    } finally {
        sourceUpdateRunning = false;
        setTimeout(hideSourceProgress, 1800);
    }
}

async function refreshSource(sourceId) {
    const source = sources.find(item => item.id === sourceId);
    if (!source) return;

    updateSourceProgress(`Atualizando ${source.name}`, "Iniciando...", 5);

    const added = await loadDirectory(source, {
        force: true,
        refresh: true,
        showError: true
    });

    updateSourceProgress("Atualização concluída", `${added} jogos novos`, 100);
    setTimeout(hideSourceProgress, 1800);
}

function addGitHubSource(event) {
    event.preventDefault();

    const url = $("#source-url")?.value.trim();
    if (!url) return;

    try {
        const parsed = parseGitHubURL(url);

        const duplicate = sources.find(source =>
            source.owner.toLowerCase() === parsed.owner.toLowerCase() &&
            source.repo.toLowerCase() === parsed.repo.toLowerCase() &&
            (source.path || "") === parsed.path
        );

        if (duplicate) {
            showToast("Essa fonte já está cadastrada.", "error");
            return;
        }

        const platform = $("#source-platform")?.value || "auto";
        const category = $("#source-category")?.value || "auto";
        const sourceName = $("#source-name")?.value.trim();

        const source = {
            id: `custom-${crypto.randomUUID()}`,
            name: sourceName || `${parsed.owner}/${parsed.repo}`,
            owner: parsed.owner,
            repo: parsed.repo,
            branch: $("#source-branch")?.value.trim() || parsed.branch || "",
            path: parsed.path,
            url,
            platform,
            category,
            enabled: true,
            autoUpdate: $("#source-auto-update")?.checked ?? true,
            recursive: $("#source-recursive")?.checked ?? true,
            custom: true,
            origin: "github",
            lastUpdated: 0,
            gameCount: 0,
            status: "pending"
        };

        sources.push(source);
        saveSources();

        $("#add-source-form").reset();

        if ($("#source-auto-update")) $("#source-auto-update").checked = true;
        if ($("#source-recursive")) $("#source-recursive").checked = true;

        renderSourceManager();
        showToast("Fonte adicionada. Iniciando importação...");

        refreshSource(source.id);

    } catch (error) {
        showToast(error.message || "URL do GitHub inválida.", "error");
    }
}

function toggleSource(sourceId) {
    const source = sources.find(item => item.id === sourceId);
    if (!source) return;
    if (source.required) {
        showToast("Esta fonte é obrigatória e não pode ser desativada.", "error");
        return;
    }

    source.enabled = !source.enabled;

    saveSources();
    renderSourceManager();

    if (source.enabled) {
        refreshSource(sourceId);
    } else {
        showToast("Fonte desativada.");
    }
}

function deleteSource(sourceId) {
    const source = sources.find(item => item.id === sourceId);
    if (!source || !source.custom) {
        showToast("As fontes originais não podem ser removidas. Você pode desativá-las.", "error");
        return;
    }

    sources = sources.filter(item => item.id !== sourceId);
    removeSourceGames(sourceId);
    saveSources();
    renderSourceManager();
    renderAll();

    showToast("Fonte removida da biblioteca.");
}

function renderLibrarySourceOptions() {
    const select = $("#library-source-select");
    if (!select) return;

    const previous = currentLibrarySourceId;
    const options = ['<option value="todos">Pesquisar em todas as fontes</option>'];
    sources.forEach(source => {
        options.push(`<option value="${escapeHTML(source.id)}">${escapeHTML(source.name)}</option>`);
    });
    select.innerHTML = options.join("");

    if (previous !== "todos" && sources.some(source => source.id === previous)) {
        select.value = previous;
    } else {
        currentLibrarySourceId = "todos";
        select.value = "todos";
    }
}

function renderSourceManager() {
    renderLibrarySourceOptions();
    const list = $("#source-list");

    if ($("#total-sources")) {
        $("#total-sources").textContent = sources.length;
    }

    if ($("#total-imported-games")) {
        $("#total-imported-games").textContent = games.filter(game =>
            game.origin === "github" || game.origin === "native"
        ).length;
    }

    if ($("#active-sources")) {
        $("#active-sources").textContent = sources.filter(source => source.enabled).length;
    }

    if (!list) return;

    if (!sources.length) {
        list.innerHTML = `<div class="empty-state">Nenhuma fonte cadastrada.</div>`;
        return;
    }

    list.innerHTML = sources.map(source => {
        const statusClass = source.status === "error"
            ? "error"
            : source.enabled ? "" : "disabled";

        const statusText = source.status === "error"
            ? "Erro"
            : source.enabled ? "Ativa" : "Desativada";

        const gameCount = games.filter(game => game.sourceId === source.id).length;

        return `
            <article class="source-card" data-source-id="${escapeHTML(source.id)}">
                <div class="source-card-icon">◈</div>

                <div class="source-card-info">
                    <h3>${escapeHTML(source.name)}</h3>
                    <p>${escapeHTML(source.url || `https://github.com/${source.owner}/${source.repo}`)}</p>

                    <div class="source-card-meta">
                        <span>${escapeHTML(getPlatformLabel(source.platform === "auto" ? "flash" : source.platform))}</span>
                        <span>${gameCount} jogos</span>
                        <span>${source.required ? "Obrigatória" : source.custom ? "Personalizada" : "Original"}</span>
                        ${source.path ? `<span>/${escapeHTML(source.path)}</span>` : ""}
                    </div>

                    ${source.lastError ? `<p class="source-error">${escapeHTML(source.lastError)}</p>` : ""}
                    <span class="source-status ${statusClass}">${statusText}</span>
                </div>

                <div class="source-card-actions">
                    <button class="source-action-button" data-source-refresh="${escapeHTML(source.id)}">↻ Atualizar</button>
                    ${source.required ? "" : `<button class="source-action-button" data-source-toggle="${escapeHTML(source.id)}">${source.enabled ? "Desativar" : "Ativar"}</button>`}
                    ${source.custom ? `<button class="source-action-button danger" data-source-delete="${escapeHTML(source.id)}">Remover</button>` : ""}
                </div>
            </article>
        `;
    }).join("");
}

/* GAME CARDS */

function createGameCard(game, progressEntry = null) {
    const isFavorite = favorites.includes(game.id);
    const platform = getPlatformLabel(game.type);
    const origin = getGameOrigin(game);

    const originNames = {
        native: "Fonte original",
        github: "GitHub",
        url: "URL",
        local: "Arquivo local"
    };

    return `
        <article class="game-card" data-game-id="${escapeHTML(game.id)}">
            ${window.JoglumeAccount?.canManageCatalog?.() ? '<button class="jgl-library-edit" type="button" data-edit-game="'+escapeHTML(game.id)+'" title="Editar nome e capa">✎ Editar</button>' : ''}
            <div class="game-cover" data-cover-game="${escapeHTML(game.id)}">
                <div class="game-cover-placeholder" aria-label="Capa sendo carregada"><span class="cover-loading-mark"></span></div>

                <span class="game-platform">${escapeHTML(platform)}</span>

                <button
                    class="favorite-button ${isFavorite ? "is-favorite" : ""}"
                    data-favorite="${escapeHTML(game.id)}"
                    title="Adicionar aos favoritos"
                >
                    ${isFavorite ? "♥" : "♡"}
                </button>
            </div>

            <div class="game-info">
                <h3 title="${escapeHTML(game.name)}">${escapeHTML(game.name)}</h3>
                <p>${escapeHTML(game.source || "Minha biblioteca")}</p>

                <div class="game-card-footer">
                    <span class="game-category">${escapeHTML(CATEGORY_NAMES[game.category] || "Outros")}</span>
                    <button class="play-button" data-play="${escapeHTML(game.id)}">▶ JOGAR</button>
                </div>

                ${progressEntry ? '<div class="progress-card-details"><small>' + escapeHTML(getPlatformLabel(progressEntry.platform)) + ' · ' + escapeHTML(progressEntry.source) + '</small><small>' + (Number(progressEntry.lastPlayedAt) > 0 ? escapeHTML(new Date(progressEntry.lastPlayedAt).toLocaleString("pt-BR")) : 'Data indisponível') + ' · ' + (progressEntry.playCount || 1) + ' partida(s)</small><small>' + (progressEntry.saveAvailable ? 'Save de memória sincronizado' : 'Salvamento pelo próprio jogo') + '</small></div>' : '<span class="game-source">' + escapeHTML(originNames[origin] || "Biblioteca") + '</span>'}
            </div>
        </article>
    `;
}

function renderProgressCards(container, entries) {
    if (!container) return;
    const used = new Set();
    const cards = [];
    const unmatched = [];
    entries.slice(0, 8).forEach(entry => {
        let game = games.find(item => String(item.id) === String(entry.libraryGameId));
        if (!game) game = games.find(item => !used.has(String(item.id)) && item.name.toLowerCase() === String(entry.name || '').toLowerCase() && (item.type === entry.platform || (entry.platform === 'gba-multiplayer' && item.type === 'gba')));
        if (game && !used.has(String(game.id))) { used.add(String(game.id)); cards.push({ game, entry }); } else unmatched.push(entry);
    });
    if (!cards.length && !unmatched.length) { container.innerHTML = '<div class="empty-state">Seus jogos aparecerão aqui depois que você iniciar uma partida.</div>'; return; }
    container.innerHTML = cards.map(item => createGameCard(item.game, item.entry)).join('') + unmatched.map(entry => {
        const playedAt = Number(entry.lastPlayedAt) > 0 ? new Date(entry.lastPlayedAt).toLocaleString('pt-BR') : 'Data indisponível';
        return '<article class="progress-game-row"><div class="progress-game-icon">🎮</div><div class="progress-game-info"><strong>' + escapeHTML(entry.name) + '</strong><small>' + escapeHTML(String(entry.platform).toUpperCase()) + ' · ' + escapeHTML(entry.source) + '</small><small>' + escapeHTML(playedAt) + '</small><small>Este jogo não está disponível na biblioteca atual</small></div></article>';
    }).join('');
    hydrateGameCovers(container, cards.map(item => item.game));
}

window.JoglumeRenderProgressCards = renderProgressCards;
function renderGames(container, list, emptyMessage) {
    if (!container) return;

    if (!list.length) {
        container.innerHTML = `
            <div class="empty-state">${escapeHTML(emptyMessage)}</div>
        `;
        return;
    }

    container.innerHTML = list.map(createGameCard).join("");
    hydrateGameCovers(container, list);
}

function getFilteredGames() {
    let list = games.filter(game => !game.adminHidden);

    if (currentCategory !== "todos") {
        list = list.filter(game => game.category === currentCategory);
    }

    if (currentFilter !== "todos") {
        list = list.filter(game => game.type === currentFilter);
    }

    if (currentSourceFilter !== "todos") {
        list = list.filter(game => getGameOrigin(game) === currentSourceFilter);
    }

    if (currentLibrarySourceId !== "todos") {
        list = list.filter(game => game.sourceId === currentLibrarySourceId);
    }

    const search = normalizeCoverName($("#search-input")?.value || "");

    if (search) {
        list = list.filter(game => normalizeCoverName(game.name).includes(search));
        list.sort((a, b) => {
            const aName = normalizeCoverName(a.name);
            const bName = normalizeCoverName(b.name);
            const aStarts = aName.startsWith(search) ? 0 : 1;
            const bStarts = bName.startsWith(search) ? 0 : 1;
            return aStarts - bStarts || a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" });
        });
    }

    const sort = $("#sort-games")?.value;

    if (!search && sort === "name") {
        list.sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));
    }

    if (!search && sort === "recent") {
        list.sort((a, b) => {
            const aIndex = recentGames.indexOf(a.id);
            const bIndex = recentGames.indexOf(b.id);
            return (aIndex === -1 ? Infinity : aIndex) - (bIndex === -1 ? Infinity : bIndex);
        });
    }

    if (!search && sort === "platform") {
        list.sort((a, b) => a.type.localeCompare(b.type));
    }

    return list;
}

function renderAll() {
    const search = normalizeCoverName($("#search-input")?.value || "");
    const sortBySearch = list => {
        const result = search ? list.filter(game => normalizeCoverName(game.name).includes(search)) : [...list];
        if (search) {
            result.sort((a, b) => {
                const aName = normalizeCoverName(a.name);
                const bName = normalizeCoverName(b.name);
                return Number(!aName.startsWith(search)) - Number(!bName.startsWith(search))
                    || a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" });
            });
        }
        return result;
    };
    const homeResults = sortBySearch(games);
    const featured = homeResults.slice(0, 8);
    const filtered = getFilteredGames();

    renderGames($("#featured-games"), featured, "Nenhum jogo disponível.");
    renderGames($("#all-games"), filtered, "Nenhum jogo encontrado.");

    renderGames(
        $("#favorite-games"),
        sortBySearch(games.filter(game => favorites.includes(game.id))),
        "Você ainda não possui favoritos."
    );

    renderGames(
        $("#recent-games"),
        sortBySearch(recentGames.map(id => games.find(game => game.id === id)).filter(Boolean)).slice(0, 4),
        "Seus jogos recentes aparecerão aqui."
    );

    renderGames(
        $("#recent-library"),
        sortBySearch(recentGames.map(id => games.find(game => game.id === id)).filter(Boolean)),
        "Você ainda não jogou nenhum jogo."
    );

    renderGames(
        $("#flash-games"),
        sortBySearch(games.filter(game => game.type === "flash")),
        "Nenhum jogo Flash encontrado."
    );

    renderGames(
        $("#gba-games"),
        sortBySearch(games.filter(game => game.type === selectedConsole)),
        `Nenhum jogo ${getPlatformLabel(selectedConsole)} encontrado.`
    );

    if ($("#console-library-title")) {
        $("#console-library-title").textContent = `${getPlatformLabel(selectedConsole)}`;
    }

    if ($("#library-game-count")) {
        $("#library-game-count").textContent = `${games.length} jogos`;
    }

    if ($("#library-source-count")) {
        $("#library-source-count").textContent = `${sources.length} fontes`;
    }

    $("#library-empty")?.classList.toggle("hidden", filtered.length > 0);

    if ($("#library-empty")) {
        $("#library-empty").textContent = "Nenhum jogo encontrado.";
    }

    $$(".directory-card").forEach(card => {
        const source = sources.find(item => item.id === card.dataset.directory);
        const status = card.querySelector(".directory-status");

        if (source && status && source.gameCount) {
            status.textContent = `${source.gameCount} jogos`;
        }
    });

    saveGames();
}

/* NAVIGATION */

function navigateTo(page, preserveCategory = false) {
    const target = document.getElementById(`page-${page}`);
    if (!target) return;

    if (page === "library" && !preserveCategory) {
        currentCategory = "todos";
        currentFilter = "todos";
        $$(".filter-button").forEach(button => {
            button.classList.toggle("active", button.dataset.filter === "todos");
        });
        $$("[data-category]").forEach(button => button.classList.remove("active"));
    }

    $$(".page").forEach(item => item.classList.remove("active"));
    target.classList.add("active");

    $$(".nav-item").forEach(item => {
        item.classList.toggle("active", item.dataset.page === page);
    });

    const names = {
        home: "Início",
        library: "Biblioteca",
        favorites: "Favoritos",
        recent: "Recentes",
        flash: "Jogos Flash",
        "add-game": "Adicionar jogo",
        sources: "Gerenciador de fontes",
        backup: "Backup da biblioteca"
    };

    if ($("#current-page-name")) {
        $("#current-page-name").textContent = names[page] || page;
    }

    $("#sidebar")?.classList.remove("open");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

    if (page === "library") {
        renderGames($("#all-games"), getFilteredGames(), "Nenhum jogo encontrado.");
    }

    if (page === "sources") {
        renderSourceManager();
    }
}

function selectCategory(category) {
    currentCategory = category;
    currentFilter = "todos";

    $$(".filter-button").forEach(button => {
        button.classList.toggle("active", button.dataset.filter === "todos");
    });

    navigateTo("library", true);
    renderAll();
}

/* FAVORITES */

function toggleFavorite(id) {
    if (favorites.includes(id)) {
        favorites = favorites.filter(item => item !== id);
        showToast("Jogo removido dos favoritos.");
    } else {
        favorites.push(id);
        showToast("Jogo adicionado aos favoritos.");
    }

    saveFavorites();
    renderAll();
}

/* RECENT GAMES */

function addRecent(id) {
    recentGames = recentGames.filter(item => item !== id);
    recentGames.unshift(id);
    recentGames = recentGames.slice(0, 50);

    saveRecent();
    renderAll();
}

/* PLAYER */

function openPlayer(game) {
    if (!game) return;

    currentGame = game;
    addRecent(game.id);
    if (game.type !== "psx" && game.type !== "psp") window.JoglumeProgress?.start(game, game.type);

    $("#player-game-title").textContent = game.name;
    $("#player-game-platform").textContent = getPlatformLabel(game.type);
    $("#player-status").textContent = "CARREGANDO JOGO";
    $("#player-modal").classList.remove("hidden");

    const content = $("#player-content");
    content.innerHTML = "";

    if (currentObjectURL) {
        URL.revokeObjectURL(currentObjectURL);
        currentObjectURL = null;
    }

    if (game.type === "flash") {
        loadFlashGame(game, content);
    } else if (game.type === "html5") {
        loadHTMLGame(game, content);
    } else if (EMULATOR_CORES[game.type]) {
        loadEmulatorGame(game, content);
    } else {
        window.JoglumeProgress?.finish("failed");
        showToast("Formato de jogo não suportado.", "error");
    }
}

async function loadHTMLGame(game, content) {
    const iframe = document.createElement("iframe");

    iframe.style.width = "100%";
    iframe.style.height = "100%";
    iframe.style.minHeight = "500px";
    iframe.style.border = "0";
    iframe.style.background = "#08090d";
    iframe.allow = "autoplay; fullscreen; gamepad; clipboard-read; clipboard-write";
    iframe.setAttribute(
        "sandbox",
        "allow-scripts allow-forms allow-pointer-lock allow-downloads allow-modals"
    );
    iframe.title = game.name;

    iframe.onload = () => {
        $("#player-status").textContent = "JOGO HTML5 CARREGADO";
        window.JoglumeProgress?.markReady();
    };

    content.appendChild(iframe);

    const source = game.sourceId
        ? sources.find(item => item.id === game.sourceId)
        : null;
    const gameURL = source && game.path
        ? buildHTMLGameURL(source.owner, source.repo, game.branch || source.branch, game.path)
        : game.url;

    if (!game.sourceId || !game.path || !source) {
        iframe.src = game.url;
        return;
    }

    try {
        $("#player-status").textContent = "BAIXANDO ARQUIVO HTML";
        const response = await fetch(gameURL, { cache: "no-store" });
        const result = await response.json();

        if (!response.ok || typeof result.html !== "string" || !result.html.trim()) {
            throw new Error(result.error || "O arquivo HTML está vazio ou indisponível.");
        }

        iframe.srcdoc = result.html;
    } catch (error) {
        iframe.remove();
        window.JoglumeProgress?.finish("failed");
        $("#player-status").textContent = "ERRO AO CARREGAR";
        showToast(error.message || "Não foi possível carregar este jogo HTML5.", "error");
    }
}

function loadFlashGame(game, content) {
    try {
        const ruffle = window.RufflePlayer;

        if (!ruffle) {
            throw new Error("Ruffle não foi carregado.");
        }

        const player = ruffle.newest().createPlayer();

        player.style.width = "100%";
        player.style.height = "100%";
        player.style.minHeight = "450px";

        content.appendChild(player);

        player.load(game.url).then(() => {
            $("#player-status").textContent = "JOGO CARREGADO";
            window.JoglumeProgress?.markReady();
        }).catch(error => {
            window.JoglumeProgress?.finish("failed");
            console.error(error);
            $("#player-status").textContent = "ERRO AO CARREGAR";

            showToast(
                "Não foi possível executar este SWF. O arquivo pode estar indisponível ou ser incompatível.",
                "error"
            );
        });

    } catch (error) {
        window.JoglumeProgress?.finish("failed");
        console.error(error);

        content.innerHTML = `
            <div class="player-placeholder">
                <span>⚠️</span>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;

        $("#player-status").textContent = "ERRO";
    }
}

function loadEmulatorGame(game, content) {
    if (game.type === "psx" || game.type === "psp") {
        localStorage.setItem(`fm_pending_${game.type}`, JSON.stringify(game));
        window.location.href = `paginas/${game.type}.html`;
        return;
    }

    const core = EMULATOR_CORES[game.type];
    const saveId = window.JoglumeSaveCloud ? window.JoglumeSaveCloud.gameId(game, game.type) : "jgl_" + String(game.id || game.name || "game").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 50);
    const saveNumericId = parseInt(saveId.replace(/^jgl_/, "").slice(0, 8), 16) || 1;

    if (!core) {
        window.JoglumeProgress?.finish("failed");
        showToast("Este console não possui um núcleo configurado.", "error");
        return;
    }

    const iframe = document.createElement("iframe");

    iframe.style.width = "100%";
    iframe.style.height = "100%";
    iframe.style.minHeight = "500px";
    iframe.style.border = "0";
    iframe.allow = "autoplay; fullscreen; gamepad";
    iframe.title = `Emulador ${getPlatformLabel(game.type)}`;

    content.appendChild(iframe);

    const emulatorHTML = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width,initial-scale=1">
            <style>
                * { box-sizing: border-box; }
                html, body {
                    margin: 0;
                    width: 100%;
                    height: 100%;
                    background: #08090d;
                    overflow: hidden;
                }
                #game {
                    width: 100%;
                    height: 100%;
                    min-height: 500px;
                }
            </style>
        </head>
        <body>
            <div id="game"></div>
            <script>
                window.EJS_player = "#game";
                window.EJS_core = ${JSON.stringify(core)};
                window.EJS_gameUrl = ${JSON.stringify(game.url)};
                window.EJS_pathtodata = ${JSON.stringify(CONFIG.emulatorData)};
                window.EJS_gameName = ${JSON.stringify(game.name)};
                window.EJS_gameID = ${saveNumericId};
                window.EJS_fixedSaveInterval = 10000;
                window.EJS_color = "#ff7043";
                window.EJS_startOnLoaded = true;
                window.EJS_onSaveUpdate = async function(event) {
                    if (!event || !event.save) return;
                    try {
                        const response = await fetch("/api/save-cloud/saves/" + ${JSON.stringify(saveId)}, {
                            method: "PUT",
                            credentials: "same-origin",
                            headers: {
                                "Content-Type": "application/octet-stream",
                                "X-Game-Name": encodeURIComponent(${JSON.stringify(game.name)}),
                                "X-Game-Platform": ${JSON.stringify(game.type)},
                                "X-Save-Filename": ${JSON.stringify(saveId + ".srm")}
                            },
                            body: event.save
                        });
                        if (response.ok) window.parent.postMessage({ type: "joglume-save-updated" }, "*");
                    } catch (error) {}
                };
                window.EJS_onGameStart = async function() {
                    window.parent.postMessage({ type: "joglume-game-ready" }, "*");
                    const emulator = window.EJS_emulator;
                    const manager = emulator && emulator.gameManager;
                    if (!manager || !manager.FS) return;
                    emulator.pause();
                    try {
                        const response = await fetch("/api/save-cloud/saves/" + ${JSON.stringify(saveId)} + "/file", { credentials: "same-origin", cache: "no-store" });
                        if (response.ok) {
                            const bytes = new Uint8Array(await response.arrayBuffer());
                            const path = manager.getSaveFilePath && manager.getSaveFilePath();
                            if (path) {
                                manager.FS.writeFile(path, bytes);
                                await new Promise((resolve, reject) => manager.FS.syncfs(false, error => error ? reject(error) : resolve()));
                                if (manager.loadSaveFiles) manager.loadSaveFiles();
                            }
                        }
                    } catch (error) {}
                    emulator.play();
                };
            <\/script>
            <script src="${CONFIG.emulatorData}loader.js"><\/script>
        </body>
        </html>
    `;

    iframe.srcdoc = emulatorHTML;

    iframe.onload = () => {
        $("#player-status").textContent = "EMULADOR INICIADO";
    };

    iframe.onerror = () => {
        window.JoglumeProgress?.finish("failed");
        $("#player-status").textContent = "ERRO NO EMULADOR";
        showToast("Falha ao iniciar o EmulatorJS.", "error");
    };
}

function closePlayer() {
    const modal = $("#player-modal");
    const content = $("#player-content");
    const emulatorFrame = content.querySelector("iframe");
    modal.classList.add("hidden");
    window.JoglumeProgress?.finish("finished");

    if (emulatorFrame) {
        try {
            const manager = emulatorFrame.contentWindow.EJS_emulator?.gameManager;
            manager?.saveSaveFiles?.();
        } catch {}
        setTimeout(() => {
            if (modal.classList.contains("hidden") && content.contains(emulatorFrame)) {
                content.innerHTML = "";
            }
        }, 1800);
    } else {
        content.innerHTML = "";
    }

    if (currentObjectURL) {
        URL.revokeObjectURL(currentObjectURL);
        currentObjectURL = null;
    }

    currentGame = null;
    $("#player-status").textContent = "AGUARDANDO JOGO";
}

function fullscreenPlayer() {
    const content = $("#player-content");

    if (!document.fullscreenElement) {
        content.requestFullscreen?.().catch(() => {
            showToast("Não foi possível ativar a tela cheia.", "error");
        });
    } else {
        document.exitFullscreen?.();
    }
}

/* LOCAL FILES */

function detectFileType(file) {
    const detected = detectPlatformFromPath(file?.name || "", selectedConsole);
    if (detected) return detected;
    const extension = String(file?.name || "").split(".").pop().toLowerCase();
    if (extension === "zip" || extension === "7z") return selectedConsole;
    return null;
}

function setSelectedFile(file) {
    if (!file) return;

    const type = detectFileType(file);

    if (!type) {
        showToast("Formato de arquivo não suportado.", "error");
        return;
    }

    if (file.size > CONFIG.maxFileSize) {
        showToast("O arquivo ultrapassa o limite de 100 MB.", "error");
        return;
    }

    selectedFile = file;

    const area = $("#upload-area");

    if (area) {
        const title = area.querySelector("h3");
        const description = area.querySelector("p");

        if (title) title.textContent = file.name;

        if (description) {
            description.textContent =
                `${(file.size / 1024 / 1024).toFixed(2)} MB · ${getPlatformLabel(type)}`;
        }
    }

    const nameInput = $("#game-name");

    if (nameInput && !nameInput.value) {
        nameInput.value = normalizeName(file.name);
    }
}

async function handleLocalGame(event) {
    event.preventDefault();

    if (!selectedFile) {
        showToast("Selecione um arquivo primeiro.", "error");
        return;
    }

    const name = $("#game-name")?.value.trim();

    if (!name) {
        showToast("Digite o nome do jogo.", "error");
        return;
    }

    const type = detectFileType(selectedFile);
    const category = $("#game-category")?.value || "outros";
    const id = crypto.randomUUID();

    try {
        const game = {
            id,
            name,
            type,
            category,
            source: "Arquivo local",
            origin: "local"
        };

        await saveLocalGame(game, selectedFile);

        const url = URL.createObjectURL(selectedFile);

        addGame({
            ...game,
            url,
            local: true,
            fileId: id
        });

        showToast("Jogo adicionado com sucesso!");

        selectedFile = null;
        $("#add-file-form").reset();

        const title = $("#upload-area h3");
        const description = $("#upload-area p");

        if (title) title.textContent = "Selecione seu jogo";

        if (description) {
            description.textContent = "Arraste seu arquivo até aqui ou clique para procurar.";
        }

        renderAll();
        navigateTo("library");

    } catch (error) {
        console.error(error);
        showToast("Não foi possível salvar o jogo.", "error");
    }
}

/* CUSTOM URL */

async function handleURLGame(event) {
    event.preventDefault();

    const name = $("#url-game-name")?.value.trim();
    const url = $("#game-url")?.value.trim();
    const type = $("#url-game-type")?.value;
    const category = $("#url-game-category")?.value || "outros";

    if (!name || !url) {
        showToast("Preencha todos os campos.", "error");
        return;
    }

    try {
        const parsed = new URL(url);

        if (!["http:", "https:"].includes(parsed.protocol)) {
            throw new Error("Endereço inválido.");
        }

        const extension = parsed.pathname.split(".").pop().toLowerCase();

        if (type === "flash" && extension !== "swf") {
            showToast("O link precisa apontar para um arquivo SWF.", "error");
            return;
        }

        if (type === "html5" && !["html", "htm"].includes(extension)) {
            showToast("O link precisa apontar para um arquivo HTML.", "error");
            return;
        }

        if (type !== "flash" && type !== "html5" && !PLATFORM_INFO[type]?.extension.includes(extension) && extension !== "zip") {
            showToast("A extensão do arquivo não corresponde ao console selecionado.", "error");
            return;
        }

        if (addGame({
            name,
            url,
            type,
            category,
            source: "URL personalizada",
            origin: "url"
        })) {
            showToast("Jogo adicionado à biblioteca!");
        } else {
            showToast("Este jogo já está na biblioteca.", "error");
        }

        $("#add-url-form").reset();
        renderAll();
        navigateTo("library");

    } catch (error) {
        showToast(error.message || "URL inválida.", "error");
    }
}

/* CONSOLE UPLOAD */

async function handleRomUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const type = detectFileType(file);

    if (!type || type === "flash" || type === "html5") {
        showToast("Selecione uma ROM de console compatível.", "error");
        event.target.value = "";
        return;
    }

    if (file.size > CONFIG.maxFileSize) {
        showToast("O arquivo ultrapassa o limite de 100 MB.", "error");
        event.target.value = "";
        return;
    }

    try {
        const id = crypto.randomUUID();
        const name = normalizeName(file.name);
        const category = guessCategory(name, type);

        await saveLocalGame({
            id,
            name,
            type,
            category
        }, file);

        const url = URL.createObjectURL(file);

        const game = {
            id,
            name,
            url,
            type,
            category,
            source: "Arquivo local",
            origin: "local",
            local: true,
            fileId: id
        };

        addGame(game);

        selectedConsole = type;
        renderAll();

        showToast(`${getPlatformLabel(type)} carregado!`);
        openPlayer(game);

    } catch (error) {
        console.error(error);
        showToast("Não foi possível salvar a ROM.", "error");
    }

    event.target.value = "";
}

/* ADD GAME TABS */

function switchAddTab(type) {
    $$(".add-tab").forEach(tab => {
        tab.classList.toggle("active", tab.dataset.addType === type);
    });

    $("#add-file-form")?.classList.toggle("hidden", type !== "file");
    $("#add-url-form")?.classList.toggle("hidden", type !== "url");
}

/* SEARCH */

function searchGames() {
    renderAll();

    if ($(".page.active")?.id === "page-library") {
        renderGames($("#all-games"), getFilteredGames(), "Nenhum jogo encontrado.");
    }
}

/* RANDOM GAME */

function randomGame() {
    if (!games.length) {
        showToast("Nenhum jogo disponível.", "error");
        return;
    }

    openPlayer(games[Math.floor(Math.random() * games.length)]);
}

/* BACKUP */

function exportLibrary() {
    const backup = {
        format: "JoglumeBackup",
        version: 3,
        exportedAt: new Date().toISOString(),
        sources,
        games: games.filter(game => !game.local),
        favorites,
        recentGames,
        settings: {
            currentCategory,
            currentFilter,
            currentSourceFilter
        }
    };

    const blob = new Blob(
        [JSON.stringify(backup, null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `joglume-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();

    URL.revokeObjectURL(url);

    showToast("Backup JSON exportado.");
}

async function importLibrary(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
        const content = await file.text();
        const backup = JSON.parse(content);

        if (!backup || !["JoglumeBackup", "FlashManiaBackup"].includes(backup.format)) {
            throw new Error("Este arquivo não é um backup válido do Joglume.");
        }

        if (Array.isArray(backup.sources)) {
            for (const importedSource of backup.sources) {
                const existingIndex = sources.findIndex(source =>
                    source.id === importedSource.id ||
                    (source.owner === importedSource.owner &&
                     source.repo === importedSource.repo &&
                     (source.path || "") === (importedSource.path || ""))
                );

                if (existingIndex >= 0) {
                    sources[existingIndex] = {
                        ...sources[existingIndex],
                        ...importedSource
                    };
                } else {
                    sources.push(importedSource);
                }
            }

            saveSources();
        }

        if (Array.isArray(backup.games)) {
            backup.games.forEach(game => addGame(game));
            saveGames();
        }

        if (Array.isArray(backup.favorites)) {
            favorites = [...new Set([...favorites, ...backup.favorites])];
            saveFavorites();
        }

        if (Array.isArray(backup.recentGames)) {
            recentGames = [...new Set([...recentGames, ...backup.recentGames])].slice(0, 50);
            saveRecent();
        }

        renderAll();
        renderSourceManager();

        showToast("Backup importado com sucesso!");

    } catch (error) {
        showToast(error.message || "Não foi possível importar o backup.", "error");
    }

    event.target.value = "";
}

async function clearImportedGames() {
    const imported = games.filter(game =>
        game.origin === "github" ||
        game.origin === "url" ||
        game.sourceId
    );

    const importedIds = imported.map(game => game.id);

    games = games.filter(game => !importedIds.includes(game.id));
    favorites = favorites.filter(id => !importedIds.includes(id));
    recentGames = recentGames.filter(id => !importedIds.includes(id));

    for (const source of sources) {
        source.gameCount = 0;
    }

    saveGames();
    saveFavorites();
    saveRecent();
    saveSources();

    renderAll();
    renderSourceManager();

    showToast("Jogos importados removidos. As fontes foram mantidas.");
}

function resetSources() {
    const customSources = sources.filter(source => source.custom);

    sources = getInitialSources();

    customSources.forEach(source => {
        if (!sources.some(item =>
            item.owner === source.owner &&
            item.repo === source.repo &&
            (item.path || "") === (source.path || "")
        )) {
            sources.push(source);
        }
    });

    saveSources();
    renderSourceManager();

    showToast("Fontes originais restauradas.");
}

/* HTML5 OPTIONS */

function addHTML5Options() {
    const sourcePlatform = $("#source-platform");
    const urlGameType = $("#url-game-type");

    if (sourcePlatform && !sourcePlatform.querySelector('option[value="html5"]')) {
        const option = document.createElement("option");
        option.value = "html5";
        option.textContent = "HTML5";
        sourcePlatform.appendChild(option);
    }

    if (urlGameType && !urlGameType.querySelector('option[value="html5"]')) {
        const option = document.createElement("option");
        option.value = "html5";
        option.textContent = "HTML5";
        urlGameType.appendChild(option);
    }

    const gameFile = $("#game-file");

    if (gameFile && !gameFile.accept.includes(".html")) {
        gameFile.accept += ",.html,.htm";
    }

    const uploadDescription = $("#upload-area span");

    if (uploadDescription) {
        uploadDescription.textContent = "SWF, HTML, GBA, GB ou ZIP";
    }

    const filterButtons = $(".filter-buttons");

    if (filterButtons) {
        const filterOrder = [
            ["flash", "Flash"],
            ["html5", "HTML5"],
            ...Object.entries(PLATFORM_INFO).map(([type, info]) => [type, info.label])
        ];
        let anchor = filterButtons.querySelector('[data-filter="todos"]');

        filterOrder.forEach(([type, label]) => {
            let button = filterButtons.querySelector(`[data-filter="${type}"]`);

            if (!button) {
                button = document.createElement("button");
                button.className = "filter-button";
                button.dataset.filter = type;
                button.textContent = label;
            }

            if (anchor) {
                anchor.after(button);
                anchor = button;
            } else {
                filterButtons.appendChild(button);
            }
        });
    }
}

/* EVENTS */

function initializeEvents() {
    window.addEventListener("message", event => {
        if (event.origin !== location.origin) return;
        if (event.data?.type === "joglume-game-ready") window.JoglumeProgress?.markReady();
        if (event.data?.type === "joglume-save-updated") window.JoglumeProgress?.markSaveAvailable();
    });
    $("#clear-progress-history")?.addEventListener("click", () => window.JoglumeProgress?.clearHistory());
    document.addEventListener("click", event => {
        const pageButton = event.target.closest("[data-page]");

        if (pageButton) {
            navigateTo(pageButton.dataset.page);
        }

        const categoryButton = event.target.closest("[data-category]");

        if (categoryButton) {
            selectCategory(categoryButton.dataset.category);
        }

        const editGameButton=event.target.closest("[data-edit-game]");if(editGameButton)window.JoglumeAccount?.editGame?.(editGameButton.dataset.editGame);
        const favoriteButton = event.target.closest("[data-favorite]");

        if (favoriteButton) {
            toggleFavorite(favoriteButton.dataset.favorite);
        }

        const playButton = event.target.closest("[data-play]");

        if (playButton) {
            const game = games.find(item => item.id === playButton.dataset.play);
            openPlayer(game);
        }

        const filterButton = event.target.closest("[data-filter]");

        if (filterButton) {
            currentFilter = filterButton.dataset.filter;

            $$(".filter-button").forEach(button => {
                button.classList.toggle("active", button === filterButton);
            });

            renderGames($("#all-games"), getFilteredGames(), "Nenhum jogo encontrado.");
        }

        const addTab = event.target.closest("[data-add-type]");

        if (addTab) {
            switchAddTab(addTab.dataset.addType);
        }

        const consoleButton = event.target.closest("[data-console]");

        if (consoleButton) {
            selectedConsole = consoleButton.dataset.console;

            $$(".console-card").forEach(button => {
                button.classList.toggle("active", button === consoleButton);
            });

            renderAll();

            const supported = Boolean(EMULATOR_CORES[selectedConsole]);

            if (!supported) {
                showToast("Este console ainda não possui um núcleo configurado.", "error");
            }
        }

        const refreshButton = event.target.closest("[data-source-refresh]");

        if (refreshButton) {
            refreshSource(refreshButton.dataset.sourceRefresh);
        }

        const toggleButton = event.target.closest("[data-source-toggle]");

        if (toggleButton) {
            toggleSource(toggleButton.dataset.sourceToggle);
        }

        const deleteButton = event.target.closest("[data-source-delete]");

        if (deleteButton) {
            deleteSource(deleteButton.dataset.sourceDelete);
        }
    });

    $("#menu-toggle")?.addEventListener("click", () => {
        $("#sidebar")?.classList.toggle("open");
    });

    $("#close-player")?.addEventListener("click", closePlayer);
    $("#fullscreen-button")?.addEventListener("click", fullscreenPlayer);

    $("#player-modal")?.addEventListener("click", event => {
        if (event.target.id === "player-modal") {
            closePlayer();
        }
    });

    $("#search-input")?.addEventListener("input", searchGames);

    $("#random-game")?.addEventListener("click", randomGame);

    $("#explore-games")?.addEventListener("click", () => {
        navigateTo("library");
    });

    $("#sort-games")?.addEventListener("change", () => {
        renderGames($("#all-games"), getFilteredGames(), "Nenhum jogo encontrado.");
    });

    $("#source-filter")?.addEventListener("change", event => {
        currentSourceFilter = event.target.value;
        renderGames($("#all-games"), getFilteredGames(), "Nenhum jogo encontrado.");
    });

    $("#library-source-select")?.addEventListener("change", event => {
        currentLibrarySourceId = event.target.value;
        renderGames($("#all-games"), getFilteredGames(), "Nenhum jogo encontrado.");
        const filtered = getFilteredGames();
        if ($("#library-game-count")) $("#library-game-count").textContent = `${filtered.length} jogos`;
    });

    $("#game-file")?.addEventListener("change", event => {
        setSelectedFile(event.target.files[0]);
    });

    $("#add-file-form")?.addEventListener("submit", handleLocalGame);
    $("#add-url-form")?.addEventListener("submit", handleURLGame);
    $("#rom-input")?.addEventListener("change", handleRomUpload);

    $("#add-source-form")?.addEventListener("submit", addGitHubSource);

    $("#refresh-all-sources")?.addEventListener("click", () => {
        loadAllDirectories();
    });

    $("#export-library")?.addEventListener("click", exportLibrary);

    $("#import-library-file")?.addEventListener("change", importLibrary);

    $("#clear-imported-games")?.addEventListener("click", clearImportedGames);

    $("#reset-sources")?.addEventListener("click", resetSources);

    $("#upload-area")?.addEventListener("dragover", event => {
        event.preventDefault();
        $("#upload-area")?.classList.add("dragover");
    });

    $("#upload-area")?.addEventListener("dragleave", () => {
        $("#upload-area")?.classList.remove("dragover");
    });

    $("#upload-area")?.addEventListener("drop", event => {
        event.preventDefault();
        $("#upload-area")?.classList.remove("dragover");
        setSelectedFile(event.dataTransfer.files[0]);
    });

    document.addEventListener("keydown", event => {
        if (event.ctrlKey && event.key.toLowerCase() === "k") {
            event.preventDefault();
            $("#search-input")?.focus();
        }

        if (event.key === "Escape" && $("#player-modal") && !$("#player-modal").classList.contains("hidden")) {
            closePlayer();
        }
    });
}

/* AUTO UPDATE */

async function autoUpdateSources() {
    const lastUpdate = Number(localStorage.getItem(STORAGE_KEYS.lastUpdate) || 0);

    if (Date.now() - lastUpdate < CONFIG.autoUpdateInterval) return;

    const pending = sources.filter(source =>
        source.enabled &&
        source.autoUpdate &&
        (!source.lastUpdated || Date.now() - source.lastUpdated >= CONFIG.autoUpdateInterval)
    );

    if (!pending.length) return;

    for (const source of pending) {
        await loadDirectory(source);
    }

    localStorage.setItem(STORAGE_KEYS.lastUpdate, String(Date.now()));
    renderAll();
    renderSourceManager();
}

/* INITIALIZATION */

async function rebuildLibraryFromSources() {
    const rebuildKey = "fm_library_rebuilt_from_sources_v1";
    if (localStorage.getItem(rebuildKey) === "true") return false;

    games = [];
    favorites = [];
    recentGames = [];

    saveGames();
    saveFavorites();
    saveRecent();

    if (db) {
        await databaseAction("games", "readwrite", store => store.clear());
    }

    localStorage.removeItem(STORAGE_KEYS.lastUpdate);
    renderAll();

    const enabledSources = sources.filter(source => source.enabled);
    let failed = 0;

    for (let index = 0; index < enabledSources.length; index++) {
        const source = enabledSources[index];
        updateSourceProgress(
            `Reconstruindo biblioteca: ${source.name}`,
            `${index + 1}/${enabledSources.length}`,
            enabledSources.length ? (index / enabledSources.length) * 100 : 100
        );

        await loadDirectory(source, { force: true });
        if (source.status === "error") failed++;
    }

    saveGames();
    saveFavorites();
    saveRecent();
    renderAll();
    renderSourceManager();

    if (failed === 0) {
        localStorage.setItem(rebuildKey, "true");
        showToast("Biblioteca reconstruída com os jogos das fontes ativas.");
    } else {
        showToast(`Biblioteca reconstruída parcialmente. ${failed} fonte(s) falharam; atualize-as para completar.`, "error");
    }

    setTimeout(hideSourceProgress, 1800);
    return true;
}

async function applyGlobalCatalogOverrides() {
    try {
        const response = await fetch("/api/catalog-overrides", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        const overrides = new Map((data.overrides || []).map(item => [String(item.game_id), item]));
        games.forEach(game => {
            const override = overrides.get(String(game.id));
            if (!override) return;
            if (override.display_name) game.name = override.display_name;
            if (override.cover_url) game.coverUrl = override.cover_url;
            if (override.category) game.category = override.category;
            game.adminHidden = Boolean(override.hidden);
        });
    } catch (error) {
        console.warn("Não foi possível aplicar as alterações globais do catálogo.", error);
    }
}

window.JoglumeCatalogAdmin={list:()=>games.map(game=>({id:game.id,name:game.name,type:game.type,category:game.category,coverUrl:game.coverUrl||""})),refresh:async()=>{await applyGlobalCatalogOverrides();renderAll();}};

async function loadGlobalSources() {
    try {
        const response = await fetch("/api/global-sources", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        sources = sources.filter(source => !source.global);
        (data.sources || []).forEach(item => {
            const source = {
                ...item, url: "https://github.com/" + item.owner + "/" + item.repo,
                enabled: true, autoUpdate: true, custom: false, global: true,
                recursive: Boolean(item.recursive), extensions: item.extensions || [],
                lastUpdated: 0, gameCount: 0, status: "pending"
            };
            const existing = sources.find(x => x.id === source.id);
            sources = sources.filter(x => x.id !== source.id);
            sources.push({ ...source, ...(existing || {}) });
        });
        saveSources();
        renderSourceManager();
    } catch (error) {
        console.warn("Não foi possível carregar as fontes globais.", error);
    }
}

async function initializeJoglume() {
    addHTML5Options();
    initializeEvents();

    loadSavedSources();
    await loadGlobalSources();
    loadSavedGames();

    renderAll();
    renderSourceManager();

    try {
        await openDatabase();
        const rebuilt = await rebuildLibraryFromSources();
        if (!rebuilt) await restoreLocalGames();

        const minecraftSourceKey = "fm_minecraft_source_reimport_v1";
        if (localStorage.getItem(minecraftSourceKey) !== "true") {
            const minecraftSource = sources.find(source => source.id === "offline-html-games");
            if (minecraftSource) {
                await loadDirectory(minecraftSource, { force: true, refresh: true });
                if (minecraftSource.status === "active") {
                    localStorage.setItem(minecraftSourceKey, "true");
                }
            }
        }

        const flashSourceRefreshKey = "joglume_flash_pack_name_cleanup_v1";
        if (localStorage.getItem(flashSourceRefreshKey) !== "true") {
            const flashSource = sources.find(source => source.id === "flash-pack-alefe");
            if (flashSource) {
                await loadDirectory(flashSource, { force: true, refresh: true });
                if (flashSource.status === "active") {
                    localStorage.setItem(flashSourceRefreshKey, "true");
                }
            }
        }
    } catch (error) {
        console.error("Banco de dados:", error);
        showToast("Não foi possível reconstruir a biblioteca.", "error");
    }

    await applyGlobalCatalogOverrides();
    renderAll();

    const resumeId = new URLSearchParams(location.hash.slice(1)).get("joglume-resume");
    if (resumeId) {
        const resumeGame = games.find(game => String(game.id) === resumeId);
        history.replaceState(null, "", location.pathname + location.search);
        if (resumeGame) openPlayer(resumeGame);
    }

    if (localStorage.getItem("fm_library_rebuilt_from_sources_v1") === "true") return;

    const lastUpdate = Number(localStorage.getItem(STORAGE_KEYS.lastUpdate) || 0);
    const shouldUpdate = !lastUpdate || Date.now() - lastUpdate >= CONFIG.autoUpdateInterval;

    if (shouldUpdate) {
        autoUpdateSources();
    } else {
        sources
            .filter(source => source.enabled && source.autoUpdate && !source.lastUpdated)
            .forEach(source => loadDirectory(source));
    }

    console.log("JOGLUME 3.0 iniciado.");
}

document.addEventListener("DOMContentLoaded", initializeJoglume);