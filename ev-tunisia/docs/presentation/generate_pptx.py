# -*- coding: utf-8 -*-
"""Génère la présentation PowerPoint EV Tunisia (docs/presentation/EV-Tunisia.pptx)."""

from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

INK = RGBColor(0x0B, 0x2A, 0x3A)
INK2 = RGBColor(0x12, 0x3B, 0x4F)
SEA = RGBColor(0x0E, 0x7C, 0x86)
SEA_LIGHT = RGBColor(0x0E, 0x9F, 0x8E)
AMBER = RGBColor(0xF2, 0xA2, 0x27)
CORAL = RGBColor(0xE0, 0x5A, 0x33)
PAPER = RGBColor(0xF1, 0xF5, 0xF5)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
TEXT = RGBColor(0x17, 0x32, 0x3F)
SOFT = RGBColor(0x5D, 0x70, 0x78)
LINE = RGBColor(0xDF, 0xE7, 0xE7)

FONT = "Segoe UI"
SLIDE_W = Inches(13.333)
SLIDE_H = Inches(7.5)

prs = Presentation()
prs.slide_width = SLIDE_W
prs.slide_height = SLIDE_H
BLANK = prs.slide_layouts[6]


# ---------------------------------------------------------------- helpers
def rect(slide, x, y, w, h, color, line=None):
    shp = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, x, y, w, h)
    shp.fill.solid()
    shp.fill.fore_color.rgb = color
    if line is None:
        shp.line.fill.background()
    else:
        shp.line.color.rgb = line
        shp.line.width = Pt(0.75)
    shp.shadow.inherit = False
    return shp


def textbox(slide, x, y, w, h, anchor=MSO_ANCHOR.TOP):
    box = slide.shapes.add_textbox(x, y, w, h)
    tf = box.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    return tf


def para(tf, text, size=16, color=TEXT, bold=False, first=False, space_after=8,
         align=PP_ALIGN.LEFT, font=FONT, italic=False):
    p = tf.paragraphs[0] if first else tf.add_paragraph()
    p.alignment = align
    p.space_after = Pt(space_after)
    run = p.add_run()
    run.text = text
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.italic = italic
    run.font.color.rgb = color
    run.font.name = font
    return p


def slide_base(title, kicker=None, bg=WHITE):
    s = prs.slides.add_slide(BLANK)
    rect(s, 0, 0, SLIDE_W, SLIDE_H, bg)
    rect(s, 0, 0, Inches(0.16), SLIDE_H, AMBER)
    tf = textbox(s, Inches(0.7), Inches(0.42), Inches(11.9), Inches(1.0))
    if kicker:
        para(tf, kicker, size=12, color=SEA, bold=True, first=True, space_after=2)
        para(tf, title, size=30, color=INK, bold=True, space_after=0)
    else:
        para(tf, title, size=30, color=INK, bold=True, first=True, space_after=0)
    rect(s, Inches(0.72), Inches(1.52), Inches(1.6), Pt(3), SEA)
    return s


def bullets(slide, items, x=Inches(0.72), y=Inches(1.85), w=Inches(11.6), h=Inches(5.0),
            size=16, gap=10):
    tf = textbox(slide, x, y, w, h)
    for i, item in enumerate(items):
        if isinstance(item, tuple):
            text, level = item
        else:
            text, level = item, 0
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.space_after = Pt(gap)
        p.level = level
        run = p.add_run()
        prefix = "▸  " if level == 0 else "–  "
        run.text = prefix + text
        run.font.size = Pt(size if level == 0 else size - 2)
        run.font.color.rgb = TEXT if level == 0 else SOFT
        run.font.name = FONT
        run.font.bold = level == 0 and text.endswith(":")
    return tf


