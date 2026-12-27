#!/usr/bin/env python3
"""Atualiza epg.xml.gz e gera docs/data/epg_live.json (indice rapido para Samsung Smart TV sem gzip/XML)."""
import datetime
import gzip
import json
import os
import re
import shutil
import ssl
import time
import unicodedata
import urllib.request
import xml.etree.ElementTree as ET

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M3U_PATH = os.path.join(REPO_ROOT, "lista.m3u")
EPG_OUT = os.path.join(REPO_ROOT, "epg.xml.gz")
DOCS_EPG_GZ = os.path.join(REPO_ROOT, "docs", "data", "epg.xml.gz")
DOCS_EPG_JSON = os.path.join(REPO_ROOT, "docs", "data", "epg_live.json")

EPG_SOURCES = [
    ("open-epg BR", "https://www.open-epg.com/files/brazil.xml.gz"),
    ("PlutoTV BR", "https://i.mjh.nz/PlutoTV/br.xml.gz"),
    ("SamsungTVPlus BR", "https://i.mjh.nz/SamsungTVPlus/br.xml.gz"),
    ("PlutoTV US", "https://i.mjh.nz/PlutoTV/us.xml.gz"),
]

NOISE_SUFFIX_RE = re.compile(
    r"\b(fhd|uhd|hd|sd|4k|1080p|720p|hevc|h265|br|brasil|brazil|tv|ao vivo|live|plus)\b",
    re.IGNORECASE,
)


def norm_name(s: str) -> str:
    s = unicodedata.normalize("NFKD", s or "")
    s = "".join(ch for ch in s if not unicodedata.combining(ch))
    s = s.lower()
    s = re.sub(r"\[[^\]]*\]|\([^)]*\)", " ", s)
    s = NOISE_SUFFIX_RE.sub(" ", s)
    s = re.sub(r"[^a-z0-9]+", "", s)
    return s.strip()


def parse_xmltv_time(val: str) -> int:
    m = re.match(r"^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(?:\s*([+-]\d{2})(\d{2}))?", val or "")
    if not m:
        return 0
    dt = datetime.datetime(
        int(m.group(1)), int(m.group(2)), int(m.group(3)),
        int(m.group(4)), int(m.group(5)), int(m.group(6)),
    )
    if m.group(7):
        sign = 1 if m.group(7).startswith("+") else -1
        tz_off = datetime.timedelta(
            hours=sign * abs(int(m.group(7))),
            minutes=sign * int(m.group(8)),
        )
        tz = datetime.timezone(tz_off)
    else:
        tz = datetime.timezone.utc
    return int(dt.replace(tzinfo=tz).timestamp())


