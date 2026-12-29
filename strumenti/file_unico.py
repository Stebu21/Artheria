"""Crea scarica/Artheria.html, il gioco in un solo file. Richiede Node: usa esbuild tramite npx."""
import base64, gzip, json, re, subprocess, tempfile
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
b64 = lambda b: base64.b64encode(b).decode()
# modelli e suoni viaggiano dentro la pagina, compressi; fetch() li trova come se fossero file
pacco = {}
for f in sorted([*(R / "modelli").glob("*.*"), *(R / "suoni").glob("*.bin")]):
    b = f.read_bytes()
    z = gzip.compress(b, 9, mtime=0) if f.suffix == ".bin" else b
    pacco[f"{f.parent.name}/{f.name}"] = ("g" + b64(z)) if len(z) < len(b) * 0.97 else "n" + b64(b)
LEGGI = """<script>(()=>{const P={},vera=window.fetch;for(const s of document.querySelectorAll('script[data-f]'))P[s.dataset.f]=s;
window.fetch=async(u,o)=>{const s=P[u];if(!s)return vera(u,o);const t=s.textContent,b=atob(t.slice(1)),a=new Uint8Array(b.length);for(let i=0;i<a.length;i++)a[i]=b.charCodeAt(i);const r=new Blob([a]);return new Response(t[0]==='g'?r.stream().pipeThrough(new DecompressionStream('gzip')):r)}})()</script>"""
dati = "".join(f'<script type="text/plain" data-f="{k}">{v}</script>\n' for k, v in pacco.items()) + LEGGI
css = (R / "css/gioco.css").read_text(encoding="utf-8")
css = re.sub(r"url\(\.\./fonts/([^)]+)\)", lambda m: f"url(data:font/woff2;base64,{b64((R / 'fonts' / m[1]).read_bytes())})", css)
html = FLAG.sub("", (R / "index.html").read_text(encoding="utf-8"))
html = re.sub(r'<script type="importmap">.*?</script>', "", html)
html = html.replace('<link rel="stylesheet" href="css/gioco.css">', "<style>" + css + "</style>")
html = html.replace('src="img/mappa.jpg"', f'src="{img["mappa"]}"')
html = html.replace('<script type="module" src="js/main.js"></script>',
                    f"{dati}<script>window.ARTHERIA_FILE=1;window.IMG={json.dumps(img)}</script><script>{js}</script>")
(R / "scarica").mkdir(exist_ok=True)
(R / "scarica/Artheria.html").write_text(html, encoding="utf-8")
print(f"Creato scarica/Artheria.html, {(R / 'scarica/Artheria.html').stat().st_size / 1e6:.1f} MB")