def footer(slide, number, label="EV Tunisia"):
    tf = textbox(slide, Inches(0.72), Inches(6.95), Inches(11.9), Inches(0.4))
    p = tf.paragraphs[0]
    run = p.add_run()
    run.text = f"{label}  ·  {number}"
    run.font.size = Pt(10)
    run.font.color.rgb = SOFT
    run.font.name = FONT


def kpi_cards(slide, cards, y=Inches(1.95), h=Inches(1.5)):
    n = len(cards)
    gap = Inches(0.25)
    total_w = Inches(11.9)
    w = Emu(int((total_w - gap * (n - 1)) / n))
    x = Inches(0.72)
    for value, label in cards:
        card = rect(slide, x, y, w, h, PAPER, line=LINE)
        rect(slide, x, y, w, Pt(4), SEA)
        tf = card.text_frame
        tf.word_wrap = True
        tf.margin_left = Inches(0.16)
        tf.margin_top = Inches(0.16)
        para(tf, value, size=26, color=INK, bold=True, first=True, space_after=2)
        para(tf, label, size=12, color=SOFT, space_after=0)
        x = Emu(int(x + w + gap))


def two_columns(slide, left_title, left_items, right_title, right_items,
                y=Inches(1.9), h=Inches(4.8)):
    for x, title, items in (
        (Inches(0.72), left_title, left_items),
        (Inches(6.9), right_title, right_items),
    ):
        tf = textbox(slide, x, y, Inches(5.7), h)
        para(tf, title, size=17, color=SEA, bold=True, first=True, space_after=10)
        for item in items:
            para(tf, item, size=14.5, color=TEXT, space_after=8)


def table_slide(rows, headers, col_widths=None, x=Inches(0.72), y=Inches(1.9),
                w=Inches(11.9), row_h=0.42, font_size=13):
    shape = prs.slides[-1].shapes.add_table(len(rows) + 1, len(headers), x, y, w,
                                            Inches(row_h * (len(rows) + 1)))
    table = shape.table
    if col_widths:
        for i, cw in enumerate(col_widths):
            table.columns[i].width = Inches(cw)
    for j, head in enumerate(headers):
        cell = table.cell(0, j)
        cell.text = head
        cell.fill.solid()
        cell.fill.fore_color.rgb = INK
        p = cell.text_frame.paragraphs[0]
        p.runs[0].font.size = Pt(font_size)
        p.runs[0].font.bold = True
        p.runs[0].font.color.rgb = WHITE
        p.runs[0].font.name = FONT
    for i, row in enumerate(rows, start=1):
        for j, val in enumerate(row):
            cell = table.cell(i, j)
            cell.text = str(val)
            cell.fill.solid()
            cell.fill.fore_color.rgb = WHITE if i % 2 else PAPER
            p = cell.text_frame.paragraphs[0]
            p.runs[0].font.size = Pt(font_size)
            p.runs[0].font.color.rgb = TEXT
            p.runs[0].font.name = FONT
    return table


# ============================================================ 1. Titre
s = prs.slides.add_slide(BLANK)
rect(s, 0, 0, SLIDE_W, SLIDE_H, INK)
rect(s, 0, Inches(6.9), SLIDE_W, Inches(0.6), INK2)
rect(s, Inches(0.9), Inches(2.05), Inches(1.9), Pt(5), AMBER)

tf = textbox(s, Inches(0.9), Inches(2.35), Inches(11), Inches(2.6))
para(tf, "EV TUNISIA", size=66, color=WHITE, bold=True, first=True, space_after=6)
para(tf, "Localisation et gestion des bornes de recharge",
     size=26, color=AMBER, bold=True, space_after=2)
para(tf, "pour voitures électriques en Tunisie", size=26, color=AMBER, bold=True, space_after=18)
para(tf, "Application web React JS  ·  Carte interactive · Recherche · Filtres · Statistiques",
     size=15, color=RGBColor(0x9F, 0xB4, 0xBB), space_after=0)

