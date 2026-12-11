<#
.SYNOPSIS
  BOSS4LIFE MARKETING APP / HEYDERN V2 - Demarrage & verification des services locaux Windows
  Lance et verifie Ollama (127.0.0.1:11434), ComfyUI (127.0.0.1:8188), dossiers locaux, .env,
  backend Express/Vite (port 3000) et protection SSRF en une seule commande.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\start_local_services.ps1
#>

[CmdletBinding()]
param(
  [switch]$SkipBackendStart
)

$ErrorActionPreference = 'Continue'
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ProjectRoot

Write-Host "=================================================================" -ForegroundColor Magenta
Write-Host " BOSS4LIFE / HEYDERN V2 - DEMARRAGE & CONTROLE SERVICES LOCAUX" -ForegroundColor Cyan
Write-Host "=================================================================" -ForegroundColor Magenta

# ------------------------------------------------------------------
# 1. VERIFICATION DES DOSSIERS LOCAUX (video-ai-repos + SKILLS/SKILLLS)
# ------------------------------------------------------------------
$ReposDir = "E:\MARKETING-MASTER\modules\video-ai-repos"
if (-not (Test-Path -LiteralPath $ReposDir)) {
  Write-Host "[INFO] Dossier absent : $ReposDir" -ForegroundColor Yellow
  if (Test-Path -LiteralPath "E:\") {
    New-Item -ItemType Directory -Path $ReposDir -Force | Out-Null
    Write-Host "[OK]   Dossier cree : $ReposDir" -ForegroundColor Green
  } else {
    Write-Host "[WARN] Lecteur E:\ non detecte sur cette machine." -ForegroundColor Yellow
  }
} else {
  $repoCount = (Get-ChildItem -LiteralPath $ReposDir -Directory -ErrorAction SilentlyContinue).Count
  Write-Host "[OK]   Dossier repos detecte : $ReposDir ($repoCount sous-dossier(s))" -ForegroundColor Green
}

# Recherche tolerante SKILLS / SKILLLS sans erreur de casse
$SkillsCandidates = @(
  "$env:USERPROFILE\Desktop\REELS FACTORY\SKILLS",
  "$env:USERPROFILE\Desktop\REELS FACTORY\SKILLLS",
  "C:\Users\jjqlql\Desktop\REELS FACTORY\SKILLS",
  "C:\Users\jjqlql\Desktop\REELS FACTORY\SKILLLS",
  "E:\MARKETING-MASTER\REELS FACTORY\SKILLS",
  "E:\MARKETING-MASTER\REELS FACTORY\SKILLLS",
  "E:\MARKETING-MASTER\modules\skills",
  (Join-Path $ProjectRoot "modules\skills-registry")
)

$ResolvedSkillsDir = $null
foreach ($cand in $SkillsCandidates) {
  if (Test-Path -LiteralPath $cand -PathType Container) {
    $ResolvedSkillsDir = $cand
    break
  }
}

if ($ResolvedSkillsDir) {
  Write-Host "[OK]   Dossier Skills detecte : $ResolvedSkillsDir" -ForegroundColor Green
} else {
  Write-Host "[WARN] Aucun dossier REELS FACTORY\SKILLS ou SKILLLS detecte (utilisation du registre interne)." -ForegroundColor Yellow
}

# ------------------------------------------------------------------
# 2. CONTROLE SECURITE DU FICHIER .env (AUCUN SECRET AFFICHE)
# ------------------------------------------------------------------
$EnvFile = Join-Path $ProjectRoot ".env"
$EnvExample = Join-Path $ProjectRoot ".env.example"

if (-not (Test-Path -LiteralPath $EnvFile) -and (Test-Path -LiteralPath $EnvExample)) {
  Copy-Item -LiteralPath $EnvExample -Destination $EnvFile
  Write-Host "[INFO] Fichier .env initialise depuis .env.example (renseignez vos cles API serveur)." -ForegroundColor Yellow
}

if (Test-Path -LiteralPath $EnvFile) {
  $envLines = Get-Content -LiteralPath $EnvFile -ErrorAction SilentlyContinue
  $requiredKeys = @(
    "GEMINI_API_KEY",
    "PEXELS_API_KEY",
    "ELEVENLABS_API_KEY",
    "COMFYUI_URL",
    "OLLAMA_BASE_URL",
    "VIDEO_AI_REPOS_DIR",
    "REELS_FACTORY_SKILLS_DIR"
  )
  Write-Host "`n--- Audit structure .env (valeurs masquees) ---" -ForegroundColor Cyan
  foreach ($k in $requiredKeys) {
    $match = $envLines | Where-Object { $_ -match "^\s*$k=" } | Select-Object -First 1
    if ($match) {
      $val = ($match -split "=", 2)[1].Trim()
      $state = if ($val.Length -gt 0) { "CONFIGURE" } else { "VIDE (optionnel/fallback)" }
      Write-Host ("  {0,-28} : {1}" -f $k, $state)
    } else {
      Write-Host ("  {0,-28} : MANQUANT" -f $k) -ForegroundColor Yellow
    }
  }
}

