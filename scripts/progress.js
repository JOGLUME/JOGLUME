(() => {
    "use strict";

    const STORAGE_KEY = "joglume_progress_v1";
    const TAB_KEY = "joglume_progress_tab_session_v1";
    const MAX_RECENT = 80;
    const MAX_HISTORY = 200;
    const $ = selector => document.querySelector(selector);
    let data = readData();
    function readTabSession() { try { return sessionStorage.getItem(TAB_KEY) || ""; } catch { return ""; } }
    let activeId = readTabSession();
    let lastTick = document.visibilityState === "hidden" ? 0 : Date.now();

    function readData() {
        try {
            const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
            return value && typeof value === "object"
                ? { recent: Array.isArray(value.recent) ? value.recent : [], sessions: Array.isArray(value.sessions) ? value.sessions : [] }
                : { recent: [], sessions: [] };
        } catch {
            return { recent: [], sessions: [] };
        }
    }

    function persist() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
        catch { }
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
        })[char]);
    }

    function stableId(platform, game) {
        const supplied = String(game?.id || "");
        const url = String(game?.persistUrl || game?.url || "");
        const identity = platform + "|" + (url && !url.startsWith("blob:") && !url.startsWith("local:") ? url : supplied || String(game?.name || "jogo"));
        let hash = 2166136261;
        for (let i = 0; i < identity.length; i++) {
            hash ^= identity.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        return platform + ":" + (hash >>> 0).toString(16);
    }

    function formatDuration(milliseconds) {
        const total = Math.max(0, Math.floor(milliseconds / 1000));
        const hours = Math.floor(total / 3600);
        const minutes = Math.floor((total % 3600) / 60);
        const seconds = total % 60;
        if (hours) return hours + "h " + minutes + "min";
        if (minutes) return minutes + "min " + seconds + "s";
        return seconds + "s";
    }

    function formatDate(timestamp) {
        if (!timestamp) return "Data indisponível";
        return new Date(timestamp).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
    }

    function addElapsed(session, now) {
        if (!session || !lastTick) return;
        const elapsed = Math.max(0, Math.min(now - lastTick, 60000));
        session.durationMs = (session.durationMs || 0) + elapsed;
        session.lastActiveAt = now;
    }

    function finish(reason = "finished") {
        const session = data.sessions.find(item => item.id === activeId);
        if (!session) {
            activeId = "";
            try { sessionStorage.removeItem(TAB_KEY); } catch { }
            lastTick = 0;
            return;
        }
        addElapsed(session, Date.now());
        session.endedAt = Date.now();
        session.status = reason === "failed" ? "failed" : reason === "interrupted" ? "interrupted" : "finished";
        persist();
        activeId = "";
        lastTick = 0;
        try { sessionStorage.removeItem(TAB_KEY); } catch { }
        render();
    }

    function migrateLegacyRecent() {
        const migrated = [];
        const known = new Set(data.recent.map(item => item.id));
        function add(game, platform) {
            if (!game || !platform) return;
            const id = stableId(platform, game);
            if (known.has(id)) return;
            known.add(id);
            const rawUrl = String(game.persistUrl || game.url || "");
            migrated.push({
                id,
                name: String(game.name || "Jogo sem nome"),
                platform,
                source: String(game.source || platform),
                url: rawUrl && !rawUrl.startsWith("blob:") && !rawUrl.startsWith("local:") ? rawUrl : "",
                lastPlayedAt: 0,
                playCount: 1,
                saveAvailable: false
            });
        }
        try {
            const games = JSON.parse(localStorage.getItem("fm_games_v3") || "[]");
            const recentIds = JSON.parse(localStorage.getItem("fm_recent") || "[]");
            const byId = new Map((Array.isArray(games) ? games : []).map(game => [String(game.id), game]));
            (Array.isArray(recentIds) ? recentIds : []).forEach(id => {
                const game = byId.get(String(id));
                if (game) add(game, game.type || "html5");
            });
        } catch { }
        const legacyKeys = [
            ["fm_gba_recent_v1", "gba"],
            ["fm_snes_recent_v1", "snes"],
            ["fm_megadrive_recent_v1", "segaMD"],
            ["fm_psx_recent_v1", "psx"],
            ["fm_psp_recent_v1", "psp"]
        ];
        legacyKeys.forEach(([key, platform]) => {
            try {
                const items = JSON.parse(localStorage.getItem(key) || "[]");
                (Array.isArray(items) ? items : []).forEach(item => add(item, platform));
            } catch { }
        });
        if (migrated.length) {
            data.recent = [...data.recent, ...migrated].slice(0, MAX_RECENT);
            persist();
        }
    }

    function recoverPreviousSession() {
        if (!activeId) return;
        const previous = data.sessions.find(item => item.id === activeId && !item.endedAt);
        if (previous) {
            previous.status = "interrupted";
            previous.endedAt = Date.now();
            persist();
        }
        activeId = "";
        try { sessionStorage.removeItem(TAB_KEY); } catch { }
    }

    function start(game, platform, options = {}) {
        if (!game || !platform) return null;
        if (activeId) finish("interrupted");
        const now = Date.now();
        const id = stableId(platform, game);
        const originalUrl = String(options.url || game.persistUrl || game.url || "");
        const resumableUrl = originalUrl && !originalUrl.startsWith("blob:") && !originalUrl.startsWith("local:") ? originalUrl : "";
        const entry = {
            id,
            libraryGameId: String(game.id || options.libraryGameId || ""),
            name: String(game.name || "Jogo sem nome"),
            platform: String(platform),
            source: String(game.source || options.source || platform),
            url: resumableUrl,
            lastPlayedAt: now,
            playCount: 1,
            saveAvailable: false,
            saveId: window.JoglumeSaveCloud?.gameId(game, platform) || ""
        };
        const previous = data.recent.find(item => item.id === id);
        if (previous) {
            entry.playCount = (previous.playCount || 0) + 1;
            entry.saveAvailable = Boolean(previous.saveAvailable);
        }
        data.recent = [entry, ...data.recent.filter(item => item.id !== id)].slice(0, MAX_RECENT);

        const session = {
            id: "session-" + now.toString(36) + "-" + Math.random().toString(36).slice(2, 8),
            gameId: id,
            name: entry.name,
            platform: entry.platform,
            source: entry.source,
            startedAt: now,
            endedAt: 0,
            durationMs: 0,
            status: "loading",
            saveAvailable: entry.saveAvailable
        };
        data.sessions.unshift(session);
        data.sessions = data.sessions.slice(0, MAX_HISTORY);
        activeId = session.id;
        lastTick = document.visibilityState === "hidden" ? 0 : now;
        try { sessionStorage.setItem(TAB_KEY, activeId); } catch { }
        persist();
        render();
        return id;
    }

    function markReady() {
        const session = data.sessions.find(item => item.id === activeId && !item.endedAt);
        if (!session) return;
        session.status = "playing";
        session.readyAt = Date.now();
        persist();
        render();
    }

    function markSaveAvailable() {
        const session = data.sessions.find(item => item.id === activeId && !item.endedAt);
        if (session) session.saveAvailable = true;
        const recent = session && data.recent.find(item => item.id === session.gameId);
        if (recent) recent.saveAvailable = true;
        persist();
        render();
    }

    function markSavesAvailable(saves) {
        const ids = new Set((Array.isArray(saves) ? saves : []).map(item => String(item.game_id || "")));
        data.recent.forEach(entry => {
            if (entry.saveId && ids.has(entry.saveId)) entry.saveAvailable = true;
        });
        persist();
        render();
    }

    function getRecent() {
        return [...data.recent].sort((a, b) => b.lastPlayedAt - a.lastPlayedAt);
    }

    function getHistory() {
        return [...data.sessions].sort((a, b) => b.startedAt - a.startedAt);
    }

    function resume(entry) {
        if (!entry || !entry.url) return;
        const route = {
            gba: "gba.html",
            "gba-multiplayer": "gba-multiplayer.html",
            snes: "snes.html",
            segaMD: "megadrive.html",
            psx: "psx.html",
            psp: "psp.html"
        }[entry.platform];
        if (route) {
            window.location.href = "paginas/" + route + "?resume=" + encodeURIComponent(entry.id);
            return;
        }
        if (entry.platform === "flash" || entry.platform === "html5") {
            window.location.href = "index.html#joglume-resume=" + encodeURIComponent(entry.id);
            return;
        }
        if (entry.platform === "ps2") {
            window.location.href = "paginas/ps2.html";
        }
    }

    function renderContinue(container) {
        if (!container) return;
        if (typeof window.JoglumeRenderProgressCards === "function") {
            window.JoglumeRenderProgressCards(container, getRecent());
            return;
        }
        const entries = getRecent().slice(0, 8);
        if (!entries.length) {
            container.innerHTML = '<div class="empty-state">Seus jogos aparecerão aqui depois que você iniciar uma partida.</div>';
            return;
        }
        container.innerHTML = entries.map(entry => {
            const canResume = Boolean(entry.url);
            const saveText = entry.saveAvailable ? "Save de memória sincronizado" : "O progresso depende do salvamento do próprio jogo";
            return '<article class="progress-game-row"><div class="progress-game-icon">🎮</div><div class="progress-game-info"><strong>' + escapeHTML(entry.name) + '</strong><small>' + escapeHTML(entry.platform.toUpperCase()) + ' · ' + escapeHTML(entry.source) + '</small><small>' + escapeHTML(formatDate(entry.lastPlayedAt)) + ' · ' + escapeHTML(saveText) + '</small></div><button type="button" data-progress-resume="' + escapeHTML(entry.id) + '"' + (canResume ? "" : " disabled") + '>' + (canResume ? "Abrir jogo" : "Arquivo local") + '</button></article>';
        }).join("");
    }

    function renderHistory(container) {
        if (!container) return;
        const sessions = getHistory().slice(0, 100);
        if (!sessions.length) {
            container.innerHTML = '<div class="empty-state">O histórico de partidas ainda está vazio.</div>';
            return;
        }
        container.innerHTML = sessions.map(session => {
            const status = session.status === "failed" ? "Falha ao iniciar" : session.status === "interrupted" ? "Sessão interrompida" : session.status === "loading" ? "Carregando" : session.status === "playing" ? "Em andamento" : "Finalizada";
            return '<article class="progress-history-row"><div><strong>' + escapeHTML(session.name) + '</strong><small>' + escapeHTML(session.platform.toUpperCase()) + ' · ' + escapeHTML(formatDate(session.startedAt)) + '</small></div><div class="progress-history-meta"><span>' + escapeHTML(formatDuration(session.durationMs || 0)) + '</span><small>' + status + '</small></div></article>';
        }).join("");
    }

    function render() {
        renderContinue($("#progress-home-continue"));
        renderContinue($("#progress-continue"));
        renderHistory($("#progress-history"));
    }

    function handleResumeClick(event) {
        const button = event.target.closest("[data-progress-resume]");
        if (!button) return;
        const entry = getRecent().find(item => item.id === button.dataset.progressResume);
        if (!entry) return;
        if (!entry.url) {
            button.textContent = "Selecione o arquivo novamente";
            return;
        }
        resume(entry);
    }

    function clearHistory() {
        data.sessions = [];
        persist();
        render();
    }

    migrateLegacyRecent();
    recoverPreviousSession();
    document.addEventListener("click", handleResumeClick);
    document.addEventListener("click", event => { if (event.target.closest("#clear-progress-history")) clearHistory(); });
    document.addEventListener("visibilitychange", () => {
        const session = data.sessions.find(item => item.id === activeId && !item.endedAt);
        if (!session) return;
        if (document.visibilityState === "hidden") {
            addElapsed(session, Date.now());
            lastTick = 0;
            persist();
        } else {
            lastTick = Date.now();
        }
    });
    window.addEventListener("pagehide", () => finish("finished"));
    window.setInterval(() => {
        const session = data.sessions.find(item => item.id === activeId && !item.endedAt);
        if (!session || document.visibilityState === "hidden") return;
        addElapsed(session, Date.now());
        lastTick = Date.now();
        persist();
    }, 15000);

    window.JoglumeProgress = { start, markReady, markSaveAvailable, markSavesAvailable, finish, getRecent, getHistory, render, clearHistory };
    document.addEventListener("DOMContentLoaded", render);
})();