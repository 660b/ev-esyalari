// SRYC Mod Yapıcı v1 — Tarayıcıda Minecraft Bedrock (.mcaddon) Oluşturucu
// Desteklenenler: Kılıç, Kazma, Kask, Göğüslük, Pantolon, Bot
(() => {
  const STORAGE_KEY = "sryc_mod_maker_v1";

  const TYPE_META = {
    sword:      { label: "Kılıç",     suffix: "kilic",    group: "itemGroup.name.sword",      recipe: ["M", "M", "S"],          slot: null },
    pickaxe:    { label: "Kazma",     suffix: "kazma",    group: "itemGroup.name.pickaxe",    recipe: ["MMM", " S ", " S "],    slot: null },
    helmet:     { label: "Kask",      suffix: "kask",     group: "itemGroup.name.helmet",     recipe: ["MMM", "M M"],           slot: "slot.armor.head",  ench: "armor_head",  geo: "geometry.humanoid.armor.helmet",     vis: "variable.helmet_layer_visible = 0.0;", layer: 1 },
    chestplate: { label: "Göğüslük",  suffix: "gogusluk", group: "itemGroup.name.chestplate", recipe: ["M M", "MMM", "MMM"],    slot: "slot.armor.chest", ench: "armor_torso", geo: "geometry.humanoid.armor.chestplate", vis: "variable.chest_layer_visible = 0.0;",  layer: 1 },
    leggings:   { label: "Pantolon",  suffix: "pantolon", group: "itemGroup.name.leggings",   recipe: ["MMM", "M M", "M M"],    slot: "slot.armor.legs",  ench: "armor_legs",  geo: "geometry.humanoid.armor.leggings",   vis: "variable.leg_layer_visible = 0.0;",    layer: 2 },
    boots:      { label: "Bot",       suffix: "bot",      group: "itemGroup.name.boots",      recipe: ["M M", "M M"],           slot: "slot.armor.feet",  ench: "armor_feet",  geo: "geometry.humanoid.armor.boots",      vis: "variable.boot_layer_visible = 0.0;",   layer: 1 }
  };

  const DEFAULT_STATS = {
    sword:      { damage: 9,  digSpeed: 1,  tier: "minecraft:diamond_tier", protection: 0, durability: 1650, enchant: 14 },
    pickaxe:    { damage: 6,  digSpeed: 10, tier: "minecraft:diamond_tier", protection: 0, durability: 1650, enchant: 14 },
    helmet:     { damage: 1,  digSpeed: 1,  tier: "minecraft:diamond_tier", protection: 4, durability: 420,  enchant: 14 },
    chestplate: { damage: 1,  digSpeed: 1,  tier: "minecraft:diamond_tier", protection: 9, durability: 610,  enchant: 14 },
    leggings:   { damage: 1,  digSpeed: 1,  tier: "minecraft:diamond_tier", protection: 7, durability: 570,  enchant: 14 },
    boots:      { damage: 1,  digSpeed: 1,  tier: "minecraft:diamond_tier", protection: 4, durability: 490,  enchant: 14 }
  };

  const INGREDIENTS = [
    { id: "minecraft:diamond",          label: "Elmas (diamond)",                 short: "El" },
    { id: "minecraft:emerald",          label: "Zümrüt (emerald)",                short: "Zü" },
    { id: "minecraft:amethyst_shard",   label: "Ametist Parçası",                 short: "Am" },
    { id: "minecraft:iron_ingot",       label: "Demir Külçesi",                   short: "De" },
    { id: "minecraft:gold_ingot",       label: "Altın Külçesi",                   short: "Al" },
    { id: "minecraft:copper_ingot",     label: "Bakır Külçesi",                   short: "Ba" },
    { id: "minecraft:netherite_ingot",  label: "Netherit Külçesi",                short: "Ne" },
    { id: "minecraft:obsidian",         label: "Obsidyen",                        short: "Ob" },
    { id: "minecraft:redstone",         label: "Kızıltaş (redstone)",             short: "Kz" },
    { id: "minecraft:lapis_lazuli",     label: "Lapis Lazuli",                    short: "La" },
    { id: "minecraft:quartz",           label: "Nether Kuvarsı",                  short: "Kv" },
    { id: "minecraft:prismarine_shard", label: "Prizmarin Parçası",               short: "Pr" },
    { id: "minecraft:echo_shard",       label: "Yankı Parçası (echo_shard)",      short: "Ya" },
    { id: "minecraft:blaze_rod",        label: "Alaz Çubuğu (blaze_rod)",         short: "Az" },
    { id: "minecraft:bone",             label: "Kemik (bone)",                    short: "Km" }
  ];

  const PALETTES = [
    { name: "Yakut",    ns: "yakut",    primary: "#e03a4f", accent: "#f5c26b", ing: "minecraft:redstone" },
    { name: "Safir",    ns: "safir",    primary: "#2f78f5", accent: "#b8e4ff", ing: "minecraft:lapis_lazuli" },
    { name: "Zümrüt",   ns: "zumrut",   primary: "#22b561", accent: "#e8d26b", ing: "minecraft:emerald" },
    { name: "Ametist",  ns: "ametist",  primary: "#a04de8", accent: "#f2c6ff", ing: "minecraft:amethyst_shard" },
    { name: "Obsidyen", ns: "obsidyen", primary: "#433159", accent: "#c768ff", ing: "minecraft:obsidian" },
    { name: "Bakır",    ns: "bakir",    primary: "#d9773f", accent: "#50b89e", ing: "minecraft:copper_ingot" },
    { name: "Buzul",    ns: "buzul",    primary: "#63d2ff", accent: "#ffffff", ing: "minecraft:prismarine_shard" },
    { name: "Güneş",    ns: "gunes",    primary: "#f2b82e", accent: "#ff6629", ing: "minecraft:gold_ingot" }
  ];

  // 16×16 Piksel Şablonları
  // Legend: '.' şeffaf, 'O' koyu dış hat, 'D' koyu gölge, 'M' ana renk, 'L' açık parlama,
  //         'A' vurgu/altın, 'H' ahşap/koyu sap, 'S' açık sap
  const TEMPLATES = {
    sword: [
      "..............OO",
      ".............OMO",
      "............OMLO",
      "...........OMLO.",
      "..........OMLO..",
      ".........OMLO...",
      "........OMLO....",
      ".......OMLO.....",
      "..OO..OMLO......",
      "..OAOOMLO.......",
      "...OAAOO........",
      "...OAAO.........",
      "..OHAOAO........",
      ".OHSO.OAO.......",
      "OOHO...OO.......",
      "OAAO............"
    ],
    pickaxe: [
      ".....OOOOO......",
      "....OMMMMLOO....",
      "...ODMMMMMMLO...",
      "...OOODMMMMLMO..",
      "......OOMMMLMO..",
      ".......OHOMLMO..",
      "......OHSOOMMO..",
      ".....OHSO.OOMO..",
      "....OHSO...OO...",
      "...OHSO.........",
      "..OHSO..........",
      ".OHSO...........",
      "OHSO............",
      "OAO.............",
      ".OO.............",
      "................"
    ],
    helmet: [
      "................",
      "................",
      "................",
      "....OOOOOOOO....",
      "...OMMLLLLMMO...",
      "..OMMMMMMMMMMO..",
      "..OMDAAAAAAAMO..",
      "..OMDMO..OMDMO..",
      "..OMDMO..OMDMO..",
      "..OMDMO..OMDMO..",
      "..OMDO....ODMO..",
      "...OO......OO...",
      "................",
      "................",
      "................",
      "................"
    ],
    chestplate: [
      "................",
      "..OOOO....OOOO..",
      ".OMMMMO..OMMLMO.",
      ".OMMMMO..OMMLMO.",
      ".OMMMMMOOMMMLMO.",
      ".OMDMMMMMMMMDMO.",
      "..ODMMAAAAMMD...",
      "..OMMMMMMMMMMO..",
      "..OMMLLLLLLMMO..",
      "..OMMMMMMMMMMO..",
      "..OMMDMMMMDMMO..",
      "..OMDDMMMMDDMO..",
      "...OMMMAAAMMO...",
      "...OMMMMMMMMO...",
      "....OOOOOOOO....",
      "................"
    ],
    leggings: [
      "................",
      "...OOOOOOOOOO...",
      "...OAAAAAAAAO...",
      "...OMMLLLLMMO...",
      "...OMMMMMMMMO...",
      "...OMMMOOMMMO...",
      "...OMMOOOOMMO...",
      "...OMMO..OMMO...",
      "...OMMO..OMMO...",
      "...OMLO..OMLO...",
      "...OMMO..OMMO...",
      "...OMDO..OMDO...",
      "...OMDO..OMDO...",
      "...OMMO..OMMO...",
      "...OOOO..OOOO...",
      "................"
    ],
    boots: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "..OOOO....OOOO..",
      "..OAAO....OAAO..",
      "..OMMO....OMMO..",
      "..OMLO....OMLO..",
      "..OMMO....OMMO..",
      ".OMMMO....OMMMO.",
      "OMLLMO....OMLLMO",
      "OMDMMO....OMDMMO",
      "OOOOOO....OOOOOO",
      "................"
    ]
  };

  // ========================================================================
  // Renk & Yardımcı Fonksiyonlar
  // ========================================================================
  function hexToRgb(hex) {
    const clean = String(hex || "#888888").replace("#", "");
    const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean.padEnd(6, "0");
    const n = parseInt(full.slice(0, 6), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgbToHex(r, g, b) {
    const cl = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
    return `#${cl(r)}${cl(g)}${cl(b)}`;
  }

  function shadeHex(hex, factor, add = 0) {
    const { r, g, b } = hexToRgb(hex);
    return rgbToHex(r * factor + add, g * factor + add, b * factor + add);
  }

  function slugify(str, fallback = "esya") {
    const tr = { ç: "c", Ç: "c", ğ: "g", Ğ: "g", ı: "i", İ: "i", ö: "o", Ö: "o", ş: "s", Ş: "s", ü: "u", Ü: "u" };
    const s = String(str || "")
      .replace(/[çÇğĞıİöÖşŞüÜ]/g, (c) => tr[c] || c)
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 28);
    return s && /^[a-z]/.test(s) ? s : `${fallback}_${s || "1"}`.slice(0, 28);
  }

  function parseSemver(v) {
    const parts = String(v || "1.0.0").split(".").map((n) => Math.max(0, parseInt(n, 10) || 0));
    while (parts.length < 3) parts.push(0);
    return parts.slice(0, 3);
  }

  function uuid() {
    if (crypto?.randomUUID) return crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function generateTemplatePixels(type, primary, accent) {
    const map = {
      ".": "",
      O: shadeHex(primary, 0.24),
      D: shadeHex(primary, 0.65),
      M: primary,
      L: shadeHex(primary, 1.0, 58),
      A: accent,
      H: "#5d3b22",
      S: "#8a5a34"
    };
    const rows = TEMPLATES[type] || TEMPLATES.sword;
    const pixels = new Array(256).fill("");
    for (let y = 0; y < 16; y++) {
      const row = rows[y] || "";
      for (let x = 0; x < 16; x++) {
        const ch = row[x] || ".";
        pixels[y * 16 + x] = map[ch] || "";
      }
    }
    return pixels;
  }

  function makeItem(type, baseName, ns, primary, accent, ing) {
    const meta = TYPE_META[type];
    const st = DEFAULT_STATS[type];
    const idBase = slugify(baseName, ns || "esya");
    return {
      uid: uuid(),
      type,
      name: `${baseName} ${meta.label}`,
      id: `${idBase}_${meta.suffix}`,
      damage: st.damage,
      digSpeed: st.digSpeed,
      tier: st.tier,
      protection: st.protection,
      durability: st.durability,
      enchant: st.enchant,
      ingredient: ing || "minecraft:diamond",
      hasRecipe: true,
      foil: false,
      primary,
      accent,
      pixels: generateTemplatePixels(type, primary, accent)
    };
  }

  function makeDefaultState() {
    const p = PALETTES[0];
    return {
      packName: "Yakut Ekipmanları",
      namespace: "yakut",
      author: "SRYC",
      description: "SRYC Mod Yapıcı ile oluşturulan Yakut kılıç, kazma ve zırh seti.",
      version: "1.0.0",
      baseColor: p.primary,
      accentColor: p.accent,
      packMaterial: p.ing,
      items: [
        makeItem("sword", "Yakut", "yakut", p.primary, p.accent, p.ing),
        makeItem("pickaxe", "Yakut", "yakut", p.primary, p.accent, p.ing),
        makeItem("helmet", "Yakut", "yakut", p.primary, p.accent, p.ing),
        makeItem("chestplate", "Yakut", "yakut", p.primary, p.accent, p.ing),
        makeItem("leggings", "Yakut", "yakut", p.primary, p.accent, p.ing),
        makeItem("boots", "Yakut", "yakut", p.primary, p.accent, p.ing)
      ]
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return makeDefaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.items)) return makeDefaultState();
      parsed.items.forEach((it) => {
        if (!Array.isArray(it.pixels) || it.pixels.length !== 256) {
          it.pixels = generateTemplatePixels(it.type, it.primary || "#e03a4f", it.accent || "#f5c26b");
        }
      });
      return parsed;
    } catch {
      return makeDefaultState();
    }
  }

  let state = loadState();
  let selectedUid = state.items[0]?.uid || null;
  let activeTool = "brush";
  let isDrawing = false;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  function selectedItem() {
    return state.items.find((x) => x.uid === selectedUid) || null;
  }

  function setStatus(text, type = "info") {
    const el = document.getElementById("mm-status-msg");
    if (!el) return;
    el.textContent = text;
    el.className = `cm-msg cm-msg-${type}`;
    el.hidden = !text;
  }

  function uniqueIds(items) {
    const used = new Set();
    return items.map((it) => {
      let id = slugify(it.id || it.name, "esya");
      let i = 2;
      while (used.has(id)) { id = `${slugify(it.id || it.name, "esya").slice(0, 24)}_${i++}`; }
      used.add(id);
      return { ...it, cleanId: id };
    });
  }

  // ========================================================================
  // PNG Üreticileri (16×16 İkon, 64×32 Zırh Katman 1 & 2, 128×128 Paket İkonu)
  // ========================================================================
  function drawPixelsToCanvas(canvas, pixels) {
    const ctx = canvas.getContext("2d");
    const size = canvas.width;
    const step = size / 16;
    ctx.clearRect(0, 0, size, size);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const c = pixels[y * 16 + x];
        if (!c) continue;
        ctx.fillStyle = c;
        ctx.fillRect(x * step, y * step, step, step);
      }
    }
  }

  function drawArmorTexture(canvas, item) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, 64, 32);
    const P = item.primary || "#e03a4f";
    const D = shadeHex(P, 0.72);
    const O = shadeHex(P, 0.32);
    const L = shadeHex(P, 1.0, 52);
    const A = item.accent || "#f5c26b";

    const fillRect = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };

    const shadePanel = (x, y, w, h) => {
      fillRect(x, y, w, h, P);
      fillRect(x, y, w, 1, O);
      fillRect(x, y + h - 1, w, 1, O);
      fillRect(x, y, 1, h, O);
      fillRect(x + w - 1, y, 1, h, O);
      if (w >= 4 && h >= 4) {
        fillRect(x + 1, y + 1, w - 2, 1, L);
        fillRect(x + 1, y + h - 2, w - 2, 1, D);
      }
    };

    if (item.type === "helmet") {
      // Head UV [0, 0] (8×8×8)
      shadePanel(8, 0, 8, 8);   // Top
      shadePanel(0, 8, 8, 6);   // Right
      shadePanel(8, 8, 8, 6);   // Front
      shadePanel(16, 8, 8, 6);  // Left
      shadePanel(24, 8, 8, 7);  // Back
      // Vizör açıklığı + burunluk + altın şerit
      fillRect(8, 12, 8, 4, "rgba(0,0,0,0)");
      ctx.clearRect(9, 12, 6, 4);
      ctx.clearRect(0, 14, 8, 2);
      ctx.clearRect(16, 14, 8, 2);
      fillRect(11, 10, 2, 3, A);
      fillRect(9, 9, 6, 1, A);
      fillRect(1, 9, 6, 1, D);
      fillRect(17, 9, 6, 1, D);
      fillRect(25, 9, 6, 1, D);
    } else if (item.type === "chestplate") {
      // Body UV [16, 16] (8×12×4)
      shadePanel(20, 16, 8, 4);  // Top
      shadePanel(16, 20, 4, 12); // Right side
      shadePanel(20, 20, 8, 12); // Front
      shadePanel(28, 20, 4, 12); // Left side
      shadePanel(32, 20, 8, 12); // Back
      // Göğüs arması / yaka
      ctx.clearRect(22, 20, 4, 2);
      fillRect(21, 22, 6, 2, A);
      fillRect(23, 24, 2, 3, A);
      fillRect(22, 27, 4, 1, L);
      fillRect(34, 22, 4, 2, A);
      // Omuzluk / Arm UV [40, 16] (4×12×4)
      shadePanel(44, 16, 4, 4);
      shadePanel(40, 20, 4, 6);
      shadePanel(44, 20, 4, 6);
      shadePanel(48, 20, 4, 6);
      shadePanel(52, 20, 4, 6);
      fillRect(40, 25, 16, 1, A);
    } else if (item.type === "leggings") {
      // Layer 2: Waist on Body + Legs [0, 16]
      shadePanel(16, 27, 24, 5);
      fillRect(16, 27, 24, 1, A);
      fillRect(23, 27, 2, 2, L);
      // Legs UV [0, 16] (4×12×4)
      shadePanel(4, 16, 4, 4);
      shadePanel(0, 20, 4, 9);
      shadePanel(4, 20, 4, 9);
      shadePanel(8, 20, 4, 9);
      shadePanel(12, 20, 4, 9);
      fillRect(5, 23, 2, 2, L);
      fillRect(0, 28, 16, 1, O);
    } else if (item.type === "boots") {
      // Layer 1: Bottom of Legs UV [0, 16]
      shadePanel(0, 26, 4, 6);
      shadePanel(4, 26, 4, 6);
      shadePanel(8, 26, 4, 6);
      shadePanel(12, 26, 4, 6);
      fillRect(0, 26, 16, 1, A);
      fillRect(8, 16, 4, 4, O); // taban
      fillRect(5, 28, 2, 1, L);
    }
  }

  function makePackIconBlob() {
    return new Promise((resolve) => {
      const c = document.createElement("canvas");
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#181512";
      ctx.fillRect(0, 0, 128, 128);
      // Çerçeve
      ctx.strokeStyle = state.accentColor || "#d4a853";
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, 112, 112);
      ctx.fillStyle = shadeHex(state.baseColor || "#e03a4f", 0.35);
      ctx.fillRect(16, 16, 96, 96);
      // İlk eşyayı ortaya büyük çiz
      const sample = state.items[0];
      if (sample) {
        const iconC = document.createElement("canvas");
        iconC.width = 16;
        iconC.height = 16;
        drawPixelsToCanvas(iconC, sample.pixels);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(iconC, 20, 20, 88, 88);
      }
      c.toBlob((blob) => resolve(blob), "image/png");
    });
  }

  function canvasToBlob(canvas) {
    return new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
  }

  // ========================================================================
  // Bedrock JSON Üreticileri
  // ========================================================================
  function buildItemJson(ns, item) {
    const meta = TYPE_META[item.type];
    const identifier = `${ns}:${item.cleanId}`;
    const texKey = `${ns}_${item.cleanId}`;

    const components = {
      "minecraft:display_name": { value: `item.${identifier}.name` },
      "minecraft:icon": texKey,
      "minecraft:max_stack_size": 1,
      "minecraft:durability": {
        max_durability: Math.max(10, parseInt(item.durability, 10) || 100)
      },
      "minecraft:repairable": {
        repair_items: [
          { items: [item.ingredient || "minecraft:diamond"], repair_amount: "q.max_durability * 0.25" },
          { items: [identifier], repair_amount: "q.max_durability * 0.25" }
        ]
      }
    };

    if (item.foil) components["minecraft:foil"] = true;

    const enchVal = Math.max(0, parseInt(item.enchant, 10) || 0);

    if (item.type === "sword") {
      components["minecraft:hand_equipped"] = true;
      components["minecraft:can_destroy_in_creative"] = false;
      components["minecraft:damage"] = Math.max(1, parseInt(item.damage, 10) || 7);
      components["minecraft:tags"] = { tags: ["minecraft:is_sword"] };
      if (enchVal > 0) components["minecraft:enchantable"] = { slot: "sword", value: enchVal };
    } else if (item.type === "pickaxe") {
      components["minecraft:hand_equipped"] = true;
      components["minecraft:damage"] = Math.max(1, parseInt(item.damage, 10) || 5);
      components["minecraft:digger"] = {
        use_efficiency: true,
        destroy_speeds: [
          {
            block: { tags: "q.any_tag('minecraft:is_pickaxe_item_destructible')" },
            speed: Math.max(1, parseInt(item.digSpeed, 10) || 8)
          }
        ]
      };
      components["minecraft:tags"] = {
        tags: ["minecraft:is_tool", "minecraft:is_pickaxe", item.tier || "minecraft:diamond_tier"]
      };
      if (enchVal > 0) components["minecraft:enchantable"] = { slot: "pickaxe", value: enchVal };
    } else {
      components["minecraft:wearable"] = {
        slot: meta.slot,
        protection: Math.max(1, parseInt(item.protection, 10) || 3)
      };
      components["minecraft:tags"] = { tags: ["minecraft:is_armor"] };
      if (enchVal > 0) components["minecraft:enchantable"] = { slot: meta.ench, value: enchVal };
    }

    return {
      format_version: "1.20.80",
      "minecraft:item": {
        description: {
          identifier,
          menu_category: { category: "equipment", group: meta.group }
        },
        components
      }
    };
  }

  function buildRecipeJson(ns, item) {
    const meta = TYPE_META[item.type];
    const ing = item.ingredient || "minecraft:diamond";
    const key = { M: { item: ing } };
    if (meta.recipe.some((r) => r.includes("S"))) {
      key.S = { item: "minecraft:stick" };
    }
    return {
      format_version: "1.20.10",
      "minecraft:recipe_shaped": {
        description: { identifier: `${ns}:${item.cleanId}_recipe` },
        tags: ["crafting_table"],
        pattern: meta.recipe,
        key,
        unlock: [{ item: ing }],
        result: { item: `${ns}:${item.cleanId}`, count: 1 }
      }
    };
  }

  function buildAttachableJson(ns, item) {
    const meta = TYPE_META[item.type];
    return {
      format_version: "1.10.0",
      "minecraft:attachable": {
        description: {
          identifier: `${ns}:${item.cleanId}`,
          materials: {
            default: "armor",
            enchanted: "armor_enchanted"
          },
          textures: {
            default: `textures/models/armor/${item.cleanId}_${meta.layer}`,
            enchanted: "textures/misc/enchanted_actor_glint"
          },
          geometry: { default: meta.geo },
          scripts: { parent_setup: meta.vis },
          render_controllers: ["controller.render.armor"]
        }
      }
    };
  }

  function collectFilePaths(ns, cleanItems) {
    const bp = `${ns}_bp`;
    const rp = `${ns}_rp`;
    const lines = [
      `${bp}/manifest.json`,
      `${bp}/pack_icon.png`,
      `${rp}/manifest.json`,
      `${rp}/pack_icon.png`,
      `${rp}/textures/item_texture.json`,
      `${rp}/texts/languages.json`,
      `${rp}/texts/tr_TR.lang`,
      `${rp}/texts/en_US.lang`
    ];
    cleanItems.forEach((it) => {
      lines.push(`${bp}/items/${it.cleanId}.json`);
      if (it.hasRecipe) lines.push(`${bp}/recipes/${it.cleanId}.json`);
      lines.push(`${rp}/textures/items/${it.cleanId}.png`);
      if (TYPE_META[it.type].slot) {
        lines.push(`${rp}/attachables/${it.cleanId}.json`);
        lines.push(`${rp}/textures/models/armor/${it.cleanId}_${TYPE_META[it.type].layer}.png`);
      }
    });
    return lines.sort();
  }

  async function buildAndDownload() {
    if (!window.JSZip) {
      setStatus("JSZip kütüphanesi yüklenemedi. İnternet bağlantını veya reklam engelleyiciyi kontrol edip yenile.", "err");
      return;
    }
    if (!state.items.length) {
      setStatus("En az 1 eşya eklemelisin!", "err");
      return;
    }
    const btn = document.getElementById("mm-download-btn");
    btn.disabled = true;
    setStatus("Bedrock paketi (.mcaddon) oluşturuluyor...", "info");

    try {
      const ns = slugify(state.namespace || state.packName, "sryc_mod");
      const ver = parseSemver(state.version);
      const packName = (state.packName || "SRYC Mod").trim();
      const author = (state.author || "SRYC").trim();
      const desc = (state.description || `${packName} ekipman eklentisi`).trim();
      const cleanItems = uniqueIds(state.items);

      const bpUuid = uuid();
      const bpModUuid = uuid();
      const rpUuid = uuid();
      const rpModUuid = uuid();

      const bpManifest = {
        format_version: 2,
        header: {
          name: `${packName} (BP)`,
          description: desc,
          uuid: bpUuid,
          version: ver,
          min_engine_version: [1, 21, 0]
        },
        modules: [{ description: `${packName} Veri`, type: "data", uuid: bpModUuid, version: ver }],
        dependencies: [{ uuid: rpUuid, version: ver }],
        metadata: { authors: [author], product_type: "addon" }
      };

      const rpManifest = {
        format_version: 2,
        header: {
          name: `${packName} (RP)`,
          description: `${desc} — Kaynak paketi`,
          uuid: rpUuid,
          version: ver,
          min_engine_version: [1, 21, 0]
        },
        modules: [{ description: `${packName} Kaynak`, type: "resources", uuid: rpModUuid, version: ver }],
        dependencies: [{ uuid: bpUuid, version: ver }],
        metadata: { authors: [author], product_type: "addon" }
      };

      const zip = new window.JSZip();
      const bp = `${ns}_bp`;
      const rp = `${ns}_rp`;
      const iconBlob = await makePackIconBlob();

      zip.file(`${bp}/manifest.json`, JSON.stringify(bpManifest, null, 2));
      zip.file(`${bp}/pack_icon.png`, iconBlob);
      zip.file(`${rp}/manifest.json`, JSON.stringify(rpManifest, null, 2));
      zip.file(`${rp}/pack_icon.png`, iconBlob);

      const textureData = {};
      const langLines = [`pack.name=${packName}`, `pack.description=${desc}`];

      const tinyIconCanvas = document.createElement("canvas");
      tinyIconCanvas.width = 16;
      tinyIconCanvas.height = 16;
      const armorCanvas = document.createElement("canvas");
      armorCanvas.width = 64;
      armorCanvas.height = 32;

      for (const it of cleanItems) {
        zip.file(`${bp}/items/${it.cleanId}.json`, JSON.stringify(buildItemJson(ns, it), null, 2));
        if (it.hasRecipe) {
          zip.file(`${bp}/recipes/${it.cleanId}.json`, JSON.stringify(buildRecipeJson(ns, it), null, 2));
        }

        drawPixelsToCanvas(tinyIconCanvas, it.pixels);
        const itemPng = await canvasToBlob(tinyIconCanvas);
        zip.file(`${rp}/textures/items/${it.cleanId}.png`, itemPng);

        const texKey = `${ns}_${it.cleanId}`;
        textureData[texKey] = { textures: `textures/items/${it.cleanId}` };
        langLines.push(`item.${ns}:${it.cleanId}.name=${it.name}`);

        const meta = TYPE_META[it.type];
        if (meta.slot) {
          zip.file(`${rp}/attachables/${it.cleanId}.json`, JSON.stringify(buildAttachableJson(ns, it), null, 2));
          drawArmorTexture(armorCanvas, it);
          const armorPng = await canvasToBlob(armorCanvas);
          zip.file(`${rp}/textures/models/armor/${it.cleanId}_${meta.layer}.png`, armorPng);
        }
      }

      zip.file(`${rp}/textures/item_texture.json`, JSON.stringify({
        resource_pack_name: ns,
        texture_name: "atlas.items",
        texture_data: textureData
      }, null, 2));

      zip.file(`${rp}/texts/languages.json`, JSON.stringify(["tr_TR", "en_US"], null, 2));
      zip.file(`${rp}/texts/tr_TR.lang`, langLines.join("\n"));
      zip.file(`${rp}/texts/en_US.lang`, langLines.join("\n"));

      const blob = await zip.generateAsync({ type: "blob" });
      const fileName = `${ns}_v${ver.join(".")}.mcaddon`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);

      setStatus(`✔ ${fileName} oluşturuldu (${(blob.size / 1024).toFixed(1)} KB, ${cleanItems.length} eşya). Çift tıklayıp Minecraft'a aktarabilir veya Topluluğa yükleyebilirsin!`, "ok");
    } catch (err) {
      console.error("[SRYC Mod Yapıcı]", err);
      setStatus(`Paketleme hatası: ${err.message}`, "err");
    } finally {
      btn.disabled = false;
    }
  }

  // ========================================================================
  // UI Render & Event Wiring
  // ========================================================================
  function renderArmorBodyPreview(canvas, item) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Steve taban silueti (koyu nötr)
    const S = 4; // 1 px = 4 canvas px
    const fill = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x * S, y * S, w * S, h * S); };

    // Kafa (x:8..16, y:2..10)
    fill(8, 2, 8, 8, "#3e362e");
    // Gövde (x:8..16, y:10..22)
    fill(8, 10, 8, 12, "#2f2a25");
    // Kollar
    fill(4, 10, 4, 12, "#393129");
    fill(16, 10, 4, 12, "#393129");
    // Bacaklar
    fill(8, 22, 4, 10, "#26221e");
    fill(12, 22, 4, 10, "#26221e");

    if (!item || !TYPE_META[item.type].slot) return;
    const P = item.primary || "#e03a4f";
    const O = shadeHex(P, 0.34);
    const L = shadeHex(P, 1.0, 50);
    const A = item.accent || "#f5c26b";

    if (item.type === "helmet") {
      fill(7, 1, 10, 5, P); fill(7, 1, 10, 1, O); fill(8, 2, 8, 1, L);
      fill(7, 5, 2, 4, P); fill(15, 5, 2, 4, P);
      fill(11, 3, 2, 3, A);
    } else if (item.type === "chestplate") {
      fill(7, 10, 10, 11, P); fill(7, 10, 10, 1, O); fill(8, 11, 8, 1, L);
      fill(3, 10, 4, 6, P); fill(17, 10, 4, 6, P);
      fill(3, 15, 4, 1, A); fill(17, 15, 4, 1, A);
      fill(9, 13, 6, 2, A); fill(11, 15, 2, 3, A);
    } else if (item.type === "leggings") {
      fill(8, 19, 8, 3, P); fill(8, 19, 8, 1, A);
      fill(8, 22, 4, 7, P); fill(12, 22, 4, 7, P);
      fill(9, 24, 2, 2, L); fill(13, 24, 2, 2, L);
    } else if (item.type === "boots") {
      fill(7, 27, 5, 5, P); fill(12, 27, 5, 5, P);
      fill(7, 27, 5, 1, A); fill(12, 27, 5, 1, A);
      fill(7, 31, 5, 1, O); fill(12, 31, 5, 1, O);
    }
  }

  function renderRecipeGrid(item) {
    const grid = document.getElementById("mm-recipe-grid");
    const status = document.getElementById("mm-recipe-status");
    const hint = document.getElementById("mm-recipe-hint");
    if (!grid || !item) return;

    const meta = TYPE_META[item.type];
    const ingInfo = INGREDIENTS.find((x) => x.id === item.ingredient) || { short: "Ma", label: item.ingredient };
    status.textContent = item.hasRecipe ? "Aktif" : "Kapalı";

    const cells = [];
    for (let r = 0; r < 3; r++) {
      const patRow = meta.recipe[r] || "";
      for (let c = 0; c < 3; c++) {
        const ch = patRow[c] || " ";
        if (ch === "M") {
          cells.push(`<div class="mm-slot mm-slot-mat" style="--slot-c:${item.primary}" title="${ingInfo.label}">${ingInfo.short}</div>`);
        } else if (ch === "S") {
          cells.push(`<div class="mm-slot mm-slot-stick" title="Çubuk (minecraft:stick)">Çb</div>`);
        } else {
          cells.push(`<div class="mm-slot"></div>`);
        }
      }
    }
    grid.innerHTML = cells.join("");
    grid.style.opacity = item.hasRecipe ? "1" : "0.4";
    hint.textContent = item.hasRecipe
      ? `M: ${ingInfo.label}` + (meta.recipe.some((r) => r.includes("S")) ? " • Çb: Çubuk" : "")
      : "Tarif devre dışı (yalnızca komut / yaratıcı mod).";
  }

  function renderSidebar() {
    const list = document.getElementById("mm-items-list");
    const empty = document.getElementById("mm-empty-list");
    const count = document.getElementById("mm-item-count");
    count.textContent = `${state.items.length} Eşya`;

    if (!state.items.length) {
      list.innerHTML = "";
      empty.hidden = false;
      return;
    }
    empty.hidden = true;

    list.innerHTML = state.items.map((it) => {
      const meta = TYPE_META[it.type];
      const active = it.uid === selectedUid;
      const stat = it.type === "sword"
        ? `⚔ ${it.damage} hasar`
        : it.type === "pickaxe"
          ? `⛏ Hız ${it.digSpeed}`
          : `🛡 +${it.protection} zırh`;
      return `
        <button type="button" class="mm-item-row${active ? " active" : ""}" data-select-uid="${it.uid}">
          <canvas class="mm-mini-canvas" width="16" height="16" data-thumb-uid="${it.uid}"></canvas>
          <span class="mm-item-row-meta">
            <strong>${it.name.replace(/</g, "&lt;")}</strong>
            <span>${meta.label} • ${stat} • ${it.durability} dyn</span>
          </span>
        </button>
      `;
    }).join("");

    list.querySelectorAll("[data-thumb-uid]").forEach((cv) => {
      const it = state.items.find((x) => x.uid === cv.dataset.thumbUid);
      if (it) drawPixelsToCanvas(cv, it.pixels);
    });
    list.querySelectorAll("[data-select-uid]").forEach((b) => {
      b.addEventListener("click", () => {
        selectedUid = b.dataset.selectUid;
        renderAll();
      });
    });
  }

  function renderPixelEditor(item) {
    const cv = document.getElementById("mm-pixel-canvas");
    const ctx = cv.getContext("2d");
    const cell = cv.width / 16;
    ctx.clearRect(0, 0, cv.width, cv.height);

    // Dama arka plan
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? "#24201c" : "#1b1815";
        ctx.fillRect(x * cell, y * cell, cell, cell);
        if (item && item.pixels[y * 16 + x]) {
          ctx.fillStyle = item.pixels[y * 16 + x];
          ctx.fillRect(x * cell, y * cell, cell, cell);
        }
      }
    }
    // İnce ızgara
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    for (let i = 1; i < 16; i++) {
      ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, cv.height); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * cell); ctx.lineTo(cv.width, i * cell); ctx.stroke();
    }
  }

  function renderEditor() {
    const panel = document.getElementById("mm-editor-panel");
    const it = selectedItem();
    if (!it) {
      panel.style.opacity = "0.45";
      panel.style.pointerEvents = "none";
      document.getElementById("mm-editor-title").textContent = "Eşya Seçilmedi";
      return;
    }
    panel.style.opacity = "1";
    panel.style.pointerEvents = "auto";

    const meta = TYPE_META[it.type];
    document.getElementById("mm-editor-type-badge").textContent = meta.label;
    document.getElementById("mm-editor-title").textContent = it.name;
    document.getElementById("mm-item-name").value = it.name;
    document.getElementById("mm-item-id").value = it.id;
    document.getElementById("mm-item-type").value = it.type;
    document.getElementById("mm-item-durability").value = it.durability;
    document.getElementById("mm-item-enchant").value = it.enchant;
    document.getElementById("mm-item-damage").value = it.damage;
    document.getElementById("mm-item-dig-speed").value = it.digSpeed;
    document.getElementById("mm-item-tier").value = it.tier || "minecraft:diamond_tier";
    document.getElementById("mm-item-protection").value = it.protection;
    document.getElementById("mm-item-ingredient").value = it.ingredient;
    document.getElementById("mm-item-recipe").checked = Boolean(it.hasRecipe);
    document.getElementById("mm-item-foil").checked = Boolean(it.foil);
    document.getElementById("mm-item-primary").value = it.primary;
    document.getElementById("mm-item-accent").value = it.accent;

    document.getElementById("mm-field-damage").hidden = !(it.type === "sword" || it.type === "pickaxe");
    document.getElementById("mm-field-dig-speed").hidden = it.type !== "pickaxe";
    document.getElementById("mm-field-tier").hidden = it.type !== "pickaxe";
    document.getElementById("mm-field-protection").hidden = !meta.slot;

    drawPixelsToCanvas(document.getElementById("mm-preview-icon"), it.pixels);
    renderPixelEditor(it);
    renderRecipeGrid(it);

    const armorBox = document.getElementById("mm-armor-preview-box");
    armorBox.hidden = !meta.slot;
    if (meta.slot) {
      drawArmorTexture(document.getElementById("mm-armor-uv-canvas"), it);
      renderArmorBodyPreview(document.getElementById("mm-armor-body-canvas"), it);
      document.getElementById("mm-armor-uv-label").textContent = `Katman ${meta.layer} (64×32)`;
    }
  }

  function renderExportSummary() {
    const ns = slugify(state.namespace || state.packName, "sryc_mod");
    const ver = parseSemver(state.version).join(".");
    const cleanItems = uniqueIds(state.items);
    const recipes = cleanItems.filter((x) => x.hasRecipe).length;
    const armors = cleanItems.filter((x) => TYPE_META[x.type].slot).length;
    const sampleId = cleanItems[0]?.cleanId || "yakut_kilic";

    document.getElementById("mm-id-sample").textContent = `${ns}:${sampleId}`;
    document.getElementById("mm-export-stats").innerHTML = `
      <span class="meta-pill meta-pill-game">${cleanItems.length} Eşya</span>
      <span class="meta-pill">${recipes} Tarif</span>
      <span class="meta-pill">${armors} Zırh Kaplaması</span>
      <span class="meta-pill">BP + RP Paket</span>
    `;
    document.getElementById("mm-export-filename").textContent = `Çıktı dosyası: ${ns}_v${ver}.mcaddon`;

    const tree = document.getElementById("mm-file-tree");
    if (!tree.hidden) {
      tree.textContent = collectFilePaths(ns, cleanItems).join("\n");
    }
  }

  function renderAll() {
    renderSidebar();
    renderEditor();
    renderExportSummary();
    saveState();
  }

  function initSelects() {
    const opts = INGREDIENTS.map((i) => `<option value="${i.id}">${i.label}</option>`).join("");
    document.getElementById("mm-item-ingredient").innerHTML = opts;
    document.getElementById("mm-pack-material").innerHTML = opts;

    const palWrap = document.getElementById("mm-palettes");
    palWrap.innerHTML = PALETTES.map((p, idx) => `
      <button type="button" class="mm-pal-btn" data-pal-idx="${idx}" title="${p.name}">
        <span class="mm-pal-dot" style="background:${p.primary}"></span>
        <span>${p.name}</span>
      </button>
    `).join("");

    palWrap.querySelectorAll("[data-pal-idx]").forEach((b) => {
      b.addEventListener("click", () => {
        const p = PALETTES[parseInt(b.dataset.palIdx, 10)];
        state.baseColor = p.primary;
        state.accentColor = p.accent;
        state.packMaterial = p.ing;
        state.packName = `${p.name} Ekipmanları`;
        state.namespace = p.ns;
        document.getElementById("mm-pack-name").value = state.packName;
        document.getElementById("mm-namespace").value = state.namespace;
        document.getElementById("mm-base-color").value = p.primary;
        document.getElementById("mm-accent-color").value = p.accent;
        document.getElementById("mm-pack-material").value = p.ing;
        document.getElementById("mm-brush-color").value = shadeHex(p.primary, 1.0, 28);
        renderExportSummary();
        saveState();
      });
    });
  }

  function bindPixelCanvas() {
    const cv = document.getElementById("mm-pixel-canvas");

    function paintAt(e, rightClick = false) {
      const it = selectedItem();
      if (!it) return;
      const rect = cv.getBoundingClientRect();
      const x = Math.floor(((e.clientX - rect.left) / rect.width) * 16);
      const y = Math.floor(((e.clientY - rect.top) / rect.height) * 16);
      if (x < 0 || x >= 16 || y < 0 || y >= 16) return;
      const idx = y * 16 + x;

      if (rightClick || activeTool === "eraser") {
        it.pixels[idx] = "";
      } else if (activeTool === "pick") {
        if (it.pixels[idx]) document.getElementById("mm-brush-color").value = it.pixels[idx];
        return;
      } else {
        it.pixels[idx] = document.getElementById("mm-brush-color").value;
      }
      renderPixelEditor(it);
      drawPixelsToCanvas(document.getElementById("mm-preview-icon"), it.pixels);
      const thumb = document.querySelector(`[data-thumb-uid="${it.uid}"]`);
      if (thumb) drawPixelsToCanvas(thumb, it.pixels);
      saveState();
    }

    cv.addEventListener("contextmenu", (e) => e.preventDefault());
    cv.addEventListener("pointerdown", (e) => {
      isDrawing = true;
      cv.setPointerCapture?.(e.pointerId);
      paintAt(e, e.button === 2);
    });
    cv.addEventListener("pointermove", (e) => {
      if (isDrawing) paintAt(e, e.buttons === 2);
    });
    window.addEventListener("pointerup", () => { isDrawing = false; });

    document.querySelectorAll(".mm-tool-btn").forEach((b) => {
      b.addEventListener("click", () => {
        activeTool = b.dataset.tool;
        document.querySelectorAll(".mm-tool-btn").forEach((x) => x.classList.toggle("active", x === b));
      });
    });
  }

  function bindEvents() {
    // Pack fields
    const packNameEl = document.getElementById("mm-pack-name");
    const nsEl = document.getElementById("mm-namespace");
    const authorEl = document.getElementById("mm-author");
    const descEl = document.getElementById("mm-description");
    const verEl = document.getElementById("mm-version");
    const baseEl = document.getElementById("mm-base-color");
    const accEl = document.getElementById("mm-accent-color");
    const matEl = document.getElementById("mm-pack-material");

    packNameEl.value = state.packName;
    nsEl.value = state.namespace;
    authorEl.value = state.author;
    descEl.value = state.description;
    verEl.value = state.version;
    baseEl.value = state.baseColor;
    accEl.value = state.accentColor;
    matEl.value = state.packMaterial;

    packNameEl.addEventListener("input", () => { state.packName = packNameEl.value; renderExportSummary(); saveState(); });
    nsEl.addEventListener("input", () => { state.namespace = nsEl.value; renderExportSummary(); saveState(); });
    authorEl.addEventListener("input", () => { state.author = authorEl.value; saveState(); });
    descEl.addEventListener("input", () => { state.description = descEl.value; saveState(); });
    verEl.addEventListener("input", () => { state.version = verEl.value; renderExportSummary(); saveState(); });
    baseEl.addEventListener("input", () => { state.baseColor = baseEl.value; saveState(); });
    accEl.addEventListener("input", () => { state.accentColor = accEl.value; saveState(); });
    matEl.addEventListener("change", () => { state.packMaterial = matEl.value; saveState(); });

    // Tam Set Oluştur (6 eşya)
    document.getElementById("mm-generate-set-btn").addEventListener("click", () => {
      if (state.items.length && !confirm("Mevcut liste yeni 6 parçalı set ile değiştirilsin mi?")) return;
      const word = (state.packName || "Özel").trim().split(/\s+/)[0] || "Özel";
      const ns = slugify(state.namespace || word, "sryc");
      state.namespace = ns;
      nsEl.value = ns;
      state.items = ["sword", "pickaxe", "helmet", "chestplate", "leggings", "boots"].map((t) =>
        makeItem(t, word, ns, state.baseColor, state.accentColor, state.packMaterial)
      );
      selectedUid = state.items[0].uid;
      setStatus(`✔ "${word}" tam seti (kılıç, kazma ve 4 zırh parçası) oluşturuldu!`, "ok");
      renderAll();
    });

    // Tekil eşya ekleme
    document.querySelectorAll("[data-add-type]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const type = btn.dataset.addType;
        const word = (state.packName || "Özel").trim().split(/\s+/)[0] || "Özel";
        const item = makeItem(type, word, state.namespace, state.baseColor, state.accentColor, state.packMaterial);
        state.items.push(item);
        selectedUid = item.uid;
        renderAll();
      });
    });

    // Item editor fields
    const bindField = (id, key, isNum = false) => {
      document.getElementById(id).addEventListener("input", (e) => {
        const it = selectedItem();
        if (!it) return;
        it[key] = isNum ? (parseInt(e.target.value, 10) || 0) : e.target.value;
        if (key === "name") document.getElementById("mm-editor-title").textContent = it.name;
        renderSidebar();
        renderExportSummary();
        saveState();
      });
    };
    bindField("mm-item-name", "name");
    bindField("mm-item-id", "id");
    bindField("mm-item-durability", "durability", true);
    bindField("mm-item-enchant", "enchant", true);
    bindField("mm-item-damage", "damage", true);
    bindField("mm-item-dig-speed", "digSpeed", true);
    bindField("mm-item-protection", "protection", true);

    document.getElementById("mm-item-tier").addEventListener("change", (e) => {
      const it = selectedItem(); if (!it) return;
      it.tier = e.target.value; saveState();
    });

    document.getElementById("mm-item-type").addEventListener("change", (e) => {
      const it = selectedItem(); if (!it) return;
      const newType = e.target.value;
      const st = DEFAULT_STATS[newType];
      it.type = newType;
      it.damage = st.damage; it.digSpeed = st.digSpeed; it.protection = st.protection; it.durability = st.durability;
      it.pixels = generateTemplatePixels(newType, it.primary, it.accent);
      renderAll();
    });

    document.getElementById("mm-item-ingredient").addEventListener("change", (e) => {
      const it = selectedItem(); if (!it) return;
      it.ingredient = e.target.value;
      renderRecipeGrid(it);
      saveState();
    });

    document.getElementById("mm-item-recipe").addEventListener("change", (e) => {
      const it = selectedItem(); if (!it) return;
      it.hasRecipe = e.target.checked;
      renderRecipeGrid(it);
      renderExportSummary();
      saveState();
    });

    document.getElementById("mm-item-foil").addEventListener("change", (e) => {
      const it = selectedItem(); if (!it) return;
      it.foil = e.target.checked;
      saveState();
    });

    document.getElementById("mm-item-primary").addEventListener("input", (e) => {
      const it = selectedItem(); if (!it) return;
      it.primary = e.target.value;
      if (TYPE_META[it.type].slot) {
        drawArmorTexture(document.getElementById("mm-armor-uv-canvas"), it);
        renderArmorBodyPreview(document.getElementById("mm-armor-body-canvas"), it);
      }
      renderRecipeGrid(it);
      saveState();
    });

    document.getElementById("mm-item-accent").addEventListener("input", (e) => {
      const it = selectedItem(); if (!it) return;
      it.accent = e.target.value;
      if (TYPE_META[it.type].slot) {
        drawArmorTexture(document.getElementById("mm-armor-uv-canvas"), it);
        renderArmorBodyPreview(document.getElementById("mm-armor-body-canvas"), it);
      }
      saveState();
    });

    document.getElementById("mm-recolor-item-btn").addEventListener("click", () => {
      const it = selectedItem(); if (!it) return;
      it.pixels = generateTemplatePixels(it.type, it.primary, it.accent);
      renderAll();
    });

    document.getElementById("mm-reset-tex-btn").addEventListener("click", () => {
      const it = selectedItem(); if (!it) return;
      it.pixels = generateTemplatePixels(it.type, it.primary, it.accent);
      renderAll();
    });

    document.getElementById("mm-dup-item-btn").addEventListener("click", () => {
      const it = selectedItem(); if (!it) return;
      const copy = { ...it, uid: uuid(), name: `${it.name} (2)`, id: `${it.id}_2`, pixels: [...it.pixels] };
      state.items.push(copy);
      selectedUid = copy.uid;
      renderAll();
    });

    document.getElementById("mm-del-item-btn").addEventListener("click", () => {
      const it = selectedItem(); if (!it) return;
      state.items = state.items.filter((x) => x.uid !== it.uid);
      selectedUid = state.items[0]?.uid || null;
      renderAll();
    });

    document.getElementById("mm-download-btn").addEventListener("click", buildAndDownload);

    document.getElementById("mm-toggle-tree-btn").addEventListener("click", (e) => {
      const tree = document.getElementById("mm-file-tree");
      tree.hidden = !tree.hidden;
      e.target.textContent = tree.hidden ? "Dosya Ağacını Göster" : "Dosya Ağacını Gizle";
      renderExportSummary();
    });
  }

  function boot() {
    initSelects();
    bindPixelCanvas();
    bindEvents();
    renderAll();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