tf = textbox(s, Inches(0.9), Inches(6.98), Inches(11.5), Inches(0.45))
para(tf, "Projet de développement web  ·  Présentation générale", size=13,
     color=RGBColor(0x7F, 0x97, 0x9F), first=True, space_after=0)

# ============================================================ 2. Contexte
s = slide_base("Contexte & problématique", kicker="01 · INTRODUCTION")
bullets(s, [
    "L'essor de la mobilité électrique impose de nouvelles besoins d'information :",
    ("Où se trouve la borne de recharge la plus proche ?", 1),
    ("Est-elle disponible, occupée ou en maintenance ?", 1),
    ("Quelle est sa puissance, son tarif, ses connecteurs ?", 1),
    "En Tunisie, l'information est dispersée entre plusieurs opérateurs (STEG, acteurs privés).",
    "Aucune plateforme centralisée ne permet aujourd'hui de consulter le réseau national entre les régions.",
    "➡  EV Tunisia centralise l'information : une seule interface pour localiser, rechercher et analyser les bornes du pays.",
])
footer(s, "2")

# ============================================================ 3. Objectifs
s = slide_base("Objectifs du projet", kicker="02 · OBJECTIFS")
kpi_cards(s, [
    ("6", "objectifs fonctionnels"),
    ("4", "modules principaux"),
    ("36", "bornes de démonstration"),
    ("24", "villes tunisiennes"),
])
bullets(s, [
    "Visualiser les bornes sur une carte interactive de la Tunisie.",
    "Consulter la liste des bornes disponibles.",
    "Rechercher une borne par son nom ou sa ville.",
    "Filtrer les bornes selon leur disponibilité (et la puissance, la ville).",
    "Consulter les caractéristiques techniques de chaque borne.",
    "Afficher et calculer automatiquement les statistiques du réseau avec map(), filter() et reduce().",
], y=Inches(3.75), size=15.5, gap=9)
footer(s, "3")

# ============================================================ 4. Architecture
s = slide_base("Architecture de l'application", kicker="03 · SYSTÈME")
two_columns(
    s,
    "Les 4 modules",
    [
        "01  Carte — carte Leaflet de la Tunisie, marqueurs par statut",
        "02  Bornes — tableau triable de toutes les stations",
        "03  Recherche — recherche texte + filtres combinés",
        "04  Statistiques — indicateurs et graphiques en direct",
        "",
        "Volet transversal : barre de filtres partagée (recherche, ville, disponibilité, puissance).",
    ],
    "Structure React",
    [
        "App.jsx — état global : vue, filtres, borne sélectionnée",
        "data/stations.js — source unique de données",
        "utils/stats.js — toute la logique map / filter / reduce",
        "components/ — 8 composants présentationnels",
        "",
        "Un seul filtrage unique et partagé par toutes les vues → cohérence garantie.",
    ],
)
footer(s, "4")

# ============================================================ 5. Carte
s = slide_base("Module 01 — Carte interactive", kicker="04 · MODULES")
two_columns(
    s,
    "Fonctionnalités",
    [
        "Carte Leaflet centrée sur la Tunisie (tuiles CARTO / OpenStreetMap)",
        "Marqueurs colorés par statut : disponible, occupée, maintenance, hors service",
        "Popup résumé : connecteurs, puissance, tarif, horaires, opérateur",
        "Bouton « Voir le détail » vers la fiche complète",
        "Zoom automatique sur les résultats filtrés",
        "Légende des statuts + état vide si aucun résultat",
    ],
    "Technique",
    [
        "Leaflet.js, marqueurs personnalisés en divIcon (pas d'images externes)",
        "Effet de pulsation sur les bornes disponibles (désactivé si prefers-reduced-motion)",
        "Redessin du calque de marqueurs à chaque changement de filtre",
        "Coordonnées GPS réelles des villes tunisiennes",
    ],
)
footer(s, "5")

