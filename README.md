# RMF PLAY

> **Criado por Robson Miranda**

Plataforma **100% livre e gratuita** de gerenciamento de listas IPTV, catálogo de filmes e séries, guia EPG, Media Manager com integração TMDB, Live Sync Watching e player integrado — conectada ao repositório `rmf191084-byte/lista-iptv-brasil-gratuita`.

## Projeto Livre, Gratuito e Aberto a Contribuições

Este sistema foi criado para ser **totalmente gratuito e livre para todos** que precisam de uma solução completa sem pagar nada, funcionando em **todos os dispositivos** (Samsung Smart TV, PC, Notebook, Celular, Tablet e Navegador).

**Quer contribuir para melhorar o sistema?**  
Toda ajuda da comunidade é muito bem-vinda! Você pode contribuir abrindo **Issues** ou enviando **Pull Requests** no GitHub com:
- Melhorias de interface, fluidez e desempenho
- Correções de bugs e compatibilidade em novos modelos de TV e dispositivos
- Novos recursos no **Media Manager**, **Player HTML5/AVPlay**, **TMDB** ou **Live Sync Watching**
- Atualizações e organização de canais gratuitos/públicos e conteúdos autorizados em domínio público

## Endereços Públicos (Fixos)

- **Painel Web (GitHub Pages):** https://rmf191084-byte.github.io/lista-iptv-brasil-gratuita/
- **Lista M3U Unificada (TV + Filmes VOD + Séries VOD + Rádios & Podcasts):** `https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/lista.m3u`
- **Guia de Programação (EPG XMLTV):** `https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/epg.xml.gz`
- **Índice Rápido de EPG para Smart TV (JSON):** `https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/docs/data/epg_live.json`

## Estrutura do Repositório

- `apps/samsung-tizen/` — Aplicativo nativo **RMF PLAY** para Samsung Smart TV (Tizen OS 2.4–9.0, AVPlay + HTML5, prévia ao vivo com EPG, ajustes em 2 colunas, Live Sync Watching e instalador automático em 1 comando).
- `docs/` — Painel web responsivo (Streaming Hub, TV ao vivo, Filmes, Séries, **Media Manager** com arrastar e soltar, **TMDB API**, **Live Sync Watching**, Player estilo Streama/Netflix, Guia EPG, Auditoria, Importar/Exportar e Histórico/Backups).
- `docs/data/epg_live.json` — Índice JSON compacto de programação atual/futura para carregamento instantâneo em Smart TVs.
- `catalog/catalog.json` — Catálogo estruturado de filmes e séries (título, capa, sinopse, ano, gênero, duração, classificação, temporadas e episódios).
- `backups/` — Backups datados automáticos de `lista.m3u` antes de qualquer alteração.
- `reports/` — Relatório de saúde (`health_report.json`) e histórico (`changelog.json`).
- `scripts/` — Scripts Python de automação (`validate_m3u.py`, `check_links.py`, `update_epg.py`, `backup_lista.py` e template `maintenance.workflow.yml`).

## Política de Uso

- Aceita exclusivamente canais gratuitos/públicos, transmissões oficiais e endereços autorizados/licenciados.
- Categoria de conteúdo sexual adulto (+18) permanentemente desativada.
- Nenhum canal existente é removido automaticamente sem confirmação e backup prévio.
- Projeto comunitário, sem cobrança ou assinatura — livre para todos os dispositivos.

---
**Autor / Criador:** Robson Miranda
