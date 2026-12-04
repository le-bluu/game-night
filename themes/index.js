// The list of themes every game can use. Each theme's questions live in themes/<id>.js.
// `ready: true` once that file exists. `look: null` keeps each game's own classic colors.
// Look keys map to CSS variables (see GameNight.applyLook in shared/gamekit.js).
GameNight.defineThemes([
  { id: "party", group: "Everyday", name: "Party Mix", emoji: "🎉", blurb: "A little of everything", ready: true, look: null },
  {
    id: "pokemon", group: "Pop culture & fandoms", name: "Pokémon", emoji: "⚡", blurb: "Gotta answer 'em all", ready: true,
    look: { font: "Lilita One", bg1: "#2a3fd0", bg2: "#0a1550", bg3: "#060c33", panel: "#14237a", panel2: "#0d1858", accent: "#ffcb05", accentDeep: "#c99a00", accent2: "#e3350d", tile1: "#2a55ee", tile2: "#1736b8", soft: "#c9d2ff", muted: "#8b95c9", line: "#2a3a8a", ink: "#0d1330" },
  },
  {
    id: "pop-culture", group: "Pop culture & fandoms", name: "Pop Culture", emoji: "⭐", blurb: "Movies, music, TV & the internet", ready: true,
    look: { font: "Anton", bg1: "#4b1d9e", bg2: "#170b3b", bg3: "#07041a", panel: "#1d1456", panel2: "#130d3d", accent: "#ffc93c", accentDeep: "#c99500", accent2: "#ff3d8b", tile1: "#2a38f2", tile2: "#0c18b6", soft: "#d8d0ff", muted: "#9a8fd0", line: "#3a2d86", ink: "#120c2e" },
  },
  {
    id: "holidays", group: "Seasonal", name: "Holidays", emoji: "🎄", blurb: "Christmas, Halloween & more", ready: true,
    look: { font: "Fredoka", fontQuery: "Fredoka:wght@600", bg1: "#1f7a50", bg2: "#0e3b28", bg3: "#05170f", panel: "#14532d", panel2: "#0b3b1f", accent: "#f5c542", accentDeep: "#b8860b", accent2: "#e23d3d", tile1: "#c62828", tile2: "#8e1b1b", soft: "#d9f5e4", muted: "#8fc0a5", line: "#2e6b48", ink: "#1b0d05" },
  },
  {
    id: "disney", group: "Pop culture & fandoms", name: "Disney & Pixar", emoji: "🏰", blurb: "Princesses, toys & talking animals", ready: true,
    look: { font: "Fredoka", fontQuery: "Fredoka:wght@600", bg1: "#4c6ef5", bg2: "#1a2a6c", bg3: "#0b1033", panel: "#22307e", panel2: "#141d57", accent: "#ffd166", accentDeep: "#c99a2e", accent2: "#f78fb3", tile1: "#5b7cfa", tile2: "#3451c6", soft: "#dbe4ff", muted: "#97a6e0", line: "#3b4ea8", ink: "#141a3a" },
  },
  {
    id: "video-games", group: "Pop culture & fandoms", name: "Video Games", emoji: "🎮", blurb: "Mario, Minecraft, Zelda & more", ready: true,
    look: { font: "Bungee", bg1: "#3a1f8a", bg2: "#120a2e", bg3: "#05020f", panel: "#1e1250", panel2: "#120a33", accent: "#39ff14", accentDeep: "#1e9e0a", accent2: "#ff2fd6", tile1: "#3b2dbf", tile2: "#22178a", soft: "#dcd6ff", muted: "#968bd4", line: "#3a2d86", ink: "#07120a" },
  },
  {
    id: "sports", group: "Everyday", name: "Sports", emoji: "🏈", blurb: "Every sport, every fan", ready: true,
    look: { font: "Anton", bg1: "#1f7a3d", bg2: "#0f3d22", bg3: "#041a0d", panel: "#123d26", panel2: "#0a2818", accent: "#ff9f1c", accentDeep: "#c26d00", accent2: "#2ec4b6", tile1: "#2b4a8c", tile2: "#152d5e", soft: "#d6f2df", muted: "#8cbf9e", line: "#2c6343", ink: "#1a0f00" },
  },
  {
    id: "superheroes", group: "Pop culture & fandoms", name: "Superheroes", emoji: "🦸", blurb: "Marvel, DC & secret identities", ready: true,
    look: { font: "Bangers", bg1: "#c1121f", bg2: "#5c0a12", bg3: "#1a0306", panel: "#3d0a10", panel2: "#25060a", accent: "#ffd60a", accentDeep: "#b89600", accent2: "#3b82f6", tile1: "#1d4ed8", tile2: "#1e3a8a", soft: "#ffd9dc", muted: "#d48f96", line: "#7a1b25", ink: "#1a0a00" },
  },
  {
    id: "animals", group: "Everyday", name: "Animals", emoji: "🐾", blurb: "Wild about animals & nature", ready: true,
    look: { font: "Fredoka", fontQuery: "Fredoka:wght@600", bg1: "#2d6a4f", bg2: "#1b4332", bg3: "#081c15", panel: "#1b4332", panel2: "#10291f", accent: "#f4a261", accentDeep: "#b86b2b", accent2: "#e9c46a", tile1: "#40916c", tile2: "#2d6a4f", soft: "#d8f3dc", muted: "#95c4a5", line: "#2f6b50", ink: "#1f1206" },
  },
  {
    id: "kids", group: "Kids", name: "Kids", emoji: "🧒", blurb: "Easy questions for little players", ready: true,
    look: { font: "Fredoka", fontQuery: "Fredoka:wght@600", bg1: "#4cc9f0", bg2: "#4361ee", bg3: "#3a0ca3", panel: "#3a0ca3", panel2: "#270877", accent: "#ffd60a", accentDeep: "#c9a800", accent2: "#f72585", tile1: "#7209b7", tile2: "#560bad", soft: "#e4e0ff", muted: "#b3a9f0", line: "#5a2fd0", ink: "#1f0a33" },
  },
  {
    id: "throwback", group: "Pop culture & fandoms", name: "90s & 2000s", emoji: "📼", blurb: "Throwback nostalgia", ready: true,
    look: { font: "Bungee", bg1: "#00b4d8", bg2: "#7209b7", bg3: "#240046", panel: "#3c096c", panel2: "#240046", accent: "#f9f871", accentDeep: "#c7c400", accent2: "#ff5e78", tile1: "#ff006e", tile2: "#8338ec", soft: "#f3dcff", muted: "#c39ae0", line: "#5a189a", ink: "#1a0533" },
  },
  {
    id: "food", group: "Everyday", name: "Food", emoji: "🍕", blurb: "Snacks, sweets & everything tasty", ready: true,
    look: { font: "Lilita One", bg1: "#e76f51", bg2: "#9d3c2b", bg3: "#3d1a12", panel: "#5c2419", panel2: "#3d1710", accent: "#ffd166", accentDeep: "#c9a227", accent2: "#06d6a0", tile1: "#ef476f", tile2: "#b8304f", soft: "#ffe3d6", muted: "#d9a08c", line: "#8a3a2a", ink: "#2a0f05" },
  },
  {
    id: "funny", group: "Funny & grown-up", vibe: "funny", name: "Funny Mix", emoji: "😂", blurb: "Silly, cheeky laughs (teen-friendly)", ready: true,
    look: { font: "Bangers", bg1: "#ff7a00", bg2: "#8a1f6b", bg3: "#2a0a33", panel: "#4a1258", panel2: "#2e0a3a", accent: "#ffe14d", accentDeep: "#c9a800", accent2: "#00e0c6", tile1: "#ff4f8b", tile2: "#a0236b", soft: "#ffe3f0", muted: "#d29ac0", line: "#7a2a73", ink: "#2a0a1f" },
  },
  {
    id: "after-dark", group: "Funny & grown-up", vibe: "spicy", name: "After Dark", emoji: "🔞", blurb: "Cheeky fun for grown-ups", ready: true, adult: true,
    look: { font: "Righteous", bg1: "#7a0f3d", bg2: "#2a0518", bg3: "#0a0207", panel: "#3a0a20", panel2: "#1f0511", accent: "#ffcc00", accentDeep: "#b38f00", accent2: "#ff2e88", tile1: "#b5174f", tile2: "#6d0b2f", soft: "#ffd6e5", muted: "#c48aa3", line: "#6b1d3e", ink: "#1a0510" },
  },
]);
