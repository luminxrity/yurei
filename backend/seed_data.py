TOP = ["XS", "S", "M", "L", "XL", "XXL"]
BOTTOM = ["28", "30", "32", "34", "36"]
ONE = ["TU"]


def lg(slug):
    return {"front": f"/assets/legacy-hd/{slug}-front.webp", "back": f"/assets/legacy-hd/{slug}-back.webp", "side": ""}


def es(name, color, sides=("face", "dos", "profil")):
    m = {"face": "front", "dos": "back", "profil": "side"}
    out = {"front": "", "back": "", "side": ""}
    for s in sides:
        out[m[s]] = f"/assets/essential/{name}-{color}-{s}.webp"
    return out


def cw(key, label, base, accent, logo, images):
    return {"key": key, "label": label, "base": base, "accent": accent, "logo": logo, "images": images}


COLLECTIONS = [
    {"slug": "essential", "code": "D04", "name": "Édition Essential", "tagline": "Noir. Blanc. Rien de plus.",
     "description": "Les fondamentaux YUREI en deux teintes : pull, tee, cargo et accessoires brodés XR.",
     "status": "available", "order": 0, "cover": "/assets/looks/essential-femme.webp", "accent": "#e8e4df"},
    {"slug": "essentiels", "code": "D01", "name": "Essentiels", "tagline": "Le premier souffle.",
     "description": "Le drop fondateur : molletons épais, broderies ton sur ton.",
     "status": "available", "order": 1, "cover": "/assets/looks/essentiels-femme.webp", "accent": "#7a1f2b"},
    {"slug": "shinobi", "code": "D02", "name": "Shinobi", "tagline": "Se fondre dans la nuit.",
     "description": "Noir délavé, surpiqûres bordeaux, pièces techniques.",
     "status": "available", "order": 2, "cover": "/assets/looks/shinobi-femme.webp", "accent": "#a31d36"},
    {"slug": "tsuki", "code": "D03", "name": "Tsuki", "tagline": "Les deux faces de la lune.",
     "description": "Écru et charbon, panneaux courbes et contrastés.",
     "status": "early_access", "order": 3, "cover": "/assets/looks/tsuki-femme.webp", "accent": "#d8d5d1"},
]

P = []


def add(slug, name, col, cat, kind, price, desc, sizes, size_kind, colorways, order):
    P.append({"slug": slug, "name": name, "collection": col, "category": cat, "kind": kind, "price": price,
              "description": desc, "sizes": sizes, "size_kind": size_kind, "colorways": colorways,
              "available": True, "early_access": False, "order": order})


W, B, R = "#efede9", "#141414", "#8e1b2e"
add("pull-essential", "Pull Essential", "essential", "Pulls", "crew", 89.0,
    "Pull col rond épais, XR brodé poitrine, poignets bande YUREI.", TOP, "top",
    [cw("noir", "Noir", B, "#1c1c1c", "#d9d6d2", es("pull", "noir")), cw("blanc", "Blanc", W, "#e4e2de", "#1a1a1a", es("pull", "blanc"))], 0)
add("tee-essential", "Tee Essential", "essential", "T-shirts", "tee", 49.0,
    "T-shirt boxy, XR brodé poitrine, bandes YUREI sur les épaules.", TOP, "top",
    [cw("noir", "Noir", B, "#e9e6e2", "#d9d6d2", es("tee", "noir")), cw("blanc", "Blanc", W, "#141414", "#1a1a1a", es("tee", "blanc"))], 1)
add("cargo-essential", "Cargo Essential", "essential", "Pantalons", "cargo", 119.0,
    "Cargo droit, poches à rabat, zips chevilles, XR brodé hanche.", BOTTOM, "bottom",
    [cw("noir", "Noir", B, "#2a2a2a", "#d9d6d2", es("cargo", "noir")), cw("blanc", "Blanc", "#e6e1d8", "#151515", "#1a1a1a", es("cargo", "blanc"))], 2)
add("bonnet-essential", "Bonnet Essential", "essential", "Accessoires", "beanie", 39.0,
    "Bonnet côtelé à revers, XR brodé et wordmark YUREI.", ONE, "one",
    [cw("noir", "Noir", B, "#1c1c1c", "#d9d6d2", es("bonnet", "noir", ("face",))), cw("blanc", "Blanc", W, "#e4e2de", "#1a1a1a", es("bonnet", "blanc", ("face",)))], 3)
