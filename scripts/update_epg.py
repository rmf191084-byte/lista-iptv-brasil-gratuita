#!/usr/bin/env python3
"""Atualiza epg.xml.gz combinando fontes públicas gratuitas (Brasil + Pluto TV) filtradas para os canais em lista.m3u."""
import gzip
import os
import re
import ssl
import urllib.request
import xml.etree.ElementTree as ET

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M3U_PATH = os.path.join(REPO_ROOT, "lista.m3u")
EPG_OUT = os.path.join(REPO_ROOT, "epg.xml.gz")

EPG_SOURCES = [
    ("open-epg BR", "https://www.open-epg.com/files/brazil.xml.gz"),
    ("PlutoTV BR", "https://i.mjh.nz/PlutoTV/br.xml.gz"),
    ("PlutoTV US", "https://i.mjh.nz/PlutoTV/us.xml.gz"),
]


def update_epg() -> None:
    lines = open(M3U_PATH, encoding="utf-8", errors="replace").read().splitlines()
    wanted_ids = set()
    for l in lines:
        if l.startswith("#EXTINF:"):
            m = re.search(r'tvg-id="([^"]+)"', l)
            if m:
                wanted_ids.add(m.group(1))

    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE

    root = ET.Element("tv", {"generator-info-name": "CENTRAL IPTV - RMF"})
    seen_ch = set()
    ch_count = 0
    pr_count = 0

    for label, url in EPG_SOURCES:
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            raw = urllib.request.urlopen(req, timeout=25, context=ctx).read()
            sroot = ET.fromstring(gzip.decompress(raw))
            local = set()
            for ch in sroot.findall("channel"):
                cid = ch.attrib.get("id", "")
                if cid in wanted_ids and cid not in seen_ch:
                    seen_ch.add(cid)
                    local.add(cid)
                    root.append(ch)
                    ch_count += 1
            for pr in sroot.findall("programme"):
                if pr.attrib.get("channel", "") in local:
                    root.append(pr)
                    pr_count += 1
            print(f"[OK] {label}: +{len(local)} canais")
        except Exception as e:
            print(f"[WARN] Falha em {label}: {e}")

    if ch_count == 0:
        raise RuntimeError("Nenhum canal EPG carregado; mantendo epg.xml.gz anterior.")

    xml_bytes = b'<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(root, encoding="utf-8")
    gz_bytes = gzip.compress(xml_bytes, compresslevel=9)
    with open(EPG_OUT, "wb") as f:
        f.write(gz_bytes)
    print(f"EPG atualizado: {ch_count} canais, {pr_count} programas ({len(gz_bytes) // 1024} KB)")


if __name__ == "__main__":
    update_epg()
