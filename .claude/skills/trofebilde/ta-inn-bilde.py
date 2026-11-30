"""Tar et ferdig trofébilde inn i appen.

Bruk (fra prosjektroten):
    python .claude/skills/trofebilde/ta-inn-bilde.py <kildebilde> <bildenavn>

<bildenavn> er «funn-<id>» for et funn, eller navnet `bildeFor()` i trofeer.ts gir for en åpning
(for eksempel «italian-game»). Bildet skaleres til 384 × 384, lagres som webp i
public/data/trofeer/, og bilder.json skrives på nytt ut fra filene som ligger der.
"""
import json
import re
import sys
from pathlib import Path

from PIL import Image

MAPPE = Path('public/data/trofeer')
STORRELSE = 384

if len(sys.argv) != 3:
    sys.exit(__doc__)
kilde, navn = Path(sys.argv[1]), sys.argv[2]
if not MAPPE.parent.is_dir():
    sys.exit('Kjør fra prosjektroten: fant ikke public/data.')
if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', navn):
    sys.exit(f'Ugyldig bildenavn «{navn}»: bare små bokstaver, tall og bindestrek.')

bilde = Image.open(kilde).convert('RGB')
if bilde.width != bilde.height:
    sys.exit(f'Bildet må være kvadratisk, men er {bilde.width} × {bilde.height}.')

MAPPE.mkdir(parents=True, exist_ok=True)
mal = MAPPE / f'{navn}.webp'
fantes = mal.exists()
bilde.resize((STORRELSE, STORRELSE), Image.LANCZOS).save(mal, quality=82, method=6)

alle = sorted(p.stem for p in MAPPE.glob('*.webp'))
(MAPPE / 'bilder.json').write_text(json.dumps(alle, indent=2) + '\n', encoding='utf-8')
print(f'{"Erstattet" if fantes else "La til"} {mal} ({mal.stat().st_size // 1024} kB). bilder.json har {len(alle)} bilder.')
