#!/usr/bin/env python3
"""Audita ao vivo TODOS os canais da lista.m3u + fontes publicas oficiais (iptv-org / Free-TV),
remove 100% dos links offline/quebrados, repoe canais com espelhos online verificados,
mantem 0 +18/NSFW, 0 URLs duplicadas e numeracao SKY unica.
"""
import asyncio
import datetime
import json
import re
import shutil
import unicodedata
from collections import Counter
from pathlib import Path

import aiohttp

ROOT = Path(__file__).resolve().parents[1]
LISTA_PATH = ROOT / "lista.m3u"
DOCS_LISTA_PATH = ROOT / "docs" / "data" / "lista.m3u"
SUMMARY_PATH = ROOT / "reports" / "audit_rebuild_summary.json"

FRESH_SOURCES = [
    ("iptv-org-br", "https://raw.githubusercontent.com/iptv-org/iptv/master/streams/br.m3u"),
    ("iptv-org-pt", "https://raw.githubusercontent.com/iptv-org/iptv/master/streams/pt.m3u"),
    ("free-tv", "https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8"),
    ("iptv-org-index", "https://iptv-org.github.io/iptv/index.m3u"),
]

ADULT_RE = re.compile(
    r"(\+18|18\+|xxx|\badult[oa]s?\b|\bporn[oô]?\b|\ber[oó]tic[oa]?\b|\bsexy\b|\bsex\s*tv\b|"
    r"\bplayboy\b|\bvenus\b|\bsextreme\b|\bpriv[eé]\b|\bhustler\b|\bbrazzers\b|\bpenthouse\b|"
    r"\bnsfw\b|\bhot\s*tv\b|\bredlight\b|\bdorcel\b|\bsexy\s*hot\b|\bstrip\b|\bcamgirl\b)",
    re.I,
)

