$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$Backend = Join-Path $Root "backend"
$Frontend = Join-Path $Root "frontend"
$Venv = Join-Path $Backend ".venv"
$Python = $null

function Fail([string]$Message) {
  Write-Host ""
  Write-Host "ERREUR : $Message" -ForegroundColor Red
  Read-Host "Appuie sur Entrée pour fermer"
  exit 1
}
function Test-Port([string]$HostName, [int]$Port) {
  $client = [System.Net.Sockets.TcpClient]::new()
  try {
    $result = $client.BeginConnect($HostName, $Port, $null, $null)
    $ok = $result.AsyncWaitHandle.WaitOne(1200)
    if (-not $ok) { return $false }
    $client.EndConnect($result)
    return $true
  } catch { return $false } finally { $client.Dispose() }
}

Write-Host ""
Write-Host "========================================" -ForegroundColor DarkGray
Write-Host "       YUREI - TEST LOCAL" -ForegroundColor White
Write-Host "========================================" -ForegroundColor DarkGray

if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Fail "Node.js est introuvable. Installe la version LTS depuis https://nodejs.org puis relance." }
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) { Fail "npm est introuvable. Réinstalle Node.js LTS." }
if (Get-Command py -ErrorAction SilentlyContinue) {
  & py -3 --version *> $null
  if ($LASTEXITCODE -eq 0) { $Python = "py"; $PyArgs = @("-3") }
}
if (-not $Python -and (Get-Command python -ErrorAction SilentlyContinue)) {
  & python --version *> $null
  if ($LASTEXITCODE -eq 0) { $Python = "python"; $PyArgs = @() }
}
if (-not $Python) { Fail "Python 3 est introuvable. Installe Python 3.11+ depuis https://www.python.org/downloads/." }

Write-Host "[1/7] Vérification de l'environnement..." -ForegroundColor Cyan
if (-not (Test-Path $Venv)) {
  Write-Host "Création de l'environnement Python..."
  & $Python @PyArgs -m venv $Venv
  if ($LASTEXITCODE -ne 0) { Fail "Impossible de créer l'environnement Python." }
}
$VenvPython = Join-Path $Venv "Scripts\python.exe"
Write-Host "[2/7] Installation / vérification des dépendances Python..." -ForegroundColor Cyan
& $VenvPython -m pip install --upgrade pip
if ($LASTEXITCODE -ne 0) { Fail "Mise à jour de pip impossible." }
& $VenvPython -m pip install -r (Join-Path $Backend "requirements.txt")
if ($LASTEXITCODE -ne 0) { Fail "Installation des dépendances Python impossible." }

Write-Host "[3/7] Préparation de la configuration locale..." -ForegroundColor Cyan
$EnvFile = Join-Path $Backend ".env"
if (-not (Test-Path $EnvFile)) {
  $Example = Join-Path $Backend ".env.example"
  if (-not (Test-Path $Example)) { Fail "backend/.env.example est introuvable." }
  Copy-Item $Example $EnvFile
  $Secret = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
  $Text = Get-Content $EnvFile -Raw
  $Text = $Text.Replace("replace-with-a-random-secret-of-at-least-32-bytes", $Secret)
  Set-Content -Path $EnvFile -Value $Text -Encoding UTF8
  Write-Host "backend/.env créé avec un JWT_SECRET aléatoire."
} else {
  Write-Host "backend/.env déjà présent : aucune valeur personnelle ne sera écrasée."
}

Write-Host "[4/7] Vérification du code Python..." -ForegroundColor Cyan
Push-Location $Backend
& $VenvPython -m compileall -q server.py ai3d.py seed_data.py
$CompileExit = $LASTEXITCODE
Pop-Location
if ($CompileExit -ne 0) { Fail "Une erreur de syntaxe Python a été détectée." }

# Les tests d'intégration utilisent MongoDB et l'API sur le port 8001.
# Démarrer MongoDB avant l'API et avant pytest.
Write-Host "[5/8] Démarrage de MongoDB pour les tests..." -ForegroundColor Cyan
if (-not (Test-Port "127.0.0.1" 27017)) {
  if (Get-Command docker -ErrorAction SilentlyContinue) {
    & docker start yurei-mongo *> $null
    if ($LASTEXITCODE -ne 0) {
      & docker run -d --name yurei-mongo -p 27017:27017 mongo:7
      if ($LASTEXITCODE -ne 0) { Fail "MongoDB absent. Lance MongoDB localement ou installe Docker Desktop." }
    }
    for ($i=0; $i -lt 30 -and -not (Test-Port "127.0.0.1" 27017); $i++) { Start-Sleep -Seconds 2 }
  }
}
if (-not (Test-Port "127.0.0.1" 27017)) {
  Fail "MongoDB ne répond pas sur 127.0.0.1:27017. Installe/démarre MongoDB ou Docker Desktop, puis relance ce fichier."
}

