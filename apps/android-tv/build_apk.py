#!/usr/bin/env python3
"""Build and sign the native RMF PLAY Android TV APK (.apk)."""

import os
import re
import shutil
import subprocess
import tempfile
import zipfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
ANDROID_DIR = ROOT / "apps" / "android-tv"
TIZEN_DIR = ROOT / "apps" / "samsung-tizen"
DIST_DIR = ANDROID_DIR / "dist"
OUTPUT_APK = DIST_DIR / "RMF-PLAY-AndroidTV.apk"

SDK_DIR = Path(os.environ.get("ANDROID_HOME", "/opt/android-sdk"))
BUILD_TOOLS = SDK_DIR / "build-tools" / "35.0.0"
PLATFORM_JAR = SDK_DIR / "platforms" / "android-34" / "android.jar"

AAPT2 = str(BUILD_TOOLS / "aapt2")
D8 = str(BUILD_TOOLS / "d8")
ZIPALIGN = str(BUILD_TOOLS / "zipalign")
APKSIGNER = str(BUILD_TOOLS / "apksigner")

KEYSTORE_DIR = Path.home() / ".config" / "RMFPlay"
KEYSTORE_PATH = KEYSTORE_DIR / "android-release.jks"
KEY_ALIAS = "rmfplay"
KEY_PASS = os.environ.get("RMFPLAY_KS_PASS", "rmfplay2026tv")


def run(cmd):
    print("+", " ".join(str(c) for c in cmd))
    subprocess.run([str(c) for c in cmd], check=True)


