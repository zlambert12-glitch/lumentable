# Installs Claude Code or Codex with its maker's own Windows installer, then opens that program's sign-in.
# Started by the Install button of the Studio's setup, in a window the owner can see and close.
param([ValidateSet('claude','codex')][string]$App)
$name = @{ claude = 'Claude Code'; codex = 'Codex' }[$App]
$from = @{ claude = 'https://claude.ai/install.ps1'; codex = 'https://chatgpt.com/codex/install.ps1' }[$App]
$Host.UI.RawUI.WindowTitle = "Install $name"
Write-Host "Installing $name from $from"
Write-Host "This can take a minute or two."
Write-Host ""
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "irm $from | iex"
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'User') + ';' + (Join-Path $HOME '.local\bin') + ';' + $env:Path
Write-Host ""
if (-not (Get-Command $App -ErrorAction SilentlyContinue)) {
  Write-Host "$name was not installed. Close this window and choose How to install in the Studio."
  return
}
Write-Host "Installed. Now sign in with your own account. You can close this window afterwards."
if ($App -eq 'claude') { claude auth login } else { codex login }
