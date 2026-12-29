# RMF PLAY v3.10.0 — Instalação em Android TV (Multi TL045 e similares)

Aplicativo nativo **`.apk`** do **RMF PLAY v3.10.0** preparado para **Multi (Multilaser) TL045 40" FHD — Android TV (Android 11)** e qualquer outra Android TV / Google TV / TV Box (Android 5.0+).

## O que já vem incluído
- **Novo Guia de TV estilo Teleon** na tela inicial (grade horizontal de 10 em 10 min, linha vermelha **AGORA**, selo + barra de progresso laranja e reprodução direta em tela cheia pelo controle remoto).
- **Categoria `02 TV ABERTA BRASIL`** (Globo, SBT, Band, Record, RedeTV!, Cultura, TV Brasil, Gazeta, CNT, Futura e afiliadas) + **lista sem canais repetidos**.
- **Legendas sempre ativas e de alto contraste** (pensado para acessibilidade / surdos).
- **Tradução automática em tempo real para Português (PT-BR)** nas legendas em inglês/espanhol + botão **`🌐 Trad. PT`** no player.
- **Grupos dedicados:** **`🌐 LEGENDA PT-BR (TRADUZIDOS)`** e **`🇧🇷 SÓ PORTUGUÊS (BR / PT)`**.
- **Biblioteca Nuvio & Stremio + TV ao vivo + Rádios + 9 temas visuais**.
- **Controle remoto 100% nativo** (setas, OK, Voltar, CH+/CH-, Play/Pause e teclas coloridas) + ícone/banner na tela inicial da Android TV.

---

## Método 1 — Mais fácil (pela própria TV com o app Downloader)
1. Na **Multi TL045**, abra a **Google Play Store**.
2. Procure e instale o aplicativo gratuito **Downloader by AFTVnews**.
3. Vá em **Configurações → Apps → Segurança e restrições → Fontes desconhecidas** (ou *Instalar apps desconhecidos*) e **ative para o Downloader**.
4. Abra o **Downloader**, digite o link direto do APK e aperte **Go**:
   ```
   https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/apps/android-tv/dist/RMF-PLAY-AndroidTV.apk
   ```
5. Quando terminar o download, clique em **Instalar** → **Concluir** → **Abrir**.

---

## Método 2 — Pen Drive USB (sem precisar de navegador na TV)
1. Baixe o arquivo **`RMF-PLAY-AndroidTV.apk`** no computador ou celular.
2. Copie o `.apk` para um **pen drive** (formatado em FAT32/exFAT).
3. Conecte o pen drive em uma das **2 portas USB** da Multi TL045.
4. Na TV, abra um gerenciador de arquivos (ex.: *File Commander*, *FX File Explorer* ou o gerenciador da TV), selecione o **`RMF-PLAY-AndroidTV.apk`** e clique em **Instalar**.
   *(Se a TV pedir permissão para instalar apps desconhecidos, autorize e confirme.)*

---

## Método 3 — Via Wi-Fi pelo PC (ADB)
1. Na TV, ative **Opções do desenvolvedor → Depuração USB / Rede** (clique 7 vezes em *Número da versão* em *Preferências do dispositivo → Sobre*).
2. Descubra o IP da TV em *Configurações → Rede e Internet*.
3. No computador, execute:
   ```bash
   adb connect IP_DA_TV:5555
   adb install -r RMF-PLAY-AndroidTV.apk
   ```

---

## Conectar Stremio / ZimaOS em 1 clique
Depois de abrir o **RMF PLAY** na TV do seu filho:
1. Vá em **Ajustes → Integrações → Gerar Código**.
2. Pelo celular ou PC (no Painel Web ou via `conectar_stremio_tv.ps1`), digite o código exibido na TV e envie todos os addons e o servidor **ZimaOS (`http://192.168.1.19:11470`)** automaticamente.
