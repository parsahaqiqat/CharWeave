"""CharWeave's icon set: 24 px grid, 1.75 strokes with round ends (Chartaab's pen, thinner), outlined to plain shapes.

The one signature: where two strokes cross, one passes under the other and stops a gap short on both sides, as a weft
does under a warp. The X, the plus, the struck-through eye, overlapping people and copied cards all show it.

    python icons.py -> icons/svg/*.svg, icons/icons.svg (sprite, ids cw-*), icons/icons.tsx, icons/lucide-map.md,
                       icons/preview.svg, build/manifest/icons.json
"""
from __future__ import annotations

from shapely.geometry import MultiPolygon, Point, Polygon, box
from shapely.ops import unary_union

from cw import INK, Manifest, Renders, n, svg, write
from outline import shape_d, stroke_shape

SW = 1.75      # stroke
GAP = 1.4      # air each side of a stroke that passes over


# ---------------------------------------------------------------- drawing words
def L(x1, y1, x2, y2):
    return [("M", x1, y1), ("L", x2, y2)]


def P(*pts, closed=False):
    s = [("M", *pts[0])] + [("L", *p) for p in pts[1:]]
    return s + [("L", *pts[0])] if closed else s


def C(cx, cy, r):
    return [("A", cx, cy, r, 0, 360)]


def ARC(cx, cy, r, a0, a1):
    return [("A", cx, cy, r, a0, a1)]


def RR(x, y, w, h, r):
    return [("M", x + r, y), ("L", x + w - r, y), ("A", x + w - r, y + r, r, -90, 0), ("L", x + w, y + h - r), ("A", x + w - r, y + h - r, r, 0, 90),
            ("L", x + r, y + h), ("A", x + r, y + h - r, r, 90, 180), ("L", x, y + r), ("A", x + r, y + r, r, 180, 270)]


def CU(*segs):
    """A free path: ("M", x, y), ("L", x, y), ("C", x1, y1, x2, y2, x, y)."""
    return list(segs)


def s(*strokes, lvl=0):
    return ("s", list(strokes), lvl)


def dot(cx, cy, r=1.1, lvl=0):
    return ("f", Point(cx, cy).buffer(r, quad_segs=16), lvl)


def fill(geom, lvl=0):
    return ("f", geom, lvl)


def knock(geom):
    return ("k", geom, 0)


def person(cx, hy, hr, by, w, foot=20):
    """A head at (cx, hy) and shoulders from by down to foot, w either side."""
    return [C(cx, hy, hr), CU(("M", cx - w, foot), ("C", cx - w + .7, by + 2.3, cx - w * .45, by, cx, by), ("C", cx + w * .45, by, cx + w - .7, by + 2.3, cx + w, foot))]


EYE = CU(("M", 2.5, 12), ("C", 4.6, 7.8, 8, 5.5, 12, 5.5), ("C", 16, 5.5, 19.4, 7.8, 21.5, 12), ("C", 19.4, 16.2, 16, 18.5, 12, 18.5), ("C", 8, 18.5, 4.6, 16.2, 2.5, 12))
SHIELD = CU(("M", 12, 3.5), ("L", 19, 6), ("L", 19, 11.5), ("C", 19, 15.9, 16, 19.2, 12, 20.5), ("C", 8, 19.2, 5, 15.9, 5, 11.5), ("L", 5, 6), ("L", 12, 3.5))
CARD = CU(("M", 6.5, 4), ("L", 15, 4), ("L", 19, 8), ("L", 19, 18.5), ("A", 17.5, 18.5, 1.5, 0, 90), ("L", 6.5, 20), ("A", 6.5, 18.5, 1.5, 90, 180), ("L", 5, 5.5), ("A", 6.5, 5.5, 1.5, 180, 270))
CAL = [RR(4, 5.5, 16, 14.5, 2), L(4, 10, 20, 10), L(8.5, 3.5, 8.5, 7.5), L(15.5, 3.5, 15.5, 7.5)]


def half(cx, cy, r, frac):
    """A filled wedge from 12 o'clock, clockwise, frac of the disc."""
    import math
    pts = [(cx, cy)] + [(cx + r * math.sin(2 * math.pi * frac * i / 40), cy - r * math.cos(2 * math.pi * frac * i / 40)) for i in range(41)]
    return Polygon(pts)


