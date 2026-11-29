"""Motion: the card weaves itself. The paper card lands, the four indigo warps drop in one at a time, then the four orange
wefts pass across, over and under, as a shuttle carries them. Animated SVG (SMIL), a busy indicator, motion-spec.json,
and build/jobs/motion.json for frames.mjs (MP4, GIF).

Every animation starts at 0 and holds its first value until its moment: SMIL shows the final state before a late
`begin`, so nothing here uses begin. keyTimes end at 1.
"""
from __future__ import annotations

import json

from shapely.geometry import box
from shapely.ops import unary_union

from cw import INDIGO, INK, Manifest, PAPER, WEFT, n, svg, write
from logo import SIDE, GAP as LGAP, card_poly, clean, path, word_shape
from letters import CAP, DESC, H

CARD_IN = (.0, .28)
WARP_AT, WARP_DUR, WARP_STEP = .3, .34, .12
WEFT_AT, WEFT_DUR, WEFT_STEP = .95, .42, .2
SYMBOL_T = WEFT_AT + 3 * WEFT_STEP + WEFT_DUR + .35
WORD_AT, WORD_DUR = SYMBOL_T - .2, .4
LOCKUP_T = WORD_AT + WORD_DUR + .6


def threads(S=1024, x0=0, y0=0, count=4):
    """Each thread on its own, clipped to the card: ([warp shapes], [weft shapes], card)."""
    pitch = S / count
    bw, g, e = pitch * .66, pitch * .07, S * .002
    xs = [x0 + pitch * (i + .5) for i in range(count)]
    ys = [y0 + pitch * (j + .5) for j in range(count)]
    card = card_poly(S, x0, y0)
    warps, wefts = [], []
    for i, x in enumerate(xs):
        t = box(x - bw / 2, y0 - pitch, x + bw / 2, y0 + S + pitch)
        cuts = [box(x - bw / 2 - e, y - bw / 2 - g, x + bw / 2 + e, y + bw / 2 + g) for j, y in enumerate(ys) if (i + j) % 2]
        warps.append(clean(t.difference(unary_union(cuts)).intersection(card), pitch))
    for j, y in enumerate(ys):
        t = box(x0 - pitch, y - bw / 2, x0 + S + pitch, y + bw / 2)
        cuts = [box(x - bw / 2 - g, y - bw / 2 - e, x + bw / 2 + g, y + bw / 2 + e) for i, x in enumerate(xs) if (i + j) % 2 == 0]
        wefts.append(clean(t.difference(unary_union(cuts)).intersection(card), pitch))
    return warps, wefts, card


def kt(T, *times):
    return ";".join(f"{min(max(t / T, 0), 1):.4f}" for t in times)


def grow(cid, x, y, w, h, start, dur, T, axis, loop=False):
    """A clip rectangle that grows along x or y from nothing to full, holding before and after."""
    attr, full = ("width", w) if axis == "x" else ("height", h)
    rep = 'repeatCount="indefinite"' if loop else 'fill="freeze"'
    return (f'<clipPath id="{cid}"><rect x="{n(x)}" y="{n(y)}" width="{n(w if axis == "y" else 0)}" height="{n(h if axis == "x" else 0)}">'
            f'<animate attributeName="{attr}" dur="{T:.3f}s" {rep} keyTimes="0;{kt(T, start)};{kt(T, start + dur)};1" values="0;0;{n(full)};{n(full)}" '
            f'calcMode="spline" keySplines="0 0 1 1;.3 0 .2 1;0 0 1 1"/></rect></clipPath>')


