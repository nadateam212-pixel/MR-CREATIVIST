$ErrorActionPreference = "Stop"
$PSNativeCommandUseErrorActionPreference = $false

$mobileRoot = Split-Path -Parent $PSScriptRoot
$androidRoot = Join-Path $mobileRoot "android"
$workspaceRoot = Split-Path -Parent $mobileRoot
$downloadDir = Join-Path $workspaceRoot "output\gradle-downloads"
$logPath = Join-Path $workspaceRoot "output\android-release-build.log"
$gradleCache = Join-Path $env:USERPROFILE ".gradle\caches\modules-2\files-2.1"

New-Item -ItemType Directory -Path $downloadDir -Force | Out-Null

for ($attempt = 1; $attempt -le 40; $attempt++) {
  Write-Output "Android release build attempt $attempt..."
  Push-Location $androidRoot
  try {
    $ErrorActionPreference = "Continue"
    $buildOutput = & ".\gradlew.bat" "app:bundleRelease" "--max-workers=1" "--no-parallel" 2>&1
    $exitCode = $LASTEXITCODE
  } finally {
    $ErrorActionPreference = "Stop"
    Pop-Location
  }

  $buildOutput | Set-Content -LiteralPath $logPath -Encoding utf8
  if ($exitCode -eq 0) {
    $buildOutput | Select-Object -Last 25
    Write-Output "Signed Android bundle built successfully."
    exit 0
  }

  $text = $buildOutput -join "`n"
  $matches = [regex]::Matches($text, "(https://(?:repo\.maven\.apache\.org/maven2|dl\.google\.com/dl/android/maven2)/)([^'\s]+)")
  $artifactUrls = @($matches | ForEach-Object {
    [pscustomobject]@{
      Base = $_.Groups[1].Value
      Relative = $_.Groups[2].Value.TrimEnd(".", ";")
    }
  } | Sort-Object Relative -Unique)

  if (-not $artifactUrls.Count) {
    $buildOutput | Select-Object -Last 80
    throw "Android build failed for a non-download reason. See output\android-release-build.log."
  }

  foreach ($artifactUrl in $artifactUrls) {
    $relative = $artifactUrl.Relative
    $parts = $relative.Split("/")
    if ($parts.Count -lt 4) { continue }
    $fileName = $parts[-1]
    $version = $parts[-2]
    $module = $parts[-3]
    $group = ($parts[0..($parts.Count - 4)] -join ".")
    $downloadPath = Join-Path $downloadDir $fileName
    $sourceUrl = if ($artifactUrl.Base -like "*repo.maven.apache.org*") {
      "https://repo1.maven.org/maven2/$relative"
    } else {
      "$($artifactUrl.Base)$relative"
    }

    Write-Output "Recovering Maven artifact $group`:$module`:$version..."
    & curl.exe -L --fail --retry 20 --retry-all-errors --retry-delay 1 -C - --output $downloadPath $sourceUrl
    if ($LASTEXITCODE -ne 0) { throw "Could not download $sourceUrl" }

    $sha1 = (Get-FileHash -LiteralPath $downloadPath -Algorithm SHA1).Hash.ToLowerInvariant()
    $cacheDir = Join-Path (Join-Path (Join-Path (Join-Path $gradleCache $group) $module) $version) $sha1
    New-Item -ItemType Directory -Path $cacheDir -Force | Out-Null
    Copy-Item -LiteralPath $downloadPath -Destination (Join-Path $cacheDir $fileName) -Force
  }
}

throw "Android release build did not complete after recovering Maven downloads."
