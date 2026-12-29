#!/usr/bin/env python3
"""Valida estrutura M3U, detecta duplicados/logos/EPG e gera reports/health_report.json."""
import datetime
import gzip
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
from collections import Counter

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M3U_PATH = os.path.join(REPO_ROOT, "lista.m3u")
EPG_PATH = os.path.join(REPO_ROOT, "epg.xml.gz")
REPORT_PATH = os.path.join(REPO_ROOT, "reports", "health_report.json")


def map_main_category(group: str, is_radio: bool, url: str) -> str:
    g = (group or "").upper()
    if is_radio or "RADIO" in g or "PODCAST" in g:
        return "RÁDIOS"
    if "FILME" in g:
        return "FILMES"
    if "SERIE" in g or "SÉRIE" in g or "NOVELA" in g:
        return "SÉRIES"
    if "NOTICIA" in g or "NOTÍCIA" in g or "NEWS" in g:
        return "NOTÍCIAS"
    if "ESPORTE" in g or "SPORT" in g:
        return "ESPORTES"
    if "DOCUMENTARIO" in g or "DOCUMENTÁRIO" in g or "CIENCIA" in g:
        return "DOCUMENTÁRIOS"
    if "INFANTIL" in g or "ANIME" in g or "KIDS" in g:
        return "INFANTIS"
    if "MUSICA" in g or "MÚSICA" in g or "CLIP" in g:
        return "MÚSICA"
    if g.startswith(("01 PARA", "02 TV ABERTA", "PARA -", "BRASIL - TV ABERTA", "BRASIL - TV REGIONAIS", "BRASIL - RELIGIOSOS")):
        return "TV ABERTA"
    if g.startswith("MUNDO -"):
        return "INTERNACIONAIS"
    return "TV ABERTA"


def load_epg_ids(epg_path: str) -> tuple[set[str], int]:
    if not os.path.isfile(epg_path):
        return set(), 0
    with open(epg_path, "rb") as f:
        raw = f.read()
    xml_bytes = gzip.decompress(raw) if epg_path.endswith(".gz") else raw
    root = ET.fromstring(xml_bytes)
    ids = {ch.attrib.get("id", "") for ch in root.findall("channel") if ch.attrib.get("id")}
    progs = len(root.findall("programme"))
    return ids, progs


def validate(m3u_path: str = M3U_PATH) -> dict:
    if not os.path.isfile(m3u_path):
        raise FileNotFoundError(f"Arquivo não encontrado: {m3u_path}")

    with open(m3u_path, encoding="utf-8", errors="replace") as f:
        lines = f.read().splitlines()

    errors = []
    if not lines or not lines[0].strip().startswith("#EXTM3U"):
        errors.append({"line": 1, "message": "Cabeçalho #EXTM3U ausente na linha 1"})

    epg_ids, epg_progs = load_epg_ids(EPG_PATH)

    entries = []
    i = 1
    while i < len(lines):
        line = lines[i].strip()
        if not line:
            i += 1
            continue
        if line.startswith("#EXTINF:"):
            url = lines[i + 1].strip() if i + 1 < len(lines) else ""
            if not url.startswith(("http://", "https://")):
                errors.append({"line": i + 1, "message": f"URL inválida após #EXTINF: {url[:80]}"})
                i += 1
                continue
            tid = (re.search(r'tvg-id="([^"]*)"', line) or [None, ""])[1]
            logo = (re.search(r'tvg-logo="([^"]*)"', line) or [None, ""])[1]
            grp = (re.search(r'group-title="([^"]*)"', line) or [None, ""])[1]
            name = line.split(",", 1)[1].strip() if "," in line else ""
            is_radio = ('radio="true"' in line) or any(k in grp.upper() for k in ("RADIO", "RÁDIO", "PODCAST"))
            is_vod = url.lower().endswith((".mp4", ".mkv", ".avi", ".mov"))
            main_cat = map_main_category(grp, is_radio, url)
            entries.append({
                "line": i + 1,
                "name": name,
                "url": url,
                "tvg_id": tid,
                "logo": logo,
                "group": grp,
                "main_category": main_cat,
                "is_radio": is_radio,
                "is_vod": is_vod,
                "has_epg": bool(tid and tid in epg_ids),
            })
            i += 2
        else:
            if not line.startswith("#"):
                errors.append({"line": i + 1, "message": f"Linha inesperada fora de par #EXTINF/URL: {line[:80]}"})
            i += 1

    url_counts = Counter(e["url"] for e in entries)
    name_counts = Counter(e["name"].lower() for e in entries)

    dup_urls = [{"url": u, "count": c} for u, c in url_counts.items() if c > 1]
    dup_names = [{"name": n, "count": c} for n, c in name_counts.items() if c > 1][:200]
    missing_logos = [e["url"] for e in entries if not e["logo"]]
    http_logos = [e["url"] for e in entries if e["logo"].startswith("http://")]
    http_streams = [e["url"] for e in entries if e["url"].startswith("http://")]

    main_cat_counts = Counter(e["main_category"] for e in entries)
    sub_cat_counts = Counter(e["group"] for e in entries)

    # Preserve existing link_checks from previous report if present
    existing_checks = {}
    if os.path.isfile(REPORT_PATH):
        try:
            prev = json.load(open(REPORT_PATH, encoding="utf-8"))
            existing_checks = prev.get("link_checks", {})
        except Exception:
            pass

    report = {
        "generated_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "file": os.path.basename(m3u_path),
        "file_size_bytes": os.path.getsize(m3u_path),
        "valid_syntax": len(errors) == 0,
        "syntax_errors": errors[:100],
        "summary": {
            "total_entries": len(entries),
            "live_tv": sum(1 for e in entries if not e["is_radio"] and not e["is_vod"]),
            "radios_podcasts": sum(1 for e in entries if e["is_radio"]),
            "vod_movies_series": sum(1 for e in entries if e["is_vod"]),
            "duplicate_urls": len(dup_urls),
            "duplicate_names": len(dup_names),
            "missing_logos": len(missing_logos),
            "http_logos": len(http_logos),
            "http_streams": len(http_streams),
            "epg_matched_entries": sum(1 for e in entries if e["has_epg"]),
            "epg_channels": len(epg_ids),
            "epg_programmes": epg_progs,
            "categories_main": len(main_cat_counts),
            "categories_sub": len(sub_cat_counts),
        },
        "main_categories": dict(main_cat_counts.most_common()),
        "sub_categories": dict(sub_cat_counts.most_common()),
        "duplicate_urls": dup_urls[:200],
        "duplicate_names": dup_names,
        "link_checks": existing_checks,
    }

    os.makedirs(os.path.dirname(REPORT_PATH), exist_ok=True)
    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)

    print(
        f"Validação concluída: {len(entries)} entradas | sintaxe={'OK' if report['valid_syntax'] else 'ERRO'} "
        f"| dup_urls={len(dup_urls)} | dup_nomes={len(dup_names)} | sem_logo={len(missing_logos)} | epg={report['summary']['epg_matched_entries']}"
    )
    return report


if __name__ == "__main__":
    rep = validate()
    sys.exit(0 if rep["valid_syntax"] else 1)
