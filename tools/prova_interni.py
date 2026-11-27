"""Cabin before/after interior tint: python tools/prova_interni.py model.glb paint color mat1,mat2"""
import io, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(Path(__file__).parent))
import screenshots as S  # noqa: E402
S.MODEL, S.PAINT = sys.argv[1], sys.argv[2]
COL, MATS = sys.argv[3], sys.argv[4]


def main():
    srv = S.serve(); shots = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel="msedge")
        p = b.new_page(viewport={"width": 420, "height": 400})
        for k in [dict(chg=0, cabin=1), dict(chg=0, cabin=1, int=COL, imat=MATS), dict(chg=0, cabin=1, int=COL, imat=MATS, theme="light")]:
            p.goto(S.url(**k)); p.wait_for_function("window.__ready === true", timeout=60000)
            p.wait_for_timeout(4500)
            shots.append(Image.open(io.BytesIO(p.screenshot())).convert("RGB"))
        b.close()
    srv.shutdown()
    w, h = shots[0].size
    sheet = Image.new("RGB", (w * len(shots), h))
    for i, s in enumerate(shots): sheet.paste(s, (i * w, 0))
    sheet.save(S.OUT / "_prova_interni.png"); print("ok")


if __name__ == "__main__":
    main()
