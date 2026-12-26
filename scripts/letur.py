#!/usr/bin/env python3
# Joðletur, one letter at a time: draws a letter again from its pixels, into the typeface's files, the map viewer's own copy and the letters' as well.
#   pip install fonttools brotli && python3 scripts/letur.py
# A letter is drawn on an eighth of its size, with its foot on the line. The ð it came with had its stroke filled
# into a lump over the bowl and was read as å; here the stroke crosses an open stem. The j's tail reached out under
# the letter before it and swallowed the dot in play.jodcraft.world; here it is flat, as on g and y, and stays inside.
# A letter's width, when it is another than it came with, goes into src/lib/jodletur.ts too.
from pathlib import Path
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

# the pixels, how many rows of them hang under the line, and the width with the gap after it
STAFIR = {
    'ð': (['.#...', '..###', '.##..', '...#.', '.####', '#...#', '#...#', '.###.'], 0, 6),
    'j': (['..#', '...', '..#', '..#', '..#', '..#', '..#', '..#', '##.'], 2, 4),
}

def utlina(rows, under=0):
    """the outline round the pixels: every edge with ink on its right hand only, walked round until it closes"""
    on = {(x, len(rows) - 1 - under - y) for y, r in enumerate(rows) for x, c in enumerate(r) if c == '#'}
    ways = {}
    for x, y in on:
        for a, b, beside in (((x, y), (x, y + 1), (x - 1, y)), ((x, y + 1), (x + 1, y + 1), (x, y + 1)), ((x + 1, y + 1), (x + 1, y), (x + 1, y)), ((x + 1, y), (x, y), (x, y - 1))):
            if beside not in on: ways.setdefault(a, []).append(b)
    loops = []
    while ways:
        at = start = min(ways); loop, was = [], None
        while True:
            to = ways[at]
            # where two pixels meet at a corner, turn towards the one this edge belongs to
            n = to[0] if len(to) == 1 or was is None else max(to, key=lambda t: (t[0] - at[0]) * was[1] - (t[1] - at[1]) * was[0])
            to.remove(n)
            if not to: del ways[at]
            way = (n[0] - at[0], n[1] - at[1])
            if way != was: loop.append(at)
            at, was = n, way
            if at == start: break
        loops.append(loop)
    return loops

here = Path(__file__).resolve().parent.parent
for name in ('src/app/fonts/jodletur.ttf', 'src/app/fonts/jodletur.woff2', 'public/bluemap-jod/fonts/jodletur.woff2', 'public/email-fonts/jodletur.woff2'):
    font = TTFont(here / name); step = font['head'].unitsPerEm // 8
    for letter, (rows, under, width) in STAFIR.items():
        glyph = font.getBestCmap().get(ord(letter))
        if not glyph: continue
        pen = TTGlyphPen(None)
        for loop in utlina(rows, under):
            pen.moveTo((loop[0][0] * step, loop[0][1] * step))
            for x, y in loop[1:]: pen.lineTo((x * step, y * step))
            pen.closePath()
        font['glyf'][glyph] = pen.glyph(); font['hmtx'][glyph] = (width * step, 0)
    font.save(here / name); print(name, (here / name).stat().st_size)
