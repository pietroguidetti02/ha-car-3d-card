"""Try several cabin camera settings and save a contact sheet: python tools/prova_abitacolo.py"""
import io
import json
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).parent))
from screenshots import OUT, serve, url  # noqa: E402

PROVE = [
    ([-0.3, 0.62, 0.3], "180deg 76deg 1.1m"),
    ([-0.3, 0.62, 0.3], "180deg 80deg 0.6m"),
    ([-0.3, 0.6, 0.4], "180deg 80deg 0.9m"),
    ([0, 0.6, 0.4], "180deg 80deg 1.0m"),
    ([-0.15, 0.62, 0.35], "185deg 78deg 0.8m"),
    ([0, 0.62, 0.3], "180deg 75deg 1.3m"),
]


def main():
    srv = serve()
    shots = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel="msedge")
        p = b.new_page(viewport={"width": 420, "height": 400})
        p.goto(url())
        p.wait_for_function("window.__ready === true", timeout=60000)
        for tgt, orb in PROVE:
            p.evaluate(f"""() => {{ const c=document.querySelector('car-3d-card'); c._config.cabin_target={json.dumps(tgt)};
                c._config.cabin_orbit='{orb}'; c._cabin(false); c._cabin(true); }}""")
            p.wait_for_timeout(3500)
            shots.append(Image.open(io.BytesIO(p.screenshot())).convert("RGB"))
        b.close()
    srv.shutdown()
    w, h = shots[0].size
    sheet = Image.new("RGB", (w * 3, h * 2))
    for i, s in enumerate(shots):
        sheet.paste(s, ((i % 3) * w, (i // 3) * h))
    sheet.save(OUT / "_prova_abitacolo.png")
    print("ok")


if __name__ == "__main__":
    main()