def weave_scene(S=1024, x0=0, y0=0, T=SYMBOL_T, prefix="w"):
    warps, wefts, card = threads(S, x0, y0)
    defs, body = "", ""
    body += (f'<g opacity="0" transform-origin="{n(x0 + S / 2)} {n(y0 + S / 2)}">'
             f'<animate attributeName="opacity" dur="{T:.3f}s" fill="freeze" keyTimes="0;{kt(T, CARD_IN[1])};1" values="0;1;1"/>'
             f'<animateTransform attributeName="transform" type="scale" dur="{T:.3f}s" fill="freeze" keyTimes="0;{kt(T, CARD_IN[1])};1" values=".92;1;1" calcMode="spline" keySplines=".2 .8 .2 1;0 0 1 1"/>'
             f'{path(card, PAPER)}</g>')
    for i, g in enumerate(warps):
        cid = f"{prefix}a{i}"
        defs += grow(cid, x0 - 10, y0 - 10, S + 20, S + 20, WARP_AT + i * WARP_STEP, WARP_DUR, T, "y")
        body += f'<g clip-path="url(#{cid})">{path(g, INDIGO)}</g>'
    for j, g in enumerate(wefts):
        cid = f"{prefix}e{j}"
        defs += grow(cid, x0 - 10, y0 - 10, S + 20, S + 20, WEFT_AT + j * WEFT_STEP, WEFT_DUR, T, "x")
        body += f'<g clip-path="url(#{cid})">{path(g, WEFT)}</g>'
    return defs, body


def symbol_anim():
    defs, body = weave_scene()
    return svg(512, 512, body, "CharWeave", vb="-40 -40 1104 1104", defs=defs)


def lockup_anim():
    g, wd = word_shape()
    y = -CAP / 2 - SIDE / 2 + 2
    x = -SIDE - LGAP
    T = LOCKUP_T
    defs, body = weave_scene(SIDE, x, y, T, "l")
    b = g.bounds
    body += (f'<g opacity="0"><animate attributeName="opacity" dur="{T:.3f}s" fill="freeze" keyTimes="0;{kt(T, WORD_AT)};{kt(T, WORD_AT + WORD_DUR)};1" values="0;0;1;1"/>'
             f'<animateTransform attributeName="transform" type="translate" dur="{T:.3f}s" fill="freeze" keyTimes="0;{kt(T, WORD_AT)};{kt(T, WORD_AT + WORD_DUR)};1" values="-24 0;-24 0;0 0;0 0" calcMode="spline" keySplines="0 0 1 1;.2 .8 .2 1;0 0 1 1"/>'
             f'{path(g, INK)}</g>')
    pad = 60
    vb = (x - pad, y - pad, b[2] - x + 2 * pad, max(DESC, y + SIDE) - y + 2 * pad)
    return svg(1200, 1200 * vb[3] / vb[2], body, "CharWeave", vb=" ".join(n(v) for v in vb), defs=defs)


def loader(S=48, color_warp=INDIGO, color_weft=WEFT, bg=PAPER):
    """Busy: three warps, and one weft that passes across, over and under, again and again."""
    T = 1.4
    pitch = S / 3
    bw, g = pitch * .62, pitch * .12
    xs = [pitch * (i + .5) for i in range(3)]
    y = S / 2
    warps = "".join(f'<rect x="{n(x - bw / 2)}" y="2" width="{n(bw)}" height="{n(S - 4)}" rx="{n(bw / 2)}" fill="{color_warp}"/>' for x in xs)
    # the weft: cut where a warp lies on top (the middle one), with ground showing either side
    weft = box(0, y - bw / 2, S, y + bw / 2).difference(box(xs[1] - bw / 2 - g, 0, xs[1] + bw / 2 + g, S))
    under = "".join(f'<rect x="{n(x - bw / 2 - g)}" y="{n(y - bw / 2 - g)}" width="{n(bw + 2 * g)}" height="{n(bw + 2 * g)}" fill="{bg}"/>' for x in (xs[0], xs[2]))
    clip = (f'<clipPath id="ld"><rect x="0" y="0" width="0" height="{S}">'
            f'<animate attributeName="width" dur="{T}s" repeatCount="indefinite" keyTimes="0;.45;.7;1" values="0;{S};{S};{S}" calcMode="spline" keySplines=".3 0 .2 1;0 0 1 1;0 0 1 1"/>'
            f'<animate attributeName="x" dur="{T}s" repeatCount="indefinite" keyTimes="0;.7;.95;1" values="0;0;{S};{S}" calcMode="spline" keySplines="0 0 1 1;.3 0 .2 1;0 0 1 1"/></rect></clipPath>')
    body = warps + f'<g clip-path="url(#ld)">{under}<path d="M{0} {n(y - bw / 2)}" fill="none"/>' + path(weft, color_weft) + "</g>"
    return svg(S, S, body, "Loading", defs=clip)


