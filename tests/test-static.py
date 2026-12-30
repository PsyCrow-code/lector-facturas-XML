import json,pathlib,re,hashlib,base64
root=pathlib.Path(__file__).resolve().parent.parent
manifest=json.loads((root/'manifest.json').read_text())
assert manifest['manifest_version']==3
assert not manifest.get('permissions') and not manifest.get('host_permissions')
assert "connect-src 'none'" in manifest["content_security_policy"]["extension_pages"]
refs=[manifest['background']['service_worker'],*manifest['icons'].values()]
for s in manifest['content_scripts']: refs.extend(s['js'])
html=(root/'viewer.html').read_text()
refs+=re.findall(r'(?:src|href)="([^"#]+)"',html)
for f in refs: assert (root/f).is_file(),f
jquery=(root/'vendor/jquery-4.1.0.min.js').read_bytes()
assert jquery.startswith(b'/*! jQuery v4.1.0 |')
assert 'sha256-'+base64.b64encode(hashlib.sha256(jquery).digest()).decode()=='sha256-hjRvPkFLO1JGZFMXGrzdpG6TlsHDyjp4PQeqLWRcMzk='
assert 'vendor/jquery-4.1.0.min.js' in refs
assert not (root/'vendor/jquery-3.6.1.min.js').exists()
renderer=(root/'xmlparser.js').read_text()
assert not re.search(r'\.html\(|innerHTML|outerHTML|document\.write\(|eval\(',renderer)
assert "window.print()" in renderer
assert not re.search(r'fetch\(|\.ajax\(|XMLHttpRequest|sendBeacon',renderer)
print("OK: archivo manifest, referencias locales, jQuery, CSP y manipulación segura del visor")
