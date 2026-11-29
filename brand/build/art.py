"""Woven art: the sign-in panel, the GitHub social preview and the README headers.

    python art.py -> art/*.svg, github/*.svg, build/jobs/art.json, build/manifest/art.json

A dark cloth of indigo warps and quiet steel wefts, and one orange weft woven through it: an issue crossing the board.
"""
from __future__ import annotations

from shapely.geometry import box
from shapely.ops import unary_union

from cw import INDIGO, INDIGO_LIGHT, INK, NIGHT, PAPER, WEFT, Manifest, Renders, n, svg, write
from logo import horizontal, path
from outline import shape_d
from shape import Word


def cloth_field(w, h, pitch, warp_col, weft_col, x0=0, y0=0, bw_k=.62, gap_k=.08, phase=0):
    """Plain weave over a rectangle. warp_col(i) and weft_col(j) give each thread's colour.
    Returns SVG paths grouped by colour."""
    bw, g, e = pitch * bw_k, pitch * gap_k, .4
    cols, rows = int(w / pitch) + 2, int(h / pitch) + 2
    xs = [x0 + pitch * (i + .5) - pitch / 2 for i in range(cols)]
    ys = [y0 + pitch * (j + .5) - pitch / 2 for j in range(rows)]
    frame = box(x0, y0, x0 + w, y0 + h)
    by = {}
    for i, x in enumerate(xs):
        t = box(x - bw / 2, y0 - pitch, x + bw / 2, y0 + h + pitch)
        cuts = [box(x - bw / 2 - e, y - bw / 2 - g, x + bw / 2 + e, y + bw / 2 + g) for j, y in enumerate(ys) if (i + j + phase) % 2]
        by.setdefault(warp_col(i), []).append(t.difference(unary_union(cuts)).intersection(frame))
    for j, y in enumerate(ys):
        t = box(x0 - pitch, y - bw / 2, x0 + w + pitch, y + bw / 2)
        cuts = [box(x - bw / 2 - g, y - bw / 2 - e, x + bw / 2 + g, y + bw / 2 + e) for i, x in enumerate(xs) if (i + j + phase) % 2 == 0]
        by.setdefault(weft_col(j), []).append(t.difference(unary_union(cuts)).intersection(frame))
    return "".join(f'<path d="{shape_d(unary_union(gs))}" fill="{c}" fill-rule="evenodd"/>' for c, gs in by.items())


def fade(fid, x0, y0, w, h, stops):
    """A mask that fades the cloth: stops = [(offset 0..1, opacity)] down the height."""
    st = "".join(f'<stop offset="{o}" stop-color="#fff" stop-opacity="{a}"/>' for o, a in stops)
    return (f'<linearGradient id="{fid}g" x1="0" y1="0" x2="0" y2="1">{st}</linearGradient>'
            f'<mask id="{fid}" maskUnits="userSpaceOnUse" x="{x0}" y="{y0}" width="{w}" height="{h}"><rect x="{x0}" y="{y0}" width="{w}" height="{h}" fill="url(#{fid}g)"/></mask>')


def text(t, size, color, x, y, wght=600, font="IBMPlexSans[wdth,wght].ttf"):
    wd = Word(font, t, size, {"wght": wght, **({"wdth": 100} if "Plex" in font else {})}, keep_dots=True)
    return f'<path transform="translate({n(x)} {n(y)})" d="{wd.d}" fill="{color}"/>', wd.width


WARPS = lambda i: INDIGO if i % 2 else "#33459F"


def panel(w=720, h=900):
    """The sign-in panel: the cloth fades in from the top, so the headline sits on plain ink."""
    pitch = 40
    weft_row = 13
    field = cloth_field(w, h, pitch, WARPS, lambda j: WEFT if j == weft_row else ("#2C2F38" if j % 3 else "#3A3E49"))
    defs = fade("pf", 0, 0, w, h, [(0, 0), (.34, 0), (.62, .9), (1, 1)])
    return svg(w, h, f'<rect width="{w}" height="{h}" fill="{NIGHT}"/><g mask="url(#pf)">{field}</g>', "", defs=defs)


