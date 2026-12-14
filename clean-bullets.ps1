$utf8 = New-Object System.Text.UTF8Encoding $false
$badBullet = ([char]0x00E2) + ([char]0x20AC) + ([char]0x00A2)
$badBulletShort = ([char]0x00E2) + ([char]0x20AC) + ([char]0x2022)
$badEuro = ([char]0x00E2) + ([char]0x20AC)
$bullet = [string][char]0x2022

Get-ChildItem "src" -Recurse -File -Include "*.ts","*.tsx" | ForEach-Object {
  $raw = Get-Content -LiteralPath $_.FullName -Raw
  $clean = $raw.Replace($badBullet, $bullet).Replace($badBulletShort, $bullet).Replace($badEuro, $bullet)
  if ($clean -ne $raw) {
    [System.IO.File]::WriteAllText($_.FullName, $clean, $utf8)
    Write-Host "Separador corregido en: $($_.Name)" -ForegroundColor Green
  }
}

Remove-Item -LiteralPath "fix-encoding.ps1" -ErrorAction SilentlyContinue

npx tsc --noEmit
if ($LASTEXITCODE -eq 0) {
  git add -A
  git commit -m "Clean bullet separators and remove temp script"
  git push origin main
}