def generate_icons_and_banner(res_dir: Path):
    icon_src = TIZEN_DIR / "icon.png"
    base_icon = Image.open(icon_src).convert("RGBA")

    for density, size in [("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)]:
        out_dir = res_dir / f"mipmap-{density}"
        out_dir.mkdir(parents=True, exist_ok=True)
        resized = base_icon.resize((size, size), Image.Resampling.LANCZOS)
        resized.save(out_dir / "ic_launcher.png", "PNG")

    # Leanback TV banner 320x180
    banner_dir = res_dir / "drawable-xhdpi"
    banner_dir.mkdir(parents=True, exist_ok=True)
    w, h = 320, 180
    banner = Image.new("RGBA", (w, h), (11, 14, 24, 255))
    draw = ImageDraw.Draw(banner)
    for y in range(h):
        for x in range(0, w, 4):
            t = (x / w) * 0.65 + (y / h) * 0.35
            r = int(14 + 28 * t)
            g = int(20 + 18 * t)
            b = int(46 + 46 * (1.0 - abs(t - 0.5) * 1.4))
            draw.rectangle([x, y, x + 3, y], fill=(r, g, b, 255))

    # Subtle accent bar at bottom
    draw.rectangle([0, h - 5, w, h], fill=(75, 130, 255, 255))

    # Paste icon on left
    b_icon = base_icon.resize((96, 96), Image.Resampling.LANCZOS)
    banner.paste(b_icon, (26, 42), b_icon)

    # Draw text
    def load_font(size, bold=True):
        candidates = [
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        ]
        for path in candidates:
            if Path(path).exists():
                return ImageFont.truetype(path, size)
        return ImageFont.load_default()

    font_title = load_font(30, bold=True)
    font_sub = load_font(12, bold=True)
    draw.text((138, 60), "RMF PLAY", fill=(255, 255, 255, 255), font=font_title)
    draw.text((140, 102), "TV · FILMES · SERIES", fill=(154, 184, 255, 255), font=font_sub)

    banner.convert("RGB").save(banner_dir / "tv_banner.png", "PNG")


def stage_web_assets(assets_dir: Path):
    www_dir = assets_dir / "www"
    www_dir.mkdir(parents=True, exist_ok=True)
    shutil.copytree(TIZEN_DIR / "css", www_dir / "css")
    shutil.copytree(TIZEN_DIR / "js", www_dir / "js")
    shutil.copy2(TIZEN_DIR / "icon.png", www_dir / "icon.png")

    html = (TIZEN_DIR / "index.html").read_text(encoding="utf-8")
    # Android TV WebView scales 1920x1080 edge-to-edge cleanly with width=1920
    html = re.sub(
        r'<meta\s+name="viewport"\s+content="[^"]*"\s*/?>',
        '<meta name="viewport" content="width=1920, user-scalable=no" />',
        html,
        count=1,
    )
    # Remove Tizen-only $WEBAPIS script
    html = re.sub(
        r'\s*<script[^>]*\$WEBAPIS/webapis/webapis\.js[^>]*></script>\s*',
        "\n",
        html,
        count=1,
    )
    # Add unpkg fallback for hls.js in case jsdelivr is unreachable on the TV
    hls_script = (
        '<script src="https://cdn.jsdelivr.net/npm/hls.js@1.5.18/dist/hls.min.js" defer></script>\n'
        '  <script>window.addEventListener("load",function(){'
        'if(!window.Hls){var s=document.createElement("script");'
        's.src="https://unpkg.com/hls.js@1.5.18/dist/hls.min.js";'
        'document.head.appendChild(s);}'
        '});</script>'
    )
    html = re.sub(
        r'<script\s+src="https://cdn\.jsdelivr\.net/npm/hls\.js@[^"]+/dist/hls\.min\.js"\s+defer></script>',
        hls_script,
        html,
        count=1,
    )
    (www_dir / "index.html").write_text(html, encoding="utf-8")


def ensure_keystore():
    KEYSTORE_DIR.mkdir(parents=True, exist_ok=True)
    if KEYSTORE_PATH.exists():
        return
    run([
        "keytool", "-genkeypair", "-v",
        "-keystore", KEYSTORE_PATH,
        "-storetype", "PKCS12",
        "-alias", KEY_ALIAS,
        "-keyalg", "RSA",
        "-keysize", "2048",
        "-validity", "10000",
        "-storepass", KEY_PASS,
        "-keypass", KEY_PASS,
        "-dname", "CN=RMF PLAY, OU=TV, O=Robson Miranda, L=Belem, ST=PA, C=BR",
    ])


def main():
    DIST_DIR.mkdir(parents=True, exist_ok=True)
    ensure_keystore()

    with tempfile.TemporaryDirectory(prefix="rmfplay_apk_") as tmp:
        tmp_path = Path(tmp)
        res_dir = tmp_path / "res"
        compiled_res = tmp_path / "compiled_res.zip"
        assets_dir = tmp_path / "assets"
        gen_java_dir = tmp_path / "gen"
        classes_dir = tmp_path / "classes"
        dex_dir = tmp_path / "dex"
        unsigned_apk = tmp_path / "unsigned.apk"
        aligned_apk = tmp_path / "aligned.apk"

        gen_java_dir.mkdir()
        classes_dir.mkdir()
        dex_dir.mkdir()

        generate_icons_and_banner(res_dir)
        stage_web_assets(assets_dir)

        # 1. Compile resources
        run([AAPT2, "compile", "--dir", res_dir, "-o", compiled_res])

        # 2. Link resources + manifest + assets
        run([
            AAPT2, "link",
            "-o", unsigned_apk,
            "-I", PLATFORM_JAR,
            "--manifest", ANDROID_DIR / "AndroidManifest.xml",
            "-A", assets_dir,
            "--java", gen_java_dir,
            compiled_res,
        ])

        # 3. Compile Java sources (R.java + MainActivity.java)
        java_files = list(gen_java_dir.rglob("*.java")) + list((ANDROID_DIR / "src").rglob("*.java"))
        run([
            "javac",
            "--release", "8",
            "-cp", PLATFORM_JAR,
            "-d", classes_dir,
            *java_files,
        ])

        # 4. Dex compiled classes
        class_files = list(classes_dir.rglob("*.class"))
        run([
            D8,
            "--min-api", "21",
            "--lib", PLATFORM_JAR,
            "--output", dex_dir,
            *class_files,
        ])

        # 5. Inject classes.dex into APK
        with zipfile.ZipFile(unsigned_apk, "a", compression=zipfile.ZIP_DEFLATED) as zf:
            zf.write(dex_dir / "classes.dex", "classes.dex")

        # 6. Zipalign
        run([ZIPALIGN, "-f", "-p", "4", unsigned_apk, aligned_apk])

        # 7. Sign APK (v1 + v2 + v3)
        run([
            APKSIGNER, "sign",
            "--ks", KEYSTORE_PATH,
            "--ks-key-alias", KEY_ALIAS,
            "--ks-pass", f"pass:{KEY_PASS}",
            "--key-pass", f"pass:{KEY_PASS}",
            "--out", OUTPUT_APK,
            aligned_apk,
        ])

        # 8. Verify signature
        run([APKSIGNER, "verify", "--verbose", OUTPUT_APK])

    size_kb = OUTPUT_APK.stat().st_size / 1024
    print(f"APK gerado e assinado com sucesso: {OUTPUT_APK} ({size_kb:.1f} KiB)")


if __name__ == "__main__":
    main()
