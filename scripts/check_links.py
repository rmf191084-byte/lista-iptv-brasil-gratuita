#!/usr/bin/env python3
"""Verifica disponibilidade de links em lista.m3u (sem apagar nada) e registra no health_report.json."""
import concurrent.futures
import datetime
import json
import os
import re
import ssl
import sys
import urllib.error
import urllib.request

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M3U_PATH = os.path.join(REPO_ROOT, "lista.m3u")
REPORT_PATH = os.path.join(REPO_ROOT, "reports", "health_report.json")


def check_url(item: tuple[str, str, str]) -> dict:
    group, name, url = item
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    is_vod = url.lower().endswith((".mp4", ".mkv", ".avi", ".mov"))
    method = "HEAD" if is_vod else "GET"
    req = urllib.request.Request(url, method=method, headers={"User-Agent": "Mozilla/5.0"})
    try:
        with urllib.request.urlopen(req, timeout=6, context=ctx) as resp:
            code = resp.getcode()
            ok = code == 200
            if ok and not is_vod:
                chunk = resp.read(256)
                ctype = (resp.headers.get("Content-Type") or "").lower()
                if url.lower().endswith((".m3u8", ".m3u")) and b"#EXTM3U" not in chunk:
                    ok = False
                elif len(chunk) == 0 and "audio" not in ctype:
                    ok = False
            return {"group": group, "name": name, "url": url, "status": "online" if ok else "offline", "code": code}
    except urllib.error.HTTPError as e:
        return {"group": group, "name": name, "url": url, "status": "offline", "code": e.code}
    except Exception as e:
        return {"group": group, "name": name, "url": url, "status": "offline", "code": type(e).__name__}


def run_checks(priority_only: bool = True, max_items: int = 350) -> dict:
    lines = open(M3U_PATH, encoding="utf-8", errors="replace").read().splitlines()
    items = []
    i = 1
    while i < len(lines) - 1:
        if lines[i].startswith("#EXTINF:"):
            meta = lines[i]
            url = lines[i + 1].strip()
            grp = (re.search(r'group-title="([^"]*)"', meta) or [None, ""])[1]
            m_chno = re.search(r'tvg-chno="(\d+)"', meta)
            chno = int(m_chno.group(1)) if m_chno else 99999
            name = meta.split(",", 1)[1].strip() if "," in meta else ""
            is_priority = (
                grp in ("01 PARA TV", "02 TV ABERTA BRASIL", "02 PORTUGUES")
                or chno < 700
                or grp.startswith(("PARA -", "BRASIL -", "FILMES VOD -", "SERIES VOD -"))
            )
            if not priority_only or is_priority:
                if not grp.startswith(("14 ", "15 ", "16 ", "17 ", "18 ", "19 ")):
                    items.append((grp, name, url))
            i += 2
        else:
            i += 1

    items = items[:max_items]
    results = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=24) as ex:
        results = list(ex.map(check_url, items))

    online = [r for r in results if r["status"] == "online"]
    offline = [r for r in results if r["status"] != "online"]

    link_checks = {
        "checked_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "scope": "priority_sky_brazil_para" if priority_only else "all",
        "total_checked": len(results),
        "online_count": len(online),
        "offline_count": len(offline),
        "offline_items": offline[:250],
        "status_by_url": {r["url"]: r["status"] for r in results},
    }

    report = {}
    if os.path.isfile(REPORT_PATH):
        report = json.load(open(REPORT_PATH, encoding="utf-8"))
    report["link_checks"] = link_checks
    os.makedirs(os.path.dirname(REPORT_PATH), exist_ok=True)
    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)

    docs_report = os.path.join(REPO_ROOT, "docs", "data", "health_report.json")
    if os.path.isdir(os.path.dirname(docs_report)):
        with open(docs_report, "w", encoding="utf-8") as f:
            json.dump(report, f, ensure_ascii=False, indent=2)

    print(f"Checagem concluída: {len(online)}/{len(results)} online | {len(offline)} offline")
    return link_checks


if __name__ == "__main__":
    full = "--all" in sys.argv
    run_checks(priority_only=not full, max_items=1500 if full else 350)
