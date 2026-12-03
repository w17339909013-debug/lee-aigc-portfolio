[CmdletBinding()]
param(
  [string]$ProjectName = $(if ($env:CF_PAGES_PROJECT) { $env:CF_PAGES_PROJECT } else { "lee-aigc-portfolio" }),
  [string]$Branch = "main",
  [string]$SiteUrl,
  [string]$WranglerVersion = "3.90.0",
  [string]$NpmRegistry = "https://registry.npmmirror.com",
  [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
$outputDir = Join-Path $root "dist"
if (-not $SiteUrl) {
  $SiteUrl = "https://$ProjectName.pages.dev"
}

Push-Location $root
try {
  if (-not $SkipBuild) {
    & node "scripts/build-cloudflare-pages.mjs" "--site-url=$SiteUrl"
    if ($LASTEXITCODE -ne 0) { throw "Static build failed." }
  }
  if (-not (Test-Path -LiteralPath (Join-Path $outputDir "index.html"))) {
    throw "Build output is missing index.html: $outputDir"
  }

  $wranglerCommand = $null
  if (Get-Command wrangler -ErrorAction SilentlyContinue) {
    $wranglerCommand = @("wrangler")
  } elseif (Get-Command pnpm -ErrorAction SilentlyContinue) {
    $wranglerCommand = @("pnpm", "--config.registry=$NpmRegistry", "dlx", "wrangler@$WranglerVersion")
  } else {
    throw "Wrangler is not installed. Install it with: pnpm add -g wrangler"
  }

  function Invoke-Wrangler {
    param([string[]]$Arguments)
    $executable = $wranglerCommand[0]
    $prefix = @($wranglerCommand | Select-Object -Skip 1)
    & $executable @prefix @Arguments
    if ($LASTEXITCODE -ne 0) {
      throw "Wrangler command failed: $($Arguments -join ' ')"
    }
  }

  function Invoke-WranglerCapture {
    param([string[]]$Arguments)
    $executable = $wranglerCommand[0]
    $prefix = @($wranglerCommand | Select-Object -Skip 1)
    $lines = & $executable @prefix @Arguments 2>&1
    return [pscustomobject]@{
      ExitCode = $LASTEXITCODE
      Output = ($lines -join "`n")
    }
  }

  $authConfigPath = Join-Path $env:APPDATA "xdg.config\.wrangler\config\default.toml"
  if (-not $env:CLOUDFLARE_API_TOKEN -and -not (Test-Path -LiteralPath $authConfigPath)) {
    Write-Host "Cloudflare login required. A browser window may open."
    Invoke-Wrangler @("login")
  }

  $createResult = Invoke-WranglerCapture @("pages", "project", "create", $ProjectName, "--production-branch", $Branch)
  if (
    $createResult.ExitCode -ne 0 -and
    $createResult.Output -notmatch "already exists|already been taken"
  ) {
    throw "Unable to create Cloudflare Pages project: $($createResult.Output)"
  }

  $deployResult = Invoke-WranglerCapture @("pages", "deploy", $outputDir, "--project-name", $ProjectName, "--branch", $Branch, "--commit-dirty=true")
  Write-Host $deployResult.Output
  if ($deployResult.ExitCode -ne 0) { throw "Cloudflare Pages deployment failed." }
  $deployText = $deployResult.Output
  $urlMatch = [regex]::Match($deployText, "https://[a-z0-9-]+\.pages\.dev[^\s]*", "IgnoreCase")
  $deploymentUrl = if ($urlMatch.Success) { $urlMatch.Value.TrimEnd(".") } else { "" }
  $publicUrl = if ($Branch -eq "main") { "$SiteUrl/" } elseif ($deploymentUrl) { $deploymentUrl } else { "$SiteUrl/" }
  if (-not $publicUrl.EndsWith("/")) { $publicUrl += "/" }
  Write-Output "PRODUCTION_URL=$SiteUrl/"
  if ($deploymentUrl) { Write-Output "DEPLOYMENT_URL=$deploymentUrl" }
  Write-Output "PUBLIC_URL=$publicUrl"
}
finally {
  Pop-Location
}
