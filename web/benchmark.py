"""Regenerate the README charts with Pillow and Lato. Mode data from COMPACT.md and SEMANTIC.md."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

themes = {
    "": dict(bg="#ffffff", ink="#1f2328", muted="#59636e", grid="#d1d9e0", bar="#b4bcc4", accent="#3f7d0f"),
    "-dark": dict(bg="#0d1117", ink="#f0f6fc", muted="#9198a1", grid="#3d444d", bar="#59636e", accent="#8fce3a"),
}
S = 2  # supersampling


class Chart:
    def __init__(self, height, theme, width=1440):
        self.t = theme
        self.size = (width, height)
        self.image = Image.new("RGB", (width * S, height * S), theme["bg"])
        self.draw = ImageDraw.Draw(self.image)

    def text(self, x, y, value, color="ink", size=27, anchor="lm", weight="Regular"):
        font = ImageFont.truetype(f"Lato-{weight}.ttf", size * S)
        self.draw.text((x * S, y * S), value, fill=self.t[color], font=font, anchor=anchor)

    def bar(self, x, y, width, color):
        self.draw.rounded_rectangle((x * S, (y - 12) * S, (x + width) * S, (y + 12) * S), 4 * S,
                                    fill=self.t[color], corners=(False, True, True, False))

    def line(self, x1, y1, x2, y2, color="grid", width=1):
        self.draw.line((x1 * S, y1 * S, x2 * S, y2 * S), fill=self.t[color], width=width * S)

    def dot(self, x, y, color, filled=True):
        box = ((x - 8) * S, (y - 8) * S, (x + 8) * S, (y + 8) * S)
        self.draw.ellipse(box, fill=self.t[color] if filled else self.t["bg"], outline=self.t[color], width=3 * S)

    def save(self, path):
        self.image.resize(self.size, Image.LANCZOS).save(path)


def rows(chart, names, top, step):
    for i, name in enumerate(names):
        first = i == 0
        chart.text(40, top + step * i, name, "accent" if first else "ink", weight="Bold" if first else "Regular")


def panel(chart, x, width, title, values, limit, top, step):
    chart.text(x, top - 62, title, weight="Bold")
    chart.line(x, top - 30, x, top + step * (len(values) - 1) + 30)
    for i, value in enumerate(values):
        y = top + step * i
        length = width * value / limit
        chart.bar(x, y, length, "accent" if i == 0 else "bar")
        chart.text(x + length + 12, y, f"{value:,}", weight="Bold" if i == 0 else "Regular")


# Read the public table so the chart and the README stay in sync.
table = Path("README.md").read_text().split("| Pipeline | Output tokens | Labeled strings retained |")[1]
pipelines = []
for line in table.splitlines()[2:6]:
    name, *cells = [v.strip() for v in line.replace("**", "").split("|")[1:-1]]
    name = name.replace("HTML without scripts and styles", "Stripped HTML")
    pipelines.append((name, [int(v.split("/")[0].replace(",", "")) for v in cells[:3]]))

# name, tokens, exact fields, median seconds, p95 seconds
modes = [
    ("Hybrid", 240620, 243, 6.188, 11.966),
    ("Compact Hybrid", 221072, 241, 6.382, 11.599),
    ("Semantic", 197016, 239, 5.912, 11.291),
    ("Clean HTML", 277453, 239, 6.583, 13.408),
    ("Compact HTML", 260711, 239, 6.687, 12.854),
    ("Rules only", 229395, 237, None, None),
]

for suffix, theme in themes.items():
    c = Chart(380, theme)
    names = [name for name, _ in pipelines]
    rows(c, names, 100, 72)
    for i, (x, width, title, limit) in enumerate([
        (330, 220, "Exact fields, of 264", 264),
        (660, 220, "Labeled strings kept, of 396", 396),
        (1010, 240, "Output tokens (fewer is better)", max(v[0] for _, v in pipelines)),
    ]):
        column = [v[[2, 1, 0][i]] for _, v in pipelines]
        panel(c, x, width, title, column, limit, 100, 72)
    c.save(f"docs/cleaner-comparison{suffix}.png")

    c = Chart(560, theme)
    rows(c, [m[0] for m in modes], 130, 72)
    panel(c, 290, 180, "Exact fields, of 264", [m[2] for m in modes], 264, 130, 72)
    panel(c, 610, 190, "Output tokens", [m[1] for m in modes], max(m[1] for m in modes), 130, 72)
    x, width, limit = 960, 440, 14
    c.text(x, 32, "Seconds per page", weight="Bold")
    c.dot(x + 8, 68, "muted")
    c.text(x + 24, 68, "median", "muted", 22)
    c.dot(x + 130, 68, "muted", filled=False)
    c.text(x + 146, 68, "95th percentile", "muted", 22)
    for tick in range(0, 15, 2):
        tx = x + width * tick / limit
        c.line(tx, 100, tx, 520)
        c.text(tx, 540, str(tick), "muted", 22, "mm")
    for i, (_, _, _, median, p95) in enumerate(modes):
        y = 130 + 72 * i
        color = "accent" if i == 0 else "muted"
        if median is None:
            c.draw.rectangle(((x + 90) * S, (y - 16) * S, (x + 300) * S, (y + 16) * S), fill=theme["bg"])
            c.text(x + 195, y, "not measured", "muted", 22, "mm")
            continue
        a, b = x + width * median / limit, x + width * p95 / limit
        c.line(a, y, b, y, color, 3)
        c.dot(a, y, color)
        c.dot(b, y, color, filled=False)
        c.text(a - 14, y, f"{median:.3f}", size=22, anchor="rm")
        c.text(b, y - 24, f"{p95:.3f}", size=22, anchor="mm")
    c.save(f"docs/benchmark{suffix}.png")

# Phone versions: one metric under another, so text survives a 360px screen.
def stacked(theme, names, panels, latency=None):
    step, head = 64, 92
    block = head + step * len(names)
    c = Chart(block * len(panels) + (head + 40 + 80 * len(names) + 40 if latency else 0), theme, 640)
    for p, (title, values, limit) in enumerate(panels):
        top = block * p + head
        c.text(16, top - 54, title, size=32, weight="Bold")
        for i, (name, value) in enumerate(zip(names, values)):
            y = top + step * i
            strong = "Bold" if i == 0 else "Regular"
            c.text(16, y, name, "accent" if i == 0 else "ink", 28, weight=strong)
            length = 210 * value / limit
            c.bar(285, y, length, "accent" if i == 0 else "bar")
            c.text(285 + length + 10, y, f"{value:,}", size=28, weight=strong)
    if latency:
        base = block * len(panels)
        c.text(16, base + 38, "Seconds per page", size=32, weight="Bold")
        for x, label, filled in ((24, "median", True), (180, "95th percentile", False)):
            c.dot(x, base + 82, "muted", filled)
            c.text(x + 18, base + 82, label, "muted", 26)
        x, width, limit = 285, 325, 14
        top = base + head + 60
        end = top + 80 * (len(names) - 1) + 30
        for tick in range(0, 15, 2):
            tx = x + width * tick / limit
            c.line(tx, top - 30, tx, end)
            c.text(tx, end + 22, str(tick), "muted", 24, "mm")
        for i, (name, median, p95) in enumerate(latency):
            y = top + 80 * i
            color = "accent" if i == 0 else "muted"
            c.text(16, y, name, "accent" if i == 0 else "ink", 28, weight="Bold" if i == 0 else "Regular")
            if median is None:
                c.draw.rectangle(((x + 50) * S, (y - 18) * S, (x + 280) * S, (y + 18) * S), fill=theme["bg"])
                c.text(x + 165, y, "not measured", "muted", 26, "mm")
                continue
            a, b = x + width * median / limit, x + width * p95 / limit
            c.line(a, y, b, y, color, 3)
            c.dot(a, y, color)
            c.dot(b, y, color, filled=False)
            c.text(a - 14, y, f"{median:.3f}", size=26, anchor="rm")
            c.text(b, y - 28, f"{p95:.3f}", size=26, anchor="mm")
    return c


for suffix, theme in themes.items():
    stacked(theme, [n for n, _ in pipelines], [
        ("Exact fields, of 264", [v[2] for _, v in pipelines], 264),
        ("Labeled strings kept, of 396", [v[1] for _, v in pipelines], 396),
        ("Output tokens (fewer is better)", [v[0] for _, v in pipelines], max(v[0] for _, v in pipelines)),
    ]).save(f"docs/cleaner-comparison-mobile{suffix}.png")
    stacked(theme, [m[0] for m in modes], [
        ("Exact fields, of 264", [m[2] for m in modes], 264),
        ("Output tokens", [m[1] for m in modes], max(m[1] for m in modes)),
    ], [(m[0], m[3], m[4]) for m in modes]).save(f"docs/benchmark-mobile{suffix}.png")
