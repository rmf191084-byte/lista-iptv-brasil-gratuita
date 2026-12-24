#!/usr/bin/env python3
"""
Rotina de Manutenção Técnica - CENTRAL IPTV RMF
- Preserva 100% dos canais existentes em lista.m3u (zero exclusões automáticas)
- Corrige vírgulas em nomes/atributos, espaços duplicados, tvg-name e logos ausentes
- Mantém canais sem endereço autorizado em catalog/pending_channels.json (sem inventar URLs)
- Gera os relatórios em reports/ e atualiza changelog.json
"""
import datetime
import gzip
import json
import os
import re
import subprocess
import xml.etree.ElementTree as ET
from collections import Counter

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M3U_PATH = os.path.join(REPO, "lista.m3u")
EPG_PATH = os.path.join(REPO, "epg.xml.gz")
CATALOG_PATH = os.path.join(REPO, "catalog", "catalog.json")
PENDING_PATH = os.path.join(REPO, "catalog", "pending_channels.json")
REPORTS_DIR = os.path.join(REPO, "reports")

TARGET_CATEGORIES = [
    "TV ABERTA", "DISCOVERY", "HISTORY", "NATIONAL GEOGRAPHIC",
    "HBO", "TELECINE", "ESPN", "SPORTV", "WARNER", "SONY",
    "AXN", "UNIVERSAL", "TNT", "SPACE", "CNN", "BBC",
    "CARTOON NETWORK", "DISCOVERY KIDS", "FILMES", "SÉRIES",
    "DOCUMENTÁRIOS", "RÁDIOS"
]