def main():
    m = Manifest("motion")
    write("motion/charweave-symbol-weave.svg", symbol_anim())
    write("motion/charweave-weave.svg", lockup_anim())
    write("motion/loader.svg", loader())
    write("motion/loader-dark.svg", loader(bg="#1B1C20", color_warp="#A3AEF5"))
    spec = {"$description": "CharWeave motion. Nothing loops except the loader; everything respects prefers-reduced-motion (show the end state).",
            "card": {"fade_and_scale": f"{CARD_IN[1] * 1000:.0f}ms", "from_scale": .92, "ease": "cubic-bezier(.2,.8,.2,1)"},
            "warps": {"start": f"{WARP_AT * 1000:.0f}ms", "each": f"{WARP_DUR * 1000:.0f}ms", "stagger": f"{WARP_STEP * 1000:.0f}ms", "direction": "top to bottom"},
            "wefts": {"start": f"{WEFT_AT * 1000:.0f}ms", "each": f"{WEFT_DUR * 1000:.0f}ms", "stagger": f"{WEFT_STEP * 1000:.0f}ms", "direction": "start to end, over and under"},
            "word": {"start": f"{WORD_AT * 1000:.0f}ms", "each": f"{WORD_DUR * 1000:.0f}ms", "slide": "24px from the start side"},
            "in_the_app": {"card_moves_column": "240ms (--motion-pass), cubic-bezier(.2,.8,.2,1); the card that landed shows a 3px orange weft along its bottom for 2s",
                           "toast": "rises 8px and fades in over 180ms; stays 6s, or until Undo; pauses while hovered or focused",
                           "drawer": "slides in from the end edge over 320ms (--motion-slide)",
                           "reduced_motion": "cards and the drawer appear in place; the loader shows the woven state still"},
            "durations_total": {"symbol": f"{SYMBOL_T:.2f}s", "lockup": f"{LOCKUP_T:.2f}s", "loader_loop": "1.4s"}}
    write("motion/motion-spec.json", json.dumps(spec, indent=1) + "\n")
    jobs = [dict(kind="svg", src="motion/charweave-weave.svg", out="motion/charweave-weave", width=1200, bg="#FFFFFF", dur=round(LOCKUP_T, 2), fps=30),
            dict(kind="svg", src="motion/charweave-symbol-weave.svg", out="motion/charweave-symbol-weave", width=512, bg="#FFFFFF", dur=round(SYMBOL_T, 2), fps=30)]
    write("build/jobs/motion.json", json.dumps(jobs, indent=0))
    for rel, slug, name, desc in [("motion/charweave-weave.svg", "weave-svg", "The logo weaves itself", "Animated SVG: card, warps, wefts, then the word. Plays once."),
                                  ("motion/charweave-symbol-weave.svg", "symbol-weave-svg", "The symbol weaves itself", "Animated SVG, the card alone, for splash and launch."),
                                  ("motion/loader.svg", "loader", "Loader", "Three warps and one weft passing through, looping; for waits over 400 ms."),
                                  ("motion/loader-dark.svg", "loader-dark", "Loader, dark", "The same on dark surfaces."),
                                  ("motion/motion-spec.json", "motion-spec", "motion-spec.json", "Timings, easing, and how the app moves cards, toasts and the drawer.")]:
        m.add("motion", rel, slug, name, desc, ["motion"])
    for rel, slug, name in [("motion/charweave-weave.mp4", "weave-mp4", "The logo weaves itself, MP4"), ("motion/charweave-weave.gif", "weave-gif", "The logo weaves itself, GIF"),
                            ("motion/charweave-symbol-weave.mp4", "symbol-weave-mp4", "The symbol weaves itself, MP4"), ("motion/charweave-symbol-weave.gif", "symbol-weave-gif", "The symbol weaves itself, GIF")]:
        m.add("motion-video", rel, slug, name, "Rendered frame by frame from the SVG.", ["motion", "video"])
    m.save()


if __name__ == "__main__":
    main()
