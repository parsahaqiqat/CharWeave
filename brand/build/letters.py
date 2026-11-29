"""CharWeave drawn with Chartaab's pen: round-ended monoline strokes from lines and circle arcs.

Measures are Chartaab's (Projects/Chartaab/brand/build/letters.py). "Char" is Chartaab's own first four letters,
unchanged, so the sub-brand starts with the parent's hand. e is PageSplice's. W and v are new, and both are the path
a weft thread takes, over and under.

Units: baseline y=0, y down. Stroke segments: ("M", x, y) ("L", x, y) ("A", cx, cy, r, deg0, deg1) (0 = right, 90 = down).
"""
from __future__ import annotations

import math

H = 270          # ascender (Chartaab's alef)
W = 48           # stroke
R = 44           # corner radius on the centre line
XH = 168         # x-height
CAP = 252        # cap height (Chartaab's C)
DESC = 92
GAP = 26         # air between letters, outer edge to outer edge

TOP_X = -XH + W / 2
TOP_A = -H + W / 2
TOP_C = -CAP + W / 2
FOOT = -W / 2
BOWL = (XH + 8) / 2 - W / 2
CY = -XH / 2

# the W: four strokes, outer apexes and the middle one at cap height
W_STEP = 72      # horizontal run of one diagonal, on the centre line
V_STEP = 60


def glyph(ch, x):
    """Strokes for one letter whose leftmost centre line is at x. Returns (strokes, right_centre, dots)."""
    dots = []
    if ch == "C":  # Chartaab's C
        Rc = (H - 18) / 2 - W / 2
        cx, cy = x + Rc, -(H - 18) / 2 + 4
        s = [[("A", cx, cy, Rc, -44, -316)]]
        right = cx + Rc * math.cos(math.radians(44))
    elif ch == "h":  # Chartaab's h
        ra = 58
        s = [[("M", x, TOP_A), ("L", x, FOOT)], [("M", x, TOP_X + ra), ("A", x + ra, TOP_X + ra, ra, 180, 360), ("L", x + 2 * ra, FOOT)]]
        right = x + 2 * ra
    elif ch == "a":  # Chartaab's a
        cx = x + BOWL
        s = [[("A", cx, CY, BOWL, 0, 360)], [("M", cx + BOWL, TOP_X), ("L", cx + BOWL, FOOT)]]
        right = cx + BOWL
    elif ch == "r":  # Chartaab's r
        ra = 56
        s = [[("M", x, TOP_X), ("L", x, FOOT)], [("M", x, TOP_X + ra), ("A", x + ra, TOP_X + ra, ra, 180, 270), ("L", x + ra + 18, TOP_X)]]
        right = x + ra + 18
    elif ch == "W":
        a = W_STEP
        s = [[("M", x, TOP_C), ("L", x + a, FOOT), ("L", x + 2 * a, TOP_C), ("L", x + 3 * a, FOOT), ("L", x + 4 * a, TOP_C)]]
        right = x + 4 * a
    elif ch == "e":  # PageSplice's e
        cx = x + BOWL
        s = [[("M", cx - BOWL, CY), ("L", cx + BOWL, CY), ("A", cx, CY, BOWL, 0, -306)]]
        right = cx + BOWL
    elif ch == "v":
        a = V_STEP
        s = [[("M", x, TOP_X), ("L", x + a, FOOT), ("L", x + 2 * a, TOP_X)]]
        right = x + 2 * a
    else:
        raise ValueError(ch)
    return s, right, dots


# optical pairs: the W's open arms take the neighbours in
KERN = {("r", "W"): -10, ("W", "e"): -34, ("a", "v"): -12, ("v", "e"): -12}


def word(text="CharWeave", gap=GAP, split_gap=0):
    """Lay out the word. split_gap: extra air between 'Char' and 'Weave'. Returns dict(letters, width, joint)."""
    out, x, prev, joint = [], W / 2, None, None
    for ch in text:
        if prev is not None:
            x += KERN.get((prev, ch), 0)
        if ch == "W":
            x += split_gap
            joint = out[-1][4]
        s, right, dots = glyph(ch, x)
        out.append((ch, s, dots, x - W / 2, right + W / 2))
        x = right + W + gap
        prev = ch
    return dict(letters=out, width=out[-1][4], joint=joint)
