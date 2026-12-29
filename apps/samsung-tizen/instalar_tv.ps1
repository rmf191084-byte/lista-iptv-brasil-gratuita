# RMF PLAY - Instalador Automatico para Samsung Smart TV (Windows PowerShell)
# 100% ASCII para compatibilidade total com PowerShell 5.1 e PowerShell 7 (via -File ou irm | iex)

function Test-TcpPort {
    param(
        [string]$HostIp,
        [int]$Port,
        [int]$TimeoutMs = 1500
    )
    $client = $null
    try {
        $client = New-Object System.Net.Sockets.TcpClient
        $iar = $client.BeginConnect($HostIp, $Port, $null, $null)
        $connected = $iar.AsyncWaitHandle.WaitOne($TimeoutMs, $false)
        if (-not $connected) {
            return $false
        }
        $client.EndConnect($iar)
        return $true
    } catch {
        return $false
    } finally {
        if ($null -ne $client) {
            try { $client.Close() } catch {}
            try { $client.Dispose() } catch {}
        }
    }
}

function Get-LocalIpForTarget {
    param(
        [string]$TargetIp,
        [string]$FallbackIp = "192.168.1.203"
    )
    $udp = $null
    try {
        $udp = New-Object System.Net.Sockets.UdpClient
        $udp.Connect($TargetIp, 8001)
        $ep = [System.Net.IPEndPoint]$udp.Client.LocalEndPoint
        $addr = $ep.Address.ToString()
        if (-not [string]::IsNullOrWhiteSpace($addr) -and $addr -ne "0.0.0.0") {
            return $addr
        }
    } catch {
    } finally {
        if ($null -ne $udp) {
            try { $udp.Close() } catch {}
            try { $udp.Dispose() } catch {}
        }
    }
    return $FallbackIp
}

function Download-File {
    param(
        [string]$Url,
        [string]$Destination
    )
    $curlCmd = Get-Command "curl.exe" -ErrorAction SilentlyContinue
    if ($null -ne $curlCmd) {
        & $curlCmd.Source -fSL $Url -o $Destination
        if ($LASTEXITCODE -eq 0 -and (Test-Path $Destination) -and ((Get-Item $Destination).Length -gt 0)) {
            return
        }
    }
    Invoke-WebRequest -Uri $Url -OutFile $Destination -UseBasicParsing
}

function Pause-IfInteractive {
    if ([Environment]::UserInteractive -and [string]::IsNullOrWhiteSpace($env:CI)) {
        try {
            $null = Read-Host "Pressione ENTER para fechar"
        } catch {}
    }
}

function Extract-FirstTvIp {
    param($ParsedJson)
    if ($null -eq $ParsedJson) { return $null }

    $candidates = @()
    if ($ParsedJson -is [System.Array]) {
        $candidates = $ParsedJson
    } elseif ($ParsedJson.PSObject.Properties['tvs'] -and $null -ne $ParsedJson.tvs) {
        $candidates = @($ParsedJson.tvs)
    } elseif ($ParsedJson.PSObject.Properties['devices'] -and $null -ne $ParsedJson.devices) {
        $candidates = @($ParsedJson.devices)
    } elseif ($ParsedJson.PSObject.Properties['items'] -and $null -ne $ParsedJson.items) {
        $candidates = @($ParsedJson.items)
    } elseif ($ParsedJson.PSObject.Properties['results'] -and $null -ne $ParsedJson.results) {
        $candidates = @($ParsedJson.results)
    } else {
        $candidates = @($ParsedJson)
    }

    foreach ($item in $candidates) {
        if ($null -eq $item) { continue }
        foreach ($propName in @('ip', 'Ip', 'ipAddress', 'IpAddress', 'address', 'Address', 'host', 'Host')) {
            if ($item.PSObject.Properties[$propName]) {
                $val = [string]$item.$propName
                if (-not [string]::IsNullOrWhiteSpace($val) -and $val -match '^\d{1,3}(\.\d{1,3}){3}$') {
                    return $val.Trim()
                }
            }
        }
    }
    return $null
}

