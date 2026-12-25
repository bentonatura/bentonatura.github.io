#!/usr/bin/env python
"""Put the stylesheets of a built site into its pages.

Run last, after the unused rules are stripped: replaces every <link> to one of
the site's own stylesheets by a <style> with its content (about 25 KB
compressed in all). A page can then be drawn as soon as it arrives, instead of
after another round trip for the CSS.

Usage: python bin/inline_css.py [_site] [base path]
"""

import posixpath
import re
import sys
from pathlib import Path

site = Path(sys.argv[1] if len(sys.argv) > 1 else "_site")
base = sys.argv[2].rstrip("/") if len(sys.argv) > 2 else ""

LINK = re.compile(r"<link\b[^>]*>")
ATTRIBUTE = re.compile(r"""([a-z-]+)=(?:"([^"]*)"|'([^']*)'|([^\s>"']+))""")
URL = re.compile(r"""url\((['"]?)(?!['"]|[a-z]+:|/|#)([^'")]*)""")


def style(match):
    attributes = {name: a or b or c for name, a, b, c in ATTRIBUTE.findall(match[0])}
    href = attributes.get("href", "").split("?")[0]
    if attributes.get("rel") != "stylesheet" or not href.startswith(base + "/") or href.startswith("//"):
        return match[0]
    # Sass starts main.css with a byte-order mark; left in, it breaks the first
    # rule (the site's colours), so read it as utf-8-sig, which drops it
    css = (site / href[len(base) + 1 :]).read_text(encoding="utf-8-sig")
    css = re.sub(r"@charset [^;]+;|/\*# sourceMappingURL=.*?\*/", "", css)
    # relative URLs start from the stylesheet's folder, no longer the page's
    folder = posixpath.dirname(href)
    css = URL.sub(lambda url: f"url({url[1]}{posixpath.normpath(posixpath.join(folder, url[2]))}", css)
    if "</style" in css:
        sys.exit(f"{href} cannot be inlined")
    kept = "".join(f' {name}="{attributes[name]}"' for name in ("id", "media") if attributes.get(name))
    return f"<style{kept}>{css.strip()}</style>"


pages = 0
for path in site.rglob("*.html"):
    if (site / "assets") in path.parents:
        continue
    page = path.read_text(encoding="utf-8")
    inlined = LINK.sub(style, page)
    if inlined != page:
        path.write_text(inlined, encoding="utf-8")
        pages += 1
if not pages:
    sys.exit("no stylesheets found to inline")
print(f"inlined the stylesheets of {pages} pages")