add("casquette-essential", "Casquette Essential", "essential", "Accessoires", "cap", 45.0,
    "Casquette six pans, XR brodé en relief, YUREI sur le côté.", ONE, "one",
    [cw("noir", "Noir", B, "#1c1c1c", "#d9d6d2", es("casquette", "noir", ("face", "profil"))), cw("blanc", "Blanc", W, "#e4e2de", "#1a1a1a", es("casquette", "blanc", ("face", "profil")))], 4)
add("mitaines-essential", "Mitaines Essential", "essential", "Accessoires", "mitts", 35.0,
    "Mitaines en maille, doigts ouverts, XR brodé sur le dos de la main.", ONE, "one",
    [cw("noir", "Noir", B, "#1c1c1c", "#d9d6d2", es("mitaines", "noir", ("face",))), cw("blanc", "Blanc", W, "#e4e2de", "#1a1a1a", es("mitaines", "blanc", ("face",)))], 5)

add("ghost-hoodie", "Hoodie Ghost Écru", "essentiels", "Hoodies", "hoodie", 99.0,
    "Hoodie oversize écru, monogramme XR brodé ton sur ton. Molleton épais, poche kangourou.", TOP, "top",
    [cw("ecru", "Écru", "#dcd8d1", "#cfcac2", "#bdb7ae", lg("ghost-hoodie"))], 0)
add("kage-tee", "Tee Kage Bordeaux", "essentiels", "T-shirts", "tee", 45.0,
    "T-shirt boxy bordeaux, XR brodé en relief dans le dos, wordmark YUREI au col.", TOP, "top",
    [cw("bordeaux", "Bordeaux", "#5e1a22", "#5e1a22", "#7a2a33", lg("kage-tee"))], 1)
add("sumi-crew", "Crewneck Sumi Anthracite", "essentiels", "Sweats", "crew", 85.0,
    "Crewneck délavé anthracite, coupe épaule tombante, étiquette XR tissée.", TOP, "top",
    [cw("anthracite", "Anthracite", "#3c3c3d", "#353536", "#bdbdbd", lg("sumi-crew"))], 2)
add("shinobi-jacket", "Veste Shinobi Noire", "shinobi", "Vestes", "jacket", 149.0,
    "Veste zippée col montant, surpiqûres bordeaux, logo XR YUREI au dos.", TOP, "top",
    [cw("noir", "Noir", "#1d1d1f", R, "#d9d6d2", lg("shinobi-jacket"))], 0)
add("onryo-hoodie", "Hoodie Onryo Noir", "shinobi", "Hoodies", "hoodie", 109.0,
    "Hoodie noir délavé à découpes surpiquées bordeaux, cordons métal.", TOP, "top",
    [cw("noir", "Noir", "#232325", R, "#d9d6d2", lg("onryo-hoodie"))], 1)
add("ronin-pant", "Cargo Ronin Noir", "shinobi", "Pantalons", "cargo", 115.0,
    "Pantalon à genoux articulés, poches zippées, chevilles à cordon.", BOTTOM, "bottom",
    [cw("noir", "Noir", "#262628", R, "#d9d6d2", lg("ronin-pant"))], 2)
add("tsuki-hoodie", "Hoodie Tsuki Bicolore", "tsuki", "Hoodies", "hoodie", 95.0,
    "Hoodie écru à empiècements charbon, logo XR YUREI au dos.", TOP, "top",
    [cw("ecru-charbon", "Écru / Charbon", "#dcd8d1", "#3a3a3b", "#3a3a3b", lg("tsuki-hoodie"))], 0)
add("tsuki-tee", "Tee Tsuki Bicolore", "tsuki", "T-shirts", "tee", 49.0,
    "T-shirt oversize écru à panneaux contrastés, XR poitrine.", TOP, "top",
    [cw("ecru-charbon", "Écru / Charbon", "#dcd8d1", "#3a3a3b", "#3a3a3b", lg("tsuki-tee"))], 1)
