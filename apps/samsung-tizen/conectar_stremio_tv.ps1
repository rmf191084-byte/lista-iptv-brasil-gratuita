# RMF PLAY - Conector Rapido Stremio & Nuvio para Samsung Smart TV (Windows PowerShell)
# 100% ASCII para compatibilidade total com PowerShell 5.1 e PowerShell 7 (via -File ou irm | iex)

function Test-TcpPort {
    param(
        [string]$HostIp,
        [int]$Port,
        [int]$TimeoutMs = 1200
    )
    $client = $null
    try {
        $client = New-Object System.Net.Sockets.TcpClient
        $iar = $client.BeginConnect($HostIp, $Port, $null, $null)
        $connected = $iar.AsyncWaitHandle.WaitOne($TimeoutMs, $false)
        if (-not $connected) { return $false }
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
        [string]$TargetIp = "192.168.1.197",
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

function Normalize-ManifestUrl {
    param([string]$RawUrl)
    if ([string]::IsNullOrWhiteSpace($RawUrl)) { return "" }
    $u = $RawUrl.Trim()
    if ($u -match '^(stremio|nuvio)://') {
        $rest = $u -replace '^(stremio|nuvio)://', ''
        $hp = ($rest -split '/')[0]
        $hp = ($hp -split ':')[0].ToLower()
        $isLocal = ($hp -eq 'localhost') -or $hp.StartsWith('127.') -or $hp.StartsWith('192.168.') -or $hp.StartsWith('10.') -or ($hp -match '^172\.(1[6-9]|2\d|3[01])\.')
        if ($isLocal) { $u = "http://$rest" } else { $u = "https://$rest" }
    } elseif ($u -notmatch '^https?://') {
        $hp = ($u -split '/')[0]
        $hp = ($hp -split ':')[0].ToLower()
        $isLocal = ($hp -eq 'localhost') -or $hp.StartsWith('127.') -or $hp.StartsWith('192.168.') -or $hp.StartsWith('10.') -or ($hp -match '^172\.(1[6-9]|2\d|3[01])\.')
        if ($isLocal) { $u = "http://$u" } else { $u = "https://$u" }
    }
    $qIdx = $u.IndexOf('?')
    $hIdx = $u.IndexOf('#')
    $cut = $u.Length
    if ($qIdx -ge 0 -and $qIdx -lt $cut) { $cut = $qIdx }
    if ($hIdx -ge 0 -and $hIdx -lt $cut) { $cut = $hIdx }
    $pathPart = $u.Substring(0, $cut)
    $tailPart = $u.Substring($cut)
    if ($pathPart -notmatch '\.json$') {
        $pathPart = $pathPart.TrimEnd('/') + '/manifest.json'
    }
    return ($pathPart + $tailPart)
}

function Remove-NonBmpChars {
    param([string]$Text)
    if ([string]::IsNullOrEmpty($Text)) { return "" }
    $clean = [regex]::Replace($Text, '[\uD800-\uDFFF]', '')
    $clean = [regex]::Replace($clean, '[\x00-\x1F\x7F]', ' ')
    return $clean.Trim()
}

function ConvertTo-CompactAddon {
    param(
        $Manifest,
        [string]$ManifestUrl
    )
    if ($null -eq $Manifest -or [string]::IsNullOrWhiteSpace($Manifest.id) -or [string]::IsNullOrWhiteSpace($ManifestUrl)) {
        return $null
    }
    $idStr = [string]$Manifest.id
    if ($idStr -eq 'org.stremio.watchhub' -or $idStr -eq 'org.stremio.local') {
        return $null
    }
    $rawName = if (-not [string]::IsNullOrWhiteSpace($Manifest.name)) { [string]$Manifest.name } else { $idStr }
    $nameStr = Remove-NonBmpChars -Text $rawName
    if ([string]::IsNullOrWhiteSpace($nameStr)) { $nameStr = $idStr }

    $resArr = @()
    if ($null -ne $Manifest.resources) {
        $resArr = @($Manifest.resources)
    } else {
        $resArr = @('catalog', 'meta', 'stream')
    }

    # Keep addons providing catalog, meta, stream, or subtitles
    $hasMediaRes = $false
    foreach ($r in $resArr) {
        $rName = ''
        if ($r -is [string]) {
            $rName = $r.ToLower()
        } elseif ($null -ne $r -and $null -ne $r.name) {
            $rName = ([string]$r.name).ToLower()
        }
        if ($rName -eq 'catalog' -or $rName -eq 'meta' -or $rName -eq 'stream' -or $rName -eq 'subtitles') {
            $hasMediaRes = $true
            break
        }
    }
    if (-not $hasMediaRes) {
        return $null
    }

    $typesArr = @()
    if ($null -ne $Manifest.types) {
        $typesArr = @($Manifest.types)
    } else {
        $typesArr = @('movie', 'series')
    }

    $prefixesVal = $null
    if ($null -ne $Manifest.idPrefixes) {
        $prefixesVal = @($Manifest.idPrefixes)
    }

    $catsArr = @()
    $mCatCount = 0
    $sCatCount = 0
    if ($null -ne $Manifest.catalogs) {
        foreach ($c in @($Manifest.catalogs)) {
            if ($null -ne $c -and -not [string]::IsNullOrWhiteSpace($c.type) -and -not [string]::IsNullOrWhiteSpace($c.id)) {
                $cType = ([string]$c.type).ToLower()
                if ($cType -eq 'movie') {
                    if ($mCatCount -ge 6) { continue }
                    $mCatCount++
                } elseif ($cType -eq 'series') {
                    if ($sCatCount -ge 6) { continue }
                    $sCatCount++
                } else {
                    continue
                }
                $rawCName = if (-not [string]::IsNullOrWhiteSpace($c.name)) { [string]$c.name } else { [string]$c.id }
                $cName = Remove-NonBmpChars -Text $rawCName
                if ([string]::IsNullOrWhiteSpace($cName)) { $cName = [string]$c.id }
                $catsArr += @{
                    type = $cType
                    id   = [string]$c.id
                    name = $cName
                }
            }
        }
    }

    return @{
        id         = $idStr
        name       = $nameStr
        url        = $ManifestUrl
        resources  = $resArr
        types      = $typesArr
        idPrefixes = $prefixesVal
        catalogs   = $catsArr
    }
}

function Encode-MqttVarLen {
    param([int]$Length)
    $ms = New-Object System.IO.MemoryStream
    try {
        $x = $Length
        do {
            $d = [byte]($x % 128)
            $x = [int][Math]::Floor($x / 128)
            if ($x -gt 0) { $d = [byte]($d -bor 128) }
            $ms.WriteByte($d)
        } while ($x -gt 0)
        [byte[]]$bytes = $ms.ToArray()
        return ,$bytes
    } finally {
        $ms.Dispose()
    }
}

function Get-MqttStringBytes {
    param([string]$Text)
    [byte[]]$utf8 = [System.Text.Encoding]::UTF8.GetBytes($Text)
    $ms = New-Object System.IO.MemoryStream
    try {
        $ms.WriteByte([byte](($utf8.Length -shr 8) -band 0xFF))
        $ms.WriteByte([byte]($utf8.Length -band 0xFF))
        if ($utf8.Length -gt 0) { $ms.Write($utf8, 0, $utf8.Length) }
        [byte[]]$bytes = $ms.ToArray()
        return ,$bytes
    } finally {
        $ms.Dispose()
    }
}

function New-MqttPacketBytes {
    param(
        [byte]$TypeByte,
        [byte[]]$Body
    )
    [byte[]]$varLen = Encode-MqttVarLen -Length $Body.Length
    $ms = New-Object System.IO.MemoryStream
    try {
        $ms.WriteByte($TypeByte)
        if ($varLen.Length -gt 0) { $ms.Write($varLen, 0, $varLen.Length) }
        if ($Body.Length -gt 0) { $ms.Write($Body, 0, $Body.Length) }
        [byte[]]$bytes = $ms.ToArray()
        return ,$bytes
    } finally {
        $ms.Dispose()
    }
}

function Send-MqttIntegrationPayload {
    param(
        [string]$RoomCode,
        [string]$PayloadJson,
        [string]$SenderId
    )
    $ws = $null
    $cts = $null
    try {
        $ws = New-Object System.Net.WebSockets.ClientWebSocket
        $ws.Options.AddSubProtocol("mqtt")
        $cts = New-Object System.Threading.CancellationTokenSource
        $cts.CancelAfter(15000)

        $uri = New-Object System.Uri("wss://broker.emqx.io:8084/mqtt")
        $null = $ws.ConnectAsync($uri, $cts.Token).GetAwaiter().GetResult()

        # CONNECT (MQTT v3.1.1, clean session, keepalive 60s)
        [byte[]]$connHeader = @(0x00, 0x04, 0x4D, 0x51, 0x54, 0x54, 0x04, 0x02, 0x00, 0x3C)
        [byte[]]$senderBytes = Get-MqttStringBytes -Text $SenderId
        $connMs = New-Object System.IO.MemoryStream
        try {
            $connMs.Write($connHeader, 0, $connHeader.Length)
            $connMs.Write($senderBytes, 0, $senderBytes.Length)
            [byte[]]$connPkt = New-MqttPacketBytes -TypeByte 0x10 -Body $connMs.ToArray()
        } finally {
            $connMs.Dispose()
        }
        $segConn = New-Object 'System.ArraySegment[byte]' -ArgumentList $connPkt, 0, $connPkt.Length
        $null = $ws.SendAsync($segConn, [System.Net.WebSockets.WebSocketMessageType]::Binary, $true, $cts.Token).GetAwaiter().GetResult()

        # Wait for CONNACK (0x20)
        [byte[]]$recvBuf = New-Object byte[] 128
        $segRecv = New-Object 'System.ArraySegment[byte]' -ArgumentList $recvBuf, 0, $recvBuf.Length
        $recvRes = $ws.ReceiveAsync($segRecv, $cts.Token).GetAwaiter().GetResult()
        if ($recvRes.Count -lt 4 -or (($recvBuf[0] -band 0xF0) -ne 0x20) -or $recvBuf[3] -ne 0) {
            throw "Falha no CONNACK do broker MQTT (verifique sua internet)."
        }

        # PUBLISH (QoS 0, retain=false)
        $topic = "rmfplay/sync/$RoomCode"
        [byte[]]$topicBytes = Get-MqttStringBytes -Text $topic
        [byte[]]$jsonBytes = [System.Text.Encoding]::UTF8.GetBytes($PayloadJson)
        $pubMs = New-Object System.IO.MemoryStream
        try {
            $pubMs.Write($topicBytes, 0, $topicBytes.Length)
            $pubMs.Write($jsonBytes, 0, $jsonBytes.Length)
            [byte[]]$pubPkt = New-MqttPacketBytes -TypeByte 0x30 -Body $pubMs.ToArray()
        } finally {
            $pubMs.Dispose()
        }
        $segPub = New-Object 'System.ArraySegment[byte]' -ArgumentList $pubPkt, 0, $pubPkt.Length
        $null = $ws.SendAsync($segPub, [System.Net.WebSockets.WebSocketMessageType]::Binary, $true, $cts.Token).GetAwaiter().GetResult()

        Start-Sleep -Milliseconds 400

        # DISCONNECT
        [byte[]]$discPkt = @(0xE0, 0x00)
        $segDisc = New-Object 'System.ArraySegment[byte]' -ArgumentList $discPkt, 0, $discPkt.Length
        $null = $ws.SendAsync($segDisc, [System.Net.WebSockets.WebSocketMessageType]::Binary, $true, $cts.Token).GetAwaiter().GetResult()

        Start-Sleep -Milliseconds 300
    } finally {
        if ($null -ne $ws) {
            try {
                if ($ws.State -eq [System.Net.WebSockets.WebSocketState]::Open) {
                    $closeCts = New-Object System.Threading.CancellationTokenSource
                    $closeCts.CancelAfter(2000)
                    $null = $ws.CloseAsync([System.Net.WebSockets.WebSocketCloseStatus]::NormalClosure, "done", $closeCts.Token).GetAwaiter().GetResult()
                    $closeCts.Dispose()
                }
            } catch {}
            try { $ws.Dispose() } catch {}
        }
        if ($null -ne $cts) { try { $cts.Dispose() } catch {} }
    }
}

function Pause-IfInteractive {
    if ([Environment]::UserInteractive -and [string]::IsNullOrWhiteSpace($env:CI)) {
        try { $null = Read-Host "Pressione ENTER para fechar" } catch {}
    }
}

function Start-StremioDesktopIfNeeded {
    if (Test-TcpPort -HostIp "127.0.0.1" -Port 11470 -TimeoutMs 800) {
        Write-Host "[OK] Servidor Stremio local ja esta rodando na porta 11470." -ForegroundColor Green
        return $true
    }

    $candidates = @()
    if (-not [string]::IsNullOrWhiteSpace($env:LOCALAPPDATA)) {
        $candidates += (Join-Path $env:LOCALAPPDATA "Programs\LNV\Stremio-4\stremio.exe")
        $candidates += (Join-Path $env:LOCALAPPDATA "Programs\LNV\Stremio-5\stremio.exe")
        $candidates += (Join-Path $env:LOCALAPPDATA "Programs\Stremio\stremio.exe")
    }
    if (-not [string]::IsNullOrWhiteSpace($env:ProgramFiles)) {
        $candidates += (Join-Path $env:ProgramFiles "Stremio\stremio.exe")
    }
    $pf86 = ${env:ProgramFiles(x86)}
    if (-not [string]::IsNullOrWhiteSpace($pf86)) {
        $candidates += (Join-Path $pf86 "Stremio\stremio.exe")
    }

    $exePath = $null
    foreach ($c in $candidates) {
        if (Test-Path $c) { $exePath = $c; break }
    }

    if ($null -eq $exePath) {
        Write-Host "[AVISO] Stremio Desktop nao encontrado automaticamente. Se usar torrents, abra o Stremio manualmente." -ForegroundColor Yellow
        return $false
    }

    Write-Host "Iniciando Stremio Desktop: $exePath ..." -ForegroundColor Cyan
    try {
        Start-Process -FilePath $exePath | Out-Null
    } catch {
        Write-Host "[AVISO] Nao foi possivel iniciar o Stremio automaticamente: $($_.Exception.Message)" -ForegroundColor Yellow
        return $false
    }

    for ($i = 0; $i -lt 12; $i++) {
        Start-Sleep -Seconds 1
        if (Test-TcpPort -HostIp "127.0.0.1" -Port 11470 -TimeoutMs 800) {
            Write-Host "[OK] Servidor Stremio local ativo na porta 11470!" -ForegroundColor Green
            return $true
        }
    }

    Write-Host "[AVISO] Porta 11470 ainda nao respondeu. Voce pode informar ou ajustar a URL abaixo." -ForegroundColor Yellow
    return $false
}

function Invoke-RMFStremioConnect {
    $ErrorActionPreference = 'Stop'
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

    Write-Host ""
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host "  RMF PLAY v3.6.1 - Conectar Stremio / Nuvio na Smart TV    " -ForegroundColor Cyan
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host "Suas credenciais sao usadas APENAS localmente para ler seus" -ForegroundColor Gray
    Write-Host "addons na API oficial do Stremio. Nada e salvo nem enviado." -ForegroundColor Gray
    Write-Host ""

    $zimaServerUrl = "http://192.168.1.19:11470"
    $pcIp = Get-LocalIpForTarget -TargetIp "192.168.1.197" -FallbackIp "192.168.1.203"
    Write-Host "IP local deste PC detectado: $pcIp" -ForegroundColor Gray

    if (Test-TcpPort -HostIp "192.168.1.19" -Port 11470 -TimeoutMs 1000) {
        Write-Host "[OK] Servidor Stremio ZimaOS 24h detectado em $zimaServerUrl!" -ForegroundColor Green
        $defaultServer = $zimaServerUrl
    } else {
        $serverRunning = Start-StremioDesktopIfNeeded
        $defaultServer = if ($serverRunning) { "http://${pcIp}:11470" } else { $zimaServerUrl }
    }

    Write-Host ""
    $promptSrv = "Servidor Stremio Local [ENTER para $defaultServer, ou 'nenhum' para vazio]"
    $srvIn = Read-Host $promptSrv
    if ([string]::IsNullOrWhiteSpace($srvIn)) {
        $stremioServerUrl = $defaultServer
    } elseif ($srvIn.Trim().ToLower() -eq 'nenhum') {
        $stremioServerUrl = ""
    } else {
        $stremioServerUrl = $srvIn.Trim().TrimEnd('/')
    }

    Write-Host ""
    $email = (Read-Host "E-mail da conta Stremio").Trim()
    if ([string]::IsNullOrWhiteSpace($email)) {
        throw "E-mail da conta Stremio nao pode ficar vazio."
    }

    $secPass = Read-Host "Senha da conta Stremio (oculta e nao e salva)" -AsSecureString
    $bstr = [IntPtr]::Zero
    $plainPass = $null
    $authKey = $null
    try {
        $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secPass)
        $plainPass = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
        $loginBody = @{ type = "Auth"; email = $email; password = $plainPass } | ConvertTo-Json -Compress
        Write-Host "Conectando na API oficial do Stremio..." -ForegroundColor Cyan
        $loginResp = Invoke-RestMethod -Uri "https://api.strem.io/api/login" -Method Post -ContentType "text/plain;charset=UTF-8" -Body $loginBody
        if ($null -ne $loginResp -and $null -ne $loginResp.result -and -not [string]::IsNullOrWhiteSpace($loginResp.result.authKey)) {
            $authKey = [string]$loginResp.result.authKey
        } else {
            $errMsg = if ($null -ne $loginResp -and $null -ne $loginResp.error -and $loginResp.error.message) { [string]$loginResp.error.message } else { "Login Stremio recusado." }
            throw $errMsg
        }
    } finally {
        if ($bstr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
        $plainPass = $null
        if ($null -ne $secPass) { $secPass.Dispose() }
    }

    $colBody = @{ type = "AddonCollectionGet"; authKey = $authKey; update = $true } | ConvertTo-Json -Compress
    $colResp = Invoke-RestMethod -Uri "https://api.strem.io/api/addonCollectionGet" -Method Post -ContentType "text/plain;charset=UTF-8" -Body $colBody
    $rawAddons = if ($null -ne $colResp -and $null -ne $colResp.result -and $null -ne $colResp.result.addons) { @($colResp.result.addons) } else { @() }

    $compactAddons = @()
    $seenIds = @{}
    foreach ($entry in $rawAddons) {
        if ($null -eq $entry) { continue }
        $tUrl = Normalize-ManifestUrl -RawUrl ([string]$entry.transportUrl)
        $comp = ConvertTo-CompactAddon -Manifest $entry.manifest -ManifestUrl $tUrl
        if ($null -ne $comp) {
            $key = $comp.id.ToLower()
            if (-not $seenIds.ContainsKey($key)) {
                $seenIds[$key] = $true
                $compactAddons += $comp
            }
        }
    }

    Write-Host ""
    Write-Host "Addons encontrados na sua conta ($($compactAddons.Count)):" -ForegroundColor Green
    foreach ($a in $compactAddons) {
        Write-Host "  - $($a.name) ($($a.id))" -ForegroundColor White
    }

    Write-Host ""
    $extraUrl = (Read-Host "Deseja adicionar algum manifest.json extra (ex: Nuvio Streams)? Cole a URL ou ENTER para pular").Trim()
    if (-not [string]::IsNullOrWhiteSpace($extraUrl)) {
        $normExtra = Normalize-ManifestUrl -RawUrl $extraUrl
        Write-Host "Lendo manifesto extra: $normExtra ..." -ForegroundColor Cyan
        $extraManifest = Invoke-RestMethod -Uri $normExtra -Method Get
        $extraComp = ConvertTo-CompactAddon -Manifest $extraManifest -ManifestUrl $normExtra
        if ($null -ne $extraComp) {
            $eKey = $extraComp.id.ToLower()
            $compactAddons = @($compactAddons | Where-Object { $_.id.ToLower() -ne $eKey })
            $compactAddons += $extraComp
            Write-Host "[OK] Addon extra incluido: $($extraComp.name)" -ForegroundColor Green
        } else {
            Write-Host "[AVISO] Manifesto extra invalido ou ignorado." -ForegroundColor Yellow
        }
    }

    if ($compactAddons.Count -eq 0 -and [string]::IsNullOrWhiteSpace($stremioServerUrl)) {
        throw "Nenhum addon valido e nenhum servidor Stremio para enviar."
    }

    Write-Host ""
    Write-Host "Na TV, abra: Ajustes -> Integracoes -> Gerar Codigo para Receber do PC/Celular" -ForegroundColor Yellow
    $rawCode = Read-Host "Digite o codigo exibido na TV (ex: RMF-K7M4P9)"
    $roomCode = ([string]$rawCode).Trim().ToUpper() -replace '[^A-Z0-9-]', ''
    if ($roomCode.Length -lt 4) {
        throw "Codigo da TV invalido."
    }

    $senderId = "ps_integ_" + [Guid]::NewGuid().ToString("N").Substring(0, 8)
    $payloadObj = @{
        sender           = $senderId
        action           = "sync_integrations"
        addons           = [object[]]@($compactAddons)
        stremioServerUrl = $stremioServerUrl
    }
    $payloadJson = $payloadObj | ConvertTo-Json -Depth 10 -Compress

    Write-Host "Enviando $($compactAddons.Count) addon(s) para a TV (sala $roomCode)..." -ForegroundColor Cyan
    Send-MqttIntegrationPayload -RoomCode $roomCode -PayloadJson $payloadJson -SenderId $senderId

    Write-Host ""
    Write-Host "============================================================" -ForegroundColor Green
    Write-Host "  [SUCESSO] Configuracao enviada para a Smart TV!           " -ForegroundColor Green
    Write-Host "  Addons enviados : $($compactAddons.Count)" -ForegroundColor Green
    if (-not [string]::IsNullOrWhiteSpace($stremioServerUrl)) {
        Write-Host "  Servidor Stremio: $stremioServerUrl" -ForegroundColor Green
    }
    Write-Host "  A TV vai recarregar Filmes e Series automaticamente.      " -ForegroundColor Green
    Write-Host "============================================================" -ForegroundColor Green
    Write-Host ""
}

try {
    Invoke-RMFStremioConnect
    Pause-IfInteractive
} catch {
    Write-Host ""
    Write-Host "[ERRO] $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
    Pause-IfInteractive
    exit 1
}
