# Loads KEY=VALUE pairs from the project root .env into the current PowerShell
# session's environment. Run this BEFORE launching Claude Code (CLI) or before
# opening VS Code from this same terminal — Claude Code's .mcp.json only expands
# ${VAR} from variables already present in its own process environment; the .env
# file does nothing by itself unless something loads it first.

$envFile = Join-Path $PSScriptRoot "..\.env"

if (-not (Test-Path $envFile)) {
    Write-Warning ".env not found at $envFile — copy .env.example to .env first."
    return
}

Get-Content $envFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -eq "" -or $line.StartsWith("#")) { return }
    $name, $value = $line -split "=", 2
    Set-Item -Path "Env:$($name.Trim())" -Value $value.Trim()
}

Write-Host "Loaded environment variables from .env"