# SKY anchor definitions: (chno, display_name, target_group, match_regex, exclude_regex)
SKY_ANCHORS = [
    (1, "Amazon Sat", "01 PARA TV", r"amazon\s*sat", None),
    (2, "Cultura Para", "01 PARA TV", r"cultura\s*par[aá]|funtelpa", None),
    (3, "TV Marajoara (Pará)", "01 PARA TV", r"marajoara", None),
    (13, "RBATV Belém (Band PA)", "01 PARA TV", r"rba\s*tv|rbatv", None),
    (402, "TV Cultura", "02 TV ABERTA BRASIL", r"^tv\s*cultura\b", r"par[aá]|fast"),
    (404, "Globo Tv", "02 TV ABERTA BRASIL", r"^globo(\s*tv|\s*nacional)?$|\brede\s*globo\b", r"news|play|s[aã]o paulo|bras[ií]lia|bahia"),
    (405, "TV Globo Sao Paulo", "02 TV ABERTA BRASIL", r"globo.*(sp|s[aã]o\s*paulo)", r"news"),
    (410, "TV Globo Brasilia", "02 TV ABERTA BRASIL", r"globo.*bras[ií]lia", r"news"),
    (412, "TV Bahia", "02 TV ABERTA BRASIL", r"tv\s*bahia|globo.*bahia", None),
    (7, "RecordTV Sao Paulo", "02 TV ABERTA BRASIL", r"record.*(sp|s[aã]o\s*paulo)", r"news|interior"),
    (407, "Record", "02 TV ABERTA BRASIL", r"^record(\s*tv)?(\s*nacional)?$", r"news|interior|sp|s[aã]o\s*paulo"),
    (9, "Aratu On (SBT BA)", "02 TV ABERTA BRASIL", r"aratu|sbt.*bahia", None),
    (409, "SBT Nacional", "02 TV ABERTA BRASIL", r"^sbt(\s*nacional)?$|\bsbt\b", r"news|interior|cuiab|mutum|rondon|aratu"),
    (413, "Band", "02 TV ABERTA BRASIL", r"^band(\s*tv|\s*nacional|\s*sp)?$", r"news|sport|rba"),
    (415, "Rede TV!", "02 TV ABERTA BRASIL", r"^rede\s*tv!?$", r"mais|paran|piau"),
    (15, "Rede TV! Mais", "02 TV ABERTA BRASIL", r"rede\s*tv!?\s*mais", None),
    (419, "Record News", "02 TV ABERTA BRASIL", r"record\s*news", None),
    (19, "SBT News", "02 TV ABERTA BRASIL", r"sbt\s*news", None),
    (414, "Rede CNT Rio de Janeiro", "02 TV ABERTA BRASIL", r"\bcnt\b|rede\s*cnt", None),
    (406, "Rede Vida", "02 TV ABERTA BRASIL", r"rede\s*vida", r"educa"),
    (408, "TV Cancao Nova", "02 TV ABERTA BRASIL", r"can[cç][aã]o\s*nova", None),
    (11, "TV Aparecida", "02 TV ABERTA BRASIL", r"tv\s*aparecida", None),
    (17, "Rede Brasil", "02 TV ABERTA BRASIL", r"^rede\s*brasil", r"radio"),
    (18, "TV Pai Eterno", "02 TV ABERTA BRASIL", r"pai\s*eterno", None),
    (22, "TV Câmara", "02 TV ABERTA BRASIL", r"tv\s*c[aâ]mara", r"municipal"),
    (23, "TV Brasil", "02 TV ABERTA BRASIL", r"^tv\s*brasil(\s*nacional)?$", r"oeste|central|esperan"),
    (24, "TV Justica", "02 TV ABERTA BRASIL", r"tv\s*justi[cç]a", None),
    (25, "Canal Gov", "02 TV ABERTA BRASIL", r"canal\s*gov", None),
    (26, "TV Senado", "02 TV ABERTA BRASIL", r"tv\s*senado", None),
    (434, "Futura", "02 TV ABERTA BRASIL", r"^(canal\s*)?futura$", None),
    (554, "AgroCanal", "02 TV ABERTA BRASIL", r"agro\s*canal", None),
    (564, "Canal Rural", "02 TV ABERTA BRASIL", r"canal\s*rural", None),
    (565, "Canal do Boi", "02 TV ABERTA BRASIL", r"canal\s*do\s*boi", None),
    # Filmes & Series SKY
    (502, "Telecine Action", "06 FILMES", r"telecine\s*action", None),
    (508, "TNT", "06 FILMES", r"^tnt(\s*latin|\s*brasil|\s*hd)?$", r"s[eé]rie|novela|sport"),
    (509, "Cinemax", "06 FILMES", r"^cinemax\b", None),
    (510, "Space", "06 FILMES", r"^space(\s*live|\s*latin|\s*hd)?$", r"music|radio"),
    (514, "AMC", "06 FILMES", r"^amc(\s*latin|\s*hd|\s*brasil)?$", r"s[eé]rie|cupid|reality|thriller|espan|europe|walking|stories"),
    (517, "AMC Série", "07 SERIES", r"amc\s*s[eé]rie", None),
    (121, "HBO 2", "06 FILMES", r"^hbo\s*2\b", r"hd"),
    (521, "HBO 2 HD", "06 FILMES", r"^hbo\s*2\b", None),
    (525, "HBO Xtreme", "06 FILMES", r"hbo\s*xtreme", None),
    (537, "Sony Channel", "06 FILMES", r"sony\s*channel", None),
    (538, "AXN", "06 FILMES", r"^axn\b", None),
    (539, "Warner Channel", "06 FILMES", r"warner\s*channel|^warner\b", r"tv\s*film"),
    (540, "Universal TV (Studio Universal)", "06 FILMES", r"studio\s*universal|universal\s*tv", r"ecuador"),
    (541, "STAR Channel", "06 FILMES", r"star\s*channel", None),
    (551, "TNT Séries", "07 SERIES", r"tnt\s*s[eé]rie", None),
    (552, "Globoplay Novelas", "07 SERIES", r"globoplay\s*novelas|\bviva\b", r"radio|la\s*viva"),
    # Esportes SKY
    (438, "SporTV 2", "09 ESPORTES", r"sportv\s*2", None),
    (437, "SporTV 3", "09 ESPORTES", r"sportv\s*3", None),
    (595, "ESPN", "09 ESPORTES", r"^espn(\s*brasil|\s*hd|\s*latin)?$", r"[2-7]|deport|plus|extra|news|u\b"),
    (596, "ESPN 2 HD", "09 ESPORTES", r"espn\s*2\b", None),
    (597, "ESPN 3", "09 ESPORTES", r"espn\s*3\b", None),
    (598, "ESPN 4", "09 ESPORTES", r"espn\s*4\b", None),
    (600, "ESPN 6", "09 ESPORTES", r"espn\s*6\b", None),
    (610, "BandSports", "09 ESPORTES", r"band\s*sports", None),
    (590, "Combate", "09 ESPORTES", r"^combate$", None),
    # Documentarios / Variedades SKY
    (441, "GNT", "10 DOCUMENTARIOS", r"^gnt$", None),
    (455, "Discovery Home & Health", "10 DOCUMENTARIOS", r"discovery\s*home", None),
    (470, "Discovery Channel", "10 DOCUMENTARIOS", r"discovery\s*channel", None),
    (471, "Animal Planet", "10 DOCUMENTARIOS", r"animal\s*planet", None),
    (473, "History", "10 DOCUMENTARIOS", r"^history(\s*channel|\s*latin|\s*brasil)?$", r"2\b|h2\b|time|hits"),
    (474, "History 2", "10 DOCUMENTARIOS", r"history\s*2|\bh2\b", None),
    # Infantil SKY
    (450, "Discovery Kids", "08 INFANTIL", r"discovery\s*kids", None),
    (456, "Gloob", "08 INFANTIL", r"^gloob$", None),
    (457, "Nickelodeon", "08 INFANTIL", r"^nickelodeon\b", r"icarly|teen|nicktoons"),
    (458, "Nick Jr.", "08 INFANTIL", r"nick\s*jr", None),
    (460, "Cartoon Network", "08 INFANTIL", r"cartoon\s*network", None),
    (461, "Cartoonito", "08 INFANTIL", r"cartoonito", None),
    # Noticias SKY
    (440, "GloboNews", "11 NOTICIAS", r"globo\s*news", None),
    (571, "BandNews", "11 NOTICIAS", r"band\s*news", None),
    (576, "Jovem Pan News", "11 NOTICIAS", r"jovem\s*pan\s*news", None),
    (577, "CNN Brasil", "11 NOTICIAS", r"cnn\s*brasil", None),
]

