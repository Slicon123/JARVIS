"""Montra over-the-air release: ship the web layer (web/) to phones without a cable.

    python tools/release_web.py            # bump web/version.js, zip web/, upload, write release/manifest.json
    python tools/release_web.py --dry-run  # everything except the upload and the manifest

Steps:
1. Bump web/version.js (YYYY.MM.DD.N).
2. Zip web/ WITHOUT config.local.js (the Supabase keys; the app keeps its own copy).
3. Upload the zip as an asset of the GitHub release "montra-web" (repo is public; so is web/ already).
4. Write release/manifest.json with version, url, sha256, minNative.
Afterwards commit and push web/version.js + release/manifest.json: phones read the manifest from GitHub's raw URL.
Raise MIN_NATIVE when a web change needs new native code: older APKs are then told to update over USB.
"""
import datetime, hashlib, json, os, re, subprocess, sys, tempfile, zipfile

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(APP, 'web')
REPO = 'Slicon123/JARVIS'
TAG = 'montra-web'
MIN_NATIVE = '1.0'
SECRET = {'config.local.js'}

def bump():
    p = os.path.join(WEB, 'version.js'); s = open(p, encoding='utf8').read()
    cur = re.search(r"MONTRA_WEB = '([\d.]+)'", s).group(1)
    today = datetime.date.today().strftime('%Y.%m.%d')
    n = int(cur.rsplit('.', 1)[1]) + 1 if cur.startswith(today + '.') else 1
    new = '%s.%d' % (today, n)
    open(p, 'w', encoding='utf8', newline='\n').write(s.replace("'%s'" % cur, "'%s'" % new))
    return new

def pack(version, out_dir):
    z = os.path.join(out_dir, 'montra-web-%s.zip' % version)
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as zf:
        for root, _, files in os.walk(WEB):
            for f in files:
                if f in SECRET: continue
                full = os.path.join(root, f)
                zf.write(full, os.path.relpath(full, WEB).replace(os.sep, '/'))
    with zipfile.ZipFile(z) as zf:
        names = zf.namelist()
        assert 'index.html' in names, 'index.html must sit at the zip root'
        assert not any(os.path.basename(n) in SECRET for n in names), 'a secret file got into the zip'
    return z, names

def main():
    dry = '--dry-run' in sys.argv
    version = bump()
    out = tempfile.mkdtemp(prefix='montra-web-')
    z, names = pack(version, out)
    sha = hashlib.sha256(open(z, 'rb').read()).hexdigest()
    print('version %s, %d files, %d KB, sha256 %s' % (version, len(names), os.path.getsize(z) // 1024, sha))
    if dry:
        print('dry run: %s (not uploaded; web/version.js was bumped, revert it with git checkout)' % z); return
    if subprocess.run(['gh', 'release', 'view', TAG, '-R', REPO], capture_output=True).returncode != 0:
        subprocess.run(['gh', 'release', 'create', TAG, '-R', REPO, '--title', 'Montra web updates', '--latest=false',
                        '--notes', 'Over-the-air bundles of Montra\'s web layer (apps/dompet-bryan-app/web). The app reads apps/dompet-bryan-app/release/manifest.json.'], check=True)
    subprocess.run(['gh', 'release', 'upload', TAG, z, '-R', REPO, '--clobber'], check=True)
    manifest = {'version': version, 'url': 'https://github.com/%s/releases/download/%s/%s' % (REPO, TAG, os.path.basename(z)),
                'sha256': sha, 'minNative': MIN_NATIVE, 'released': datetime.datetime.now().isoformat(timespec='minutes')}
    os.makedirs(os.path.join(APP, 'release'), exist_ok=True)
    open(os.path.join(APP, 'release', 'manifest.json'), 'w', encoding='utf8', newline='\n').write(json.dumps(manifest, indent=2) + '\n')
    print('uploaded; now commit and push web/version.js and release/manifest.json')

if __name__ == '__main__':
    main()
