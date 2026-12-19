"""Package Lotus with the official SDK. No Gradle or network needed at build time."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import zipfile

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parent
SDK = Path(os.environ.get("ANDROID_HOME", Path.home() / "Android/Sdk"))

def run(*cmd):
    subprocess.run([str(x) for x in cmd], check=True)

def external(path):
    resolved = path.expanduser().resolve()
    if PROJECT == resolved or PROJECT in resolved.parents:
        raise SystemExit("Private Dateien und Ausgabe außerhalb des Repositories ablegen.")
    return resolved

def prepare(assets, trip, duo):
    assets.mkdir()
    manifest = (PROJECT / 'sw.js').read_text(encoding="utf-8")
    files = json.loads(re.search(r'const FILES = (\{.*?\});', manifest, re.S).group(1))
    for name in files:
        if name in ('app.webmanifest','gift.js'):
            continue
        if not re.fullmatch(r'(?:claude/)?[\w-]+\.(?:js|html|css|woff|webp|svg|png)', name):
            raise SystemExit("Unbekannte Datei im Web-Manifest: " + name)
        dest = assets / name
        dest.parent.mkdir(exist_ok=True, parents=True)
        shutil.copyfile(PROJECT / name, dest)
    for name in ('dm-sans-OFL.txt','fraunces-OFL.txt'):
        shutil.copyfile(PROJECT / name, assets / name)
    index = assets / "index.html"
    html = index.read_text(encoding='utf-8')
    html = re.sub(r'<link rel="manifest".*?>', '', html)
    relay = ""
    if duo:
        config = json.loads(external(duo).read_text(encoding="utf-8"))
        if not trip or config.get('url') != 'https://lotus-duo.pixelgod56.chatgpt.site' or not re.fullmatch(r"[a-zA-Z0-9_-]{43}",config.get('access','')):
            raise SystemExit("Unpassende Duo-Konfiguration oder Reise fehlt.")
        relay = config['url']
        code = assets / 'app.js'
        src = code.read_text(encoding="utf-8")
        src = src.replace('Nur wenn ihr zwei Handys koppelt, werden Fotopass und gemeinsame Spiele verschlüsselt abgeglichen.',
            'Erst mit „Zu zweit“ können zwei Handys Fotos, Bildunterschriften und Zitate aus dem Fotopass sowie gemeinsame Spielstände abgleichen. Diese Inhalte werden auf den Geräten verschlüsselt. Der Online-Dienst speichert die verschlüsselten Daten, die Gerätezuordnung und technische Nutzungsdaten wie Zeitpunkte und Dateigrößen. Mit „Verbindung lösen“ beendet ihr die Freigabe und entfernt die Daten aus dem gemeinsamen Speicher. Eigene Tagebuchnotizen, die übrige Galerie und der Standort werden nicht synchronisiert.')
        src = src.replace('Eure Fotos und Notizen bleiben auf diesem Handy.',
            'Eigene Notizen bleiben lokal. Ein verbundener Fotopass gleicht sich bei geöffnetem Lotus mit Internet ab.')
        code.write_text(src,encoding="utf-8")
        scripts = ['duo-link.js','duo-book.js','duo-album.js','duo-games.js','duo-ui.js']
        for name in scripts:
            shutil.copyfile(PROJECT / name, assets / name)
        shutil.copyfile(PROJECT / 'duo.css', assets / 'duo.css')
        html = html.replace('</head>', '<link rel="stylesheet" href="duo.css">\n</head>')
        html = html.replace('</body>', ''.join('<script src="'+name+'"></script>\n' for name in scripts)+'</body>')
    policy = ("default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
              "font-src 'self'; img-src 'self' data: blob:; connect-src https://api.open-meteo.com "
              f"https://open.er-api.com {relay}; base-uri 'none'; form-action 'none'; frame-src 'none'")
    html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n'
                        '<meta http-equiv="Content-Security-Policy" content="' + policy + '">')
    index.write_text(html, encoding='utf-8')
    if trip:
        t = json.loads(external(trip).read_text(encoding='utf-8'))
        if not t.get("days") or len(t["days"]) != len(t.get("letters", [])):
            raise SystemExit("Pro Reisetag wird ein Brief benötigt.")
        for d in t['days']:
            if d["id"] not in t["hotels"] or not isinstance(d["events"], list):
                raise SystemExit("Reisetag oder Unterkunft unvollständig.")
        js = "window.LOTUS_GIFT=null;\nwindow.LOTUS_LOCAL=" + json.dumps(t, ensure_ascii=True) + ";\n"
    else:
        js = "window.LOTUS_GIFT=null;\n"
    if duo:
        js += "window.LOTUS_DUO_CONFIG=" + json.dumps(dict(url=relay,access=config['access'])) + ";\n"
    (assets / 'gift.js').write_text(js, encoding='utf-8')

def build(cfg, temp):
    sdk, jar = cfg.tools.resolve(), cfg.jar.resolve()
    res = temp / "res"
    assets = temp / "assets"
    prepare(assets, cfg.trip, cfg.duo)
    shutil.copytree(HERE / 'res', res)
    (res / "drawable-nodpi").mkdir(exist_ok=True)
    shutil.copyfile(PROJECT / "icon-512.png", res / "drawable-nodpi/lotus.png")
    compiled = temp / "compiled.zip"
    unsigned = temp / "unsigned.apk"
    run(sdk/"aapt2","compile","--dir",res,"-o",compiled)
    # No notification permissions for builds without the optional photo book.
    manifest = HERE / "AndroidManifest.xml"
    if (assets / 'claude/fotobuch.js').is_file():
        source = manifest.read_text(encoding="utf-8")
        source = source.replace('<application', """<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
    <application""").replace('</application>', """    <receiver android:name=".PhotoReminder" android:exported="false">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
        </receiver>
    </application>""")
        manifest = temp / "AndroidManifest.xml"
        manifest.write_text(source, encoding="utf-8")
    run(sdk/"aapt2","link","-I",jar,"--manifest",manifest,
        "--version-code",cfg.version_code,"--version-name",cfg.version_name,
        "-A",assets,"-o",unsigned,compiled)
    classes = temp / "classes"
    classes.mkdir()
    boot = os.pathsep.join(map(str,[sdk/"core-lambda-stubs.jar",jar]))
    run("java","-m","jdk.compiler/com.sun.tools.javac.Main","-source","8","-target","8",
        "-Xlint:-options","-encoding","UTF-8","-bootclasspath",boot,"-d",classes,*sorted(HERE.glob("*.java")))
    run(sdk/"d8","--release","--min-api","26","--lib",jar,
        "--output",temp,*sorted(classes.rglob("*.class")))
    with zipfile.ZipFile(unsigned,'a') as z:
        z.write(temp/"classes.dex","classes.dex",zipfile.ZIP_DEFLATED)
    aligned = temp / "aligned.apk"
    signed = temp / "signed.apk"
    run(sdk/"zipalign","-P","16","4",unsigned,aligned)
    run(sdk/"apksigner","sign","--ks",external(cfg.keystore),"--ks-type","PKCS12",
        "--ks-key-alias",cfg.alias,"--ks-pass","file:"+str(external(cfg.password_file)),
        "--v1-signing-enabled","false","--v2-signing-enabled","true","--v3-signing-enabled","true",
        "--v4-signing-enabled","false","--debuggable-apk-permitted","false","--out",signed,aligned)
    run(sdk/"zipalign","-c","-P","16","4",signed)
    run(sdk/"apksigner","verify","--verbose","--print-certs","-Werr",signed)
    out = external(cfg.out)
    with out.open("xb") as f, signed.open("rb") as src:
        shutil.copyfileobj(src, f)
    print("SHA-256",hashlib.sha256(out.read_bytes()).hexdigest())

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--tools", type=Path, default=SDK/"build-tools/35.0.0")
    parser.add_argument("--jar", type=Path, default=SDK/"platforms/android-35/android.jar")
    parser.add_argument("--trip", type=Path)
    parser.add_argument("--duo", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--keystore", type=Path, required=True)
    parser.add_argument("--password-file", type=Path, required=True)
    parser.add_argument("--alias", default='lotus')
    parser.add_argument("--version-code", type=int, default=1)
    parser.add_argument("--version-name", default="1.0.0")
    cfg = parser.parse_args()
    if external(cfg.out).exists():
        raise SystemExit("Zieldatei existiert bereits.")
    run("node", PROJECT/"test.cjs")
    with tempfile.TemporaryDirectory(prefix="lotus-") as tmp:
        build(cfg, Path(tmp))

if __name__ == "__main__":
    main()