GROUP_ORDER = [
    ("01 PARA TV", 1),
    ("02 TV ABERTA BRASIL", 700),
    ("02 PORTUGUES", 800),
    ("06 FILMES", 1000),
    ("07 SERIES", 2000),
    ("08 INFANTIL", 2500),
    ("09 ESPORTES", 3000),
    ("10 DOCUMENTARIOS", 3500),
    ("11 NOTICIAS", 4200),
    ("12 MUSICA", 5100),
    ("13 RELIGIOSOS", 5700),
    ("03 ESPANHOL", 6000),
    ("04 INGLES", 7000),
    ("05 OUTROS", 8000),
    ("14 RADIOS PARA", 10000),
    ("15 RADIOS BRASIL", 10200),
    ("16 RADIOS MUSICA", 11500),
    ("17 RADIOS NOTICIAS", 13200),
    ("18 PODCASTS", 13400),
    ("19 RADIOS MUNDO", 13600),
]

VALID_GROUPS = {g for g, _ in GROUP_ORDER}


def clean_name(raw: str) -> str:
    s = re.sub(r"\s*\[[^\]]*\]", "", raw or "")
    s = re.sub(r"\s*\((?:1080p|720p|576p|576i|480p|360p|240p|4K|HD|SD|Geo-blocked|Not 24/7)\)", "", s, flags=re.I)
    return re.sub(r"\s+", " ", s).strip() or (raw or "Canal").strip()


