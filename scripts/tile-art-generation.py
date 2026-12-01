"""Lesson tile paintings for home + /lessons (replace geometric placeholder motifs).
9Router image endpoint, style-referenced to the frozen Lesson 1 art. Raw PNGs stay in scratch.
Run: /usr/bin/python3 scripts/tile-art-generation.py [job ...]   -> scratch/tile-art/<job>-<v>.png
"""
import base64, json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]; ART = ROOT / 'public/art'; CRE = ROOT / 'public/lesson/creatures'
RAW = Path('/Users/openclaw/.hermes/cache/scratch/tile-art'); RAW.mkdir(parents=True, exist_ok=True)
MODEL = os.environ.get('TILE_MODEL', 'cx/gpt-5.6-sol-image')
STYLE = ("Soft gouache children's storybook painting matching the supplied reference art exactly: rounded clean readable shapes, "
         "gentle matte painted texture, warm golden-hour light from upper left, soft lavender shadows, palette of warm cream, peach, coral, "
         "amber, sage and muted teal. Cozy painted meadow creature sanctuary. NOT photorealistic, NOT glossy 3D, NOT flat vector, no heavy outlines. "
         "Simple uncluttered composition with one clear focal subject in the CENTER and calm soft background around it so it can be cropped to a square. "
         "Absolutely NO text, letters, numbers, writing, labels, logos or watermarks anywhere.")
JOBS = {
 'keepers-album': ("Wide 3:2 painted scene, no people: keeper Fern's old photo album open on a wooden table in a sunlit sanctuary. "
   "The open album is the large central focal subject, filling most of the image. Only FOUR large simple square photographs, two on each page. "
   "Both photographs on the left show a little sky-blue ROUND-eared Mallow beside a blue pond; both photographs on the right show a golden-orange "
   "POINTY-eared Sparkit in a grassy meadow. Each photograph shows exactly one creature, with clearly distinct ears. "
   "Wide cream photo borders, no captions or writing. A fern sprig beside the album, otherwise very little clutter. "
   "Make the open book silhouette and the two contrasting photo groups readable even as a tiny thumbnail. No human faces. ",
   ['tiles/teach-the-sorter.webp', 'mail-desk.webp', 'C:warm-pointy-1.webp', 'C:cool-round-0.webp']),
 'rules-vs-examples': ("Wide 3:2 painted scene, no people: a cozy wooden sanctuary gate with TWO contrasting friendly wood-and-brass machines "
   "side by side close together in the center, large and easy to read. LEFT machine is a simple squat wooden rule box with two chunky brass levers "
   "and one big BLANK cream rule card mounted on its front, no markings at all. RIGHT machine is the reference learning sorter with a funnel hopper, "
   "round blank blue glass lens and two short brass chutes. Between them behind the low gate, a curious large ROUND lavender Puffcap creature "
   "peeks over the gate; a distinctive broad cap-like tuft on its head and tiny round ears, friendly dot eyes. Exactly one creature, no humans. "
   "Keep all three silhouettes central and close, unobstructed, with calm soft meadow background. No signs, symbols, writing or human faces. ",
   ['tiles/teach-the-sorter.webp', 'sorter.webp', 'C:cool-round-0.webp']),
 'teach-the-sorter': ("Wide 3:2 painted scene: the friendly wood-and-brass sorting machine from the reference (funnel hopper on top, big blank round glass lens, "
   "two brass chutes to lower left and lower right) standing in a sunlit meadow clearing. The little golden-orange POINTY-eared creature from the reference "
   "sits happily at the bottom of the LEFT chute; the little sky-blue ROUND-eared creature sits at the bottom of the RIGHT chute. Exactly two creatures, "
   "each exactly as in the references. Machine centered and large, filling about 60 percent of the height. ", ['sorter.webp', 'C:warm-pointy-1.webp', 'C:cool-round-0.webp']),
 'check-the-source': ("Wide 3:2 painted scene: the little sky-blue ROUND-eared creature from the reference, curious, holding a large brass magnifying glass, "
   "following a winding trail of a few blank cream paper cards back to a small cozy wooden bookshelf with blank-spined books and a glowing lantern. "
   "Detective-like curiosity, gentle and warm. Exactly one creature, as in the reference. Blank pages and blank book spines, no writing. ", ['C:cool-round-0.webp', 'mail-desk.webp']),
 'human-judgment': ("Wide 3:2 painted scene: the kind keeper woman from the reference (curly auburn hair in a bun with a fern sprig, cream shirt, sage apron) "
   "standing beside the friendly wood-and-brass sorting machine from the reference. The machine offers her one small blank cream card from its chute; she "
   "holds a tiny golden-orange pointy-eared creature gently in her arms and is thoughtfully deciding, calm and caring. Meadow clearing, warm light. "
   "Exactly one person and one creature. Person and machine centered. ", ['keeper-fern.webp', 'sorter.webp', 'C:warm-pointy-1.webp']),
}
ref = lambda n: 'data:image/webp;base64,' + base64.b64encode(((CRE / n[2:]) if n.startswith('C:') else (ART / n)).read_bytes()).decode()
def generate(task):
    name, v = task; prompt, refs = JOBS[name]
    body = json.dumps({'model': MODEL, 'prompt': prompt + STYLE, 'size': '1536x1024', 'background': 'opaque', 'output_format': 'png', 'images': [ref(r) for r in refs]}).encode()
    h = {'Content-Type': 'application/json'}
    if os.environ.get('NINEROUTER_KEY'): h['Authorization'] = 'Bearer ' + os.environ['NINEROUTER_KEY']
    url = os.environ.get('NINEROUTER_URL', 'http://localhost:20128') + '/v1/images/generations?response_format=binary'
    try:
        data = urllib.request.urlopen(urllib.request.Request(url, body, h), timeout=280).read()
        if data[:8] != b'\x89PNG\r\n\x1a\n': return f'{name}-{v}: ERROR {data[:300]!r}'
        (RAW / f'{name}-{v}.png').write_bytes(data); return f'{name}-{v}: OK {len(data)} bytes'
    except Exception as e: return f'{name}-{v}: ERROR {e}'
if __name__ == '__main__':
    sel = sys.argv[1:] or list(JOBS); tasks = [(n, v) for n in sel for v in ('a', 'b')]
    with ThreadPoolExecutor(3) as pool:
        for r in pool.map(generate, tasks): print(r, flush=True)