ICONS = {
    # navigation and views
    "board": ("Board", "Kanban", [s(RR(3.5, 4, 4.5, 16, 1.2), RR(9.75, 4, 4.5, 11, 1.2), RR(16, 4, 4.5, 7, 1.2))]),
    "list": ("List", "List", [s(L(9, 6, 20, 6), L(9, 12, 20, 12), L(9, 18, 20, 18)), dot(4.5, 6, 1.2), dot(4.5, 12, 1.2), dot(4.5, 18, 1.2)]),
    "workspace": ("Workspace", "Building2, LayoutGrid", [s(RR(5.5, 3.5, 13, 17, 1.6), RR(10.25, 15.5, 3.5, 5, .6)), dot(9.25, 7.75), dot(14.75, 7.75), dot(9.25, 11.5), dot(14.75, 11.5)]),
    "project": ("Project", "Folder", [s(CARD, L(8.5, 12, 15.5, 12), L(8.5, 15.5, 13, 15.5))]),
    "menu": ("Menu", "Menu", [s(L(4, 7, 20, 7), L(4, 12, 20, 12), L(4, 17, 20, 17))]),
    "search": ("Search", "Search", [s(C(10.5, 10.5, 6.5), L(15.3, 15.3, 20, 20))]),
    "search-none": ("Nothing found", "SearchX", [s(C(10.5, 10.5, 6.5), L(15.3, 15.3, 20, 20)), s(L(8.2, 8.2, 12.8, 12.8), lvl=1), s(L(12.8, 8.2, 8.2, 12.8))]),
    "chevron-down": ("Open", "ChevronDown", [s(P((6, 9), (12, 15), (18, 9)))]),
    "chevron-up": ("Close", "", [s(P((6, 15), (12, 9), (18, 15)))]),
    "chevron-right": ("Next, breadcrumb", "ChevronRight", [s(P((9, 6), (15, 12), (9, 18)))]),
    "chevron-left": ("Back", "", [s(P((15, 6), (9, 12), (15, 18)))]),
    "arrow-right": ("Go", "ArrowRight", [s(L(4, 12, 20, 12), P((14, 6), (20, 12), (14, 18)))]),
    "arrow-left": ("Back", "", [s(L(20, 12, 4, 12), P((10, 6), (4, 12), (10, 18)))]),
    "external": ("Opens elsewhere", "", [s(P((14, 4), (20, 4), (20, 10)), L(20, 4, 11, 13), P((18, 14), (18, 20), (4, 20), (4, 6), (10, 6)))]),
    # actions
    "plus": ("Add", "Plus", [s(L(12, 5, 12, 19), lvl=1), s(L(5, 12, 19, 12))]),
    "minus": ("Remove", "", [s(L(5, 12, 19, 12))]),
    "close": ("Close", "X", [s(L(6, 6, 18, 18), lvl=1), s(L(18, 6, 6, 18))]),
    "check": ("Done, saved", "", [s(P((5, 12.5), (10, 17.5), (19, 7)))]),
    "more": ("More actions", "", [dot(5.5, 12, 1.6), dot(12, 12, 1.6), dot(18.5, 12, 1.6)]),
    "grip": ("Drag", "GripVertical", [dot(9, 6, 1.4), dot(15, 6, 1.4), dot(9, 12, 1.4), dot(15, 12, 1.4), dot(9, 18, 1.4), dot(15, 18, 1.4)]),
    "edit": ("Rename, edit", "Pencil", [s(CU(("M", 14.5, 5.5), ("L", 18.5, 9.5), ("L", 9, 19), ("L", 4, 20), ("L", 5, 15), ("L", 14.5, 5.5)), L(12.5, 7.5, 16.5, 11.5))]),
    "delete": ("Delete", "", [s(L(4.5, 7, 19.5, 7), P((9.5, 7), (9.5, 4.5), (14.5, 4.5), (14.5, 7)), P((6.5, 7), (7.5, 20), (16.5, 20), (17.5, 7)))]),
    "archive": ("Archive", "", [s(RR(3.5, 4.5, 17, 4.5, 1), P((5, 9), (5, 20), (19, 20), (19, 9)), L(10, 13, 14, 13))]),
    "copy": ("Copy", "", [s(RR(9, 9, 11, 11, 2), lvl=1), s(RR(4, 4, 11, 11, 2))]),
    "download": ("Download", "", [s(L(12, 4, 12, 15), P((7.5, 10.5), (12, 15), (16.5, 10.5)), L(5, 19.5, 19, 19.5))]),
    "undo": ("Undo", "", [s(P((9, 14), (4.5, 9.5), (9, 5)), CU(("M", 4.5, 9.5), ("L", 14.5, 9.5), ("A", 14.5, 14.5, 5, -90, 90), ("L", 11, 19.5)))]),
    "move": ("Move to a column", "", [s(RR(3.5, 5, 7, 14, 1.5), L(13, 12, 20.5, 12), P((17, 8.5), (20.5, 12), (17, 15.5)))]),
    "column-add": ("Add a column", "", [s(RR(3.5, 4, 7, 16, 1.5), L(17, 8, 17, 16), L(13, 12, 21, 12))]),
    "filter": ("Filter", "ListFilter", [s(L(4, 6, 20, 6), L(7, 12, 17, 12), L(10, 18, 14, 18))]),
    "sort": ("Sort", "", [s(L(7, 4, 7, 20), P((3.5, 16.5), (7, 20), (10.5, 16.5)), L(13, 6, 21, 6), L(13, 12, 19, 12), L(13, 18, 16, 18))]),
    "settings": ("Settings", "", [s(L(4, 7, 12.5, 7), L(17.5, 7, 20, 7), C(15, 7, 2.2), L(4, 17, 6.5, 17), L(11.5, 17, 20, 17), C(9, 17, 2.2))]),
    # people and access
    "person": ("Account", "", [s(*person(12, 8, 3.5, 14, 7))]),
    "members": ("Workspace members", "Users", [s(*person(9.5, 8.5, 3.5, 14.2, 6.5), lvl=1), s(C(16, 7.5, 3), CU(("M", 15.5, 13.2), ("C", 18.5, 13.4, 20.6, 15.6, 21, 19)))]),
    "team": ("Teams", "Users", [s(*person(12, 8.5, 3, 14.8, 5.5), lvl=1), s(C(6, 9.5, 2.4), CU(("M", 2.5, 18), ("C", 2.9, 15.5, 4.3, 14, 6, 14))),
                                s(C(18, 9.5, 2.4), CU(("M", 21.5, 18), ("C", 21.1, 15.5, 19.7, 14, 18, 14)))]),
    "person-add": ("Add a person", "", [s(C(10, 8, 3.5), CU(("M", 3, 20), ("C", 3.8, 16.3, 6.6, 14, 10, 14), ("C", 11.4, 14, 12.6, 14.4, 13.6, 15))), s(L(18.5, 13, 18.5, 20), L(15, 16.5, 22, 16.5))]),
    "person-remove": ("Remove a person", "UserRoundMinus", [s(C(10, 8, 3.5), CU(("M", 3, 20), ("C", 3.8, 16.3, 6.6, 14, 10, 14), ("C", 11.4, 14, 12.6, 14.4, 13.6, 15)), L(15.5, 16.5, 21.5, 16.5))]),
    "access": ("Project access", "Users (Access)", [s(*person(8.5, 8, 3.2, 13.8, 5.8)), s(RR(13.5, 13, 7.5, 7, 1.3), CU(("M", 15.2, 13), ("L", 15.2, 11.6), ("A", 17.25, 11.6, 2.05, 180, 360), ("L", 19.3, 13)), lvl=1)]),
    "admin": ("Administration", "Shield", [s(SHIELD, P((9, 12), (11.2, 14.2), (15, 10.2)))]),
    "lock": ("Private", "LockKeyhole", [s(RR(5, 10.5, 14, 10, 2), CU(("M", 8.5, 10.5), ("L", 8.5, 8), ("A", 12, 8, 3.5, 180, 360), ("L", 15.5, 10.5))), dot(12, 15.5, 1.3)]),
    "key": ("Password", "KeyRound", [s(C(7.5, 15.5, 3.6), L(10.1, 13, 20, 3.5), L(17, 6.5, 19.5, 9), L(14.4, 9, 16.4, 11))]),
    "authenticator": ("Two-factor authentication", "Shield (2FA)", [s(RR(7, 3, 10, 18, 2.2), L(11, 17.6, 13, 17.6)), dot(9.8, 10.5, 1), dot(12, 10.5, 1), dot(14.2, 10.5, 1)]),
    "qr": ("Scan a code", "", [s(RR(4, 4, 6, 6, 1), RR(14, 4, 6, 6, 1), RR(4, 14, 6, 6, 1)), dot(15, 15, 1.1), dot(19, 15, 1.1), dot(17, 17, 1.1), dot(15, 19, 1.1), dot(19, 19, 1.1)]),
    "sign-in": ("Sign in", "LockKeyhole (sign-in)", [s(P((14, 4), (19, 4), (19, 20), (14, 20)), L(4, 12, 14.5, 12), P((11, 8.5), (14.5, 12), (11, 15.5)))]),
    "sign-out": ("Sign out", "LogOut", [s(P((10, 4), (5, 4), (5, 20), (10, 20)), L(9.5, 12, 20, 12), P((16.5, 8.5), (20, 12), (16.5, 15.5)))]),
    "connection": ("MCP connections", "Plug", [s(L(9, 3, 9, 7), L(15, 3, 15, 7), CU(("M", 6, 7), ("L", 18, 7), ("L", 18, 10), ("C", 18, 13.3, 15.3, 16, 12, 16), ("C", 8.7, 16, 6, 13.3, 6, 10), ("L", 6, 7)), L(12, 16, 12, 21))]),
    "code": ("Token, code", "", [s(P((8, 7), (3, 12), (8, 17)), P((16, 7), (21, 12), (16, 17)), L(13.6, 5, 10.4, 19))]),
    "terminal": ("Command line", "Terminal", [s(RR(3, 4.5, 18, 15, 2), P((7, 9.5), (9.8, 12), (7, 14.5)), L(12, 15, 16.5, 15))]),
    "server": ("Server", "", [s(RR(4, 4, 16, 7, 1.6), RR(4, 13, 16, 7, 1.6)), dot(7.5, 7.5, 1.1), dot(7.5, 16.5, 1.1)]),
    "eye": ("Show password", "Eye", [s(EYE, C(12, 12, 3))]),
    "eye-off": ("Hide password", "EyeOff", [s(EYE, C(12, 12, 3)), s(L(4, 4, 20, 20), lvl=1)]),
    # issues
    "type-task": ("Task", "SquareCheck", [s(RR(4.5, 4.5, 15, 15, 3), P((8.5, 12.2), (10.9, 14.6), (15.5, 9.6)))]),
    "type-bug": ("Bug", "Bug", [s(RR(7.5, 8.5, 9, 11.5, 4.5), ARC(12, 8.6, 2.6, 180, 360), L(4, 13, 7.5, 13), L(16.5, 13, 20, 13), L(5, 18.5, 7.7, 16.9), L(19, 18.5, 16.3, 16.9),
                                     L(5, 7.5, 7.8, 9.4), L(19, 7.5, 16.2, 9.4), L(12, 12, 12, 19.5))]),
    "type-story": ("Story", "ListTodo (story)", [s(P((6.5, 4), (17.5, 4), (17.5, 20), (12, 16.4), (6.5, 20), closed=True))]),
    "issues": ("Issues", "ListTodo (empty state)", [s(RR(4.5, 3.5, 15, 17, 2), L(8, 8.5, 16, 8.5), L(8, 12.5, 16, 12.5), L(8, 16.5, 12.5, 16.5))]),
    "status-todo": ("To do", "Circle", [s(C(12, 12, 7.5))]),
    "status-progress": ("In progress", "CircleDot", [s(C(12, 12, 7.5)), fill(half(12, 12, 4.4, .5))]),
    "status-review": ("Review", "", [s(C(12, 12, 7.5)), fill(half(12, 12, 4.4, .75))]),
    "status-done": ("Done", "CheckCircle2", [fill(Point(12, 12).buffer(8.4, quad_segs=24)), knock(stroke_shape([P((8.4, 12.3), (10.9, 14.8), (15.8, 9.5))], 1.9))]),
    "empty": ("Empty column", "CircleEllipsis", [s(*[ARC(12, 12, 7.5, a, a + 26) for a in range(-90, 270, 45)])]),
    "priority-urgent": ("Urgent", "CircleAlert (priority)", [s(P((6.5, 12.5), (12, 7), (17.5, 12.5)), P((6.5, 18.5), (12, 13), (17.5, 18.5)))]),
    "priority-high": ("High", "ArrowUp", [s(L(12, 19, 12, 5), P((6.5, 10.5), (12, 5), (17.5, 10.5)))]),
    "priority-normal": ("Normal", "Equal", [s(L(5, 9.5, 19, 9.5), L(5, 14.5, 19, 14.5))]),
    "priority-low": ("Low", "ArrowDown", [s(L(12, 5, 12, 19), P((6.5, 13.5), (12, 19), (17.5, 13.5)))]),
    "priority": ("Priority", "Flag", [s(L(6, 21, 6, 4), CU(("M", 6, 4.5), ("L", 18, 4.5), ("L", 15, 9), ("L", 18, 13.5), ("L", 6, 13.5)))]),
    "calendar": ("Due date", "CalendarDays", [s(*CAL)]),
    "due-soon": ("Due soon, overdue", "", [s(RR(4, 5.5, 11, 14.5, 2), L(4, 10, 15, 10), L(8, 3.5, 8, 7.5)), s(C(17, 16, 4.6), lvl=1), s(P((17, 13.6), (17, 16.2), (18.7, 17.3)), lvl=1)]),
    "clock": ("Time", "", [s(C(12, 12, 8), P((12, 7.5), (12, 12), (15, 14)))]),
    "activity": ("Activity", "", [s(P((3, 12), (7, 12), (10, 6), (14, 18), (17, 12), (21, 12)))]),
    # feedback
    "alert": ("Error", "CircleAlert", [s(C(12, 12, 8), L(12, 8, 12, 12.6)), dot(12, 15.7, 1.15)]),
    "warning": ("Warning", "", [s(CU(("M", 12, 4.2), ("L", 20.8, 19.5), ("L", 3.2, 19.5), ("L", 12, 4.2)), L(12, 10, 12, 14)), dot(12, 16.8, 1.1)]),
    "info": ("Information", "", [s(C(12, 12, 8), L(12, 11, 12, 16)), dot(12, 8.2, 1.15)]),
    "help": ("Help", "", [s(C(12, 12, 8), CU(("M", 9.6, 9.8), ("C", 9.9, 8.5, 10.9, 7.7, 12.1, 7.7), ("C", 13.5, 7.7, 14.5, 8.6, 14.5, 9.9), ("C", 14.5, 11.6, 12, 11.8, 12, 13.6))), dot(12, 16.4, 1.15)]),
    "sun": ("Light", "", [s(C(12, 12, 4), *[L(12 + 6.8 * c, 12 + 6.8 * d, 12 + 8.8 * c, 12 + 8.8 * d) for c, d in [(1, 0), (-1, 0), (0, 1), (0, -1), (.707, .707), (-.707, .707), (.707, -.707), (-.707, -.707)]])]),
    "moon": ("Dark", "", [s(CU(("M", 20, 14.6), ("C", 18.9, 18, 15.7, 20.4, 12, 20.4), ("C", 7.4, 20.4, 3.6, 16.6, 3.6, 12), ("C", 3.6, 8.3, 6, 5.1, 9.4, 4), ("C", 8.3, 9.8, 12.9, 15.6, 20, 14.6)))]),
}