def norm_key(name: str) -> str:
    s = unicodedata.normalize("NFKC", (name or "").lower())
    s = re.sub(r"\([^)]*\)|\[[^\]]*\]", " ", s)
    s = re.sub(r"\b(fhd|uhd|hd|sd|4k|1080p|720p|576p|480p|live|ao vivo)\b", " ", s)
    s = re.sub(r"[^\w]+", "", s, flags=re.U)
    return s


def classify_fresh_group(orig_group: str, name: str, tvg_id: str, source_tag: str) -> str:
    if orig_group in VALID_GROUPS:
        return orig_group
    g = (orig_group or "").lower()
    n = (name or "").lower()
    tid = (tvg_id or "").lower()

    if "radio" in g or "podcast" in g:
        return "15 RADIOS BRASIL" if (source_tag == "iptv-org-br" or tid.endswith(".br")) else "19 RADIOS MUNDO"
    if any(k in g for k in ("movie", "cinema", "film", "filme")):
        return "06 FILMES"
    if any(k in g for k in ("series", "série", "serie", "novela", "drama", "comedy", "comedia")):
        return "07 SERIES"
    if any(k in g for k in ("kids", "child", "infantil", "animation", "cartoon", "anime")):
        return "08 INFANTIL"
    if any(k in g for k in ("sport", "esporte", "futebol", "football", "fight")):
        return "09 ESPORTES"
    if any(k in g for k in ("documentary", "document", "science", "history", "nature", "travel", "lifestyle", "culture", "education")):
        return "10 DOCUMENTARIOS"
    if any(k in g for k in ("news", "notic", "business", "weather", "legislative")):
        return "11 NOTICIAS"
    if any(k in g for k in ("music", "música", "musica", "clip")):
        return "12 MUSICA"
    if any(k in g for k in ("relig", "gospel", "church", "catholic", "evangel")):
        return "13 RELIGIOSOS"
    if source_tag in ("iptv-org-br", "iptv-org-pt") or tid.endswith((".br", ".pt", ".ao", ".mz")) or "brazil" in g or "brasil" in n or "portug" in g:
        return "02 PORTUGUES"
    if tid.endswith((".es", ".mx", ".ar", ".co", ".cl", ".pe", ".ve", ".uy", ".ec", ".bo", ".py", ".cr", ".do", ".gt", ".hn", ".ni", ".pa", ".sv")):
        return "03 ESPANHOL"
    if tid.endswith((".us", ".uk", ".gb", ".ca", ".au", ".nz", ".ie")):
        return "04 INGLES"
    return "05 OUTROS"


def parse_m3u_text(text: str, source_tag: str, existing: bool = False) -> list[dict]:
    lines = text.splitlines()
    entries = []
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        if line.startswith("#EXTINF:"):
            j = i + 1
            has_vlcopt = False
            while j < len(lines) and lines[j].strip().startswith("#"):
                if lines[j].strip().startswith("#EXTVLCOPT"):
                    has_vlcopt = True
                j += 1
            url = lines[j].strip() if j < len(lines) else ""
            i = j + 1
            if not url or not url.startswith(("http://", "https://")):
                continue
            if has_vlcopt and not existing:
                continue
            m_id = re.search(r'tvg-id="([^"]*)"', line)
            m_logo = re.search(r'tvg-logo="([^"]*)"', line)
            m_grp = re.search(r'group-title="([^"]*)"', line)
            m_ch = re.search(r'tvg-chno="(\d+)"', line)
            is_radio = bool(re.search(r'radio="true"', line, re.I))
            raw_name = line.rsplit(",", 1)[1].strip() if "," in line else "Canal"
            grp_raw = m_grp.group(1).strip() if m_grp else ""
            tid = m_id.group(1).strip() if m_id else ""
            logo = m_logo.group(1).strip() if m_logo else ""
            chno = int(m_ch.group(1)) if m_ch else 0

            if ADULT_RE.search(f"{grp_raw} {raw_name} {tid}"):
                continue

            name = raw_name if existing else clean_name(raw_name)
            grp = grp_raw if (existing and grp_raw in VALID_GROUPS) else classify_fresh_group(grp_raw, name, tid, source_tag)
            if "RADIO" in grp or "PODCAST" in grp:
                is_radio = True

            entries.append({
                "name": name,
                "url": url,
                "tvg_id": tid,
                "logo": logo,
                "group": grp,
                "chno": chno,
                "is_radio": is_radio,
                "existing": existing,
                "source": source_tag,
            })
        else:
            i += 1
    return entries