# ------------------------------------------------------------------
# 3. DEMARRAGE & CONTROLE OLLAMA (http://127.0.0.1:11434)
# ------------------------------------------------------------------
function Test-Http200 {
  param([string]$Url, [int]$TimeoutSec = 3)
  try {
    $resp = Invoke-WebRequest -Uri $Url -Method Get -TimeoutSec $TimeoutSec -UseBasicParsing -ErrorAction Stop
    return ($resp.StatusCode -eq 200)
  } catch {
    return $false
  }
}

Write-Host "`n--- Verification Ollama (http://127.0.0.1:11434) ---" -ForegroundColor Cyan
$OllamaUrl = "http://127.0.0.1:11434/api/tags"
$OllamaOk = Test-Http200 -Url $OllamaUrl

if (-not $OllamaOk) {
  $ollamaCmd = Get-Command "ollama" -ErrorAction SilentlyContinue
  if ($ollamaCmd) {
    Write-Host "[INFO] Demarrage d'Ollama en arriere-plan (ollama serve)..." -ForegroundColor Yellow
    Start-Process -FilePath $ollamaCmd.Source -ArgumentList "serve" -WindowStyle Hidden
    for ($i = 0; $i -lt 15; $i++) {
      Start-Sleep -Seconds 1
      if (Test-Http200 -Url $OllamaUrl) {
        $OllamaOk = $true
        break
      }
    }
  } else {
    Write-Host "[WARN] Commande 'ollama' introuvable dans le PATH Windows." -ForegroundColor Yellow
  }
}

if ($OllamaOk) {
  Write-Host "[OK]   Ollama ACTIF sur http://127.0.0.1:11434 (HTTP 200)" -ForegroundColor Green
} else {
  Write-Host "[WARN] Ollama hors ligne (mode Fallback Multi-LLM actif)." -ForegroundColor Yellow
}

# ------------------------------------------------------------------
# 4. DEMARRAGE & CONTROLE COMFYUI (http://127.0.0.1:8188)
# ------------------------------------------------------------------
Write-Host "`n--- Verification ComfyUI (http://127.0.0.1:8188) ---" -ForegroundColor Cyan
$ComfyUrl = "http://127.0.0.1:8188/system_stats"
$ComfyOk = Test-Http200 -Url $ComfyUrl

