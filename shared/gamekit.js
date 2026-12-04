// Game Night kit: themes, looks, the theme picker, "make your own" games, import/export,
// share links, the 18+ switch, and drinking-game mode. Shared by every game page.
//
// Theme content format (themes/<id>.js and custom games), one section per game:
//   jeopardy:    { values: [5 numbers], categories: [{ name, short?, hint?, d?, questions: [Q x5] }],
//                  final?: { category, q, a }, finals?: [{ category, q, a, d? }] }
//                Q = { q, a, w?: [3 wrong] | tf?: true | (neither = players say it, host judges), img?, hint?, emoji? }
//                A board uses 6 categories (the host can pick 3–8), so themes can list many more.
//   wheel:       { puzzles: [{ c, p, d? }], bonus: [{ c, p, d? }] }
//   deal:        { currency, banker, amounts26?: [26], amounts16?: [16] }
//   millionaire: { easy: [{ q, a, w: [3] }], medium: [...], hard: [...] }
//   feud:        { surveys: [{ q, d?, a: [[text, points, [aliases]]] }], fastMoney: [same] }
//   chain:       { chains: [[7 words]], speed: [[7 words]] }
//   price:       { items: [[emoji, name, desc, price]], small: [[emoji, name, price]], showcases: [{ name, items: [[emoji, text]], price }] }
//   pyl:         { questions?: [{ q, a, w: [3] }], prizes?: [[emoji, name, value]] }
//                Themes usually list only prizes; the questions then come from the theme's millionaire section.
// Difficulty: d is 1 (easy), 2 (medium) or 3 (hard). Untagged items count as medium, Wheel puzzles are scored
// automatically, and Millionaire's tiers are its difficulty. Games serve unseen content first (see GN.choose).
// Vibe: object items (Jeopardy categories and finals, Wheel puzzles, Millionaire questions, Feud surveys) may carry
// vibe: "funny" (cheeky, fine for teens) or "spicy" (adult innuendo, only with the 18+ switch). Untagged items are
// "family". A theme can set a default vibe for all its items in themes/index.js (After Dark is spicy).
(function () {
  "use strict";
  const GN = (window.GameNight = window.GameNight || {});

  /* ---------- Helpers ---------- */
  const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  const clone = o => JSON.parse(JSON.stringify(o));
  const shuffle = arr => { const a = (arr || []).slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const store = {
    get(key, fallback) { try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} },
    remove(key) { try { localStorage.removeItem(key); } catch (e) {} },
  };
  const el = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  GN.util = { esc, clone, shuffle, store };

  const GAME_NAMES = { jeopardy: "Jeopardy", wheel: "Wheel of Fortune", deal: "Deal or No Deal", millionaire: "Millionaire", feud: "Family Feud", chain: "Chain Reaction", price: "The Price Is Right", pyl: "Press Your Luck" };

  /* ---------- Themes & content ---------- */
  GN.themes = GN.themes || [];
  GN.content = GN.content || {};
  GN.defineThemes = list => { GN.themes = list; };
  GN.addContent = (id, content) => { GN.content[id] = content; };
  GN.theme = id => GN.themes.find(t => t.id === id) || null;
  GN.adultOn = () => store.get("gamenight-18plus", false) === true;
  GN.visibleThemes = () => GN.themes.filter(t => t.ready && (!t.adult || GN.adultOn()));

  const loading = {};
  GN.loadTheme = id => {
    if (GN.content[id]) return Promise.resolve(GN.content[id]);
    if (loading[id]) return loading[id];
    loading[id] = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = `themes/${encodeURIComponent(id)}.js`;
      s.onload = () => (GN.content[id] ? resolve(GN.content[id]) : reject(new Error(`The ${id} theme is empty.`)));
      s.onerror = () => { delete loading[id]; s.remove(); reject(new Error(`Couldn't load the ${id} theme.`)); };
      document.head.appendChild(s);
    });
    return loading[id];
  };

  // Look keys → CSS variables each game's stylesheet reads. A null look restores the game's own colors.
  const LOOK_VARS = { bg1: "--bg-1", bg2: "--bg-2", bg3: "--bg-3", panel: "--panel", panel2: "--panel-2", accent: "--accent", accentDeep: "--accent-deep", accent2: "--accent-2", tile1: "--tile-1", tile2: "--tile-2", soft: "--soft", muted: "--muted", line: "--line", ink: "--ink" };
  const fontsLoaded = new Set();
  function loadFont(family, query) {
    if (!family || fontsLoaded.has(family)) return;
    fontsLoaded.add(family);
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${(query || family).replace(/ /g, "+")}&display=swap`;
    document.head.appendChild(link);
  }
  GN.applyLook = look => {
    const root = document.documentElement;
    Object.values(LOOK_VARS).forEach(v => root.style.removeProperty(v));
    root.style.removeProperty("--font-display");
    root.toggleAttribute("data-themed", !!look);
    if (!look) return;
    for (const [key, cssVar] of Object.entries(LOOK_VARS)) if (look[key]) root.style.setProperty(cssVar, look[key]);
    if (look.font) {
      loadFont(look.font, look.fontQuery);
      root.style.setProperty("--font-display", `"${look.font}", Impact, sans-serif`);
    }
  };

  /* ---------- Picks: which topics (or custom game) each game uses ---------- */
  // Topics are the theme files' content; any mix can be picked. The look is a separate Settings choice.
  const TOPICS_KEY = "gamenight-topics", LOOK_KEY = "gamenight-look";
  const pickKey = game => `gamenight-pick-${game}`;
  // Games that don't ask questions or show puzzles have no topics to pick.
  GN.NO_TOPICS = ["deal"];
  GN.usesTopics = game => !GN.NO_TOPICS.includes(game);
  GN.topics = () => {
    const saved = store.get(TOPICS_KEY, null) || [store.get("gamenight-theme", "party")];
    const ok = saved.filter(id => GN.visibleThemes().some(t => t.id === id));
    return ok.length ? ok : ["party"];
  };
  GN.setTopics = ids => store.set(TOPICS_KEY, ids && ids.length ? ids : ["party"]);
  GN.toggleTopic = id => {
    const now = GN.topics();
    GN.setTopics(now.includes(id) ? now.filter(x => x !== id) : [...now, id]);
  };
  GN.getPick = game => {
    const custom = store.get(pickKey(game), null);
    if (custom && custom.kind === "custom" && GN.packs.get(game, custom.id)) return custom;
    return { kind: "topics", ids: GN.usesTopics(game) ? GN.topics() : ["party"] };
  };
  GN.setPick = (game, sel) => {
    if (sel.kind === "custom") store.set(pickKey(game), sel);
    else { store.remove(pickKey(game)); if (GN.usesTopics(game)) GN.setTopics(sel.ids); }
  };
  // Look setting: "auto" (a single topic or a custom game brings its own look), "classic", or a theme id.
  GN.lookSetting = () => store.get(LOOK_KEY, "auto");
  GN.setLookSetting = v => store.set(LOOK_KEY, v);
  GN.lookFor = (game, sel) => {
    const setting = GN.lookSetting();
    if (setting === "classic") return null;
    if (setting !== "auto") return GN.theme(setting)?.look || null;
    if (sel.kind === "custom") { const p = GN.packs.get(game, sel.id); return (p && GN.theme(p.look)?.look) || null; }
    const ids = sel.ids || [sel.id];
    return ids.length === 1 && GN.usesTopics(game) ? GN.theme(ids[0])?.look || null : null;
  };
  GN.labelFor = (game, sel) => {
    if (sel.kind === "custom") return GN.packs.get(game, sel.id)?.name || "My game";
    if (!GN.usesTopics(game)) return "Classic";
    const ts = (sel.ids || [sel.id]).map(GN.theme).filter(Boolean);
    if (!ts.length) return "🎉 Party Mix";
    if (ts.length <= 3) return ts.map(t => `${t.emoji} ${t.name}`).join(" + ");
    return `${ts.map(t => t.emoji).join("")} ${ts.length} topics`;
  };
  // Kept for older callers: the first topic.
  GN.globalTheme = () => GN.topics()[0];
  GN.setGlobalTheme = id => GN.setTopics([id]);

  // A theme's section for one game. Some games borrow another game's content when a theme has none of its own.
  const DERIVED = {
    pyl: c => {
      const m = c.millionaire || {};
      // Millionaire's tiers become difficulty tags.
      const tier = (list, d) => (list || []).map(q => ({ ...q, d: q.d || d }));
      return { questions: c.pyl?.questions || [...tier(m.easy, 1), ...tier(m.medium, 2), ...tier(m.hard, 3)], prizes: c.pyl?.prizes || [] };
    },
  };
  GN.section = (game, themeContent) => (DERIVED[game] ? DERIVED[game](themeContent || {}) : themeContent?.[game]);

  // Everything a game needs to start: the chosen content plus Party Mix to top up thin themes.
  GN.resolve = async (game, sel) => {
    const party = await GN.loadTheme("party");
    const fallback = clone(GN.section(game, party) || {});
    if (sel.kind === "custom") {
      const pack = GN.packs.get(game, sel.id);
      if (pack) return { content: clone(pack.content), fallback, look: GN.lookFor(game, sel), label: pack.name, sel };
      sel = { kind: "theme", id: "party" };
    }
    const ids = sel.ids || [sel.id || "party"];
    const sections = [];
    for (const id of ids) {
      try { const s = GN.section(game, await GN.loadTheme(id)); if (s) sections.push(stampVibe(clone(s), GN.theme(id)?.vibe)); } catch (e) { /* skip a topic that won't load */ }
    }
    if (!sections.length) sections.push(clone(GN.section(game, party) || {}));
    return { content: mergeSections(sections), fallback, look: GN.lookFor(game, sel), label: GN.labelFor(game, sel), sel };
  };

  // A theme's default vibe goes on every object item that doesn't name its own.
  function stampVibe(section, vibe) {
    if (!vibe || !section) return section;
    Object.values(section).forEach(v => {
      if (Array.isArray(v)) v.forEach(x => { if (x && typeof x === "object" && !Array.isArray(x) && !x.vibe) x.vibe = vibe; });
      else if (v && typeof v === "object") stampVibe(v, vibe);
    });
    return section;
  }

  // Mixing topics: lists are joined, single values (values, banker, currency…) come from the first topic.
  function mergeSections(list) {
    if (list.length === 1) return list[0];
    const out = {};
    list.forEach(s => Object.entries(s).forEach(([k, v]) => {
      if (Array.isArray(v) && Array.isArray(out[k]) && k !== "values" && !k.startsWith("amounts")) out[k] = out[k].concat(v);
      else if (v && typeof v === "object" && !Array.isArray(v) && out[k] && typeof out[k] === "object" && !Array.isArray(out[k])) out[k] = mergeSections([out[k], v]);
      else if (!(k in out)) out[k] = v;
    }));
    // A single Final Jeopardy from each topic becomes a list to pick from.
    const finals = list.flatMap(s => [...(s.finals || []), ...(s.final ? [s.final] : [])]);
    if (finals.length && list.some(s => s.final || s.finals)) { out.finals = finals; delete out.final; }
    return out;
  }

  // Shuffled theme items first, then shuffled Party Mix items the theme doesn't already have.
  GN.prefer = (primary, fallback, key = x => JSON.stringify(x)) => {
    const seen = new Set((primary || []).map(key));
    return [...shuffle(primary), ...shuffle((fallback || []).filter(x => !seen.has(key(x))))];
  };

  /* ---------- Difficulty ---------- */
  const LEVEL_NUM = { easy: 1, medium: 2, hard: 3 };
  // content: the level picks which questions/puzzles/surveys get used. Otherwise it changes the game's rules.
  GN.LEVELS = {
    jeopardy: { content: true, help: "Picks easier or harder categories." },
    wheel: { content: true, help: "Easy puzzles are long with common letters; hard ones are short with rare letters." },
    deal: { content: false, help: "How generous the Banker's offers are." },
    millionaire: { content: true, help: "How quickly the questions get hard." },
    feud: { content: true, help: "Picks more obvious or trickier surveys." },
    chain: { content: false, help: "How many letters each word starts with, and how many points it's worth." },
    price: { content: false, help: "How close players need to be in the pricing games." },
    pyl: { content: true, help: "Question difficulty, and how many Whammies hide on the board." },
  };
  GN.levelFor = game => {
    const cfg = GN.LEVELS[game] || {};
    const v = store.get(`gamenight-level-${game}`, null);
    return v && (LEVEL_NUM[v] || (v === "mixed" && cfg.content)) ? v : cfg.content ? "mixed" : "medium";
  };
  GN.setLevel = (game, level) => store.set(`gamenight-level-${game}`, level);
  // For rules that need one level: Mixed plays like Medium.
  GN.ruleLevel = level => (LEVEL_NUM[level] ? level : "medium");
  GN.levelLabel = level => ({ easy: "Easy", medium: "Medium", hard: "Hard", mixed: "Mixed" })[level] || "Medium";
  const wheelLevel = p => {
    const letters = [...String(p).toUpperCase()].filter(ch => ch >= "A" && ch <= "Z");
    const common = letters.filter(ch => "RSTLNEAIO".includes(ch)).length / (letters.length || 1);
    if (letters.length >= 16 && common >= .55) return 1;
    if (letters.length <= 9 || common < .45) return 3;
    return 2;
  };
  GN.levelOf = (game, x) => Number(x && x.d) || (game === "wheel" && x && x.p ? wheelLevel(x.p) : 2);

  /* ---------- Vibe: Family, Funny or Spicy ---------- */
  GN.VIBES = [["family", "👪 Family"], ["funny", "😂 Funny"], ["spicy", "🌶️ Spicy"]];
  // How strongly each vibe prefers each kind of item (lower comes first).
  const VIBE_RANK = { family: { family: 0, funny: 1 }, funny: { funny: 0, family: 1 }, spicy: { spicy: 0, funny: 1, family: 2 } };
  const vibeOf = x => (x && !Array.isArray(x) && x.vibe) || "family";
  // Spicy needs the 18+ switch; without it, Spicy plays as Funny.
  GN.vibe = () => { const v = store.get("gamenight-vibe", "family"); return v === "spicy" && !GN.adultOn() ? "funny" : VIBE_RANK[v] ? v : "family"; };
  GN.setVibe = v => store.set("gamenight-vibe", v);

  /* ---------- Freshness: unseen content first ---------- */
  // Each browser remembers (as short hashes) what it has already played, per game and section.
  const SEEN_KEY = "gamenight-seen-v1", SEEN_CAP = 4000;
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  const seenMap = (game, section) => (store.get(SEEN_KEY, {}) || {})[`${game}/${section}`] || {};
  GN.markSeen = (game, section, items, key = x => JSON.stringify(x)) => {
    const all = store.get(SEEN_KEY, {}) || {}, scope = `${game}/${section}`, map = all[scope] || {}, now = Date.now();
    (items || []).forEach(x => { map[hash(key(x))] = now; });
    const entries = Object.entries(map);
    all[scope] = entries.length > SEEN_CAP ? Object.fromEntries(entries.sort((a, b) => b[1] - a[1]).slice(0, SEEN_CAP)) : map;
    store.set(SEEN_KEY, all);
  };
  GN.forgetSeen = () => store.remove(SEEN_KEY);
  // Order: unseen before seen (oldest-seen first), the picked topics before Party Mix, the chosen vibe, then the level.
  // Spicy items are left out unless the vibe is Spicy — except when the picked topics have nothing else.
  GN.choose = (primary, fallback, { game, section, level, vibe = GN.vibe(), key = x => JSON.stringify(x), need } = {}) => {
    const seen = seenMap(game, section), want = LEVEL_NUM[level] || 0, rank = VIBE_RANK[vibe] || VIBE_RANK.family;
    // Mixed topics can share an item; keep one copy.
    const keys = new Set();
    primary = (primary || []).filter(x => { const k = key(x); if (keys.has(k)) return false; keys.add(k); return true; });
    fallback = (fallback || []).filter(x => !keys.has(key(x)));
    if (vibe !== "spicy") {
      const clean = list => list.filter(x => vibeOf(x) !== "spicy");
      if (clean(primary).length) primary = clean(primary);
      fallback = clean(fallback);
    }
    const pool = [...shuffle(primary).map(x => ({ x, fb: 0 })), ...shuffle(fallback).map(x => ({ x, fb: 1 }))];
    pool.forEach((it, i) => { it.i = i; it.s = seen[hash(key(it.x))] || 0; it.ld = want ? Math.abs(GN.levelOf(game, it.x) - want) : 0; it.vb = rank[vibeOf(it.x)] ?? 3; });
    pool.sort((a, b) => (a.s > 0) - (b.s > 0) || a.fb - b.fb || a.vb - b.vb || a.ld - b.ld || a.s - b.s || a.i - b.i);
    const out = pool.map(it => it.x);
    return need == null ? out : out.slice(0, need);
  };

  /* ---------- Timers ---------- */
  GN.TIMERS = {
    jeopardy: { label: "Answer clock", options: [0, 10, 15, 20, 30], def: 15, help: "Starts when a clue opens. Daily Doubles and Final Jeopardy get double." },
    wheel: { label: "Turn clock", options: [0, 5, 10, 15, 20], def: 10, help: "Time to call a letter after a spin, or to finish solving." },
    deal: { label: "Decision clock", options: [0, 10, 20, 30], def: 20, help: "Time to answer the Banker: Deal or No Deal?" },
    millionaire: { label: "Question clock", options: [0, 15, 30, 45, 60], def: 30, help: "For each question. The last five questions get double." },
    feud: { label: "Answer clock", options: [0, 5, 10, 15], def: 10, help: "For face-offs and each guess on the board." },
    chain: { label: "Guess clock", options: [0, 5, 10, 15], def: 10, help: "Time to guess after each letter is shown." },
    price: { label: "Bid clock", options: [0, 10, 20, 30], def: 20, help: "Time for everyone to lock in their bids." },
    pyl: { label: "Answer clock", options: [0, 5, 10, 15], def: 10, help: "Starts when someone buzzes in." },
  };
  GN.timerFor = game => {
    const t = GN.TIMERS[game];
    if (!t) return 0;
    const v = store.get(`gamenight-timer-${game}`, t.def);
    return t.options.includes(v) ? v : t.def;
  };
  GN.setTimer = (game, seconds) => store.set(`gamenight-timer-${game}`, seconds);
  GN.beepsOn = () => store.get("gamenight-beeps", true) !== false;

  let audioCtx = null;
  const beep = (freq, ms, vol) => {
    if (!GN.beepsOn()) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime;
      o.type = "square";
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(.0001, t + ms / 1000);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start(t);
      o.stop(t + ms / 1000);
    } catch (e) {}
  };
  // A countdown clock drawn into host. Click it to pause. It stops by itself if host leaves the page.
  GN.countdown = (host, seconds, { onEnd } = {}) => {
    const ctl = { running: false, left: 0, stop() {} };
    if (!host) return ctl;
    if (!seconds) { host.innerHTML = ""; return ctl; }
    host.innerHTML = `<button type="button" class="gk-clock" title="Click to pause or resume" aria-label="${seconds} second timer"><svg viewBox="0 0 36 36" aria-hidden="true"><circle class="track" cx="18" cy="18" r="16"/><circle class="fill" cx="18" cy="18" r="16" pathLength="100"/></svg><span>${seconds}</span></button>`;
    const btn = host.firstElementChild, fill = btn.querySelector(".fill"), num = btn.querySelector("span");
    let left = seconds * 1000, last = performance.now(), paused = false, whole = seconds, iv = null;
    const paint = () => {
      const s = Math.ceil(left / 1000);
      num.textContent = left > 0 ? s : "Time!";
      fill.style.strokeDashoffset = String(100 - (left / (seconds * 1000)) * 100);
      btn.classList.toggle("hurry", left > 0 && s <= 5);
      btn.classList.toggle("done", left <= 0);
      ctl.left = s;
    };
    const tick = () => {
      if (!btn.isConnected) { clearInterval(iv); ctl.running = false; return; }
      const now = performance.now();
      if (!paused) left = Math.max(0, left - (now - last));
      last = now;
      const s = Math.ceil(left / 1000);
      if (s < whole && s > 0 && s <= 3) beep(880, 90, .05);
      whole = s;
      paint();
      if (left <= 0) { clearInterval(iv); ctl.running = false; beep(196, 650, .12); if (onEnd) onEnd(); }
    };
    btn.addEventListener("click", () => {
      if (left <= 0) return;
      paused = !paused;
      btn.classList.toggle("paused", paused);
    });
    paint();
    iv = setInterval(tick, 100);
    ctl.running = true;
    ctl.stop = () => { clearInterval(iv); ctl.running = false; };
    return ctl;
  };

  /* ---------- Custom games ---------- */
  const PACKS_KEY = "gamenight-packs-v1";
  GN.packs = {
    all() { return store.get(PACKS_KEY, {}) || {}; },
    list(game) { return (this.all()[game] || []).slice().sort((a, b) => (b.updated || 0) - (a.updated || 0)); },
    get(game, id) { return (this.all()[game] || []).find(p => p.id === id) || null; },
    save(game, pack) {
      const all = this.all();
      const list = all[game] || [];
      pack.updated = Date.now();
      const i = list.findIndex(p => p.id === pack.id);
      if (i >= 0) list[i] = pack; else list.push(pack);
      all[game] = list;
      store.set(PACKS_KEY, all);
      return pack;
    },
    remove(game, id) { const all = this.all(); all[game] = (all[game] || []).filter(p => p.id !== id); store.set(PACKS_KEY, all); },
    newId: () => "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
  };

  /* ---------- Export, import, share links ---------- */
  const b64url = bytes => { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const unb64url = str => { const s = atob(str.replace(/-/g, "+").replace(/_/g, "/")); const out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; };
  GN.encode = async obj => {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    if (window.CompressionStream) {
      const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"));
      return "z" + b64url(new Uint8Array(await new Response(stream).arrayBuffer()));
    }
    return "j" + b64url(bytes);
  };
  GN.decode = async code => {
    const bytes = unb64url(code.slice(1));
    if (code[0] === "z") {
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return JSON.parse(await new Response(stream).text());
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  };
  const packFile = (game, pack) => ({ format: "gamenight-pack", version: 1, game, name: pack.name, look: pack.look || null, content: pack.content });
  const slug = s => String(s || "game").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "game";
  GN.exportPack = (game, pack) => {
    const blob = new Blob([JSON.stringify(packFile(game, pack), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${slug(pack.name)}.gamenight.json`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  GN.shareLink = async (game, pack) => `${location.href.split("#")[0]}#pack=${await GN.encode(packFile(game, pack))}`;

  function addSharedPack(game, data) {
    if (!data || data.format !== "gamenight-pack" || !data.content) throw new Error("That isn't a Game Night file.");
    if (data.game !== game) throw new Error(`That file is for ${GAME_NAMES[data.game] || "a different game"}, not ${GAME_NAMES[game]}.`);
    const errors = GN.validate(game, data.content);
    if (errors.length) throw new Error(`That game has problems: ${errors[0]}`);
    return GN.packs.save(game, { id: GN.packs.newId(), name: String(data.name || "Shared game").slice(0, 60), look: data.look || null, content: data.content });
  }

  function importFile(game) {
    return new Promise((resolve, reject) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = ".json,application/json";
      input.addEventListener("change", async () => {
        const file = input.files[0];
        if (!file) return;
        try { resolve(addSharedPack(game, JSON.parse(await file.text()))); } catch (e) { reject(e); }
      });
      input.click();
    });
  }

  async function checkShareLink(game, onAdded) {
    const m = location.hash.match(/^#pack=([A-Za-z0-9_-]+)/);
    if (!m) return;
    history.replaceState(null, "", location.pathname + location.search);
    let data;
    try { data = await GN.decode(m[1]); } catch (e) { GN.toast("That share link is broken or incomplete.", "bad"); return; }
    const ok = await GN.confirmBox(`<h3>Someone shared a game with you!</h3><p><b>${esc(data.name || "Shared game")}</b> — a custom ${esc(GAME_NAMES[data.game] || "game")}.</p><p>Add it to <b>My games</b> on this computer?</p>`, "Add & play", "No thanks");
    if (!ok) return;
    try { onAdded(addSharedPack(game, data)); GN.toast("Added to My games!", "good"); } catch (e) { GN.toast(e.message, "bad"); }
  }

  /* ---------- Toasts & dialogs ---------- */
  let toastWrap;
  GN.toast = (html, kind = "") => {
    if (!toastWrap) { toastWrap = el(`<div class="gk-toasts" aria-live="polite"></div>`); document.body.appendChild(toastWrap); }
    const t = el(`<div class="gk-toast ${kind}">${html}</div>`);
    toastWrap.appendChild(t);
    setTimeout(() => t.classList.add("out"), kind === "drink" ? 3600 : 2600);
    setTimeout(() => t.remove(), kind === "drink" ? 4000 : 3000);
  };
  GN.confirmBox = (html, yes = "OK", no = "Cancel") => new Promise(resolve => {
    const box = el(`<div class="gk-modal"><div class="gk-modal-card" role="dialog" aria-modal="true">${html}<div class="gk-row"><button type="button" class="gk-btn" data-no>${esc(no)}</button><button type="button" class="gk-btn primary" data-yes>${esc(yes)}</button></div></div></div>`);
    document.body.appendChild(box);
    const done = v => { box.remove(); resolve(v); };
    box.querySelector("[data-yes]").addEventListener("click", () => done(true));
    box.querySelector("[data-no]").addEventListener("click", () => done(false));
    box.querySelector("[data-yes]").focus();
  });

  /* ---------- 18+ and drinking-game mode ---------- */
  GN.setAdult = async on => {
    if (on && !(await GN.confirmBox(`<h3>🔞 Adult themes</h3><p>These themes have cheeky, grown-up humor. They're meant for adults only.</p><p><b>Is everyone playing 18 or older?</b></p>`, "Yes, show them", "No"))) return false;
    store.set("gamenight-18plus", !!on);
    return true;
  };
  GN.drinkingOn = () => store.get("gamenight-drinking", false) === true;
  GN.setDrinking = on => store.set("gamenight-drinking", !!on);
  // [event name, when it happens, what to do]
  GN.DRINK_RULES = {
    jeopardy: [["wrong", "Wrong answer", "take a sip"], ["dd-wrong", "Blow a Daily Double", "take 3 sips"], ["nobody", "Nobody gets it", "everyone sips"], ["final-wrong", "Miss Final Jeopardy", "finish your drink"]],
    wheel: [["miss", "Call a letter that isn't there", "take a sip"], ["lose", "Lose a Turn", "take 2 sips"], ["bankrupt", "Bankrupt", "finish your drink"], ["solve", "Solve a puzzle", "hand out 3 sips"]],
    deal: [["big", "Open a case worth $100,000 or more", "take a sip"], ["nodeal", "Say No Deal", "everyone else sips"], ["deal", "Take the Banker's deal", "take 2 sips"], ["bad", "Your deal beat your case — or didn't", "finish your drink if it didn't"]],
    millionaire: [["lifeline", "Use a lifeline", "take a sip"], ["wrong", "Wrong answer", "finish your drink"], ["walk", "Walk away", "take 2 sips"], ["safe", "Reach a safe haven", "hand out 2 sips"]],
    feud: [["strike", "Get a strike", "take a sip"], ["stolen", "Your points get stolen", "your team drinks"], ["clear", "Clear the board", "the other team drinks"], ["fm-dupe", "Repeat an answer in Fast Money", "take a sip"]],
    chain: [["wrong", "Wrong guess", "take a sip"], ["missed", "Nobody gets a word", "everyone sips"], ["early", "Get a word with only 1 letter showing", "hand out 2 sips"]],
    price: [["overbid", "Overbid on an item", "take a sip"], ["zero", "Plinko chip lands on $0", "take a sip"], ["fall", "The cliff climber falls", "finish your drink"], ["over", "Go over $1.00 on the Big Wheel", "take 2 sips"]],
    pyl: [["wrong", "Buzz in with a wrong answer", "take a sip"], ["passed", "Get spins passed to you", "take a sip"], ["whammy", "Hit a Whammy", "finish your drink"], ["big", "Land on $3,000 or more", "hand out 2 sips"]],
  };
  GN.event = (game, name, info = {}) => {
    if (!GN.drinkingOn()) return;
    const rule = (GN.DRINK_RULES[game] || []).find(r => r[0] === name);
    if (!rule) return;
    GN.toast(`🍺 ${info.player ? `<b>${esc(info.player)}</b> — ` : ""}${esc(rule[2])}!<small>${esc(rule[1])}</small>`, "drink");
  };


  /* ---------- Settings panel (look, sounds, 18+, drinking) ---------- */
  const tileStyle = look => look
    ? `--g1:${look.tile1};--g2:${look.bg2};--ga:${look.accent}`
    : `--g1:#ff4fa3;--g2:#3a0f7a;--ga:#ffd23f`;

  // Opens the ⚙ Settings dialog. onChange runs after anything changes, so the page can re-render.
  GN.openSettings = ({ game, onChange } = {}) => {
    const looks = GN.themes.filter(t => t.look && t.ready && (!t.adult || GN.adultOn()));
    const box = el(`<div class="gk-modal"><div class="gk-modal-card gk-settings-card" role="dialog" aria-modal="true" aria-labelledby="gkSetTitle">
      <h3 id="gkSetTitle">⚙ Settings</h3>
      <div class="gk-sub">Look</div>
      <div class="gk-tiles gk-looks" role="radiogroup" aria-label="Look"></div>
      <small class="gk-set-help">Auto uses the topic's own colors when you play a single topic, and the classic look for a mix.</small>
      <div class="gk-sub">Options</div>
      <div class="gk-toggles gk-col">
        <label class="gk-switch"><input type="checkbox" data-act="beeps"><span>🔔 Timer beeps</span></label>
        <label class="gk-switch"><input type="checkbox" data-act="drink"><span>🍺 Drinking game</span></label>
        <label class="gk-switch"><input type="checkbox" data-act="adult"><span>🔞 Show 18+ topics</span></label>
      </div>
      <div class="gk-row"><button type="button" class="gk-btn primary" data-act="close">Done</button></div>
    </div></div>`);
    document.body.appendChild(box);
    const paintLooks = () => {
      const cur = GN.lookSetting();
      const opts = [["auto", "✨", "Auto", null], ["classic", "🎮", "Classic", null], ...looks.map(t => [t.id, t.emoji, t.name, t.look])];
      box.querySelector(".gk-looks").innerHTML = opts.map(([v, e, n, look]) =>
        `<button type="button" class="gk-tile${v === cur ? " on" : ""}" role="radio" aria-checked="${v === cur}" data-look="${esc(v)}" style="${tileStyle(look)}"><span class="e" aria-hidden="true">${e}</span><span class="n">${esc(n)}</span></button>`).join("");
      box.querySelectorAll("[data-look]").forEach(b => b.addEventListener("click", () => { GN.setLookSetting(b.dataset.look); paintLooks(); if (onChange) onChange(); }));
    };
    paintLooks();
    const beeps = box.querySelector('[data-act="beeps"]'), drink = box.querySelector('[data-act="drink"]'), adult = box.querySelector('[data-act="adult"]');
    beeps.checked = GN.beepsOn();
    drink.checked = GN.drinkingOn();
    adult.checked = GN.adultOn();
    beeps.addEventListener("change", () => { store.set("gamenight-beeps", beeps.checked); if (beeps.checked) beep(880, 90, .05); });
    drink.addEventListener("change", () => { GN.setDrinking(drink.checked); if (onChange) onChange(); });
    adult.addEventListener("change", async () => {
      if (!(await GN.setAdult(adult.checked))) { adult.checked = false; return; }
      if (!adult.checked) { GN.setTopics(GN.topics()); const lt = GN.theme(GN.lookSetting()); if (lt && lt.adult) GN.setLookSetting("auto"); }
      paintLooks();
      if (onChange) onChange();
    });
    const close = () => { box.remove(); if (onChange) onChange(); };
    box.querySelector('[data-act="close"]').addEventListener("click", close);
    box.addEventListener("click", e => { if (e.target === box) close(); });
    box.querySelector('[data-act="close"]').focus();
  };

  /* ---------- Topic groups and counts ---------- */
  const VIBE_HELP = {
    family: "Clean questions for everyone.",
    funny: "Cheeky, silly questions — fine for teens.",
    spicy: "Grown-up innuendo and party humor. Adults only.",
  };
  const GROUP_ORDER = ["Everyday", "Pop culture & fandoms", "Seasonal", "Kids", "Funny & grown-up"];
  // Topics sorted into sections (each theme's group in themes/index.js).
  function topicGroups(themes) {
    const groups = new Map(GROUP_ORDER.map(g => [g, []]));
    themes.forEach(t => { const g = t.group || "Everyday"; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(t); });
    return [...groups].filter(([, list]) => list.length);
  }
  // What each game counts per topic, as shown on the topic tiles.
  const UNIT = { jeopardy: "categories", wheel: "puzzles", millionaire: "questions", feud: "surveys", chain: "chains", price: "items", pyl: "questions" };
  const COUNT = {
    jeopardy: s => (s.categories || []).length,
    wheel: s => (s.puzzles || []).length,
    millionaire: s => ["easy", "medium", "hard"].reduce((n, t) => n + (s[t] || []).length, 0),
    feud: s => (s.surveys || []).length,
    chain: s => (s.chains || []).length,
    price: s => (s.items || []).length,
    pyl: s => (s.questions || []).length,
  };
  const topicCount = (game, id) => {
    const c = GN.content[id], f = COUNT[game];
    return c && f ? f(GN.section(game, c) || {}) : null;
  };
  // Load every visible topic in the background so the tiles can show their counts.
  GN.topicGroups = topicGroups;
  GN.VIBE_HELP = VIBE_HELP;
  const loadCounts = () => Promise.all(GN.visibleThemes().map(t => GN.loadTheme(t.id).catch(() => null)));

  /* ---------- Topic picker (setup screens) ---------- */
  GN.mountPicker = (container, { game, onChange } = {}) => {
    let sel = GN.getPick(game);
    const select = s => {
      sel = s;
      GN.setPick(game, s);
      GN.applyLook(GN.lookFor(game, s));
      render();
      if (onChange) onChange(s);
    };
    const topicsOn = GN.usesTopics(game);
    function render() {
      const themes = GN.visibleThemes();
      const mine = GN.packs.list(game);
      const current = GN.labelFor(game, sel);
      const rules = GN.DRINK_RULES[game] || [];
      const lv = GN.LEVELS[game], level = GN.levelFor(game), tm = GN.TIMERS[game], secs = GN.timerFor(game);
      const levels = lv ? ["easy", "medium", "hard", ...(lv.content ? ["mixed"] : [])] : [];
      const picked = sel.kind === "topics" ? sel.ids : [];
      const vibe = GN.vibe();
      container.innerHTML = `
        <div class="gk-picker">
          <div class="gk-head"><span class="gk-title">${topicsOn ? "Topics" : "Game"}</span><span class="gk-current">${esc(current)}</span>
            <button type="button" class="gk-btn gk-gear" data-act="settings" aria-label="Settings: look, sounds, 18+ and drinking">⚙ Settings</button></div>
          ${topicsOn ? `<div class="gk-set gk-vibe"><span class="gk-set-label">Vibe</span><div class="gk-seg" role="radiogroup" aria-label="Vibe">
              ${GN.VIBES.map(([v, l]) => `<button type="button" role="radio" aria-checked="${v === vibe}" class="${v === vibe ? "on" : ""}${v === "spicy" && !GN.adultOn() ? " locked" : ""}" data-vibe="${v}" title="${v === "spicy" && !GN.adultOn() ? "Adults only: asks to turn on 18+" : ""}">${l}</button>`).join("")}
            </div><small>${esc(VIBE_HELP[vibe])}</small></div>
          <small class="gk-set-help gk-top-help">Pick one topic or mix several — questions come from every topic you pick. Numbers show how many ${esc(UNIT[game] || "questions")} each has.</small>
          ${topicGroups(themes).map(([g, list]) => `<div class="gk-sub">${esc(g)}</div><div class="gk-tiles" role="group" aria-label="${esc(g)}">
            ${list.map(t => { const on = picked.includes(t.id), n = topicCount(game, t.id); return `<button type="button" class="gk-tile topic${on ? " on" : ""}" aria-pressed="${on}" data-topic="${esc(t.id)}" style="${tileStyle(t.look)}" title="${esc(t.blurb || "")}"><span class="e" aria-hidden="true">${t.emoji}</span><span class="n">${esc(t.name)}</span><span class="gk-count-badge" data-count="${esc(t.id)}">${n == null ? "" : n}</span></button>`; }).join("")}
          </div>`).join("")}` : ""}
          ${mine.length ? `<div class="gk-sub">My games</div><div class="gk-tiles">
            ${mine.map(p => `<button type="button" class="gk-tile mine${sel.kind === "custom" && sel.id === p.id ? " on" : ""}" aria-pressed="${sel.kind === "custom" && sel.id === p.id}" data-pack="${esc(p.id)}" style="${tileStyle(GN.theme(p.look)?.look)}"><span class="e" aria-hidden="true">✏️</span><span class="n">${esc(p.name)}</span></button>`).join("")}
          </div>` : ""}
          <div class="gk-tools">
            <button type="button" class="gk-btn" data-act="new">＋ Make your own</button>
            ${sel.kind === "custom" ? `<button type="button" class="gk-btn" data-act="edit">✏️ Edit this game</button><button type="button" class="gk-btn" data-act="back">↩ Back to topics</button>` : ""}
            <button type="button" class="gk-btn" data-act="import">⬆ Import</button>
          </div>
          ${lv || tm ? `<div class="gk-settings">
            ${lv ? `<div class="gk-set"><span class="gk-set-label">Difficulty</span><div class="gk-seg" role="radiogroup" aria-label="Difficulty">
              ${levels.map(l => `<button type="button" role="radio" aria-checked="${l === level}" class="${l === level ? "on" : ""}" data-level="${l}">${GN.levelLabel(l)}</button>`).join("")}
            </div></div>` : ""}
            ${tm ? `<label class="gk-set"><span class="gk-set-label">⏱ ${esc(tm.label)}</span><select data-act="timer">
              ${tm.options.map(s => `<option value="${s}" ${s === secs ? "selected" : ""}>${s ? `${s} seconds` : "Off"}</option>`).join("")}
            </select></label>` : ""}
          </div>
          <small class="gk-set-help">${esc([lv && lv.help, tm && secs ? tm.help : ""].filter(Boolean).join(" "))}</small>` : ""}
          ${GN.drinkingOn() && rules.length ? `<div class="gk-rules"><b>🍺 Drinking rules</b><ul>${rules.map(r => `<li><span>${esc(r[1])}</span> → ${esc(r[2])}</li>`).join("")}</ul><small>Legal drinking age only. Any drink counts — water and soda too. Please drink responsibly.</small></div>` : ""}
        </div>`;
      container.querySelectorAll("[data-topic]").forEach(b => b.addEventListener("click", () => {
        const id = b.dataset.topic;
        // From a custom game, a topic click starts a fresh pick; otherwise it toggles (at least one stays on).
        const ids = sel.kind === "topics" ? (sel.ids.includes(id) ? sel.ids.filter(x => x !== id) : [...sel.ids, id]) : [id];
        select({ kind: "topics", ids: ids.length ? ids : [id] });
      }));
      container.querySelectorAll("[data-pack]").forEach(b => b.addEventListener("click", () => select({ kind: "custom", id: b.dataset.pack })));
      container.querySelector('[data-act="back"]')?.addEventListener("click", () => select({ kind: "topics", ids: GN.topics() }));
      container.querySelector('[data-act="settings"]').addEventListener("click", () => GN.openSettings({ game, onChange: () => { sel = GN.getPick(game); render(); GN.applyLook(GN.lookFor(game, sel)); } }));
      container.querySelector('[data-act="new"]').addEventListener("click", () => GN.openEditor({ game, onDone: done }));
      container.querySelector('[data-act="edit"]')?.addEventListener("click", () => GN.openEditor({ game, packId: sel.id, onDone: done }));
      container.querySelector('[data-act="import"]').addEventListener("click", () => importFile(game).then(p => { GN.toast(`Imported “${esc(p.name)}”!`, "good"); select({ kind: "custom", id: p.id }); }, e => GN.toast(esc(e.message), "bad")));
      container.querySelectorAll("[data-level]").forEach(b => b.addEventListener("click", () => { GN.setLevel(game, b.dataset.level); render(); }));
      container.querySelector('[data-act="timer"]')?.addEventListener("change", e => { GN.setTimer(game, Number(e.target.value)); render(); });
      container.querySelectorAll("[data-vibe]").forEach(b => b.addEventListener("click", async () => {
        if (b.dataset.vibe === "spicy" && !GN.adultOn() && !(await GN.setAdult(true))) return;
        GN.setVibe(b.dataset.vibe);
        render();
      }));
      if (topicsOn) loadCounts(game).then(() => container.querySelectorAll("[data-count]").forEach(el => { const n = topicCount(game, el.dataset.count); el.textContent = n == null ? "" : n; }));
    }
    // Called when the editor closes: play a saved game, or just refresh the list.
    function done(result) {
      if (result && result.play) select({ kind: "custom", id: result.pack.id });
      else if (result && result.deleted && sel.kind === "custom" && sel.id === result.deleted) select({ kind: "topics", ids: GN.topics() });
      else { sel = GN.getPick(game); render(); GN.applyLook(GN.lookFor(game, sel)); }
    }
    render();
    GN.applyLook(GN.lookFor(game, sel));
    checkShareLink(game, pack => select({ kind: "custom", id: pack.id }));
    return {
      get selection() { return sel; },
      get level() { return GN.levelFor(game); },
      get timer() { return GN.timerFor(game); },
      select,
      refresh() { sel = GN.getPick(game); render(); },
    };
  };


  /* ---------- Editor schemas ---------- */
  const QUESTION = {
    type: "group",
    fields: [
      { key: "q", label: "Question", type: "textarea", rows: 2 },
      { key: "kind", label: "Answer style", type: "select", rerender: true, options: [["mc", "Multiple choice"], ["tf", "True or false"], ["open", "Players say it out loud"]] },
      { key: "a", label: "Correct answer", type: "text", showIf: q => q.kind !== "tf" },
      { key: "a", label: "Correct answer", type: "select", options: [["True", "True"], ["False", "False"]], showIf: q => q.kind === "tf" },
      { key: "w", label: "Wrong choices", type: "strings", count: 3, showIf: q => q.kind === "mc" },
      { key: "emoji", label: "Emoji clue (optional)", type: "text", placeholder: "🦁👑", showIf: q => q.kind === "open" },
      { key: "img", label: "Picture link (optional, shown as a silhouette)", type: "text", placeholder: "https://…", showIf: q => q.kind === "open" },
    ],
  };
  const MC = { type: "group", fields: [{ key: "q", label: "Question", type: "textarea", rows: 2 }, { key: "a", label: "Correct answer", type: "text" }, { key: "w", label: "Wrong choices", type: "strings", count: 3 }] };
  const SURVEY = {
    type: "group",
    fields: [
      { key: "q", label: "Survey question", type: "text", placeholder: "Name something people bring to the beach." },
      { key: "a", label: "Answers (most popular first)", type: "list", min: 3, max: 8, addLabel: "Add an answer", newItem: () => ["", 10, []], compact: true,
        item: { type: "group", fields: [{ key: 0, label: "Answer", type: "text" }, { key: 1, label: "Points", type: "number", narrow: true }, { key: 2, label: "Other ways to say it (commas)", type: "csv" }] } },
    ],
  };
  const PUZZLE = { type: "group", fields: [{ key: "c", label: "Category", type: "text", placeholder: "Phrase" }, { key: "p", label: "Puzzle", type: "text", upper: true, placeholder: "PIECE OF CAKE" }] };
  const LEVEL_FIELD = { key: "d", label: "Difficulty", type: "select", narrow: true, options: [["2", "Medium"], ["1", "Easy"], ["3", "Hard"]] };
  const blankQ = () => ({ kind: "mc", q: "", a: "", w: ["", "", ""] });

  GN.SCHEMAS = {
    jeopardy: [
      { key: "values", label: "Dollar values, top to bottom", type: "numbers", count: 5 },
      { key: "categories", label: "Categories (a board uses 6; add more for variety)", type: "list", min: 3, max: 40, addLabel: "Add a category", collapse: true,
        title: (c, i) => c.name || `Category ${i + 1}`,
        newItem: () => ({ name: "", short: "", d: "2", questions: Array.from({ length: 5 }, blankQ) }),
        item: { type: "group", fields: [
          { key: "name", label: "Category name", type: "text" },
          LEVEL_FIELD,
          { key: "short", label: "Short name for small screens (optional)", type: "text", half: true },
          { key: "hint", label: "Hint under the category (optional)", type: "text", half: true, placeholder: "Say the missing word" },
          { key: "questions", label: "Questions, easiest to hardest", type: "list", fixed: true, title: (q, i, root) => `$${(root.values || [])[i] ?? (i + 1) * 200}`, item: QUESTION },
        ] } },
      { key: "final", label: "Final Jeopardy (optional)", type: "group", fields: [
        { key: "category", label: "Category", type: "text", half: true }, { key: "a", label: "Answer", type: "text", half: true }, { key: "q", label: "Question", type: "textarea", rows: 2 }] },
    ],
    wheel: [
      { key: "puzzles", label: "Puzzles", type: "list", min: 3, max: 200, addLabel: "Add a puzzle", compact: true, newItem: () => ({ c: "", p: "" }), item: PUZZLE },
      { key: "bonus", label: "Bonus Round puzzles (short, 1–3 words)", type: "list", min: 1, max: 60, addLabel: "Add a bonus puzzle", compact: true, newItem: () => ({ c: "", p: "" }), item: PUZZLE },
    ],
    deal: [
      { key: "banker", label: "Banker's name", type: "text", half: true, placeholder: "The Banker" },
      { key: "currency", label: "Money symbol", type: "text", half: true, placeholder: "$" },
      { key: "amounts26", label: "Classic case values (26, smallest to largest, commas)", type: "numlist" },
      { key: "amounts16", label: "Quick case values (16, smallest to largest, commas)", type: "numlist" },
    ],
    millionaire: ["easy", "medium", "hard"].map((tier, i) => ({
      key: tier, label: ["Easy questions ($100–$1,000)", "Medium questions ($2,000–$32,000)", "Hard questions ($64,000–$1,000,000)"][i],
      type: "list", min: 3, max: 150, addLabel: "Add a question", collapse: true, title: (q, j) => q.q || `Question ${j + 1}`, newItem: () => ({ q: "", a: "", w: ["", "", ""] }), item: MC,
    })),
    feud: [
      { key: "surveys", label: "Survey rounds", type: "list", min: 3, max: 120, addLabel: "Add a survey", collapse: true, title: (s, i) => s.q || `Survey ${i + 1}`, newItem: () => ({ q: "", d: "2", a: [["", 30, []], ["", 20, []], ["", 10, []]] }), item: { ...SURVEY, fields: [SURVEY.fields[0], LEVEL_FIELD, SURVEY.fields[1]] } },
      { key: "fastMoney", label: "Fast Money questions (optional — Party Mix fills in)", type: "list", min: 0, max: 80, addLabel: "Add a Fast Money question", collapse: true, title: (s, i) => s.q || `Question ${i + 1}`, newItem: () => ({ q: "", a: [["", 30, []], ["", 20, []], ["", 10, []]] }), item: SURVEY },
    ],
    chain: [
      { key: "chains", label: "Chains (each word must link to the next: SNOW → BALL → ROOM…)", type: "list", min: 2, max: 150, addLabel: "Add a chain", compact: true, newItem: () => Array(7).fill(""), item: { type: "strings", count: 7, upper: true } },
      { key: "speed", label: "Speed Chains (optional)", type: "list", min: 0, max: 60, addLabel: "Add a speed chain", compact: true, newItem: () => Array(7).fill(""), item: { type: "strings", count: 7, upper: true } },
    ],
    price: [
      { key: "items", label: "Items up for bid ($50–$1,000)", type: "list", min: 3, max: 150, addLabel: "Add an item", compact: true, newItem: () => ["🎁", "", "", 100],
        item: { type: "group", fields: [{ key: 0, label: "Emoji", type: "text", narrow: true }, { key: 1, label: "Item", type: "text" }, { key: 2, label: "Description", type: "text" }, { key: 3, label: "Price $", type: "number", narrow: true }] } },
      { key: "small", label: "Small items for Plinko & Cliff Hangers ($2–$40, optional)", type: "list", min: 0, max: 150, addLabel: "Add a small item", compact: true, newItem: () => ["🛒", "", 5],
        item: { type: "group", fields: [{ key: 0, label: "Emoji", type: "text", narrow: true }, { key: 1, label: "Item", type: "text" }, { key: 2, label: "Price $", type: "number", narrow: true }] } },
      { key: "showcases", label: "Showcases (optional)", type: "list", min: 0, max: 40, addLabel: "Add a showcase", collapse: true, title: (s, i) => s.name || `Showcase ${i + 1}`, newItem: () => ({ name: "", items: [["🎁", ""]], price: 5000 }),
        item: { type: "group", fields: [{ key: "name", label: "Showcase name", type: "text", half: true }, { key: "price", label: "Total price $", type: "number", half: true },
          { key: "items", label: "Prizes", type: "list", min: 1, max: 6, compact: true, addLabel: "Add a prize", newItem: () => ["🎁", ""], item: { type: "group", fields: [{ key: 0, label: "Emoji", type: "text", narrow: true }, { key: 1, label: "Prize", type: "text" }] } }] } },
    ],
    pyl: [
      { key: "questions", label: "Questions (buzz in right for 3 spins, pick right for 1)", type: "list", min: 4, max: 150, addLabel: "Add a question", collapse: true, title: (q, j) => q.q || `Question ${j + 1}`, newItem: () => ({ q: "", a: "", w: ["", "", ""] }), item: MC },
      { key: "prizes", label: "Prizes on the board ($1,000–$6,000, optional — Party Mix fills in)", type: "list", min: 0, max: 40, addLabel: "Add a prize", compact: true, newItem: () => ["🎁", "", 2000],
        item: { type: "group", fields: [{ key: 0, label: "Emoji", type: "text", narrow: true }, { key: 1, label: "Prize", type: "text" }, { key: 2, label: "Value $", type: "number", narrow: true }] } },
    ],
  };

  // Jeopardy questions get an explicit answer style while editing; it's dropped on save.
  const toEditor = (game, c) => {
    c = clone(c || {});
    if (game === "jeopardy") {
      c.values = c.values && c.values.length === 5 ? c.values : [200, 400, 600, 800, 1000];
      c.categories = (c.categories || []).map(cat => ({ ...cat, d: String(cat.d || 2), questions: (cat.questions || []).map(q => ({ ...q, kind: q.tf ? "tf" : q.w ? "mc" : "open", w: q.w || ["", "", ""] })) }));
      // The editor keeps one Final Jeopardy; a copied theme brings its first one.
      const f = c.final || (c.finals || [])[0];
      c.final = f ? { category: f.category, q: f.q, a: f.a } : { category: "", q: "", a: "" };
      delete c.finals;
    }
    if (game === "feud") c.surveys = (c.surveys || []).map(s => ({ ...s, d: String(s.d || 2) }));
    return c;
  };
  const fromEditor = (game, c) => {
    c = clone(c);
    if (game === "jeopardy") {
      c.categories.forEach(cat => {
        if (!cat.short) delete cat.short;
        if (!cat.hint) delete cat.hint;
        cat.d = Number(cat.d) || 2;
        cat.questions = cat.questions.map(q => {
          const out = { q: q.q.trim(), a: String(q.a).trim() };
          if (q.kind === "mc") out.w = q.w.map(s => s.trim());
          if (q.kind === "tf") out.tf = true;
          if (q.kind === "open" && q.emoji) out.emoji = q.emoji.trim();
          if (q.kind === "open" && q.img) out.img = q.img.trim();
          if (q.hint) out.hint = q.hint;
          return out;
        });
      });
      if (!c.final || !(c.final.category || c.final.q || c.final.a)) delete c.final;
    }
    if (game === "deal") { if (!c.amounts26 || !c.amounts26.length) delete c.amounts26; if (!c.amounts16 || !c.amounts16.length) delete c.amounts16; }
    if (game === "feud") c.surveys.forEach(s => { s.d = Number(s.d) || 2; });
    return c;
  };
  const blankContent = game => toEditor(game, {
    jeopardy: { categories: Array.from({ length: 5 }, () => ({ name: "", short: "", questions: Array.from({ length: 5 }, blankQ) })) },
    wheel: { puzzles: [{ c: "", p: "" }, { c: "", p: "" }, { c: "", p: "" }], bonus: [{ c: "", p: "" }] },
    deal: { banker: "The Banker", currency: "$" },
    millionaire: { easy: [], medium: [], hard: [] },
    feud: { surveys: [{ q: "", a: [["", 30, []], ["", 20, []], ["", 10, []]] }], fastMoney: [] },
    chain: { chains: [Array(7).fill(""), Array(7).fill("")], speed: [] },
    price: { items: [["🎁", "", "", 100]], small: [], showcases: [] },
    pyl: { questions: [], prizes: [] },
  }[game]);

  /* ---------- Validation ---------- */
  const blank = s => !String(s ?? "").trim();
  const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  GN.wheelLayout = text => {
    const words = String(text).split(" ").filter(Boolean), widths = [12, 14, 14, 12];
    for (const rows of [[1], [1, 2], [0, 1, 2], [0, 1, 2, 3]]) {
      let best = null;
      const walk = (start, k, lines) => {
        if (k === rows.length) { const score = Math.max(...lines.map(l => l.length)); if (start === words.length && (!best || score < best.score)) best = { score, lines }; return; }
        for (let end = start + 1; end <= words.length; end++) {
          const line = words.slice(start, end).join(" ");
          if (line.length > widths[rows[k]]) break;
          walk(end, k + 1, [...lines, line]);
        }
      };
      walk(0, 0, []);
      if (best) return rows.map((r, k) => ({ row: r, text: best.lines[k] }));
    }
    return null;
  };
  function checkMC(q, where, errs, needQ = true) {
    if (needQ && blank(q.q)) errs.push(`${where}: write the question.`);
    if (blank(q.a)) errs.push(`${where}: add the correct answer.`);
    const w = (q.w || []).filter(x => !blank(x));
    if (w.length < 3) errs.push(`${where}: add 3 wrong choices.`);
    else if (w.some(x => same(x, q.a))) errs.push(`${where}: a wrong choice matches the correct answer.`);
    else if (new Set(w.map(x => x.trim().toLowerCase())).size < 3) errs.push(`${where}: the wrong choices need to be different.`);
  }
  const VALIDATORS = {
    jeopardy(c, errs) {
      if ((c.values || []).length !== 5 || c.values.some(v => !(Number(v) > 0))) errs.push("Dollar values: enter 5 amounts.");
      const cats = c.categories || [];
      if (cats.length < 3) errs.push("Add at least 3 categories.");
      if (cats.length > 40) errs.push("Use 40 categories at most.");
      cats.forEach((cat, i) => {
        const where = `Category ${i + 1}${cat.name ? ` (${cat.name})` : ""}`;
        if (blank(cat.name)) errs.push(`${where}: give it a name.`);
        if (cat.d != null && ![1, 2, 3].includes(Number(cat.d))) errs.push(`${where}: difficulty must be 1, 2 or 3.`);
        if ((cat.questions || []).length !== 5) errs.push(`${where}: needs exactly 5 questions.`);
        (cat.questions || []).forEach((q, j) => {
          const qw = `${where} › question ${j + 1}`;
          const kind = q.kind || (q.tf ? "tf" : q.w ? "mc" : "open");
          if (blank(q.q) && blank(q.emoji) && blank(q.img)) errs.push(`${qw}: write the question.`);
          if (kind === "mc") checkMC(q, qw, errs, false);
          else if (kind === "tf") { if (!["True", "False"].includes(q.a)) errs.push(`${qw}: pick True or False.`); }
          else if (blank(q.a)) errs.push(`${qw}: add the answer.`);
        });
      });
      const f = c.final;
      if (f && (f.category || f.q || f.a) && (blank(f.category) || blank(f.q) || blank(f.a))) errs.push("Final Jeopardy: fill in the category, question and answer (or leave all three empty).");
      (c.finals || []).forEach((x, i) => {
        if (blank(x.category) || blank(x.q) || blank(x.a)) errs.push(`Final Jeopardy ${i + 1}: fill in the category, question and answer.`);
        if (x.d != null && ![1, 2, 3].includes(Number(x.d))) errs.push(`Final Jeopardy ${i + 1}: difficulty must be 1, 2 or 3.`);
      });
    },
    wheel(c, errs) {
      const check = (list, label, min) => {
        if ((list || []).length < min) errs.push(`Add at least ${min} ${label}.`);
        (list || []).forEach((p, i) => {
          const where = `${label[0].toUpperCase() + label.slice(1, -1)} ${i + 1}`;
          if (blank(p.c)) errs.push(`${where}: add a category.`);
          const text = String(p.p || "").trim().replace(/\s+/g, " ");
          if (!text) { errs.push(`${where}: write the puzzle.`); return; }
          if (!/^[A-Z '\-&?!]+$/.test(text)) errs.push(`${where}: use only letters, spaces and ' - & ? !`);
          else if (text.split(" ").some(w => w.length > 12)) errs.push(`${where}: each word can be at most 12 letters.`);
          else if (!GN.wheelLayout(text)) errs.push(`${where}: too long to fit the board.`);
        });
      };
      check(c.puzzles, "puzzles", 3);
      check(c.bonus, "bonus puzzles", 1);
    },
    deal(c, errs) {
      if (blank(c.banker)) errs.push("Give the banker a name.");
      if (blank(c.currency) || String(c.currency).length > 3) errs.push("Money symbol: use 1–3 characters, like $.");
      [["amounts26", 26], ["amounts16", 16]].forEach(([key, n]) => {
        const v = c[key];
        if (!v || !v.length) return;
        if (v.length !== n) errs.push(`${n === 26 ? "Classic" : "Quick"} case values: enter exactly ${n} (you have ${v.length}).`);
        else if (v.some(x => !(x > 0))) errs.push(`${n === 26 ? "Classic" : "Quick"} case values: every value must be more than 0.`);
        else if (v.some((x, i) => i && x <= v[i - 1])) errs.push(`${n === 26 ? "Classic" : "Quick"} case values: list them from smallest to largest, no repeats.`);
      });
    },
    millionaire(c, errs) {
      ["easy", "medium", "hard"].forEach(tier => {
        const list = c[tier] || [];
        if (list.length < 3) errs.push(`Add at least 3 ${tier} questions (Party Mix fills in the rest).`);
        list.forEach((q, i) => checkMC(q, `${tier[0].toUpperCase() + tier.slice(1)} question ${i + 1}`, errs));
      });
    },
    feud(c, errs) {
      const check = (list, label) => (list || []).forEach((s, i) => {
        const where = `${label} ${i + 1}`;
        if (blank(s.q)) errs.push(`${where}: write the question.`);
        const answers = s.a || [];
        if (answers.length < 3) errs.push(`${where}: needs at least 3 answers.`);
        answers.forEach((a, j) => {
          if (blank(a[0])) errs.push(`${where} › answer ${j + 1}: write the answer.`);
          if (!(Number(a[1]) > 0)) errs.push(`${where} › answer ${j + 1}: points must be more than 0.`);
        });
        if (answers.reduce((t, a) => t + (Number(a[1]) || 0), 0) > 100) errs.push(`${where}: points add up to more than 100.`);
        if (s.d != null && ![1, 2, 3].includes(Number(s.d))) errs.push(`${where}: difficulty must be 1, 2 or 3.`);
      });
      if ((c.surveys || []).length < 3) errs.push("Add at least 3 surveys.");
      check(c.surveys, "Survey");
      check(c.fastMoney, "Fast Money question");
    },
    chain(c, errs) {
      const check = (list, label) => (list || []).forEach((chain, i) => {
        const words = (chain || []).map(w => String(w || "").trim());
        if (words.length !== 7 || words.some(w => !w)) errs.push(`${label} ${i + 1}: fill in all 7 words.`);
        else if (words.some(w => !/^[A-Z]+$/.test(w))) errs.push(`${label} ${i + 1}: single words, letters only.`);
      });
      if ((c.chains || []).length < 2) errs.push("Add at least 2 chains.");
      check(c.chains, "Chain");
      check(c.speed, "Speed chain");
    },
    price(c, errs) {
      if ((c.items || []).length < 3) errs.push("Add at least 3 items up for bid.");
      (c.items || []).forEach((it, i) => { if (blank(it[1])) errs.push(`Item ${i + 1}: name it.`); if (!(Number(it[3]) > 0)) errs.push(`Item ${i + 1}: add a price.`); });
      (c.small || []).forEach((it, i) => { if (blank(it[1])) errs.push(`Small item ${i + 1}: name it.`); if (!(Number(it[2]) > 0)) errs.push(`Small item ${i + 1}: add a price.`); });
      (c.showcases || []).forEach((s, i) => {
        if (blank(s.name)) errs.push(`Showcase ${i + 1}: name it.`);
        if (!(Number(s.price) > 0)) errs.push(`Showcase ${i + 1}: add the total price.`);
        if (!(s.items || []).some(x => !blank(x[1]))) errs.push(`Showcase ${i + 1}: add at least one prize.`);
      });
    },
    pyl(c, errs) {
      if ((c.questions || []).length < 4) errs.push("Add at least 4 questions (Party Mix fills in the rest).");
      (c.questions || []).forEach((q, i) => checkMC(q, `Question ${i + 1}`, errs));
      (c.prizes || []).forEach((p, i) => { if (blank(p[1])) errs.push(`Prize ${i + 1}: name it.`); if (!(Number(p[2]) > 0)) errs.push(`Prize ${i + 1}: add its value.`); });
    },
  };
  GN.validate = (game, content) => { const errs = []; try { VALIDATORS[game](content || {}, errs); } catch (e) { errs.push("This game's data is damaged."); } return errs; };

  /* ---------- Editor ---------- */
  GN.openEditor = async ({ game, packId, onDone }) => {
    let pack = packId ? clone(GN.packs.get(game, packId)) : null;
    if (!pack) {
      const start = await chooseStart(game);
      if (!start) return;
      pack = { id: GN.packs.newId(), name: start.name, look: start.look, content: start.content, isNew: true };
    }
    const data = toEditor(game, pack.content);
    const schema = GN.SCHEMAS[game];
    // Start with the first item of the first collapsible list open.
    const firstList = schema.findIndex(f => f.type === "list" && f.collapse);
    const openPaths = new Set(firstList >= 0 ? [`${firstList}.0`] : []);
    let dirty = !!pack.isNew;

    const lookOptions = [["", "🎉 Party Mix (classic)"], ...GN.themes.filter(t => t.look && (!t.adult || GN.adultOn())).map(t => [t.id, `${t.emoji} ${t.name}`])];
    const ed = el(`
      <div class="gk-editor" role="dialog" aria-modal="true" aria-label="Make your own ${esc(GAME_NAMES[game])}">
        <header class="gk-ed-top">
          <div class="gk-ed-title">
            <span class="gk-ed-kicker">Make your own ${esc(GAME_NAMES[game])}</span>
            <input class="gk-ed-name" maxlength="60" value="${esc(pack.name)}" aria-label="Game name">
          </div>
          <label class="gk-ed-look">Look <select>${lookOptions.map(([v, l]) => `<option value="${esc(v)}" ${(pack.look || "") === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
          <div class="gk-ed-actions">
            <button type="button" class="gk-btn primary" data-act="play">▶ Save &amp; play</button>
            <button type="button" class="gk-btn" data-act="save">Save</button>
            <button type="button" class="gk-btn" data-act="export">Export file</button>
            <button type="button" class="gk-btn" data-act="share">Share link</button>
            <button type="button" class="gk-btn danger" data-act="delete" ${pack.isNew ? "hidden" : ""}>Delete</button>
            <button type="button" class="gk-btn" data-act="close" aria-label="Close editor">✕</button>
          </div>
        </header>
        <div class="gk-ed-status" role="status"></div>
        <main class="gk-ed-body"></main>
      </div>`);
    document.body.appendChild(ed);
    document.body.classList.add("gk-editing");
    const body = ed.querySelector(".gk-ed-body"), status = ed.querySelector(".gk-ed-status");

    let timer;
    const touched = () => { dirty = true; clearTimeout(timer); timer = setTimeout(updateStatus, 250); };
    function updateStatus() {
      const errs = GN.validate(game, data);
      status.className = "gk-ed-status " + (errs.length ? "bad" : "good");
      status.innerHTML = errs.length
        ? `<details><summary>⚠ ${errs.length} thing${errs.length === 1 ? "" : "s"} to fix before playing</summary><ul>${errs.slice(0, 40).map(e => `<li>${esc(e)}</li>`).join("")}${errs.length > 40 ? `<li>…and ${errs.length - 40} more</li>` : ""}</ul></details>`
        : `✓ Ready to play!`;
      return errs;
    }

    function render() {
      const top = body.scrollTop;
      body.innerHTML = "";
      schema.forEach(f => body.appendChild(renderField(f, data, data, String(schema.indexOf(f)))));
      body.scrollTop = top;
      updateStatus();
    }

    function renderField(f, target, root, path) {
      if (f.showIf && !f.showIf(target)) return document.createDocumentFragment();
      if (f.type === "group") {
        if (!target[f.key] || typeof target[f.key] !== "object") target[f.key] = {};
        const box = el(`<fieldset class="gk-fs"><legend>${esc(f.label)}</legend><div class="gk-grid"></div></fieldset>`);
        f.fields.forEach((sub, i) => box.lastElementChild.appendChild(renderField(sub, target[f.key], root, `${path}.${i}`)));
        return box;
      }
      if (f.type === "list") return renderList(f, target, root, path);
      return renderInput(f, target, root);
    }

    function renderGroupInto(container, fields, obj, root, path) {
      fields.forEach((sub, i) => container.appendChild(renderField(sub, obj, root, `${path}.${i}`)));
    }

    function renderList(f, target, root, path) {
      if (!Array.isArray(target[f.key])) target[f.key] = [];
      const arr = target[f.key];
      const wrap = el(`<section class="gk-list${f.compact ? " compact" : ""}"><div class="gk-list-head"><h4>${esc(f.label)}</h4><span class="gk-count">${arr.length}${f.fixed ? "" : ` / ${f.max}`}</span></div><div class="gk-items"></div></section>`);
      const items = wrap.querySelector(".gk-items");
      arr.forEach((item, i) => {
        const p = `${path}.${i}`;
        const title = f.title ? f.title(item, i, root) : `${i + 1}`;
        const tools = f.fixed ? "" : `<span class="gk-item-tools">
            <button type="button" data-mv="-1" aria-label="Move up" ${i === 0 ? "disabled" : ""}>↑</button>
            <button type="button" data-mv="1" aria-label="Move down" ${i === arr.length - 1 ? "disabled" : ""}>↓</button>
            <button type="button" data-rm aria-label="Remove" ${arr.length <= (f.min || 0) ? "disabled" : ""}>✕</button></span>`;
        let box, inner;
        if (f.collapse) {
          box = el(`<details class="gk-item" ${openPaths.has(p) ? "open" : ""}><summary><span class="gk-item-title">${esc(title)}</span>${tools}</summary><div class="gk-grid"></div></details>`);
          box.addEventListener("toggle", () => { box.open ? openPaths.add(p) : openPaths.delete(p); });
        } else {
          box = el(`<div class="gk-item flat"><div class="gk-item-head"><span class="gk-item-title">${esc(title)}</span>${tools}</div><div class="gk-grid"></div></div>`);
        }
        inner = box.querySelector(".gk-grid");
        if (f.item.type === "group") renderGroupInto(inner, f.item.fields, item, root, p);
        else if (f.item.type === "strings") inner.appendChild(renderInput({ ...f.item, key: i, label: "" }, arr, root));
        box.querySelectorAll("[data-mv]").forEach(b => b.addEventListener("click", e => {
          e.preventDefault();
          const j = i + Number(b.dataset.mv);
          [arr[i], arr[j]] = [arr[j], arr[i]];
          touched();
          render();
        }));
        box.querySelector("[data-rm]")?.addEventListener("click", e => { e.preventDefault(); arr.splice(i, 1); touched(); render(); });
        items.appendChild(box);
      });
      if (!f.fixed && arr.length < (f.max || 99)) {
        const add = el(`<button type="button" class="gk-add">＋ ${esc(f.addLabel || "Add")}</button>`);
        add.addEventListener("click", () => { arr.push(f.newItem()); openPaths.add(`${path}.${arr.length - 1}`); touched(); render(); });
        wrap.appendChild(add);
      }
      return wrap;
    }

    function renderInput(f, target, root) {
      const id = "gk" + Math.random().toString(36).slice(2, 9);
      const cls = `gk-field${f.half ? " half" : ""}${f.narrow ? " narrow" : ""}${f.type === "strings" || f.type === "numlist" || f.type === "textarea" ? " wide" : ""}`;
      const label = f.label ? `<label for="${id}">${esc(f.label)}</label>` : "";
      const value = target[f.key];
      let node;
      if (f.type === "textarea") {
        node = el(`<div class="${cls}">${label}<textarea id="${id}" rows="${f.rows || 2}" placeholder="${esc(f.placeholder || "")}">${esc(value ?? "")}</textarea></div>`);
        node.querySelector("textarea").addEventListener("input", e => { target[f.key] = e.target.value; touched(); });
      } else if (f.type === "select") {
        node = el(`<div class="${cls}">${label}<select id="${id}">${f.options.map(([v, l]) => `<option value="${esc(v)}" ${String(value) === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></div>`);
        if (value == null || !f.options.some(([v]) => v === String(value))) target[f.key] = f.options[0][0];
        node.querySelector("select").addEventListener("change", e => {
          target[f.key] = e.target.value;
          if (f.key === "kind" && e.target.value === "tf" && !["True", "False"].includes(target.a)) target.a = "True";
          touched();
          if (f.rerender) render();
        });
      } else if (f.type === "strings" || f.type === "numbers") {
        if (!Array.isArray(target[f.key])) target[f.key] = [];
        const arr = target[f.key];
        while (arr.length < f.count) arr.push(f.type === "numbers" ? 0 : "");
        node = el(`<div class="${cls}">${label}<div class="gk-strings">${Array.from({ length: f.count }, (_, k) => `<input ${k === 0 ? `id="${id}"` : ""} type="${f.type === "numbers" ? "number" : "text"}" value="${esc(arr[k] ?? "")}" aria-label="${esc(f.label || "Word")} ${k + 1}" ${f.upper ? 'class="upper"' : ""}>`).join("")}</div></div>`);
        node.querySelectorAll("input").forEach((inp, k) => inp.addEventListener("input", e => {
          arr[k] = f.type === "numbers" ? Number(e.target.value) : f.upper ? e.target.value.toUpperCase() : e.target.value;
          touched();
        }));
      } else if (f.type === "csv" || f.type === "numlist") {
        const list = Array.isArray(value) ? value : [];
        node = el(`<div class="${cls}">${label}<input id="${id}" type="text" value="${esc(list.join(", "))}" placeholder="${esc(f.placeholder || (f.type === "numlist" ? "Leave empty to use the classic values" : "optional"))}"></div>`);
        node.querySelector("input").addEventListener("input", e => {
          const parts = e.target.value.split(",").map(s => s.trim()).filter(Boolean);
          target[f.key] = f.type === "numlist" ? parts.map(s => Number(s.replace(/[^0-9.]/g, ""))) : parts;
          touched();
        });
      } else {
        const isNum = f.type === "number";
        node = el(`<div class="${cls}">${label}<input id="${id}" type="${isNum ? "number" : "text"}" value="${esc(value ?? "")}" placeholder="${esc(f.placeholder || "")}" ${f.upper ? 'class="upper"' : ""}></div>`);
        node.querySelector("input").addEventListener("input", e => {
          target[f.key] = isNum ? (e.target.value === "" ? "" : Number(e.target.value)) : f.upper ? e.target.value.toUpperCase() : e.target.value;
          touched();
        });
      }
      return node;
    }

    const saveNow = () => {
      pack.name = ed.querySelector(".gk-ed-name").value.trim() || "My game";
      pack.look = ed.querySelector(".gk-ed-look select").value || null;
      pack.content = fromEditor(game, data);
      delete pack.isNew;
      GN.packs.save(game, pack);
      ed.querySelector('[data-act="delete"]').hidden = false;
      dirty = false;
      return pack;
    };
    const close = result => {
      ed.remove();
      document.body.classList.remove("gk-editing");
      if (onDone) onDone(result);
    };
    ed.querySelector(".gk-ed-name").addEventListener("input", touched);
    ed.querySelector(".gk-ed-look select").addEventListener("change", touched);
    ed.querySelector('[data-act="save"]').addEventListener("click", () => { saveNow(); GN.toast("Saved to My games.", "good"); });
    ed.querySelector('[data-act="play"]').addEventListener("click", () => {
      const errs = updateStatus();
      if (errs.length) { status.querySelector("details")?.setAttribute("open", ""); GN.toast("Fix the highlighted things first.", "bad"); return; }
      close({ play: true, pack: saveNow() });
    });
    ed.querySelector('[data-act="export"]').addEventListener("click", () => GN.exportPack(game, saveNow()));
    ed.querySelector('[data-act="share"]').addEventListener("click", async () => {
      const link = await GN.shareLink(game, saveNow());
      const local = location.protocol === "file:";
      const copied = await navigator.clipboard?.writeText(link).then(() => true, () => false);
      await GN.confirmBox(`<h3>${copied ? "Link copied!" : "Share link"}</h3><p>Anyone who opens this link gets a copy of <b>${esc(pack.name)}</b>.</p><textarea class="gk-link" rows="3" readonly>${esc(link)}</textarea>${local ? `<p class="gk-note">Heads up: this link only works once Game Night is online. Until then, use <b>Export file</b> and send the file instead.</p>` : ""}`, "Done", "Close");
    });
    ed.querySelector('[data-act="delete"]').addEventListener("click", async () => {
      if (!(await GN.confirmBox(`<h3>Delete “${esc(pack.name)}”?</h3><p>This removes it from My games on this computer.</p>`, "Delete", "Keep it"))) return;
      GN.packs.remove(game, pack.id);
      close({ deleted: pack.id });
    });
    ed.querySelector('[data-act="close"]').addEventListener("click", async () => {
      if (dirty && !(await GN.confirmBox(`<h3>Close without saving?</h3><p>Your changes will be lost.</p>`, "Close anyway", "Keep editing"))) return;
      close(null);
    });
    render();
    ed.querySelector(".gk-ed-name").focus();
  };

  // First step of "Make your own": blank, or a copy of a theme.
  function chooseStart(game) {
    return new Promise(resolve => {
      const themes = GN.visibleThemes();
      const box = el(`<div class="gk-modal"><div class="gk-modal-card wide" role="dialog" aria-modal="true">
        <h3>Make your own ${esc(GAME_NAMES[game])}</h3>
        <p>Start from scratch, or copy a theme and change what you like.</p>
        <div class="gk-tiles">
          <button type="button" class="gk-tile blank" data-start=""><span class="e" aria-hidden="true">📝</span><span class="n">Blank</span></button>
          ${themes.map(t => `<button type="button" class="gk-tile" data-start="${esc(t.id)}" style="${tileStyle(t.look)}"><span class="e" aria-hidden="true">${t.emoji}</span><span class="n">Copy ${esc(t.name)}</span></button>`).join("")}
        </div>
        <div class="gk-row"><button type="button" class="gk-btn" data-cancel>Cancel</button></div>
      </div></div>`);
      document.body.appendChild(box);
      box.querySelector("[data-cancel]").addEventListener("click", () => { box.remove(); resolve(null); });
      box.querySelectorAll("[data-start]").forEach(b => b.addEventListener("click", async () => {
        const id = b.dataset.start;
        if (!id) { box.remove(); resolve({ name: `My ${GAME_NAMES[game]}`, look: null, content: blankContent(game) }); return; }
        try {
          const c = await GN.loadTheme(id);
          const t = GN.theme(id);
          box.remove();
          resolve({ name: `My ${t.name} ${GAME_NAMES[game]}`, look: t.look ? id : null, content: clone(GN.section(game, c) || {}) });
        } catch (e) { GN.toast(esc(e.message), "bad"); }
      }));
    });
  }
})();