async def fetch_text(session: aiohttp.ClientSession, url: str) -> str:
    try:
        async with session.get(url, timeout=aiohttp.ClientTimeout(total=25)) as resp:
            if resp.status == 200:
                return await resp.text(errors="replace")
    except Exception as exc:
        print(f"WARN fetch failed {url}: {exc}", flush=True)
    return ""


async def check_one_url(session: aiohttp.ClientSession, sem: asyncio.Semaphore, url: str, is_radio: bool) -> bool:
    async with sem:
        is_hls_hint = ".m3u8" in url.lower() or ".m3u" in url.lower()
        try:
            async with session.get(
                url,
                timeout=aiohttp.ClientTimeout(total=5, connect=3, sock_read=3),
                allow_redirects=True,
            ) as resp:
                if resp.status not in (200, 206):
                    return False
                ctype = (resp.headers.get("Content-Type") or "").lower()
                if "text/html" in ctype:
                    return False
                chunk = await resp.content.read(512)
                low_chunk = chunk.lstrip()[:64].lower()
                if low_chunk.startswith((b"<!doctype html", b"<html", b"<?xml")):
                    if b"#extm3u" not in chunk.lower():
                        return False
                if is_hls_hint or "mpegurl" in ctype:
                    return b"#extm3u" in chunk.lower()
                if is_radio and ("audio" in ctype or "ogg" in ctype or "icy" in ctype or len(chunk) > 0):
                    return True
                return len(chunk) > 0
        except Exception:
            return False


async def verify_all_urls(url_radio_map: dict[str, bool]) -> dict[str, bool]:
    headers = {
        "User-Agent": "Mozilla/5.0 (SMART-TV; Linux; Tizen 6.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/94.0.4606.31 Safari/537.36",
        "Accept": "*/*",
    }
    connector = aiohttp.TCPConnector(limit=220, limit_per_host=12, ssl=False, ttl_dns_cache=300)
    sem = asyncio.Semaphore(220)
    results: dict[str, bool] = {}

    async with aiohttp.ClientSession(connector=connector, headers=headers) as session:
        items = list(url_radio_map.items())
        total = len(items)
        batch_size = 1500
        for start in range(0, total, batch_size):
            batch = items[start : start + batch_size]
            tasks = [check_one_url(session, sem, u, is_r) for u, is_r in batch]
            res_list = await asyncio.gather(*tasks)
            for (u, _), ok in zip(batch, res_list):
                results[u] = ok
            done = min(total, start + batch_size)
            on_so_far = sum(1 for v in results.values() if v)
            print(f"Checked {done}/{total} URLs -> {on_so_far} online so far", flush=True)
    return results


