# CENTRAL IPTV — App Próprio para Samsung Smart TV (Tizen OS)

Aplicativo oficial do projeto **CENTRAL IPTV – RMF** construído sob medida para **Samsung Smart TV (Tizen 2.4 até 9.0 · modelos 2016 a 2026)**.

## O que já vem pronto neste aplicativo
- **Motor Nativo Samsung AVPlay (`webapis.avplay`):** reproduz HLS (`.m3u8`), MPEG-TS, links **HTTP e HTTPS** (sem bloqueio de CORS ou Mixed Content do navegador) e **MP4** sob demanda em aceleração por hardware até 4K.
- **Abas separadas e sincronizadas automaticamente com seu GitHub:**
  - **Início:** Destaque, Continuar Assistindo, Favoritos e carrosséis rápidos.
  - **TV ao Vivo:** Todas as categorias (`01 PARA TV` a `13 RELIGIOSOS`) + guia EPG "Agora".
  - **Filmes VOD:** Todos os **140 filmes** com pôster, filtro por gênero, sinopse e retomada de onde parou.
  - **Séries VOD:** Todas as **18 séries** com seleção de temporadas e episódios (`S01E01`...) + avanço automático para o próximo episódio.
  - **Rádios & Podcasts:** Todas as **4.297 rádios** (`14 RADIOS PARA` a `19 RADIOS MUNDO`) com tela dedicada.
  - **Buscar & Ajustes:** Busca global em todo o acervo e edição/recarga das URLs M3U, Catálogo e EPG.
- **100% controlado pelo controle remoto Samsung:** Setas, OK, Voltar, CH+/CH-, Play/Pause, ◀◀/▶▶ e botões coloridos (Vermelho = Favoritar, Verde = Atualizar lista, Amarelo = Buscar, Azul = Zoom/Tela).

---

## Como instalar na sua Samsung Smart TV (Modo Desenvolvedor — Gratuito)

> A Samsung exige que todo pacote `.wgt` seja assinado com um **Certificado de Desenvolvedor Samsung** (gratuito, feito com sua conta Samsung) para instalar via Wi-Fi.

### Passo 1 — Ativar o Modo Desenvolvedor na TV Samsung
1. Ligue a TV Samsung e conecte-a no **mesmo Wi-Fi** do seu computador.
2. Abra a loja **Apps** na TV.
3. No controle remoto, digite **`12345`** (se o controle não tiver números, aperte o botão `123` para abrir o teclado numérico na tela).
4. Na janela **Developer Mode**, mude para **ON**.
5. Digite o **IP do seu computador** (no Windows: abra o Prompt de Comando e digite `ipconfig`, use o *Endereço IPv4*).
6. Clique em **OK** e **reinicie a TV** (segure o botão Power até desligar e ligar de novo).
7. Anote o **IP da TV** em: *Configurações → Geral → Rede → Status da Rede → Endereço IP*.

### Passo 2 — Instalar via Tizen Studio (Windows / Mac / Linux)
1. Baixe e instale o **Tizen Studio** gratuito em: https://developer.tizen.org/development/tizen-studio/download
2. No **Package Manager** do Tizen Studio, instale:
   - **TV Extensions** (aba *Extension SDK*)
   - **Samsung Certificate Extension** (aba *Extension SDK*)
3. Crie seu certificado gratuito:
   - Menu **Tools → Certificate Manager → `+` → Samsung → TV** → faça login com sua Conta Samsung e finalize.
4. Conecte à sua TV:
   - Menu **Tools → Device Manager → Remote Device Manager (`+`)** → coloque o **IP da TV** → clique em **Connect (ON)**.
5. Importe e instale o app:
   - Baixe este repositório no PC (ou clique em **Code → Download ZIP** no GitHub).
   - No Tizen Studio: **File → Import → Tizen → Tizen Project → Root Directory** → selecione a pasta `apps/samsung-tizen`.
   - Clique com o botão direito no projeto **CentralIPTV** → **Build Signed Package** (gera o `.wgt` assinado).
   - Clique com o botão direito em **CentralIPTV** → **Run As → Tizen Web Application**.
6. Pronto! O ícone **CENTRAL IPTV** vai aparecer na barra de aplicativos da sua Samsung Smart TV!

---

## Como testar antes no navegador do PC
Você pode abrir `apps/samsung-tizen/index.html` usando qualquer servidor HTTP local (ex.: `python3 -m http.server 8080` dentro de `apps/samsung-tizen`) e navegar com as setas do teclado (`↑ ↓ ← →`), `Enter` e `Esc`.