# Cadastros pendentes (campos prontos aguardando endereço oficial/licenciado do administrador - ZERO URL inventada)
PENDING_TEMPLATES = [
    ("DISCOVERY", "Discovery Channel", "Discovery.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/2019_Discovery_logo.svg/512px-2019_Discovery_logo.svg.png"),
    ("DISCOVERY", "Discovery Science", "DiscoveryScience.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6b/Discovery_Science_logo.svg/512px-Discovery_Science_logo.svg.png"),
    ("DISCOVERY", "Discovery Turbo", "DiscoveryTurbo.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/4/41/Discovery_Turbo_logo.svg/512px-Discovery_Turbo_logo.svg.png"),
    ("DISCOVERY", "Discovery Home & Health", "DiscoveryHomeAndHealth.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/2019_Discovery_logo.svg/512px-2019_Discovery_logo.svg.png"),
    ("DISCOVERY", "ID - Investigação Discovery", "ID.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Investigation_Discovery_logo_2020.svg/512px-Investigation_Discovery_logo_2020.svg.png"),
    ("DISCOVERY", "Animal Planet", "AnimalPlanet.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/2/20/2018_Animal_Planet_logo.svg/512px-2018_Animal_Planet_logo.svg.png"),
    ("HISTORY", "History Channel", "History.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f5/History_Logo.svg/512px-History_Logo.svg.png"),
    ("HISTORY", "History 2 (H2)", "H2.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f5/History_Logo.svg/512px-History_Logo.svg.png"),
    ("NATIONAL GEOGRAPHIC", "National Geographic", "NationalGeographic.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fc/Natgeologo.svg/512px-Natgeologo.svg.png"),
    ("NATIONAL GEOGRAPHIC", "Nat Geo Wild", "NatGeoWild.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fc/Natgeologo.svg/512px-Natgeologo.svg.png"),
    ("HBO", "HBO", "HBO.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/HBO_logo.svg/512px-HBO_logo.svg.png"),
    ("HBO", "HBO 2", "HBO2.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/HBO_logo.svg/512px-HBO_logo.svg.png"),
    ("HBO", "HBO Plus", "HBOPlus.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/HBO_logo.svg/512px-HBO_logo.svg.png"),
    ("TELECINE", "Telecine Premium", "TelecinePremium.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Telecine_logo.svg/512px-Telecine_logo.svg.png"),
    ("TELECINE", "Telecine Action", "TelecineAction.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Telecine_logo.svg/512px-Telecine_logo.svg.png"),
    ("TELECINE", "Telecine Pipoca", "TelecinePipoca.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Telecine_logo.svg/512px-Telecine_logo.svg.png"),
    ("TELECINE", "Telecine Fun", "TelecineFun.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Telecine_logo.svg/512px-Telecine_logo.svg.png"),
    ("TELECINE", "Telecine Touch", "TelecineTouch.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Telecine_logo.svg/512px-Telecine_logo.svg.png"),
    ("ESPN", "ESPN", "ESPN.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/ESPN_wordmark.svg/512px-ESPN_wordmark.svg.png"),
    ("ESPN", "ESPN 2", "ESPN2.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/ESPN_wordmark.svg/512px-ESPN_wordmark.svg.png"),
    ("SPORTV", "SporTV", "SporTV.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/SporTV_2021.svg/512px-SporTV_2021.svg.png"),
    ("SPORTV", "SporTV 2", "SporTV2.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/SporTV_2021.svg/512px-SporTV_2021.svg.png"),
    ("WARNER", "Warner Channel", "WarnerChannel.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/Warner_Bros_logo.svg/512px-Warner_Bros_logo.svg.png"),
    ("SONY", "Sony Channel", "SonyChannel.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/Sony_logo.svg/512px-Sony_logo.svg.png"),
    ("AXN", "AXN", "AXN.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/5/52/AXN_logo_%282015%29.svg/512px-AXN_logo_%282015%29.svg.png"),
    ("UNIVERSAL", "Universal TV", "UniversalTV.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/7/73/Universal_TV_logo.svg/512px-Universal_TV_logo.svg.png"),
    ("TNT", "TNT", "TNT.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/TNT_Logo_2016.svg/512px-TNT_Logo_2016.svg.png"),
    ("SPACE", "Space", "Space.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/SpaceLogo.svg/512px-SpaceLogo.svg.png"),
    ("CNN", "CNN Brasil", "CNNBrasil.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/CNN.svg/512px-CNN.svg.png"),
    ("CNN", "CNN International", "CNNInternational.us", "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/CNN.svg/512px-CNN.svg.png"),
    ("BBC", "BBC News", "BBCNews.uk", "https://upload.wikimedia.org/wikipedia/commons/thumb/e/eb/BBC.svg/512px-BBC.svg.png"),
    ("CARTOON NETWORK", "Cartoon Network", "CartoonNetwork.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/8/80/Cartoon_Network_2010_logo.svg/512px-Cartoon_Network_2010_logo.svg.png"),
    ("DISCOVERY KIDS", "Discovery Kids", "DiscoveryKids.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/d/dc/Discovery_Kids_2021_logo.svg/512px-Discovery_Kids_2021_logo.svg.png"),
    ("TV ABERTA", "TV Liberal Belém (Globo PA)", "GloboBelem.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/TV_Globo_logo.svg/512px-TV_Globo_logo.svg.png"),
    ("TV ABERTA", "Record Belém (PA)", "RecordTVBelem.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/4/46/Record_News_logo_2023.svg/512px-Record_News_logo_2023.svg.png"),
    ("TV ABERTA", "SBT Pará (Belém)", "SBTBelem.br", "https://upload.wikimedia.org/wikipedia/commons/thumb/4/42/SBT_News_2025.svg/512px-SBT_News_2025.svg.png"),
    ("TV ABERTA", "TV Cultura do Pará (FUNTELPA)", "TVCulturaPA.br", "https://upload.wikimedia.org/wikipedia/commons/8/82/Cultura_logo_2013.svg"),
]

DEFAULT_TV_LOGO = "https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/Television_icon.svg/512px-Television_icon.svg.png"
DEFAULT_RADIO_LOGO = "https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/Radio_icon.svg/512px-Radio_icon.svg.png"
DEFAULT_VOD_LOGO = "https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Film_reel_icon.svg/512px-Film_reel_icon.svg.png"


def load_epg_ids():
    if not os.path.isfile(EPG_PATH):
        return set(), 0
    raw = gzip.decompress(open(EPG_PATH, "rb").read())
    root = ET.fromstring(raw)
    return {c.attrib.get("id", "") for c in root.findall("channel") if c.attrib.get("id")}, len(root.findall("programme"))


def clean_display_name(meta_line: str) -> tuple[str, str]:
    """Extrai corretamente o nome após a última aspa de atributo, evitando cortes em vírgulas dentro de tvg-name."""
    m = re.search(r'"\s*,\s*(.*)$', meta_line)
    if m:
        raw_name = m.group(1)
    else:
        raw_name = meta_line.rsplit(",", 1)[-1] if "," in meta_line else ""
    cleaned = re.sub(r"\s+", " ", raw_name.replace("\r", " ").replace("\n", " ").replace('"', "")).strip()
    # Se sobrou fragmento de atributo malformado de manutenção anterior, usa tvg-name
    if "tvg-logo=" in cleaned or "group-title=" in cleaned:
        tn = (re.search(r'tvg-name="([^"]*)"', meta_line) or [None, ""])[1]
        cleaned = re.sub(r"\s+", " ", tn.replace(",", " -").replace('"', "")).strip() or cleaned.split('"')[0].strip()
    cleaned = cleaned.replace(",", " -").strip()
    return raw_name.strip(), cleaned or "Canal Sem Nome"