$TestFiles = Get-ChildItem -Path $Backend -Recurse -File -Include "test_*.py","*_test.py" | Where-Object { $_.FullName -notmatch "\\.venv\\" }
if ($TestFiles.Count -gt 0) {
  Write-Host "Démarrage temporaire de l'API de test sur http://127.0.0.1:8001..." -ForegroundColor Cyan
  if (-not (Test-Port "127.0.0.1" 8001)) {
    $TestBackendCommand = "Set-Location '$Backend'; & '$VenvPython' -m uvicorn server:app --host 127.0.0.1 --port 8001"
    Start-Process powershell.exe -ArgumentList @("-NoExit","-ExecutionPolicy","Bypass","-Command",$TestBackendCommand)
    $ApiReady = $false
    for ($i=0; $i -lt 30; $i++) {
      Start-Sleep -Seconds 2
      try {
        $null = Invoke-WebRequest -Uri "http://127.0.0.1:8001/api/docs" -TimeoutSec 2 -UseBasicParsing
        $ApiReady = $true
        break
      } catch {}
    }
    if (-not $ApiReady) { Fail "L'API de test ne démarre pas sur le port 8001. Consulte la fenêtre backend ouverte." }
  } else {
    Write-Host "Un service répond déjà sur le port 8001 : il sera utilisé par les tests." -ForegroundColor Yellow
  }
  Write-Host "[6/8] Exécution des tests backend..." -ForegroundColor Cyan
  Push-Location $Backend
  & $VenvPython -m pytest -q
  $PytestExit = $LASTEXITCODE
  Pop-Location
  if ($PytestExit -ne 0) { Fail "Les tests backend ont échoué." }
} else {
  Write-Host "[5/7] Aucun fichier de test backend trouvé : vérification syntaxique effectuée, tests unitaires ignorés." -ForegroundColor Yellow
}

Write-Host "[7/8] Installation des dépendances frontend et compilation..." -ForegroundColor Cyan
Push-Location $Frontend
if (-not (Test-Path (Join-Path $Frontend "node_modules"))) {
  & npm install
  if ($LASTEXITCODE -ne 0) { Pop-Location; Fail "Installation des dépendances frontend impossible." }
}
& npm run build
$BuildExit = $LASTEXITCODE
Pop-Location
if ($BuildExit -ne 0) { Fail "Le build frontend a échoué. Consulte le message d'erreur ci-dessus." }

Write-Host "[8/8] Démarrage du site..." -ForegroundColor Cyan
if ((Test-Port "127.0.0.1" 8000) -or (Test-Port "127.0.0.1" 3000)) {
  Write-Host "Attention : le port 8000 ou 3000 est déjà utilisé. Ferme l'ancien serveur YUREI avant de relancer." -ForegroundColor Yellow
}
$BackendCommand = "Set-Location '$Backend'; & '$VenvPython' -m uvicorn server:app --reload --host 127.0.0.1 --port 8000"
Start-Process powershell.exe -ArgumentList @("-NoExit","-ExecutionPolicy","Bypass","-Command",$BackendCommand)
$FrontendCommand = 'Set-Location "' + $Frontend + '"; $env:REACT_APP_BACKEND_URL="http://127.0.0.1:8000"; $env:BROWSER="none"; npm start'
Start-Process powershell.exe -ArgumentList @("-NoExit","-ExecutionPolicy","Bypass","-Command",$FrontendCommand)

Write-Host ""
Write-Host "Tests de compilation terminés. Les serveurs démarrent dans deux fenêtres." -ForegroundColor Green
Write-Host "Site :    http://localhost:3000"
Write-Host "API docs: http://127.0.0.1:8000/api/docs"
Write-Host ""
Write-Host "Stripe reste en mode test / inactif tant que tu ne renseignes pas de vraies clés de test dans backend/.env."
Start-Sleep -Seconds 5
Start-Process "http://localhost:3000"
Read-Host "Appuie sur Entrée pour fermer ce lanceur (les deux serveurs resteront ouverts)"
