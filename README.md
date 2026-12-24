# CENTRAL IPTV – RMF

Plataforma completa de gerenciamento de listas IPTV, catálogo de filmes e séries, guia EPG e player integrado conectada ao repositório `rmf191084-byte/lista-iptv-brasil-gratuita`.

## Endereços Públicos (Fixos)

- **Painel Web (GitHub Pages):** https://rmf191084-byte.github.io/lista-iptv-brasil-gratuita/
- **Lista Principal (RAW):** `https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/lista.m3u`
- **Guia de Programação (EPG):** `https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/epg.xml.gz`
- **Lista Leve (Brasil/Pará + VOD):** `https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/lista_leve.m3u`
- **TV por País:** `https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/paises.m3u`
- **Rádios Brasil / Mundo:** `radios_brasil.m3u` · `radios_mundo.m3u`

## Estrutura do Repositório

- `docs/` — Painel web responsivo em tema escuro (Streaming Hub, TV ao Vivo, Filmes, Séries por Temporada/Episódio, Guia EPG, Auditoria, Importar/Exportar, Histórico/Backups e Player HLS/MP4/Áudio).
- `catalog/catalog.json` — Catálogo estruturado de filmes e séries (título, capa, sinopse, ano, gênero, duração, classificação, temporadas e episódios).
- `backups/` — Backups datados automáticos de `lista.m3u` antes de qualquer alteração.
- `reports/` — Relatório de saúde (`health_report.json`) e histórico (`changelog.json`).
- `scripts/` — Scripts Python de automação (`validate_m3u.py`, `check_links.py`, `update_epg.py`, `backup_lista.py` e template de workflow `maintenance.workflow.yml`).

## Política de Uso

- Aceita exclusivamente canais gratuitos/públicos, transmissões oficiais e endereços autorizados/licenciados.
- Categoria de conteúdo sexual adulto (+18) permanentemente desativada.
- Nenhum canal existente é removido automaticamente sem confirmação e backup prévio.
