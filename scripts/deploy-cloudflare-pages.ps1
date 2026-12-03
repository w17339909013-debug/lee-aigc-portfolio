[CmdletBinding()]
param(
  [string]$ProjectName = $(if ($env:CF_PAGES_PROJECT) { $env:CF_PAGES_PROJECT } else { "lee-aigc-portfolio" }),
  [string]$Branch = "main",
  [string]$SiteUrl,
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
    $wranglerCommand = @("pnpm", "dlx", "wrangler@latest", "--")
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

  if (-not $env:CLOUDFLARE_API_TOKEN) {
    $whoami = Invoke-WranglerCapture @("whoami")
    if ($whoami.ExitCode -ne 0) {
      Write-Host "Cloudflare login required. A browser window may open."
      Invoke-Wrangler @("login")
    }
  }

  $projectResult = Invoke-WranglerCapture @("pages", "project", "list")
  if ($projectResult.ExitCode -ne 0) {
    throw "Unable to list Cloudflare Pages projects: $($projectResult.Output)"
  }
  if ($projectResult.Output -notmatch [regex]::Escape($ProjectName)) {
    Write-Host "Creating Cloudflare Pages project: $ProjectName"
    Invoke-Wrangler @("pages", "project", "create", $ProjectName, "--production-branch", $Branch)
  }

  $deployResult = Invoke-WranglerCapture @("pages", "deploy", $outputDir, "--project-name", $ProjectName, "--branch", $Branch, "--commit-dirty=true")
  Write-Host $deployResult.Output
  if ($deployResult.ExitCode -ne 0) { throw "Cloudflare Pages deployment failed." }
  $deployText = $deployResult.Output
  $urlMatch = [regex]::Match($deployText, "https://[a-z0-9-]+\.pages\.dev[^\s]*", "IgnoreCase")
  $publicUrl = if ($urlMatch.Success) { $urlMatch.Value.TrimEnd(".") } else { "$SiteUrl/" }
  if (-not $publicUrl.EndsWith("/")) { $publicUrl += "/" }
  Write-Output "PUBLIC_URL=$publicUrl"
}
finally {
  Pop-Location
}
