#!/usr/bin/env python3
"""Cria backup datado de lista.m3u em backups/ preservando backups originais."""
import datetime
import hashlib
import os
import shutil
import sys

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCE = os.path.join(REPO_ROOT, "lista.m3u")
BACKUPS_DIR = os.path.join(REPO_ROOT, "backups")


def sha256_file(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def create_backup(label: str = "") -> str:
    if not os.path.isfile(SOURCE):
        raise FileNotFoundError(f"Arquivo principal não encontrado: {SOURCE}")
    os.makedirs(BACKUPS_DIR, exist_ok=True)
    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d_%H%M%S")
    suffix = f"_{label}" if label else ""
    dest = os.path.join(BACKUPS_DIR, f"lista_{ts}{suffix}.m3u")
    shutil.copy2(SOURCE, dest)
    digest = sha256_file(dest)[:12]
    print(f"Backup criado: {os.path.relpath(dest, REPO_ROOT)} (sha256: {digest})")
    return dest


if __name__ == "__main__":
    tag = sys.argv[1] if len(sys.argv) > 1 else ""
    create_backup(tag)
