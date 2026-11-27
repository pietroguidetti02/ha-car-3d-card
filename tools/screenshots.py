"""Generate README media from anteprima.html (fake hass): docs/demo.gif, docs/exterior.png, docs/cabin.png.

Needs: pip install playwright pillow, Microsoft Edge installed, and a model in models/ (models are not
in the repo: put your own .glb there). Usage: python tools/screenshots.py [model.glb] [paint_material]
"""
import functools
import http.server
import io
import sys
import threading
import time
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs"
MODEL = (sys.argv[1:] or ["atto2.glb"])[0]
PAINT = (sys.argv[2:] or ["phong1SG1"])[0]
PORT = 8765
FRAME_MS = 100


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    h.log_message = lambda *a: None
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def url(**kw):
    q = "&".join(f"{k}={v}" for k, v in {"model": f"models/{MODEL}", "paint": PAINT, **kw}.items())
    return f"http://127.0.0.1:{PORT}/anteprima.html?{q}"


def main() -> None:
    OUT.mkdir(exist_ok=True)
    srv = serve()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu"])
        # still images
        page = browser.new_page(viewport={"width": 520, "height": 560}, device_scale_factor=2)
        for name, extra in {"exterior": {}, "cabin": {"cabin": 1}}.items():
            page.goto(url(**extra))
            page.wait_for_function("window.__ready === true", timeout=60000)
            page.wait_for_timeout(4500)
            img = Image.open(io.BytesIO(page.screenshot())).convert("RGB")
            img.resize((img.width // 2, img.height // 2), Image.LANCZOS).save(OUT / f"{name}.png", optimize=True)
        page.close()
        # animated tour
        page = browser.new_page(viewport={"width": 420, "height": 470}, device_scale_factor=1)
        page.goto(url(demo=1, h=340))
        page.wait_for_function("window.__ready === true", timeout=60000)
        frames, t0 = [], time.time()
        while not page.evaluate("window.__done === true") and time.time() - t0 < 30:
            frames.append(Image.open(io.BytesIO(page.screenshot())).convert("RGB"))
            page.wait_for_timeout(FRAME_MS - 50)
        pal = [f.quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE) for f in frames]
        pal[0].save(OUT / "demo.gif", save_all=True, append_images=pal[1:], duration=FRAME_MS, loop=0, optimize=True)
        browser.close()
    srv.shutdown()
    print("frames:", len(frames), "->", OUT)


if __name__ == "__main__":
    main()