def build(elements):
    """Shapes per level; a higher level cuts a gap into everything below where they cross."""
    layers = {}
    for kind, data, lvl in elements:
        if kind == "s":
            g = stroke_shape(data, SW, step=.25, res=12)
            cut = stroke_shape(data, SW + 2 * GAP, step=.25, res=12)
        elif kind == "f":
            g, cut = data, data.buffer(GAP)
        else:
            continue
        layers.setdefault(lvl, []).append((g, cut))
    out = []
    for lvl in sorted(layers):
        for g, _ in layers[lvl]:
            above = [c for l2 in layers if l2 > lvl for _, c in layers[l2]]
            out.append(g.difference(unary_union(above)) if above else g)
    geom = unary_union(out)
    for kind, data, _ in elements:
        if kind == "k":
            geom = geom.difference(data)
    return geom.simplify(.02)


def main():
    m = Manifest("icons")
    r = Renders("icons")
    sprite, names = [], []
    for name, (label, lucide, els) in ICONS.items():
        d = shape_d(build(els))
        write(f"icons/svg/{name}.svg", svg(24, 24, f'<path d="{d}" fill="currentColor" fill-rule="evenodd"/>', label))
        sprite.append(f'<symbol id="cw-{name}" viewBox="0 0 24 24"><path d="{d}" fill="currentColor" fill-rule="evenodd"/></symbol>')
        names.append(name)
        m.add("icons", f"icons/svg/{name}.svg", name, label, f"Replaces lucide {lucide}." if lucide else "New: for the redesigned screens.", ["icon"])
    write("icons/icons.svg", '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">\n' + "\n".join(sprite) + "\n</svg>\n")
    union = " | ".join(f'"{x}"' for x in names)
    write("icons/icons.tsx", f"""// CharWeave's icons, from the sprite at /brand/icons.svg (copy brand/icons/icons.svg to apps/web/public/brand/).
// Generated by brand/build/icons.py. Decorative by default; pass a label when the icon is the only content of a control.
export type IconName = {union};

export function Icon({{ name, size = 16, label, className }}: {{ name: IconName; size?: number; label?: string; className?: string }}) {{
  return (
    <svg width={{size}} height={{size}} className={{className}} role={{label ? "img" : undefined}} aria-label={{label}} aria-hidden={{label ? undefined : true}} focusable="false">
      <use href={{`/brand/icons.svg#cw-${{name}}`}} />
    </svg>
  );
}}
""")
    rows = "\n".join(f"| `{lu}` | `{nm}` | {lab} |" for nm, (lab, lu, _) in ICONS.items() if lu)
    new = ", ".join(f"`{nm}`" for nm, (lab, lu, _) in ICONS.items() if not lu)
    write("icons/lucide-map.md", f"""# Lucide to CharWeave

Every lucide icon the app uses today, and the CharWeave icon that replaces it. Where one lucide icon meant two things
(CircleAlert for errors and for Urgent, Shield for Administration and for two-factor sign-in), each meaning has its own icon.

| lucide | CharWeave | Means |
|---|---|---|
{rows}

New, for the redesigned screens: {new}.

Sizes: 16 px in rows, buttons and pills; 20 px in the sidebar and dialog headers; 24 px in empty states. Icons take the
colour of their text. Status and priority icons always sit beside their word.
""")
    # a preview sheet
    cols, cell = 8, 96
    rows_n = -(-len(names) // cols)
    body = f'<rect width="{cols * cell}" height="{rows_n * cell}" fill="#fff"/>'
    for i, name in enumerate(names):
        x, y = (i % cols) * cell, (i // cols) * cell
        d = shape_d(build(ICONS[name][2]))
        body += f'<g transform="translate({x + cell / 2 - 18} {y + 16}) scale(1.5)"><path d="{d}" fill="{INK}" fill-rule="evenodd"/></g>'
        body += f'<text x="{x + cell / 2}" y="{y + cell - 14}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="9.5" fill="#62646C">{name}</text>'
    write("icons/preview.svg", svg(cols * cell, rows_n * cell, body, "CharWeave icons"))
    r.add("icons/preview.svg", "icons/preview.png", cols * cell * 2, "#FFFFFF")
    for rel, slug, name, desc in [("icons/icons.svg", "sprite", "Icon sprite", "Every icon as a <symbol id=\"cw-name\">, for apps/web/public/brand/."),
                                  ("icons/icons.tsx", "icons-tsx", "icons.tsx", "A React <Icon name> that reads the sprite."),
                                  ("icons/lucide-map.md", "lucide-map", "Lucide map", "Each lucide icon the app uses and its replacement."),
                                  ("icons/preview.png", "preview", "All icons", "The whole set at 36 px.")]:
        m.add("icon-files", rel, slug, name, desc, ["icon"])
    m.save()
    r.save()
    print(len(names), "icons")


if __name__ == "__main__":
    main()
