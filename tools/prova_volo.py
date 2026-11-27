"""Cabin flight test after auto-rotation: python tools/prova_volo.py model.glb paint"""
import io, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(Path(__file__).parent))
import screenshots as S  # noqa: E402
S.MODEL, S.PAINT = sys.argv[1], sys.argv[2]
TIMES = [0, 300, 600, 900, 1200, 1700, 2500]


def main():
    srv = S.serve(); rows = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel="msedge")
        p = b.new_page(viewport={"width": 420, "height": 400})
        p.goto(S.url(chg=0)); p.wait_for_function("window.__ready === true", timeout=60000)
        p.evaluate("(()=>{const mv=document.querySelector('car-3d-card')._mv; mv.autoRotateDelay=0; mv.rotationPerSecond='60deg'; mv.autoRotate=true;})()")
        p.wait_for_timeout(2500)
        for on in ["true", "false"]:
            p.evaluate(f"document.querySelector('car-3d-card')._cabin({on})")
            fr, prev = [], 0
            for t in TIMES:
                p.wait_for_timeout(t - prev); prev = t
                fr.append(Image.open(io.BytesIO(p.screenshot())).convert("RGB").resize((210, 200)))
            rows.append(fr)
        b.close()
    srv.shutdown()
    sheet = Image.new("RGB", (210 * len(TIMES), 200 * len(rows)))
    for j, r in enumerate(rows):
        for i, f in enumerate(r): sheet.paste(f, (i * 210, j * 200))
    sheet.save(S.OUT / "_prova_volo.png"); print("ok")


if __name__ == "__main__":
    main()
