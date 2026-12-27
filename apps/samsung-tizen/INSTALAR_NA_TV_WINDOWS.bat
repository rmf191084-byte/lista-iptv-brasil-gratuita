@echo off
title RMF PLAY - Instalador Samsung Smart TV
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "if (Test-Path '%~dp0instalar_tv.ps1') { & '%~dp0instalar_tv.ps1' } else { irm 'https://raw.githubusercontent.com/rmf191084-byte/lista-iptv-brasil-gratuita/main/apps/samsung-tizen/instalar_tv.ps1' | iex }"
if errorlevel 1 pause