function Install-RMFPlay {
    $ErrorActionPreference = 'Stop'
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

    $defaultTvIp = "192.168.1.197"
    $defaultPcIp = "192.168.1.203"
    $cliUrl = "https://github.com/Apps2Samsung/Apps2Samsung/releases/download/v3.3.1/Apps2Samsung.Cli-v3.3.1-win-x64.zip"
    $wgtUrl = "https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/apps/samsung-tizen/dist/RMF-PLAY-SamsungTV.wgt?t=$([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())"

    Write-Host ""
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host "   RMF PLAY - Instalador Automatico para Samsung Smart TV   " -ForegroundColor Cyan
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host ""

    $baseLocalAppData = $env:LOCALAPPDATA
    if ([string]::IsNullOrWhiteSpace($baseLocalAppData)) {
        $baseLocalAppData = [Environment]::GetFolderPath('LocalApplicationData')
    }
    $workDir = Join-Path $baseLocalAppData "RMFPlayInstaller"
    $cliDir = Join-Path $workDir "cli"
    $cliZip = Join-Path $workDir "Apps2Samsung.Cli-win-x64.zip"
    $wgtPath = Join-Path $workDir "RMF-PLAY-SamsungTV.wgt"

    New-Item -ItemType Directory -Force -Path $workDir | Out-Null
    New-Item -ItemType Directory -Force -Path $cliDir | Out-Null

    # 1. Preparar Apps2Samsung CLI (sem precisar instalar Tizen Studio de 3 GB)
    $cliExeObj = Get-ChildItem -Path $cliDir -Filter "apps2samsung-cli.exe" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($null -eq $cliExeObj) {
        Write-Host "[1/4] Baixando ferramenta leve de instalacao (Apps2Samsung CLI v3.3.1)..." -ForegroundColor Yellow
        Download-File -Url $cliUrl -Destination $cliZip
        Write-Host "      Extraindo arquivos..." -ForegroundColor Gray
        Expand-Archive -Path $cliZip -DestinationPath $cliDir -Force
        Get-ChildItem -Path $cliDir -Recurse -ErrorAction SilentlyContinue | Unblock-File -ErrorAction SilentlyContinue
        Remove-Item -Path $cliZip -Force -ErrorAction SilentlyContinue
        $cliExeObj = Get-ChildItem -Path $cliDir -Filter "apps2samsung-cli.exe" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
    } else {
        Write-Host "[1/4] Ferramenta Apps2Samsung CLI ja esta em cache." -ForegroundColor Green
    }

    if ($null -eq $cliExeObj) {
        Write-Host "ERRO: Nao foi possivel localizar apps2samsung-cli.exe apos extrair." -ForegroundColor Red
        Pause-IfInteractive
        return
    }
    $cliExe = $cliExeObj.FullName

    # 2. Preparar pacote RMF-PLAY-SamsungTV.wgt
    $localWgtCandidate = $null
    if (-not [string]::IsNullOrWhiteSpace($PSScriptRoot)) {
        $candidate = Join-Path $PSScriptRoot "dist\RMF-PLAY-SamsungTV.wgt"
        if (Test-Path $candidate) {
            $localWgtCandidate = $candidate
        }
    }

    if ($null -ne $localWgtCandidate) {
        Write-Host "[2/4] Usando pacote local RMF-PLAY-SamsungTV.wgt..." -ForegroundColor Green
        Copy-Item -Path $localWgtCandidate -Destination $wgtPath -Force
    } else {
        Write-Host "[2/4] Baixando pacote mais recente RMF-PLAY-SamsungTV.wgt do GitHub..." -ForegroundColor Yellow
        Download-File -Url $wgtUrl -Destination $wgtPath
    }

    # 3. Detectar IP da TV Samsung e IP local deste computador
    $tvIp = $null
    if (-not [string]::IsNullOrWhiteSpace($env:RMF_TV_IP)) {
        $tvIp = $env:RMF_TV_IP.Trim()
        Write-Host "[3/4] Usando IP informado em RMF_TV_IP: $tvIp" -ForegroundColor Green
    } elseif ((Test-TcpPort -HostIp $defaultTvIp -Port 26101 -TimeoutMs 1500) -or (Test-TcpPort -HostIp $defaultTvIp -Port 8001 -TimeoutMs 1500)) {
        $tvIp = $defaultTvIp
        Write-Host "[3/4] TV Samsung detectada em $tvIp!" -ForegroundColor Green
    } else {
        Write-Host "[3/4] Procurando TVs Samsung na rede local..." -ForegroundColor Yellow
        try {
            $prevEap = $ErrorActionPreference
            $ErrorActionPreference = 'Continue'
            $scanRaw = & $cliExe scan --json 2>$null
            $ErrorActionPreference = $prevEap
            if (-not [string]::IsNullOrWhiteSpace($scanRaw)) {
                $scanText = ($scanRaw | Out-String).Trim()
                if ($scanText.StartsWith("[") -or $scanText.StartsWith("{")) {
                    $parsed = $scanText | ConvertFrom-Json
                    $tvIp = Extract-FirstTvIp -ParsedJson $parsed
                }
            }
        } catch {
            $ErrorActionPreference = 'Stop'
        }

        if (-not [string]::IsNullOrWhiteSpace($tvIp)) {
            Write-Host "      TV Samsung encontrada automaticamente: $tvIp" -ForegroundColor Green
        } else {
            $inputIp = Read-Host "Digite o IP da sua TV Samsung (ENTER para $defaultTvIp)"
            if ([string]::IsNullOrWhiteSpace($inputIp)) {
                $tvIp = $defaultTvIp
            } else {
                $tvIp = $inputIp.Trim()
            }
        }
    }

    $localIp = Get-LocalIpForTarget -TargetIp $tvIp -FallbackIp $defaultPcIp
    Write-Host "      IP da TV Samsung : $tvIp" -ForegroundColor White
    Write-Host "      IP deste PC      : $localIp" -ForegroundColor White
    Write-Host ""

    # 4. Verificar porta SDB (26101) - Modo Desenvolvedor na TV
    if (-not (Test-TcpPort -HostIp $tvIp -Port 26101 -TimeoutMs 1500)) {
        Write-Host "============================================================" -ForegroundColor Yellow
        Write-Host "  ACAO RAPIDA NA SUA TV SAMSUNG ($tvIp)" -ForegroundColor Yellow
        Write-Host "============================================================" -ForegroundColor Yellow
        Write-Host "  1. Abra a loja 'Apps' na TV Samsung." -ForegroundColor White
        Write-Host "  2. Digite 12345 no controle remoto" -ForegroundColor White
        Write-Host "     (ou aperte o botao '123' para abrir o teclado na tela)." -ForegroundColor Gray
        Write-Host "  3. Mude 'Developer Mode' para ON." -ForegroundColor White
        Write-Host "  4. Em 'Host PC IP', digite: $localIp" -ForegroundColor Green
        Write-Host "  5. Clique em OK e SEGURE o botao POWER do controle" -ForegroundColor White
        Write-Host "     por 5 segundos ate a TV desligar e reiniciar." -ForegroundColor White
        Write-Host "============================================================" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "Aguardando a TV reiniciar com Modo Desenvolvedor ativo (porta 26101)..." -ForegroundColor Cyan

        $maxAttempts = 200
        $opened = $false
        for ($i = 1; $i -le $maxAttempts; $i++) {
            if (Test-TcpPort -HostIp $tvIp -Port 26101 -TimeoutMs 1500) {
                $opened = $true
                break
            }
            Write-Host "`r  Tentativa $i/$maxAttempts - aguardando $tvIp`:26101..." -NoNewline -ForegroundColor Gray
            Start-Sleep -Seconds 3
        }
        Write-Host ""

        if (-not $opened) {
            Write-Host ""
            Write-Host "TEMPO ESGOTADO: A porta 26101 da TV ($tvIp) nao respondeu." -ForegroundColor Red
            Write-Host "Verifique se:" -ForegroundColor Yellow
            Write-Host "  - A TV e este PC estao no mesmo Wi-Fi." -ForegroundColor White
            Write-Host "  - Developer Mode esta ON com Host PC IP = $localIp." -ForegroundColor White
            Write-Host "  - A TV foi reiniciada segurando o botao Power." -ForegroundColor White
            Write-Host "Depois rode este comando novamente." -ForegroundColor Yellow
            Pause-IfInteractive
            return
        }
        Write-Host "TV pronta! Porta 26101 conectada com sucesso." -ForegroundColor Green
        Write-Host ""
    } else {
        Write-Host "[4/4] Porta de instalacao ($tvIp`:26101) ja esta aberta!" -ForegroundColor Green
        Write-Host ""
    }

    # 5. Instalar e abrir o RMF PLAY na TV
    Write-Host "Instalando RMF PLAY na TV Samsung ($tvIp)..." -ForegroundColor Cyan
    Write-Host "Tentativa A: certificado Tizen Public (sem login)..." -ForegroundColor Gray

    $prevEap = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    & $cliExe install $wgtPath --tv $tvIp --local-ip $localIp --tizen-cert public --launch --allow-remove --yes
    $exitCode = $LASTEXITCODE
    $ErrorActionPreference = $prevEap

    if ($exitCode -ne 0) {
        Write-Host ""
        Write-Host "Sua TV exige assinatura com Conta Samsung (comum em TVs 2023+ / Tizen 7+)." -ForegroundColor Yellow
        Write-Host "Uma aba do navegador vai abrir agora para login gratuito na sua Conta Samsung." -ForegroundColor Yellow
        Write-Host "Apos concluir o login, o instalador assina, instala e abre o RMF PLAY sozinho!" -ForegroundColor Yellow
        Write-Host ""

        $prevEap = $ErrorActionPreference
        $ErrorActionPreference = 'Continue'
        & $cliExe install $wgtPath --tv $tvIp --local-ip $localIp --samsung-cert --launch --allow-remove --yes
        $exitCode = $LASTEXITCODE
        $ErrorActionPreference = $prevEap
    }

    Write-Host ""
    if ($exitCode -eq 0) {
        Write-Host "============================================================" -ForegroundColor Green
        Write-Host "  SUCESSO! RMF PLAY instalado e aberto na sua TV Samsung!   " -ForegroundColor Green
        Write-Host "============================================================" -ForegroundColor Green
        Write-Host "Voce pode encontrar o icone 'RMF PLAY' na barra de Apps da TV." -ForegroundColor White
    } else {
        Write-Host "============================================================" -ForegroundColor Red
        Write-Host "  Nao foi possivel concluir a instalacao (codigo $exitCode)." -ForegroundColor Red
        Write-Host "============================================================" -ForegroundColor Red
        Write-Host "Dicas rapidas:" -ForegroundColor Yellow
        Write-Host "  1. Confirme se o Host PC IP na TV esta igual a: $localIp" -ForegroundColor White
        Write-Host "  2. Desligue a TV da tomada por 30 segundos e ligue novamente." -ForegroundColor White
        Write-Host "  3. Se o navegador nao abriu para login Samsung, copie o link exibido acima." -ForegroundColor White
        Write-Host "  4. Verifique os logs com: `"$cliExe`" logs show" -ForegroundColor Gray
    }
    Write-Host ""
    Pause-IfInteractive
}

Install-RMFPlay
