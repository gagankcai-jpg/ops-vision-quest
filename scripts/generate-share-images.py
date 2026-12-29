#!/usr/bin/env python3
"""Draws public/og/*.png, the 1200x630 preview images for shared links.

Run by hand when a market is renamed: python3 scripts/generate-share-images.py
Needs Google Chrome. No counts or market sizes on the images, so they do not go stale.
"""
import os, pathlib, re, subprocess, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
CHROME = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
FONTS = ROOT / "src/assets/fonts"
LOGO = (ROOT / "src/components/Logo.tsx").read_text()
SHAPES = "".join(re.findall(r"<(?:polygon|circle)\b[^>]*?/>", LOGO.split("export function LogoMark")[1].split("</svg>")[0], re.S))
for a, b in (("strokeOpacity", "stroke-opacity"), ("strokeWidth", "stroke-width"), ("{`url(#${gId})`}", '"url(#g)"')):
    SHAPES = SHAPES.replace(a, b)

IMAGES = {
    "default": ("Autonomous IT Market Intelligence", "Vendor rankings, pricing and SWOT across five markets", "#38bdf8"),
    "aiops": ("AIOps & Observability", "Vendor rankings, pricing and SWOT", "hsl(199 89% 48%)"),
    "itom": ("IT Service, Operations & Asset Management", "Vendor rankings, pricing and SWOT", "hsl(262 83% 74%)"),
    "rpa": ("Intelligent Automation & Process Intelligence", "Vendor rankings, pricing and SWOT", "hsl(142 71% 45%)"),
    "agentops": ("Agentic IT Operations", "Vendor rankings, pricing and SWOT", "hsl(38 92% 50%)"),
    "secops": ("Security Operations", "Vendor rankings, pricing and SWOT", "hsl(346 85% 66%)"),
}

PAGE = """<!doctype html><meta charset=utf-8><style>
@font-face{{font-family:D;font-weight:300 700;src:url('{fonts}/space-grotesk-latin-wght-normal.woff2')}}
@font-face{{font-family:B;font-weight:100 900;src:url('{fonts}/inter-latin-wght-normal.woff2')}}
*{{margin:0;box-sizing:border-box}}
body{{width:1200px;height:630px;padding:72px 80px;background:hsl(222 47% 7%);color:#f8fafc;font-family:B;
display:flex;flex-direction:column;justify-content:space-between;border-left:16px solid {color};overflow:hidden}}
.b{{display:flex;align-items:center;gap:20px;font:600 34px D}}
h1{{font:700 {size}px/1.08 D;letter-spacing:-.02em;max-width:1000px;text-wrap:balance}}
p{{margin-top:28px;font-size:34px;color:#a8b5c8}}
.u{{font-size:26px;color:{color}}}</style>
<div class=b><svg width=64 height=64 viewBox="0 0 40 40" fill=none><defs><linearGradient id=g x2=40 y2=40
gradientUnits=userSpaceOnUse><stop stop-color="#0EA5E9"/><stop offset=1 stop-color="#8B5CF6"/></linearGradient></defs>{shapes}
<text x=20 y=24.5 text-anchor=middle fill=white font-family=D font-weight=700 font-size=12>AI</text></svg>AI Enterprise IT</div>
<div><h1>{title}</h1><p>{sub}</p></div><div class=u>aienterpriseit.com/market-intelligence</div>"""

(ROOT / "public/og").mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    for name, (title, sub, color) in IMAGES.items():
        page = pathlib.Path(tmp) / f"{name}.html"
        page.write_text(PAGE.format(fonts=FONTS.as_uri(), color=color, shapes=SHAPES, sub=sub,
                                    title=title.replace("&", "&amp;"), size=92 if len(title) < 36 else 76))
        out = ROOT / f"public/og/{name}.png"
        subprocess.run([CHROME, "--headless", "--disable-gpu", "--hide-scrollbars", f"--user-data-dir={tmp}/profile",
                        "--allow-file-access-from-files", "--window-size=1200,630", f"--screenshot={out}", page.as_uri()],
                       check=True, capture_output=True, timeout=60)
        print(out.relative_to(ROOT), out.stat().st_size // 1024, "KB")
