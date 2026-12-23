"""Crea scarica/Artheria.html, il gioco in un solo file. Richiede Node: usa esbuild tramite npx."""
import base64, json, re, subprocess, tempfile
from pathlib import Path

R = Path(__file__).resolve().parent.parent
FLAG = re.compile(r"<script>window\.ARTHERIA_FILE.*?</script>\n?")

with tempfile.TemporaryDirectory() as t:
    out = Path(t) / "gioco.js"
    subprocess.run(f'npx --yes esbuild "{R / "js/main.js"}" --bundle --format=iife --minify-whitespace --legal-comments=eof '
                   f'"--alias:three={R / "lib/three.module.js"}" "--outfile={out}" --log-level=error', shell=True, check=True)
    js = out.read_text(encoding="utf-8").replace("</script", "<\\/script")

img = {f.stem: "data:image/jpeg;base64," + base64.b64encode(f.read_bytes()).decode() for f in sorted((R / "img").glob("*.jpg"))}
js = re.sub(r"img/\$\{([^}]+)\}\.jpg", r"${window.IMG[\1]}", js).replace("img/mappa.jpg", "${window.IMG.mappa}")
html = FLAG.sub("", (R / "index.html").read_text(encoding="utf-8"))
html = re.sub(r'<script type="importmap">.*?</script>', "", html)
html = html.replace('<link rel="stylesheet" href="css/gioco.css">', "<style>" + (R / "css/gioco.css").read_text(encoding="utf-8") + "</style>")
html = html.replace('src="img/mappa.jpg"', f'src="{img["mappa"]}"')
html = html.replace('<script type="module" src="js/main.js"></script>',
                    f"<script>window.ARTHERIA_FILE=1;window.IMG={json.dumps(img)}</script><script>{js}</script>")
(R / "scarica").mkdir(exist_ok=True)
(R / "scarica/Artheria.html").write_text(html, encoding="utf-8")
print("Creato scarica/Artheria.html")
