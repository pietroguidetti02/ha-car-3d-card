"""Which material is the paint? Renders the model with red on each candidate: python tools/prova_colore.py model.glb mat1 mat2 ..."""
import io
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).parent))
import screenshots as S  # noqa: E402

MODEL = sys.argv[1]
MATS = sys.argv[2:]
S.MODEL = MODEL


def main():
    srv = S.serve()
    shots = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel="msedge")
        p = b.new_page(viewport={"width": 360, "height": 340})
        for m in MATS:
            p.goto(S.url(paint=m, color="%23d01818", nohs=1, name=m))
            p.wait_for_function("window.__ready === true", timeout=60000)
            p.evaluate("document.querySelector('car-3d-card')._mv.autoRotate=false")
            p.wait_for_timeout(2500)
            shots.append(Image.open(io.BytesIO(p.screenshot())).convert("RGB"))
        b.close()
    srv.shutdown()
    w, h = shots[0].size
    sheet = Image.new("RGB", (w * min(3, len(shots)), h * ((len(shots) + 2) // 3)))
    for i, s in enumerate(shots):
        sheet.paste(s, ((i % 3) * w, (i // 3) * h))
    sheet.save(S.OUT / "_prova_colore.png")
    print("ok")


if __name__ == "__main__":
    main()