# ============================================================ 6. Modules 02/03
s = slide_base("Modules 02 & 03 — Liste et recherche", kicker="04 · MODULES")
two_columns(
    s,
    "02 · Bornes",
    [
        "Tableau de 7 colonnes : borne, ville, disponibilité, puissance, connecteurs, opérateur, tarif",
        "Tri ascendant / descendant sur chaque colonne (aria-sort)",
        "Ligne sélectionnée mise en évidence",
        "Clic ou Entrée → fiche détail de la borne",
        "Pied de tableau : nombre de bornes affichées",
    ],
    "03 · Recherche",
    [
        "Recherche insensible à la casse sur le nom, la ville et l'opérateur",
        "Filtres combinés : ville ▾ · disponibilité ▾ · puissance minimale ▾",
        "Compteur de résultats en temps réel (ex. 12/36)",
        "Bouton « Réinitialiser » dès qu'un filtre est actif",
        "Résultats en cartes techniques + état vide explicite",
    ],
)
footer(s, "6")

# ============================================================ 7. Fiche détail
s = slide_base("Fiche technique d'une borne", kicker="04 · MODULES")
two_columns(
    s,
    "Informations affichées",
    [
        "Identifiant, nom, adresse, coordonnées GPS",
        "Statut en badge coloré",
        "Puissance maximale · tarif (TND/kWh) · horaires · opérateur · gouvernorat",
        "Liste des connecteurs : type, nombre de prises, puissance",
        "Services sur place (parking, restauration, WiFi…)",
        "Bouton « Itinéraire » → Google Maps",
    ],
    "Caractéristiques techniques typiques",
    [
        "Connecteurs : Type 2 · CCS2 · CHAdeMO · Schuko",
        "Puissances : 22 kW (standard) → 150 kW (ultra-rapide)",
        "Tarifs : 0,38 à 0,60 TND/kWh",
        "Ouverture : 24h/24 ou horaires étendus",
        "4 opérateurs : STEG, GreenWay TN, MedWatt, SolTech E-Mobility",
    ],
)
footer(s, "7")

# ============================================================ 8. Statistiques
s = slide_base("Module 04 — Statistiques automatiques", kicker="05 · STATISTIQUES")
kpi_cards(s, [
    ("36", "bornes référencées"),
    ("~110", "connecteurs"),
    ("56 %", "taux de disponibilité"),
    ("~54 kW", "puissance moyenne"),
    ("~1 900 kW", "puissance cumulée"),
    ("0,47", "tarif moyen (TND)"),
])
bullets(s, [
    "6 indicateurs clés recalculés en direct avec reduce().",
    "Graphiques en barres : bornes par ville, disponibilité, niveaux de puissance, puissance moyenne par ville.",
    "Répartition par opérateur et périmètre filtré (les indicateurs suivent les filtres de la page).",
    "Aucune librairie de graphiques : barres CSS dont la largeur est calculée en pourcentage.",
], y=Inches(3.8), size=15.5, gap=10)
footer(s, "8")

# ============================================================ 9. map/filter/reduce
s = slide_base("Exploitation de map(), filter() et reduce()", kicker="06 · JAVASCRIPT")
rows = [
    ["filterStations()", "filter()", "Recherche + filtres (ville, statut, puissance)"],
    ["listCities()", "map() + filter()", "Villes uniques et triées"],
    ["computeStats()", "reduce()", "Totaux, capacité, taux de disponibilité, moyennes"],
    ["stationsByCity()", "reduce()", "Nombre de bornes par ville (objet accumulateur)"],
    ["stationsByStatus()", "reduce()", "Répartition par disponibilité"],
    ["avgPowerByCity()", "map()+filter()+reduce()", "Puissance moyenne par ville"],
    ["stationsByOperator()", "reduce()", "Répartition par opérateur"],
    ["powerBuckets()", "reduce()", "Tranches : <22 / 22-49 / 50-99 / ≥100 kW"],
]
table_slide(rows, ["Fonction (utils/stats.js)", "Méthode", "Rôle"],
            col_widths=[3.1, 2.7, 6.1])