add("tsuki-pant", "Pantalon Tsuki Bicolore", "tsuki", "Pantalons", "jogger", 89.0,
    "Jogging large à panneaux courbes charbon, poche arrière plaquée.", BOTTOM, "bottom",
    [cw("ecru-charbon", "Écru / Charbon", "#dcd8d1", "#3a3a3b", "#3a3a3b", lg("tsuki-pant"))], 2)

STYLE = {"tee-essential": "stripes", "pull-essential": "stripes", "shinobi-jacket": "seams", "onryo-hoodie": "seams",
         "ronin-pant": "seams", "tsuki-hoodie": "bicolor", "tsuki-tee": "bicolor", "tsuki-pant": "bicolor"}
LOGO = {"ghost-hoodie": "center", "kage-tee": "back", "shinobi-jacket": "left+back", "tsuki-hoodie": "left+back",
        "pull-essential": "left+back", "tee-essential": "left+back"}
for _p in P:
    _p["style"] = STYLE.get(_p["slug"], "plain")
    _p["logo_place"] = LOGO.get(_p["slug"], "left")

PRODUCTS = P

# Phase 3 lookbook (assets.md, user-validated)
LOOKS = [
 {
  "n": 1,
  "collection": "essential",
  "model": "femme",
  "order": 0,
  "image": "/assets/looks/essential-femme.webp",
  "pieces": [
   {
    "slug": "tee-essential",
    "color": "blanc"
   },
   {
    "slug": "cargo-essential",
    "color": "noir"
   }
  ]
 },
 {
  "n": 2,
  "collection": "essential",
  "model": "homme",
  "order": 1,
  "image": "/assets/looks/essential-homme.webp",
  "pieces": [
   {
    "slug": "pull-essential",
    "color": "noir"
   },
   {
    "slug": "cargo-essential",
    "color": "noir"
   },
   {
    "slug": "bonnet-essential",
    "color": "noir"
   }
  ]
 },
 {
  "n": 3,
  "collection": "essentiels",
  "model": "femme",
  "order": 2,
  "image": "/assets/looks/essentiels-femme.webp",
  "pieces": [
   {
    "slug": "ghost-hoodie",
    "color": "ecru"
   },
   {
    "slug": "cargo-essential",
    "color": "noir"
   }
  ]
 },
 {
  "n": 4,
  "collection": "essentiels",
  "model": "homme",
  "order": 3,
  "image": "/assets/looks/essentiels-homme.webp",
  "pieces": [
   {
    "slug": "kage-tee",
    "color": "bordeaux"
   },
   {
    "slug": "ronin-pant",
    "color": "noir"
   }
  ]
 },
 {
  "n": 5,
  "collection": "shinobi",
  "model": "femme",
  "order": 4,
  "image": "/assets/looks/shinobi-femme.webp",
  "pieces": [
   {
    "slug": "shinobi-jacket",
    "color": "noir"
   },
   {
    "slug": "ronin-pant",
    "color": "noir"
   }
  ]
 },
 {
  "n": 6,
  "collection": "shinobi",
  "model": "homme",
  "order": 5,
  "image": "/assets/looks/shinobi-homme.webp",
  "pieces": [
   {
    "slug": "onryo-hoodie",
    "color": "noir"
   },
   {
    "slug": "ronin-pant",
    "color": "noir"
   }
  ]
 },
 {
  "n": 7,
  "collection": "tsuki",
  "model": "femme",
  "order": 6,
  "image": "/assets/looks/tsuki-femme.webp",
  "pieces": [
   {
    "slug": "tsuki-tee",
    "color": "ecru-charbon"
   },
   {
    "slug": "tsuki-pant",
    "color": "ecru-charbon"
   }
  ]
 },
 {
  "n": 8,
  "collection": "tsuki",
  "model": "homme",
  "order": 7,
  "image": "/assets/looks/tsuki-homme.webp",
  "pieces": [
   {
    "slug": "tsuki-hoodie",
    "color": "ecru-charbon"
   },
   {
    "slug": "tsuki-pant",
    "color": "ecru-charbon"
   }
  ]
 }
]

# seed covers replaced by the femme look (admin uploads are kept)
OLD_SEED_COVERS = ["/assets/essential/edition.webp", "/assets/legacy/ghost-hoodie-front.webp", "/assets/legacy/shinobi-jacket-front.webp", "/assets/legacy/tsuki-hoodie-front.webp"]