def social(w=1280, h=640):
    pitch = 44
    field = cloth_field(620, h, pitch, WARPS, lambda j: WEFT if j == 8 else ("#2C2F38" if j % 3 else "#3A3E49"), x0=w - 620)
    defs = (f'<linearGradient id="sg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity="1"/></linearGradient>'
            f'<mask id="sm" maskUnits="userSpaceOnUse" x="{w - 620}" y="0" width="620" height="{h}"><rect x="{w - 620}" y="0" width="620" height="{h}" fill="url(#sg)"/></mask>')
    body, (bx0, by0, bx1, by1) = horizontal("white")
    k = 560 / (bx1 - bx0)
    logo = f'<g transform="translate(80 {n(230 - by0 * k)}) scale({n(k)}) translate({n(-bx0)} 0)">{body}</g>'
    t1, _ = text("Project and issue tracking", 40, "#F1F1F3", 80, 420, 500)
    t2, _ = text("on your own server.", 40, "#F1F1F3", 80, 470, 500)
    t3, _ = text("A Chartaab product", 22, "#A4A6AD", 80, 556, 500)
    return svg(w, h, f'<rect width="{w}" height="{h}" fill="{NIGHT}"/><g mask="url(#sm)">{field}</g>{logo}{t1}{t2}{t3}', "CharWeave", defs=defs)


def readme(theme="light", w=1280, h=320):
    bg, fg, mut = (PAPER, INK, "#62646C") if theme == "light" else (NIGHT, "#F1F1F3", "#A4A6AD")
    pitch = 32
    field = cloth_field(420, h, pitch, lambda i: INDIGO if theme == "light" or i % 2 else "#33459F",
                        lambda j: WEFT if j == 5 else ("#D9DBE1" if theme == "light" else "#2C2F38"), x0=w - 420)
    defs = (f'<linearGradient id="rg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="1"/></linearGradient>'
            f'<mask id="rm" maskUnits="userSpaceOnUse" x="{w - 420}" y="0" width="420" height="{h}"><rect x="{w - 420}" y="0" width="420" height="{h}" fill="url(#rg)"/></mask>')
    body, (bx0, by0, bx1, by1) = horizontal("color" if theme == "light" else "white")
    k = 470 / (bx1 - bx0)
    logo = f'<g transform="translate(64 {n(92 - by0 * k)}) scale({n(k)}) translate({n(-bx0)} 0)">{body}</g>'
    t1, _ = text("Project and issue tracking on your own server", 26, mut, 64, 250, 500)
    return svg(w, h, f'<rect width="{w}" height="{h}" fill="{bg}"/><g mask="url(#rm)">{field}</g>{logo}{t1}', "CharWeave", defs=defs)


def main():
    m, r = Manifest("art"), Renders("art")
    write("art/sign-in-panel.svg", panel())
    r.add("art/sign-in-panel.svg", "art/sign-in-panel.png", 1440, None)
    m.add("art", "art/sign-in-panel.svg", "sign-in-panel", "Sign-in panel", "Indigo warps and steel wefts, one orange weft woven through; fades to plain ink at the top for the headline.", ["art"])
    m.add("art", "art/sign-in-panel.png", "sign-in-panel-png", "Sign-in panel, PNG", "1440 px wide.", ["art"])
    write("github/social-preview.svg", social())
    r.add("github/social-preview.svg", "github/social-preview.png", 1280, None)
    m.add("github", "github/social-preview.png", "social-preview", "GitHub social preview", "1280 × 640: Settings → Social preview.", ["github"])
    for t in ("light", "dark"):
        write(f"github/readme-header-{t}.svg", readme(t))
        r.add(f"github/readme-header-{t}.svg", f"github/readme-header-{t}.png", 1280, None)
        m.add("github", f"github/readme-header-{t}.png", f"readme-header-{t}", f"README header, {t}", "1280 × 320, for a <picture> with prefers-color-scheme.", ["github"])
    m.save()
    r.save()


if __name__ == "__main__":
    main()
