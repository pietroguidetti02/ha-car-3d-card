"""Battery-fill test: python tools/prova_ricarica.py model.glb paint"""
import io, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(Path(__file__).parent))
import screenshots as S  # noqa: E402
S.MODEL, S.PAINT = sys.argv[1], sys.argv[2]
CASI = [dict(chg=0, nohs=1, name="off"), dict(soc=25, nohs=1, name="25"), dict(soc=61, nohs=1, name="61"), dict(soc=95, nohs=1, name="95")]


def main():
    srv = S.serve(); shots = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel="msedge")
        p = b.new_page(viewport={"width": 360, "height": 330})
        msgs = []
        p.on("console", lambda m: msgs.append(m.text) if m.type in ("error", "warning") else None)
        for k in CASI:
            p.goto(S.url(**k)); p.wait_for_function("window.__ready === true", timeout=60000)
            p.evaluate("document.querySelector('car-3d-card')._mv.autoRotate=false")
            p.wait_for_timeout(5000)
            print(k["name"], p.evaluate("(()=>{const c=document.querySelector('car-3d-card');return JSON.stringify({fill:!!c._fill,chg:c._chg})})()"))
            shots.append(Image.open(io.BytesIO(p.screenshot())).convert("RGB"))
        b.close()
    srv.shutdown()
    w, h = shots[0].size
    sheet = Image.new("RGB", (w * 2, h * 2))
    for i, s in enumerate(shots): sheet.paste(s, ((i % 2) * w, (i // 2) * h))
    sheet.save(S.OUT / "_prova_ricarica.png"); print("console:", [m for m in msgs if '404' not in m][:5])


if __name__ == "__main__":
    main()
