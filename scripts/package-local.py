"""Package and byte-verify the built extension; never publish it."""
import hashlib
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
build = ROOT / '.output/chrome-mv3'
version = json.loads((ROOT / 'package.json').read_text())['version']
assert json.loads((build / 'manifest.json').read_text())['version'] == version, 'Stale extension build'
files = sorted(p for p in build.rglob('*') if p.is_file())
assert files and not any(p.is_symlink() for p in build.rglob('*')), 'Missing build or unsafe symlink'
archive = ROOT / 'dist' / f'gitcat-{version}-local-evaluation.zip'
archive.parent.mkdir(exist_ok=True)
with ZipFile(archive, 'w', compression=ZIP_DEFLATED) as z:
    for path in files:
        info = ZipInfo(path.relative_to(build).as_posix(), date_time=(2026, 1, 1, 0, 0, 0))
        info.compress_type = ZIP_DEFLATED
        info.external_attr = 0o100644 << 16
        z.writestr(info, path.read_bytes())
with ZipFile(archive) as z:
    assert z.testzip() is None, 'Archive CRC failure'
    assert z.namelist() == [p.relative_to(build).as_posix() for p in files], 'Archive file mismatch'
    for path in files:
        assert z.read(path.relative_to(build).as_posix()) == path.read_bytes(), f'Archive byte mismatch: {path}'
digest = hashlib.sha256(archive.read_bytes()).hexdigest()
archive.with_suffix('.zip.sha256').write_text(f'{digest}  {archive.name}\n')
print(f'{archive}\nSHA-256 {digest}\nVerified {len(files)} files, {archive.stat().st_size} bytes')
