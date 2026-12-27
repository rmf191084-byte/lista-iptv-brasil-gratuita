#!/usr/bin/env bash
set -euo pipefail

DEFAULT_TV_IP="${RMF_TV_IP:-192.168.1.197}"
DEFAULT_PC_IP="192.168.1.203"
WGT_URL="https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/apps/samsung-tizen/dist/RMF-PLAY-SamsungTV.wgt"

OS="$(uname -s)"
ARCH="$(uname -m)"

case "${OS}-${ARCH}" in
  Linux-x86_64)  RID="linux-x64" ;;
  Linux-aarch64|Linux-arm64) RID="linux-arm64" ;;
  Darwin-arm64)  RID="osx-arm64" ;;
  Darwin-x86_64) RID="osx-x64" ;;
  *)
    echo "Plataforma nao suportada automaticamente: ${OS}-${ARCH}"
    exit 1
    ;;
esac

CLI_URL="https://github.com/Apps2Samsung/Apps2Samsung/releases/download/v3.3.1/Apps2Samsung.Cli-v3.3.1-${RID}.tar.gz"
WORK_DIR="${HOME}/.local/share/RMFPlayInstaller"
CLI_DIR="${WORK_DIR}/cli"
CLI_BIN="${CLI_DIR}/apps2samsung-cli"
WGT_PATH="${WORK_DIR}/RMF-PLAY-SamsungTV.wgt"

mkdir -p "${CLI_DIR}"

echo "============================================================"
echo "   RMF PLAY - Instalador Automatico para Samsung Smart TV   "
echo "============================================================"

if [ ! -x "${CLI_BIN}" ]; then
  echo "[1/4] Baixando Apps2Samsung CLI v3.3.1 (${RID})..."
  curl -fSL "${CLI_URL}" -o "${WORK_DIR}/cli.tar.gz"
  tar -xzf "${WORK_DIR}/cli.tar.gz" -C "${CLI_DIR}"
  rm -f "${WORK_DIR}/cli.tar.gz"
  chmod +x "${CLI_BIN}"
  if [ "${OS}" = "Darwin" ] && command -v xattr >/dev/null 2>&1; then
    xattr -d com.apple.quarantine "${CLI_BIN}" >/dev/null 2>&1 || true
  fi
else
  echo "[1/4] Apps2Samsung CLI ja esta em cache."
fi

SCRIPT_DIR=""
if [ -n "${BASH_SOURCE[0]:-}" ] && [ -f "${BASH_SOURCE[0]}" ]; then
  SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
fi
if [ -n "${SCRIPT_DIR}" ] && [ -f "${SCRIPT_DIR}/dist/RMF-PLAY-SamsungTV.wgt" ]; then
  echo "[2/4] Usando pacote local RMF-PLAY-SamsungTV.wgt..."
  cp -f "${SCRIPT_DIR}/dist/RMF-PLAY-SamsungTV.wgt" "${WGT_PATH}"
else
  echo "[2/4] Baixando pacote RMF-PLAY-SamsungTV.wgt do GitHub..."
  curl -fSL "${WGT_URL}" -o "${WGT_PATH}"
fi

check_port() {
  python3 - "$1" "$2" <<'PY' >/dev/null 2>&1
import socket, sys
s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
s.settimeout(1.5)
try:
    s.connect((sys.argv[1], int(sys.argv[2])))
    sys.exit(0)
except Exception:
    sys.exit(1)
finally:
    s.close()
PY
}

get_local_ip() {
  python3 - "$1" "$2" <<'PY'
import socket, sys
s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
try:
    s.connect((sys.argv[1], 8001))
    print(s.getsockname()[0])
except Exception:
    print(sys.argv[2])
finally:
    s.close()
PY
}

TV_IP="${DEFAULT_TV_IP}"
if ! check_port "${TV_IP}" 26101 && ! check_port "${TV_IP}" 8001; then
  read -r -p "Digite o IP da sua TV Samsung [ENTER para ${DEFAULT_TV_IP}]: " INPUT_IP || true
  TV_IP="${INPUT_IP:-${DEFAULT_TV_IP}}"
fi

LOCAL_IP="$(get_local_ip "${TV_IP}" "${DEFAULT_PC_IP}")"
echo "[3/4] TV: ${TV_IP} | Este computador: ${LOCAL_IP}"

if ! check_port "${TV_IP}" 26101; then
  echo ""
  echo "============================================================"
  echo "  ACAO RAPIDA NA SUA TV SAMSUNG (${TV_IP})"
  echo "  1. Abra a loja 'Apps' na TV."
  echo "  2. Digite 12345 no controle remoto."
  echo "  3. Ative 'Developer Mode' -> ON."
  echo "  4. Em 'Host PC IP', coloque: ${LOCAL_IP}"
  echo "  5. Clique OK e segure POWER por 5s ate a TV reiniciar."
  echo "============================================================"
  echo "Aguardando porta 26101 abrir..."
  for i in $(seq 1 200); do
    if check_port "${TV_IP}" 26101; then
      echo ""
      echo "TV pronta! Porta 26101 conectada."
      break
    fi
    printf "\r  Tentativa %d/200 - aguardando %s:26101..." "${i}" "${TV_IP}"
    sleep 3
  done
  if ! check_port "${TV_IP}" 26101; then
    echo ""
    echo "TEMPO ESGOTADO: ${TV_IP}:26101 nao respondeu."
    exit 1
  fi
fi

echo "[4/4] Instalando RMF PLAY na TV (${TV_IP})..."
if ! "${CLI_BIN}" install "${WGT_PATH}" --tv "${TV_IP}" --local-ip "${LOCAL_IP}" --tizen-cert public --launch --allow-remove --yes; then
  echo ""
  echo "Sua TV exige login gratuito na Conta Samsung (Tizen 7+)."
  echo "Abrindo autenticacao Samsung no navegador..."
  "${CLI_BIN}" install "${WGT_PATH}" --tv "${TV_IP}" --local-ip "${LOCAL_IP}" --samsung-cert --launch --allow-remove --yes
fi

echo ""
echo "SUCESSO! RMF PLAY instalado e aberto na sua TV Samsung."
