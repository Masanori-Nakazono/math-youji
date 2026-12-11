#!/usr/bin/env python3
"""Fetch selected PokéAPI official artwork and store small transparent WebP assets.

Only needed to refresh artwork, never during an ordinary build. Requires Pillow.
The manifest fixes each existing reward key so game registration order cannot
change a child's collection. Names and category flags come from PokéAPI CSV data.
"""
import concurrent.futures
import hashlib
import io
import json
from pathlib import Path
import urllib.request

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'src/pokemon'
manifest = json.loads((ASSETS / 'manifest.json').read_text())


def fetch(entry):
    destination = ASSETS / entry['file']
    # an image already here with its recorded checksum is kept as it is: refreshing
    # one new Pokémon must not re-encode (and so change) the ones a child already has
    if entry.get('sha256') and destination.exists() \
            and hashlib.sha256(destination.read_bytes()).hexdigest() == entry['sha256']:
        return entry['id'], entry['source'], entry['sha256']
    url = ('https://raw.githubusercontent.com/PokeAPI/sprites/master/'
           f"sprites/pokemon/other/official-artwork/{entry['id']}.png")
    with urllib.request.urlopen(url, timeout=40) as response:
        raw = response.read()
    art = Image.open(io.BytesIO(raw)).convert('RGBA')
    if art.width < 100 or art.height < 100:
        raise ValueError(f"Artwork too small: {entry['id']}")
    art.thumbnail((256, 256), Image.Resampling.LANCZOS)
    art.save(destination, 'WEBP', quality=85, method=6)
    return entry['id'], url, hashlib.sha256(destination.read_bytes()).hexdigest()


with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
    for id, url, checksum in pool.map(fetch, manifest['pokemon'].values()):
        manifest['pokemon'][str(id)].update(source=url, sha256=checksum)
(ASSETS / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
print(f"Saved {len(manifest['pokemon'])} transparent Pokémon illustrations")
