# Installs Wikeep on Windows, or updates it. Needs neither Node.js nor Python:
#   irm https://raw.githubusercontent.com/uniqueopensource/wikeep/main/install.ps1 | iex
# It uses uv (https://docs.astral.sh/uv/), and gets uv first if it is missing.
& {
  $ErrorActionPreference = 'Stop'
  $bin = Join-Path $HOME '.local\bin'

  function Find-Uv {
    $found = Get-Command uv -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($found) { return $found.Source }
    $own = Join-Path $bin 'uv.exe'
    if (Test-Path $own) { return $own }
  }

  $uv = Find-Uv
  if (-not $uv) {
    Write-Host 'Getting uv...'
    # Its own process, because uv's installer refuses to run under the default execution policy.
    powershell -NoProfile -ExecutionPolicy Bypass -Command 'irm https://astral.sh/uv/install.ps1 | iex'
    $uv = Find-Uv
    if (-not $uv) { throw 'uv could not be installed. See https://docs.astral.sh/uv/ for other ways.' }
  }

  Write-Host 'Installing Wikeep...'
  # uv reports progress on the error stream, which must not count as a failure.
  $ErrorActionPreference = 'Continue'
  & $uv tool install --upgrade wikeep
  if ($LASTEXITCODE -ne 0) { throw 'Wikeep could not be installed.' }
  $tools = (& $uv tool dir --bin | Out-String).Trim()
  & $uv tool update-shell
  if (($env:Path -split ';') -notcontains $tools) { $env:Path = "$tools;$env:Path" }

  Write-Host ''
  Write-Host 'Wikeep is installed. Start it with: wikeep'
  Write-Host 'If that is not found, open a new terminal window first.'
}