tf = textbox(s, Inches(0.72), Inches(6.15), Inches(11.9), Inches(0.7))
para(tf, "Toutes les fonctions sont pures et isolées dans un seul fichier : testables et réutilisables par chaque module.",
     size=13.5, color=SOFT, first=True, space_after=0)
footer(s, "9")

# ============================================================ 10. Données & conception
s = slide_base("Modèle de données & conception", kicker="07 · CONCEPTION")
two_columns(
    s,
    "Entité Station",
    [
        "id (PK, TN-001) · name · city · governorat",
        "lat / lng — coordonnées WGS84 réelles",
        "status — disponible | occupe | maintenance | hors_service",
        "powerKw · price (TND/kWh) · hours · operator",
        "connectors[] — { type, count, kw }",
        "amenities[] — services sur place",
        "",
        "Association 1-* : Station → Connecteur",
    ],
    "Dossier de conception (docs/conception.md)",
    [
        "Besoins fonctionnels et non fonctionnels (BF01 → BF07)",
        "Architecture des 4 modules",
        "Modèle entité-association",
        "Diagrammes UML : cas d'utilisation, classes, séquence, états",
        "Maquettes textuelles des 4 écrans",
        "Choix technologiques et évolutions (API, temps réel, favoris)",
    ],
)
footer(s, "10")

# ============================================================ 11. Technologies
s = slide_base("Technologies & livrables", kicker="08 · RÉALISATION")
two_columns(
    s,
    "Stack technique",
    [
        "React 18 + Vite 5 (composants, useState, useMemo)",
        "Leaflet 1.9 — carte sans clé API",
        "CSS pur avec variables (design system)",
        "Aucun backend : données JS remplaçables par une API",
        "Build production : ~98 ko gzip",
        "Accessibilité : clavier, aria-*, focus visible, contrastes",
    ],
    "Livrables",
    [
        "✅ Application React complète (4 modules + fiche détail)",
        "✅ Conception : docs/conception.md (UML + modèle de données)",
        "✅ Présentation : docs/presentation/EV-Tunisia.pptx",
        "✅ GitHub : dépôt git initialisé, README complet",
        "✅ Données : 36 bornes, 24 villes, 4 statuts, 4 opérateurs",
    ],
)
footer(s, "11")

# ============================================================ 12. Conclusion
s = prs.slides.add_slide(BLANK)
rect(s, 0, 0, SLIDE_W, SLIDE_H, INK)
rect(s, 0, 0, Inches(0.16), SLIDE_H, AMBER)
tf = textbox(s, Inches(0.9), Inches(1.5), Inches(11.5), Inches(4.5))
para(tf, "Conclusion", size=44, color=WHITE, bold=True, first=True, space_after=18)
for line in [
    "EV Tunisia répond aux 6 objectifs du cahier des charges :",
    "carte interactive, liste, recherche, filtres, fiche technique et statistiques automatiques.",
    "",
    "Les données sont manipulées avec map(), filter() et reduce() et isolées dans un module utilitaire unique.",
    "",
    "Perspectives : API REST + base PostGIS, comptes utilisateurs et favoris, statuts en temps réel (WebSocket),",
    "calcul d'itinéraire avec arrêt de recharge planifié.",
]:
    para(tf, line, size=17, color=RGBColor(0xDC, 0xE7, 0xE9), space_after=8)

tf = textbox(s, Inches(0.9), Inches(6.4), Inches(11.5), Inches(0.6))
para(tf, "Merci de votre attention  ·  Des questions ?", size=18, color=AMBER, bold=True,
     first=True, space_after=0)

out = r"C:\Users\barga\ev-tunisia\docs\presentation\EV-Tunisia.pptx"
prs.save(out)
print("OK ->", out, "(", len(prs.slides.__iter__.__self__._sldIdLst), "slides )")