def update_epg() -> None:
    lines = open(M3U_PATH, encoding="utf-8", errors="replace").read().splitlines()
    wanted_ids = set()
    wanted_ids_low = {}
    wanted_names = set()

    for l in lines:
        if l.startswith("#EXTINF:"):
            m = re.search(r'tvg-id="([^"]+)"', l)
            if m and m.group(1).strip():
                tid = m.group(1).strip()
                wanted_ids.add(tid)
                wanted_ids_low[tid.lower()] = tid
            comma = l.rfind(",")
            if comma >= 0:
                nm = norm_name(l[comma + 1:])
                if len(nm) >= 3:
                    wanted_names.add(nm)

    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE

    root = ET.Element("tv", {"generator-info-name": "RMF PLAY"})
    seen_ch = set()
    ch_count = 0
    pr_count = 0

    now_sec = int(time.time())
    window_start = now_sec - 3600
    window_end = now_sec + 36 * 3600

    by_id = {}
    by_name = {}

    for label, url in EPG_SOURCES:
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            raw = urllib.request.urlopen(req, timeout=30, context=ctx).read()
            xml_bytes = gzip.decompress(raw) if raw[:2] == b"\x1f\x8b" else raw
            sroot = ET.fromstring(xml_bytes)

            matched_cids = {}  # source_cid -> list of matched keys
            local_kept = 0
            for ch in sroot.findall("channel"):
                cid = (ch.attrib.get("id") or "").strip()
                if not cid:
                    continue
                dnames = [dn.text.strip() for dn in ch.findall("display-name") if dn.text and dn.text.strip()]
                cid_match = cid in wanted_ids or cid.lower() in wanted_ids_low
                name_keys = []
                for dn in dnames:
                    nk = norm_name(dn)
                    if nk and nk in wanted_names and nk not in name_keys:
                        name_keys.append(nk)
                # Also allow matching directly from cid normalized
                cid_nk = norm_name(cid)
                if cid_nk and cid_nk in wanted_names and cid_nk not in name_keys:
                    name_keys.append(cid_nk)

                if cid_match or name_keys:
                    canonical_id = wanted_ids_low.get(cid.lower(), cid) if cid_match else cid
                    matched_cids[cid] = (canonical_id, name_keys, cid_match)
                    if cid not in seen_ch:
                        seen_ch.add(cid)
                        root.append(ch)
                        ch_count += 1
                        local_kept += 1

            for pr in sroot.findall("programme"):
                cid = (pr.attrib.get("channel") or "").strip()
                if cid not in matched_cids:
                    continue
                canonical_id, name_keys, cid_match = matched_cids[cid]
                st = parse_xmltv_time(pr.attrib.get("start", ""))
                sp = parse_xmltv_time(pr.attrib.get("stop", ""))
                if not st or not sp or sp < window_start or st > window_end:
                    continue
                t_el = pr.find("title")
                title = (t_el.text or "").strip() if t_el is not None else ""
                if not title:
                    continue

                root.append(pr)
                pr_count += 1
                entry = [st, sp, title[:96]]

                if cid_match:
                    arr = by_id.setdefault(canonical_id.lower(), [])
                    arr.append(entry)
                for nk in name_keys:
                    arr_n = by_name.setdefault(nk, [])
                    arr_n.append(entry)

            print(f"[OK] {label}: +{local_kept} canais")
        except Exception as e:
            print(f"[WARN] Falha em {label}: {e}")

    if ch_count == 0:
        raise RuntimeError("Nenhum canal EPG carregado; mantendo epg.xml.gz anterior.")

    # Compact & sort JSON index (up to 6 current/upcoming items per channel)
    compact_by_id = {}
    for k, items in by_id.items():
        items.sort(key=lambda x: x[0])
        dedup = []
        seen = set()
        for it in items:
            if it[0] not in seen:
                seen.add(it[0])
                dedup.append(it)
            if len(dedup) >= 6:
                break
        if dedup:
            compact_by_id[k] = dedup

    compact_by_name = {}
    for k, items in by_name.items():
        items.sort(key=lambda x: x[0])
        dedup = []
        seen = set()
        for it in items:
            if it[0] not in seen:
                seen.add(it[0])
                dedup.append(it)
            if len(dedup) >= 6:
                break
        if dedup:
            compact_by_name[k] = dedup

    xml_bytes_out = b'<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(root, encoding="utf-8")
    gz_bytes = gzip.compress(xml_bytes_out, compresslevel=9)
    with open(EPG_OUT, "wb") as f:
        f.write(gz_bytes)
    os.makedirs(os.path.dirname(DOCS_EPG_GZ), exist_ok=True)
    shutil.copy2(EPG_OUT, DOCS_EPG_GZ)

    payload = {
        "updated_at": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "byId": compact_by_id,
        "byName": compact_by_name,
    }
    json_bytes = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    with open(DOCS_EPG_JSON, "wb") as f:
        f.write(json_bytes)

    print(
        f"EPG atualizado: {ch_count} canais, {pr_count} programas | "
        f"epg.xml.gz={len(gz_bytes) // 1024} KB | "
        f"epg_live.json={len(json_bytes) // 1024} KB (byId={len(compact_by_id)}, byName={len(compact_by_name)})"
    )


if __name__ == "__main__":
    update_epg()
