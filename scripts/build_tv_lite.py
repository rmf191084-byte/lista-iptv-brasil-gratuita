#!/usr/bin/env python3
"""Gera a lista leve para Smart TVs (lista_tv_leve.m3u) a partir de lista.m3u.

Mantem 100% dos canais brasileiros, categorias principais em portugues e
todos os canais ancora SKY (tvg-chno < 700), reduzindo ~68% da memoria
e tempo de parse em Smart TVs com pouca RAM.
"""
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "lista.m3u"
OUT = ROOT / "lista_tv_leve.m3u"
OUT_DOCS = ROOT / "docs" / "data" / "lista_tv_leve.m3u"

KEEP_GROUP_PREFIXES = (
    "01 PARA TV",
    "02 TV ABERTA BRASIL",
    "02 PORTUGUES",
    "06 FILMES",
    "07 SERIES",
    "08 INFANTIL",
    "09 ESPORTES",
    "10 DOCUMENTARIOS",
    "11 NOTICIAS",
    "12 MUSICA",
    "13 RELIGIOSOS",
    "14 RADIOS PARA",
)


def main():
    raw = SRC.read_text(encoding="utf-8")
    lines = raw.splitlines()
    if not lines or not lines[0].startswith("#EXTM3U"):
        raise SystemExit("lista.m3u invalida: cabecalho #EXTM3U ausente")

    header = lines[0]
    kept = []
    seen_urls = set()
    seen_chno = set()
    sky_src_count = 0
    sky_kept_count = 0

    i = 1
    while i < len(lines):
        line = lines[i]
        if line.startswith("#EXTINF:"):
            j = i + 1
            extra = []
            while j < len(lines) and lines[j].startswith("#"):
                extra.append(lines[j])
                j += 1
            url = lines[j].strip() if j < len(lines) else ""
            if url:
                m_grp = re.search(r'group-title="([^"]*)"', line)
                m_ch = re.search(r'tvg-chno="(\d+)"', line)
                grp = (m_grp.group(1) if m_grp else "").strip()
                chno = int(m_ch.group(1)) if m_ch else 0
                is_sky = 0 < chno < 700
                if is_sky:
                    sky_src_count += 1
                if is_sky or any(grp.startswith(p) for p in KEEP_GROUP_PREFIXES):
                    if url in seen_urls:
                        raise SystemExit(f"URL duplicada encontrada: {url}")
                    if chno and chno in seen_chno:
                        raise SystemExit(f"tvg-chno duplicado encontrado: {chno}")
                    seen_urls.add(url)
                    if chno:
                        seen_chno.add(chno)
                    if is_sky:
                        sky_kept_count += 1
                    kept.append((line, extra, url))
            i = j + 1
        else:
            i += 1

    if sky_kept_count != sky_src_count:
        raise SystemExit(f"Perda de ancoras SKY: {sky_kept_count}/{sky_src_count}")

    out_lines = [header]
    for ext, extra, url in kept:
        out_lines.append(ext)
        out_lines.extend(extra)
        out_lines.append(url)

    OUT.write_text("\n".join(out_lines) + "\n", encoding="utf-8")
    OUT_DOCS.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(OUT, OUT_DOCS)

    src_kb = SRC.stat().st_size / 1024.0
    out_kb = OUT.stat().st_size / 1024.0
    reduction = (1.0 - out_kb / src_kb) * 100.0 if src_kb else 0.0
    print(
        f"lista_tv_leve.m3u gerada: {len(kept)} entradas | "
        f"SKY={sky_kept_count}/{sky_src_count} | "
        f"dup_urls=0 | dup_chno=0 | "
        f"{out_kb:.1f} KiB (vs {src_kb:.1f} KiB, -{reduction:.1f}%)"
    )


if __name__ == "__main__":
    main()
