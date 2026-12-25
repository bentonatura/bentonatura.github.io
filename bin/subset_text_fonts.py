#!/usr/bin/env python
"""Shrink EB Garamond in a built site to the characters a page can need.

Run after `jekyll build`. The fonts in assets/fonts are the full release
(Cyrillic, Greek, Vietnamese, swashes, ...), 150 KB each. In the built site,
keep Latin letters, punctuation and every other character that occurs on a
page, with the OpenType features in FEATURES. A new character on a page needs
nothing extra; a new feature in the CSS has to be added here.

Usage: python bin/subset_text_fonts.py [_site]
"""

import html
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

# on top of fontTools' defaults (kerning, ligatures, accents, fractions, ...):
# small capitals, and old-style, lining, tabular and proportional figures
FEATURES = ["smcp", "c2sc", "onum", "lnum", "tnum", "pnum"]

site = Path(sys.argv[1] if len(sys.argv) > 1 else "_site")

wanted = set(range(0x20, 0x180)) | set(range(0x2010, 0x2040))
for path in list(site.rglob("*.html")) + list(site.rglob("*.js")):
    wanted.update(map(ord, html.unescape(path.read_text(encoding="utf-8", errors="ignore"))))

fonts = sorted((site / "assets/fonts").glob("EBGaramond*.woff2"))
if not fonts:
    sys.exit("EB Garamond not found")
for font_path in fonts:
    before = font_path.stat().st_size
    font = TTFont(font_path)
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features += FEATURES
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=wanted)
    subsetter.subset(font)
    font.flavor = "woff2"
    font.save(font_path)
    print(f"{font_path.name}: {before // 1024} KiB -> {font_path.stat().st_size // 1024} KiB")
