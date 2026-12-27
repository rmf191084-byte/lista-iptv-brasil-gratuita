#!/usr/bin/env python3
"""Empacota o projeto Samsung Tizen em dist/CentralIPTV-SamsungTV-unsigned.wgt."""
import os
import xml.etree.ElementTree as ET
import zipfile

ROOT = os.path.dirname(os.path.abspath(__file__))
DIST_DIR = os.path.join(ROOT, "dist")
OUT_WGT = os.path.join(DIST_DIR, "CentralIPTV-SamsungTV-unsigned.wgt")

INCLUDE_FILES = [
    "config.xml",
    "icon.png",
    "index.html",
    "css/styles.css",
    "js/player.js",
    "js/app.js",
]


def main():
    # Validate config.xml XML syntax
    ET.parse(os.path.join(ROOT, "config.xml"))

    os.makedirs(DIST_DIR, exist_ok=True)
    with zipfile.ZipFile(OUT_WGT, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for rel in INCLUDE_FILES:
            full = os.path.join(ROOT, rel)
            if not os.path.isfile(full):
                raise FileNotFoundError(f"Arquivo ausente: {rel}")
            zf.write(full, arcname=rel)

    size_kb = os.path.getsize(OUT_WGT) / 1024.0
    print(f"Pacote Tizen gerado: {OUT_WGT} ({size_kb:.1f} KiB, {len(INCLUDE_FILES)} arquivos)")


if __name__ == "__main__":
    main()
