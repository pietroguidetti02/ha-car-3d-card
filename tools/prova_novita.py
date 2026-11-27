"""Contact sheet of the 1.1 features: python tools/prova_novita.py model.glb paint"""
import io, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(Path(__file__).parent))
import screenshots as S  # noqa: E402
S.MODEL, S.PAINT = sys.argv[1], sys.argv[2]
CASI = [dict(), dict(theme="light"), dict(chg=0)]


def main():
    srv = S.serve(); shots = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel="msedge")
        p = b.new_page(viewport={"width": 400, "height": 470})
        msgs = []
        p.on("console", lambda m: msgs.append(m.text) if m.type == "error" else None)
        for k in CASI:
            p.goto(S.url(**k)); p.wait_for_function("window.__ready === true", timeout=60000)
            p.wait_for_timeout(3000)
            shots.append(Image.open(io.BytesIO(p.screenshot())).convert("RGB"))
        b.close()
    srv.shutdown()
    w, h = shots[0].size
    sheet = Image.new("RGB", (w * len(shots), h))
    for i, s in enumerate(shots): sheet.paste(s, (i * w, 0))
    sheet.save(S.OUT / "_prova_novita.png"); print("errori console:", msgs[:5])


if __name__ == "__main__":
    main()