async def run_rebuild() -> None:
    if not LISTA_PATH.is_file():
        raise SystemExit("lista.m3u nao encontrada")

    old_text = LISTA_PATH.read_text(encoding="utf-8", errors="replace")
    header = old_text.splitlines()[0] if old_text.startswith("#EXTM3U") else '#EXTM3U url-tvg="https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/epg.xml.gz"'
    existing_entries = parse_m3u_text(old_text, "existing", existing=True)
    before_count = len(existing_entries)
    print(f"Existing entries loaded: {before_count}", flush=True)

    fresh_entries: list[dict] = []
    connector = aiohttp.TCPConnector(limit=10, ssl=False)
    async with aiohttp.ClientSession(connector=connector, headers={"User-Agent": "RMFPlay-Audit/3.14"}) as session:
        for tag, src_url in FRESH_SOURCES:
            txt = await fetch_text(session, src_url)
            if txt:
                parsed = parse_m3u_text(txt, tag, existing=False)
                print(f"Fetched {tag}: {len(parsed)} candidates", flush=True)
                fresh_entries.extend(parsed)

    # Deduplicate candidate pool by URL (existing metadata prioritized, enrich missing logo/tvg_id from fresh)
    pool_by_url: dict[str, dict] = {}
    for e in existing_entries:
        pool_by_url.setdefault(e["url"], e)
    for e in fresh_entries:
        if e["url"] in pool_by_url:
            cur = pool_by_url[e["url"]]
            if not cur["logo"] and e["logo"]:
                cur["logo"] = e["logo"]
            if not cur["tvg_id"] and e["tvg_id"]:
                cur["tvg_id"] = e["tvg_id"]
        else:
            pool_by_url[e["url"]] = e

    print(f"Total unique candidate URLs to verify live: {len(pool_by_url)}", flush=True)
    url_radio_map = {u: e["is_radio"] for u, e in pool_by_url.items()}
    live_status = await verify_all_urls(url_radio_map)

    existing_online = [e for e in existing_entries if live_status.get(e["url"])]
    existing_offline_count = before_count - len(existing_online)
    online_pool = [e for u, e in pool_by_url.items() if live_status.get(u)]
    print(f"Existing online: {len(existing_online)}/{before_count} (removed offline: {existing_offline_count})", flush=True)
    print(f"Total online pool (existing + fresh): {len(online_pool)}", flush=True)

    if len(online_pool) < 2000:
        raise SystemExit(f"Safety abort: only {len(online_pool)} online URLs found (< 2000). Preserving lista.m3u.")

    # Step 1: Select best verified-ONLINE stream for each SKY anchor
    used_urls: set[str] = set()
    sky_selected: list[dict] = []
    sky_chnos_used: set[int] = set()

    for chno, disp_name, target_grp, pat, exc_pat in SKY_ANCHORS:
        rx = re.compile(pat, re.I)
        ex_rx = re.compile(exc_pat, re.I) if exc_pat else None
        candidates = []
        for e in online_pool:
            if e["url"] in used_urls or e["is_radio"]:
                continue
            if not rx.search(e["name"]):
                continue
            if ex_rx and ex_rx.search(e["name"]):
                continue
            score = 0
            if e["existing"] and e["chno"] == chno:
                score = 100
            elif e["source"] == "iptv-org-br":
                score = 80
            elif e["existing"]:
                score = 70
            elif e["source"] == "free-tv":
                score = 60
            else:
                score = 50
            if e["logo"]:
                score += 5
            if e["tvg_id"]:
                score += 5
            candidates.append((score, e))
        if candidates:
            candidates.sort(key=lambda x: x[0], reverse=True)
            best = dict(candidates[0][1])
            best["name"] = disp_name
            best["group"] = target_grp
            best["chno"] = chno
            best["is_sky_anchor"] = True
            used_urls.add(best["url"])
            sky_chnos_used.add(chno)
            sky_selected.append(best)

    print(f"Verified-ONLINE SKY anchors assigned: {len(sky_selected)}/{len(SKY_ANCHORS)}", flush=True)

    # Step 2: Assemble remaining verified-ONLINE channels & radios (0 dup URLs, up to 2 mirrors per TV name)
    name_counts: Counter[str] = Counter()
    for e in sky_selected:
        nk = norm_key(e["name"])
        if nk:
            name_counts[nk] += 1

    source_rank = {"existing": 0, "iptv-org-br": 1, "iptv-org-pt": 2, "free-tv": 3, "iptv-org-index": 4}
    rest_pool = sorted(
        [e for e in online_pool if e["url"] not in used_urls],
        key=lambda e: (source_rank.get(e["source"], 9), e["group"], e["name"].lower()),
    )

    final_entries = list(sky_selected)
    replenished_count = 0
    for e in rest_pool:
        if e["url"] in used_urls:
            continue
        nk = norm_key(e["name"])
        max_per_name = 2 if not e["is_radio"] else 1
        if nk and name_counts[nk] >= max_per_name:
            continue
        used_urls.add(e["url"])
        if nk:
            name_counts[nk] += 1
        item = dict(e)
        item["is_sky_anchor"] = False
        if not item["existing"]:
            replenished_count += 1
        final_entries.append(item)

    # Step 3: Sort cleanly by GROUP_ORDER, SKY anchors at top of each group, assign 100% unique tvg-chno
    group_base = {g: base for g, base in GROUP_ORDER}
    by_group: dict[str, list[dict]] = {g: [] for g, _ in GROUP_ORDER}
    for e in final_entries:
        g = e["group"] if e["group"] in by_group else "05 OUTROS"
        e["group"] = g
        by_group[g].append(e)

    ordered_final: list[dict] = []
    assigned_chnos: set[int] = set(sky_chnos_used)

    for g, _ in GROUP_ORDER:
        grp_items = by_group[g]
        anchors = sorted([x for x in grp_items if x.get("is_sky_anchor")], key=lambda x: x["chno"])
        others = sorted([x for x in grp_items if not x.get("is_sky_anchor")], key=lambda x: x["name"].lower())
        cursor = group_base[g]
        for x in anchors:
            ordered_final.append(x)
        for x in others:
            while cursor in assigned_chnos:
                cursor += 1
            x["chno"] = cursor
            assigned_chnos.add(cursor)
            cursor += 1
            ordered_final.append(x)

    # Strict invariants
    urls_check = [x["url"] for x in ordered_final]
    chnos_check = [x["chno"] for x in ordered_final]
    assert len(urls_check) == len(set(urls_check)), "Duplicate URL in output!"
    assert len(chnos_check) == len(set(chnos_check)), "Duplicate tvg-chno in output!"
    assert all(not ADULT_RE.search(f"{x['group']} {x['name']}") for x in ordered_final), "Adult entry leaked!"

    # Write lista.m3u and docs/data/lista.m3u
    out_lines = [header]
    for x in ordered_final:
        attrs = [f'tvg-chno="{x["chno"]}"']
        if x["tvg_id"]:
            attrs.append(f'tvg-id="{x["tvg_id"]}"')
        if x["logo"]:
            attrs.append(f'tvg-logo="{x["logo"]}"')
        if x["is_radio"]:
            attrs.append('radio="true"')
        attrs.append(f'group-title="{x["group"]}"')
        out_lines.append(f'#EXTINF:-1 {" ".join(attrs)},{x["name"]}')
        out_lines.append(x["url"])

    LISTA_PATH.write_text("\n".join(out_lines) + "\n", encoding="utf-8")
    DOCS_LISTA_PATH.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(LISTA_PATH, DOCS_LISTA_PATH)

    summary = {
        "audited_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "before_count": before_count,
        "tested_unique_urls": len(pool_by_url),
        "existing_online": len(existing_online),
        "removed_offline_existing": existing_offline_count,
        "replenished_new_online": replenished_count,
        "final_total_online": len(ordered_final),
        "sky_anchors_online": len(sky_selected),
        "sky_anchors_target": len(SKY_ANCHORS),
        "sky_anchors_list": [f"#{x['chno']} {x['name']}" for x in sorted(sky_selected, key=lambda a: a["chno"])],
        "group_counts": {g: len(by_group[g]) for g, _ in GROUP_ORDER if by_group[g]},
    }
    SUMMARY_PATH.parent.mkdir(parents=True, exist_ok=True)
    SUMMARY_PATH.write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"REBUILD COMPLETE: {before_count} -> {len(ordered_final)} 100% online verified "
        f"(removed {existing_offline_count} dead, added {replenished_count} fresh online, SKY={len(sky_selected)}/{len(SKY_ANCHORS)})",
        flush=True,
    )


if __name__ == "__main__":
    asyncio.run(run_rebuild())
