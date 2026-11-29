"""Contact sheet of the logo files: python check.py -> build/_check/logo.html"""
import pathlib

HERE = pathlib.Path(__file__).parent
OUT = HERE / "_check"
r = lambda p: "../../" + p

items = [("logo/charweave.png", "#fff"), ("logo/charweave-white.png", "#121316"), ("logo/charweave-mono.png", "#fff"), ("logo/charweave-mono-white.png", "#121316"),
         ("logo/charweave-stacked.png", "#fff"), ("logo/charweave-stacked-white.png", "#121316"), ("logo/charweave-endorsed.png", "#fff"),
         ("logo/charweave-endorsed-white.png", "#121316"), ("logo/charweave-wordmark-indigo.png", "#fff"), ("logo/charweave-clear-space.png", "#fff")]
cells = "".join(f'<div style="background:{bg};padding:22px;display:flex;align-items:center;justify-content:center"><img src="{r(p)}" style="max-width:100%;max-height:200px"></div>' for p, bg in items)
syms = "".join(f'<div style="background:{bg};padding:14px;display:flex;justify-content:center"><img src="{r("logo/charweave-" + s + ".png")}" style="width:130px"></div>'
               for s, bg in [("symbol", "#fff"), ("symbol-small", "#fff"), ("symbol-on-dark", "#121316"), ("symbol-mono", "#fff"), ("symbol-mono-white", "#121316"), ("symbol-indigo", "#fff")])
fav = "".join(f'<img src="{r(f"icons/app/favicon-{px}.png")}" style="width:{px}px;height:{px}px;image-rendering:pixelated">' for px in (16, 32, 48))
tiles = "".join(f'<img src="{r(p)}" style="width:{w}px;border-radius:{rad}px">' for p, w, rad in [("icons/app/apple-touch-icon.png", 90, 20), ("icons/app/icon-192.png", 96, 22), ("icons/app/maskable-512.png", 96, 48)])
html = (f'<!doctype html><body style="margin:0;padding:20px;background:#ccc"><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">{cells}</div>'
        f'<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:10px;margin-top:10px">{syms}</div>'
        f'<div style="display:flex;gap:20px;align-items:flex-end;background:#fff;padding:16px;margin-top:10px">{fav}{tiles}'
        f'<span style="background:#202124;padding:8px;display:flex;gap:10px;align-items:center"><img src="{r("icons/app/favicon.svg")}" width="16"><img src="{r("icons/app/favicon.svg")}" width="32"></span></div></body>')
OUT.mkdir(exist_ok=True)
(OUT / "logo.html").write_text(html, encoding="utf-8")
print(OUT / "logo.html")