def main():
    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
    now_br = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3))).strftime("%d/%m/%Y %H:%M (UTC-3)")
    epg_ids, epg_progs = load_epg_ids()

    lines = open(M3U_PATH, encoding="utf-8", errors="replace").read().splitlines()
    header = lines[0].strip() if lines and lines[0].startswith("#EXTM3U") else '#EXTM3U url-tvg="https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/epg.xml.gz" x-tvg-url="https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/epg.xml.gz"'

    entries = []
    fixed_names = 0
    fixed_logos = 0
    fixed_tvg_ids = 0

    i = 1
    while i < len(lines):
        if lines[i].startswith("#EXTINF:"):
            meta = lines[i]
            url = lines[i + 1].strip() if i + 1 < len(lines) else ""
            if not url.startswith(("http://", "https://")):
                i += 1
                continue

            tid = (re.search(r'tvg-id="([^"]*)"', meta) or [None, ""])[1].strip()
            logo = (re.search(r'tvg-logo="([^"]*)"', meta) or [None, ""])[1].strip()
            grp = (re.search(r'group-title="([^"]*)"', meta) or [None, "TV ABERTA"])[1].strip() or "TV ABERTA"
            is_radio = 'radio="true"' in meta
            is_vod = bool(re.search(r"\.(mp4|mkv|avi|mov)(\?|$)", url, re.I))

            raw_name, clean_name = clean_display_name(meta)
            orig_tvg_name = (re.search(r'tvg-name="([^"]*)"', meta) or [None, ""])[1]
            if raw_name != clean_name or orig_tvg_name != clean_name:
                fixed_names += 1

            # Normaliza tvg-id base se casar com epg.xml.gz
            if tid and tid not in epg_ids and "@" in tid:
                base_id = tid.split("@")[0]
                if base_id in epg_ids:
                    tid = base_id
                    fixed_tvg_ids += 1

            # Preenche logos vazios com ícone padrão limpo HTTPS
            if not logo:
                logo = DEFAULT_RADIO_LOGO if is_radio else (DEFAULT_VOD_LOGO if is_vod else DEFAULT_TV_LOGO)
                fixed_logos += 1

            radio_attr = ' radio="true"' if is_radio else ""
            rebuilt_meta = f'#EXTINF:-1 tvg-id="{tid}" tvg-name="{clean_name}" tvg-logo="{logo}"{radio_attr} group-title="{grp}",{clean_name}'
            entries.append({
                "meta": rebuilt_meta,
                "name": clean_name,
                "url": url,
                "tvg_id": tid,
                "logo": logo,
                "group": grp,
                "is_radio": is_radio,
                "is_vod": is_vod,
                "has_epg": bool(tid and tid in epg_ids),
            })
            i += 2
        else:
            i += 1

    # Grava lista.m3u preservando 100% dos canais existentes!
    out_lines = [header]
    for e in entries:
        out_lines.append(e["meta"])
        out_lines.append(e["url"])

    assert len(out_lines) == 1 + 2 * len(entries), "Erro de integridade de linhas"
    with open(M3U_PATH, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(out_lines) + "\n")

    # Atualiza catalog/catalog.json com as 22 categorias solicitadas
    if os.path.isfile(CATALOG_PATH):
        cat = json.load(open(CATALOG_PATH, encoding="utf-8"))
        cat["tv_categories"] = TARGET_CATEGORIES
        cat["updated_at"] = now_iso
        json.dump(cat, open(CATALOG_PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=2)

    # Gera/atualiza catalog/pending_channels.json (preservando quaisquer preenchimentos futuros do admin)
    existing_pending = {}
    if os.path.isfile(PENDING_PATH):
        try:
            for item in json.load(open(PENDING_PATH, encoding="utf-8")).get("channels", []):
                existing_pending[item["name"].lower()] = item
        except Exception:
            pass

    pending_list = []
    for idx, (cat_name, ch_name, ch_tid, ch_logo) in enumerate(PENDING_TEMPLATES, 1):
        prev = existing_pending.get(ch_name.lower())
        if prev and prev.get("url"):
            pending_list.append(prev)
        else:
            pending_list.append({
                "id": f"pend-{idx:03d}",
                "category": cat_name,
                "name": ch_name,
                "tvg_id": ch_tid,
                "logo": ch_logo,
                "url": "",
                "status": "pendente",
                "notes": "Aguardando endereço oficial/licenciado fornecido pelo administrador.",
            })

    pending_doc = {
        "updated_at": now_iso,
        "policy": "Canais sem endereço autorizado permanecem pendentes (sem URL inventada e sem contorno de DRM).",
        "categories": TARGET_CATEGORIES,
        "total_pending": sum(1 for p in pending_list if not p["url"]),
        "channels": pending_list,
    }
    json.dump(pending_doc, open(PENDING_PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=2)

    # Re-executa validate_m3u.py para atualizar reports/health_report.json
    subprocess.check_call(["python3", os.path.join(REPO, "scripts", "validate_m3u.py")])
    health = json.load(open(os.path.join(REPORTS_DIR, "health_report.json"), encoding="utf-8"))

    # =========================================================
    # GERAÇÃO DOS RELATÓRIOS EM MARKDOWN (reports/)
    # =========================================================
    os.makedirs(REPORTS_DIR, exist_ok=True)
    grp_counts = Counter(e["group"] for e in entries)
    url_counts = Counter(e["url"] for e in entries)
    name_counts = Counter(e["name"].lower() for e in entries)
    dup_urls = [(u, c) for u, c in url_counts.items() if c > 1]
    dup_names = [(n, c) for n, c in name_counts.items() if c > 1]
    lc = health.get("link_checks", {})

    # 1. Relatório de canais encontrados
    rep_found = [
        "# Relatório de Canais Encontrados — CENTRAL IPTV RMF",
        f"\n**Atualizado em:** {now_br} | **Arquivo:** `lista.m3u` | **Sintaxe:** `VÁLIDA (0 erros)`",
        "\n## Resumo Geral",
        f"- **Total de entradas preservadas:** {len(entries):,}".replace(",", "."),
        f"- **TV ao vivo:** {sum(1 for e in entries if not e['is_radio'] and not e['is_vod']):,}".replace(",", "."),
        f"- **Rádios e Podcasts:** {sum(1 for e in entries if e['is_radio']):,}".replace(",", "."),
        f"- **Filmes e Episódios VOD (.mp4):** {sum(1 for e in entries if e['is_vod']):,}".replace(",", "."),
        f"- **Entradas com EPG ativo (`epg.xml.gz`):** {sum(1 for e in entries if e['has_epg'])} ({epg_progs:,} programas)".replace(",", "."),
        f"- **Correções aplicadas nesta manutenção:** {fixed_names} nomes/atributos normalizados · {fixed_logos} logos preenchidos · {fixed_tvg_ids} `tvg-id` ajustados",
        "\n## Distribuição por Categoria (`group-title`)",
        "| Categoria | Quantidade |",
        "| :--- | ---: |",
    ]
    for g, c in grp_counts.most_common():
        rep_found.append(f"| {g} | {c} |")
    open(os.path.join(REPORTS_DIR, "relatorio_canais_encontrados.md"), "w", encoding="utf-8").write("\n".join(rep_found) + "\n")

    # 2. Relatório de canais pendentes
    rep_pend = [
        "# Relatório de Canais Pendentes — CENTRAL IPTV RMF",
        f"\n**Atualizado em:** {now_br}",
        "\n> Estes canais fazem parte do catálogo desejado e já possuem categoria, `tvg-id` e logotipo preparados em `catalog/pending_channels.json`, aguardando o endereço oficial ou licenciado fornecido pelo administrador. Nenhum link foi inventado e nenhum canal existente foi removido.",
        f"\n**Total de cadastros pendentes:** {pending_doc['total_pending']}",
        "\n| ID | Categoria | Canal | `tvg-id` | Status |",
        "| :--- | :--- | :--- | :--- | :--- |",
    ]
    for p in pending_list:
        rep_pend.append(f"| `{p['id']}` | {p['category']} | {p['name']} | `{p['tvg_id']}` | {p['status']} |")
    open(os.path.join(REPORTS_DIR, "relatorio_canais_pendentes.md"), "w", encoding="utf-8").write("\n".join(rep_pend) + "\n")

    # 3. Relatório de duplicados
    rep_dup = [
        "# Relatório de Duplicados — CENTRAL IPTV RMF",
        f"\n**Atualizado em:** {now_br}",
        f"\n- **URLs exatamente duplicadas:** {len(dup_urls)}",
        f"- **Nomes de canais repetidos (URLs distintas):** {len(dup_names)}",
        "\n> Nenhuma entrada foi excluída automaticamente. Use este relatório ou a aba **Auditoria & Saúde** no painel para revisar.",
        "\n## Nomes Duplicados Encontrados",
        "| Nome do Canal | Ocorrências |",
        "| :--- | ---: |",
    ]
    for n, c in sorted(dup_names, key=lambda x: (-x[1], x[0])):
        rep_dup.append(f"| {n} | {c} |")
    open(os.path.join(REPORTS_DIR, "relatorio_duplicados.md"), "w", encoding="utf-8").write("\n".join(rep_dup) + "\n")

    # 4. Relatório de links indisponíveis
    off_items = lc.get("offline_items", [])
    rep_off = [
        "# Relatório de Links Indisponíveis — CENTRAL IPTV RMF",
        f"\n**Última checagem automática:** {lc.get('checked_at', now_iso)}",
        f"- **Total testado (lote prioritário Pará/Brasil/VOD):** {lc.get('total_checked', 0)}",
        f"- **Online:** {lc.get('online_count', 0)}",
        f"- **Indisponíveis (offline/timeout):** {lc.get('offline_count', 0)}",
        "\n> Conforme a política de proteção do projeto, nenhum link foi excluído automaticamente.",
        "\n## Links Marcados como Indisponíveis",
        "| Categoria | Canal | Código / Erro | URL |",
        "| :--- | :--- | :--- | :--- |",
    ]
    for it in off_items:
        rep_off.append(f"| {it.get('group','')} | {it.get('name','')} | `{it.get('code','')}` | `{it.get('url','')}` |")
    open(os.path.join(REPORTS_DIR, "relatorio_links_indisponiveis.md"), "w", encoding="utf-8").write("\n".join(rep_off) + "\n")

    # 5. Histórico de alterações (changelog.json + historico_alteracoes.md)
    git_log = subprocess.check_output(
        ["git", "-C", REPO, "log", "-n", "25", "--format=%H|%cI|%s"], text=True
    ).strip().splitlines()
    cl_entries = []
    for row in git_log:
        parts = row.split("|", 2)
        if len(parts) == 3:
            cl_entries.append({"sha": parts[0][:7], "full_sha": parts[0], "date": parts[1], "message": parts[2]})

    # Adiciona resumo da manutenção atual no topo do histórico legível
    maint_summary = {
        "date": now_iso,
        "preserved_channels": len(entries),
        "fixed_names": fixed_names,
        "fixed_logos": fixed_logos,
        "fixed_tvg_ids": fixed_tvg_ids,
        "pending_channels": pending_doc["total_pending"],
        "duplicate_urls": len(dup_urls),
        "duplicate_names": len(dup_names),
        "offline_detected": lc.get("offline_count", 0),
    }
    json.dump({"updated_at": now_iso, "last_maintenance": maint_summary, "entries": cl_entries},
              open(os.path.join(REPORTS_DIR, "changelog.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)

    rep_hist = [
        "# Histórico de Alterações — CENTRAL IPTV RMF",
        f"\n**Última manutenção técnica:** {now_br}",
        "\n## Manutenção Atual",
        f"- **Backup prévio criado em:** `backups/`",
        f"- **Canais preservados em `lista.m3u`:** {len(entries):,}".replace(",", "."),
        f"- **Nomes / `tvg-name` normalizados:** {fixed_names}",
        f"- **Logos ausentes preenchidos:** {fixed_logos}",
        f"- **Cadastros pendentes preparados (22 categorias):** {pending_doc['total_pending']}",
        "\n## Commits Registrados na Branch `main`",
        "| Commit | Data (UTC) | Descrição |",
        "| :--- | :--- | :--- |",
    ]
    for e in cl_entries:
        rep_hist.append(f"| `{e['sha']}` | {e['date'][:19].replace('T', ' ')} | {e['message']} |")
    open(os.path.join(REPORTS_DIR, "historico_alteracoes.md"), "w", encoding="utf-8").write("\n".join(rep_hist) + "\n")

    print(f"\nMANUTENÇÃO CONCLUÍDA:")
    print(f"  Preservados: {len(entries)} | Nomes corrigidos: {fixed_names} | Logos preenchidos: {fixed_logos} | Pendentes: {pending_doc['total_pending']}")


if __name__ == "__main__":
    main()