if (-not $ComfyOk) {
  $ComfyCandidates = @(
    "E:\MARKETING-MASTER\modules\video-ai-repos\ComfyUI",
    "E:\MARKETING-MASTER\modules\video-ai-repos\ComfyUI_windows_portable\ComfyUI",
    "E:\ComfyUI",
    "E:\ComfyUI_windows_portable\ComfyUI",
    "C:\ComfyUI",
    "$env:USERPROFILE\ComfyUI"
  )

  $ComfyDir = $null
  foreach ($dir in $ComfyCandidates) {
    if (Test-Path -LiteralPath (Join-Path $dir "main.py")) {
      $ComfyDir = $dir
      break
    }
  }

  if ($ComfyDir) {
    # Recherche python embarque ou venv ou python global
    $PythonCandidates = @(
      (Join-Path (Split-Path $ComfyDir -Parent) "python_embeded\python.exe"),
      (Join-Path $ComfyDir "venv\Scripts\python.exe"),
      (Join-Path $ComfyDir ".venv\Scripts\python.exe")
    )
    $PythonExe = $null
    foreach ($py in $PythonCandidates) {
      if (Test-Path -LiteralPath $py) { $PythonExe = $py; break }
    }
    if (-not $PythonExe) {
      $pyCmd = Get-Command "python" -ErrorAction SilentlyContinue
      if ($pyCmd) { $PythonExe = $pyCmd.Source }
    }

    if ($PythonExe) {
      Write-Host "[INFO] Lancement de ComfyUI depuis $ComfyDir sur 127.0.0.1:8188..." -ForegroundColor Yellow
      Start-Process -FilePath $PythonExe `
        -ArgumentList "`"$(Join-Path $ComfyDir 'main.py')`" --listen 127.0.0.1 --port 8188" `
        -WorkingDirectory $ComfyDir `
        -WindowStyle Minimized
      for ($i = 0; $i -lt 30; $i++) {
        Start-Sleep -Seconds 2
        if (Test-Http200 -Url $ComfyUrl) {
          $ComfyOk = $true
          break
        }
      }
    } else {
      Write-Host "[WARN] Python introuvable pour demarrer ComfyUI dans $ComfyDir." -ForegroundColor Yellow
    }
  } else {
    Write-Host "[WARN] Installation ComfyUI non trouvee automatiquement (clonez ComfyUI dans $ReposDir\ComfyUI)." -ForegroundColor Yellow
  }
}

if ($ComfyOk) {
  Write-Host "[OK]   ComfyUI ACTIF sur http://127.0.0.1:8188/system_stats (HTTP 200)" -ForegroundColor Green
} else {
  Write-Host "[WARN] ComfyUI hors ligne (bascule auto vers Pexels + FFmpeg active)." -ForegroundColor Yellow
}

# ------------------------------------------------------------------
# 5. BACKEND APP (PORT 3000) + VALIDATION SANTE & SSRF
# ------------------------------------------------------------------
$BackendUrl = "http://127.0.0.1:3000/api/command-bar/registry"
$BackendOk = Test-Http200 -Url $BackendUrl

if (-not $BackendOk -and -not $SkipBackendStart) {
  Write-Host "`n[INFO] Demarrage du backend HEYDERN V2 (npm run dev) sur http://127.0.0.1:3000..." -ForegroundColor Yellow
  Start-Process -FilePath "cmd.exe" -ArgumentList "/c npm run dev" -WorkingDirectory $ProjectRoot -WindowStyle Normal
  for ($i = 0; $i -lt 25; $i++) {
    Start-Sleep -Seconds 1
    if (Test-Http200 -Url $BackendUrl) {
      $BackendOk = $true
      break
    }
  }
}

Write-Host "`n=================================================================" -ForegroundColor Magenta
Write-Host " TABLEAU RECAPITULATIF FINAL" -ForegroundColor Cyan
Write-Host "=================================================================" -ForegroundColor Magenta
Write-Host (" Ollama (127.0.0.1:11434)  : {0}" -f ($(if ($OllamaOk) { "CONNECTE (HTTP 200)" } else { "FALLBACK" })))
Write-Host (" ComfyUI (127.0.0.1:8188)  : {0}" -f ($(if ($ComfyOk) { "CONNECTE (HTTP 200)" } else { "FALLBACK" })))
Write-Host (" Dossier repos local       : {0}" -f ($(if (Test-Path -LiteralPath $ReposDir) { "DETECTE ($ReposDir)" } else { "ABSENT" })))
Write-Host (" Dossier skills local      : {0}" -f ($(if ($ResolvedSkillsDir) { "DETECTE ($ResolvedSkillsDir)" } else { "REGISTRE INTERNE" })))
Write-Host (" Backend (127.0.0.1:3000)  : {0}" -f ($(if ($BackendOk) { "CONNECTE (HTTP 200)" } else { "NON DEMARRE" })))

if ($BackendOk) {
  try {
    $reg = Invoke-RestMethod -Uri $BackendUrl -Method Get -TimeoutSec 5
    Write-Host (" Registre charge           : {0} Agents | {1} Modeles | {2} Skills" -f $reg.counts.agentsTotal, $reg.counts.modelsTotal, $reg.counts.skillsTotal) -ForegroundColor Green
  } catch {
    Write-Host " Registre charge           : Erreur lecture JSON" -ForegroundColor Yellow
  }

  # Verification SSRF (169.254.169.254 doit retourner 400)
  try {
    Invoke-WebRequest -Uri "http://127.0.0.1:3000/api/integrations/total-ping" `
      -Method Post `
      -ContentType "application/json" `
      -Body '{"targetUrl":"http://169.254.169.254/latest/meta-data/"}' `
      -UseBasicParsing -ErrorAction Stop | Out-Null
    Write-Host " Securite SSRF (169.254)   : ALERTE (non bloque)" -ForegroundColor Red
  } catch {
    $code = $_.Exception.Response.StatusCode.value__
    Write-Host (" Securite SSRF (169.254)   : BLOQUE (HTTP {0})" -f $code) -ForegroundColor Green
  }
}
Write-Host "=================================================================" -ForegroundColor Magenta
