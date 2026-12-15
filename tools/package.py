"""Build a private-source-free copy of the game and verify the full archive."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
from os import replace
from tempfile import NamedTemporaryFile

root = Path(__file__).resolve().parents[1]
title = 'A Pinch of Paris/'
target = root / 'A-Pinch-of-Paris.zip'
top = ['Paris.html', 'Play.html', 'README.md', 'package.json', 'package-lock.json', '.gitignore']
include = [root / p for p in top]
for path in ('tools', 'art', 'src'):
    for p in sorted((root / path).rglob('*')):
        if (p.is_file() and not p.is_symlink() and '__pycache__' not in p.parts and
                not p.name.startswith('.') and p.name != 'bench.png' and
                p.suffix.lower() in {'.mjs','.js','.html','.css','.glsl','.cc','.py','.json','.txt','.md',
                                     '.blend','.glb','.sculta','.webp','.jpg','.png','.mp3','.mid','.vol'}):
            include.append(p)
for name in ['art/Pip.glb','art/Pip.blend','art/Paris.vol','art/bench.webp','tools/city.mjs',
             'art/cocotte.sculta','src/paris/game.js','src/paris/game.html','src/paris/stage.js',
             'src/paris/cast/features.worker.js']:
    if root / name not in include:
        raise ValueError(f'Missing {name}')
sums = {}
with NamedTemporaryFile(prefix='package-', dir=root, delete=False) as tmp:
    temporary = Path(tmp.name)
try:
    with ZipFile(temporary, 'w', compression=ZIP_DEFLATED, compresslevel=5) as archive:
        for p in include:
            name = p.relative_to(root).as_posix()
            data = p.read_bytes()
            if name == 'Paris.html':
                if b'data:video/' in data or b'analysis/reference' in data or b'/*GAME*/' in data:
                    raise ValueError('Unexpected game payload')
            method = ZIP_STORED if p.suffix in {'.jpg','.png','.vol','.mp3','.webp'} else ZIP_DEFLATED
            sums[name] = sha256(data).hexdigest()
            archive.writestr(title + name, data, compress_type=method)
        archive.writestr(title + 'SHA256SUMS', ''.join(f'{v}  {k}\n' for k,v in sums.items()))
    with ZipFile(temporary) as archive:
        if len(archive.infolist()) != len(sums)+1:
            raise ValueError('Unexpected file count')
        for name, expected in sums.items():
            if sha256(archive.read(title+name)).hexdigest() != expected:
                raise ValueError(f'Bad data in {name}')
    replace(temporary, target)
    print(f'Checked {len(sums)} files in {target.name}, {target.stat().st_size/2**20:.1f} MiB')
finally:
    temporary.unlink(missing_ok=True)
