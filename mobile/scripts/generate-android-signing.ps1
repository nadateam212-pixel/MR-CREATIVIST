$ErrorActionPreference = "Stop"

$mobileRoot = Split-Path -Parent $PSScriptRoot
$workspaceRoot = Split-Path -Parent $mobileRoot
$signingDir = Join-Path $workspaceRoot "output\android-signing"
$keystorePath = Join-Path $signingDir "mr-creativist-upload-key.jks"
$propertiesPath = Join-Path $signingDir "android-signing.properties"
$keytool = Join-Path $env:JAVA_HOME "bin\keytool.exe"

if (-not (Test-Path -LiteralPath $keytool)) {
  throw "keytool was not found. Set JAVA_HOME to the Android Studio JBR before running this script."
}

New-Item -ItemType Directory -Path $signingDir -Force | Out-Null

if ((Test-Path -LiteralPath $keystorePath) -and (Test-Path -LiteralPath $propertiesPath)) {
  Write-Output "Existing Android upload key retained."
  exit 0
}

$secret = ([guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N"))
$alias = "mr-creativist-upload"

& $keytool -genkeypair -v -storetype PKCS12 -keystore $keystorePath -storepass $secret -keypass $secret -alias $alias -keyalg RSA -keysize 4096 -validity 10000 -dname "CN=MR Creativist, OU=Mobile, O=MR Creativist, L=Kigali, ST=Kigali, C=RW"
if ($LASTEXITCODE -ne 0) { throw "Android upload key generation failed." }

@(
  "storePassword=$secret"
  "keyPassword=$secret"
  "keyAlias=$alias"
) | Set-Content -LiteralPath $propertiesPath -Encoding utf8

Write-Output "Android upload key and private credentials were created in output\android-signing."
