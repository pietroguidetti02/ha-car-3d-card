"""Builds dist/car-3d-card.js = bundled <model-viewer> (vendor/, Apache-2.0) + src/car-3d-card.js.
No code is loaded from a CDN at runtime.  python tools/build.py"""
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
mv = (ROOT / "vendor/model-viewer.min.js").read_text(encoding="utf8")
mv = re.sub(r"\n//# sourceMappingURL=.*$", "", mv.rstrip())
# don't redefine the element if another card already loaded model-viewer; drop the ES exports
mv, n = re.subn(r'customElements\.define\("model-viewer",(\w+)\);export\{[^}]*\};?$',
                r'customElements.get("model-viewer")||customElements.define("model-viewer",\1);', mv)
assert n == 1, "model-viewer tail not found"
card = (ROOT / "src/car-3d-card.js").read_text(encoding="utf8")
head = ("/* Car 3D Card - built file. Source: src/car-3d-card.js (MIT).\n"
        " * Includes @google/model-viewer 3.5.0 (Apache-2.0, https://github.com/google/model-viewer)"
        " and three.js (MIT).\n"
        " * dist/draco_* (Draco, Apache-2.0) and dist/basis_transcoder.* (Basis Universal, Apache-2.0) are the decoders model-viewer uses for compressed models. */\n")
out = ROOT / "dist/car-3d-card.js"
out.parent.mkdir(exist_ok=True)
# Draco/KTX2 decoders ship next to this file (dist/), so compressed models work offline too.
# model-viewer reads self.ModelViewerElement.*Location every time an element is created, so it
# must stay set. Only fill in what is missing, so a config made by someone else wins.
pre = ("{const b=new URL('./',import.meta.url).href,M=self.ModelViewerElement||(self.ModelViewerElement={});"
       "M.dracoDecoderLocation||(M.dracoDecoderLocation=b);M.ktx2TranscoderLocation||(M.ktx2TranscoderLocation=b);}\n")
post = "\n"
for f in sorted((ROOT / "vendor/decoders").iterdir()):
    shutil.copyfile(f, ROOT / "dist" / f.name)
out.write_text(head + "(()=>{\n" + pre + mv + post + "})();\n" + card, encoding="utf8", newline="\n")
print(out, out.stat().st_size // 1024, "KB")
