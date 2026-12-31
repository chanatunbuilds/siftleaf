"""Regenerate the README chart with Pillow and Lato. Data from COMPACT.md and SEMANTIC.md."""
from PIL import Image, ImageDraw, ImageFont

rows = [
    ("Hybrid", 240620, 243, "6.188", "11.966"),
    ("Compact Hybrid", 221072, 241, "6.382", "11.599"),
    ("Semantic", 197016, 239, "5.912", "11.291"),
    ("Clean HTML", 277453, 239, "6.583", "13.408"),
    ("Compact HTML", 260711, 239, "6.687", "12.854"),
    ("Rules only", 229395, 237, "—", "—"),
]
ink, white, green, muted = "#102218", "#f6f8ee", "#a3e635", "#b8d5bd"
image = Image.new("RGB", (1440, 760), ink)
draw = ImageDraw.Draw(image)

def label(x, y, text, size=30, color=white, align="l", weight="Bold"):
    font = ImageFont.truetype(f"Lato-{weight}.ttf", size)
    draw.text((x,y), text, fill=color, font=font, anchor=align+"m")

label(54, 54, "SIFTLEAF   /   1.1.0                                      132 SITES     •     QWEN2.5 7B     •     RTX 3050 LAPTOP", 23, green)
label(54, 122, "What each mode sends to the model", 54)
for x, title in [(54,"MODE"), (755,"OUTPUT TOKENS"), (965,"EXACT / 264"), (1170,"MEDIAN (s)"), (1370,"P95 (s)")]:
    label(x, 206, title, 22, muted, "l" if x==54 else "r")
for i, (name, tokens, exact, median, tail) in enumerate(rows):
    y = 261 + 66*i
    draw.line((54,y-33,1380,y-33), fill="#34503d")
    label(54,y,name,30,green if not i else white)
    draw.rectangle((310,y-11,615,y+11),fill="#274433")
    draw.rectangle((310,y-11,310+305*tokens/300000,y+11),fill=green if i<3 else muted)
    for x, value in [(755,f"{tokens:,}"),(965,str(exact)),(1170,median),(1370,tail)]:
        label(x,y,value,30,green if value in ("243","197,016","5.912","11.291") else white,"r")
label(54,670,"Tokens across all pages (cl100k_base). Times run from HTML in memory to parsed JSON per page.",25,muted)
label(54,710,"Separate warm runs on a reused panel. A dash means timing was unavailable.",25,muted)
image.save("docs/benchmark.png")

# Read the public table so counts in the chart and the README stay in sync.
from pathlib import Path

table = Path("README.md").read_text().split("| Pipeline | Output tokens | Labeled strings retained |")[1]
pipelines = []
for line in table.splitlines()[2:6]:
    name, *cells = [v.strip() for v in line.replace("**", "").split("|")[1:-1]]
    values = [int(v.split("/")[0].replace(",", "")) for v in cells[:3]]
    pipelines.append((name.replace("HTML without scripts and styles", "Stripped HTML"), values))

image = Image.new("RGB", (1440, 670), ink)
draw = ImageDraw.Draw(image)
label(52, 49, "SIFTLEAF    /    132 SITES                                      QWEN2.5 7B INSTRUCT    •    2 FIELDS PER PAGE", 23, green)
label(52, 116, "Shorter pages or more correct answers?", 54)
columns = [(373, "Output tokens ↓", 500000), (730, "Strings kept / 396 ↑", 396), (1085, "Exact fields / 264 ↑", 264)]
for x, title, _ in columns:
    label(x, 204, title, 28, muted)
for i, (name, values) in enumerate(pipelines):
    y = 283 + 82*i
    draw.line((52,y-41,1388,y-41),fill="#34503d")
    color = green if name == "Siftleaf Hybrid" else muted
    label(52, y, name, 31, green if color == green else white)
    for (x, _, limit), value in zip(columns, values):
        draw.rectangle((x, y-12, x+185, y+12), fill="#34503d")
        draw.rectangle((x, y-12, x+round(185*value/limit), y+12), fill=color)
        label(x+297, y, f"{value:,}", 28, white, "r")
label(52, 605, "Bars start at zero. Tokens use cl100k_base. Stripped HTML excludes scripts and styles.", 25, muted)
label(52, 641, "String retention checks presence. Exact fields measure the downstream model’s answers.", 25, muted)
image.save("docs/cleaner-comparison.png")
