$utf8 = New-Object System.Text.UTF8Encoding $false
$files = Get-ChildItem "src" -Recurse -File -Include "*.ts","*.tsx"
foreach ($f in $files) {
  $orig = Get-Content -LiteralPath $f.FullName -Raw
  $text = $orig
  $text = $text -replace [char]0x00C3 + [char]0x00A1, [char]0x00E1
  $text = $text -replace [char]0x00C3 + [char]0x00A9, [char]0x00E9
  $text = $text -replace [char]0x00C3 + [char]0x00AD, [char]0x00ED
  $text = $text -replace [char]0x00C3 + [char]0x00B3, [char]0x00F3
  $text = $text -replace [char]0x00C3 + [char]0x00BA, [char]0x00FA
  $text = $text -replace [char]0x00C3 + [char]0x00B1, [char]0x00F1
  $text = $text -replace [char]0x00C3 + [char]0x0081, [char]0x00C1
  $text = $text -replace [char]0x00C3 + [char]0x0089, [char]0x00C9
  $text = $text -replace [char]0x00C3 + [char]0x008D, [char]0x00CD
  $text = $text -replace [char]0x00C3 + [char]0x0093, [char]0x00D3
  $text = $text -replace [char]0x00C3 + [char]0x009A, [char]0x00DA
  $text = $text -replace [char]0x00C3 + [char]0x0091, [char]0x00D1
  $text = $text -replace [char]0x00C2 + [char]0x00BF, [char]0x00BF
  $text = $text -replace [char]0x00C2 + [char]0x00A1, [char]0x00A1
  $text = $text -replace [char]0x00C2, ""
  if ($text -ne $orig) {
    [System.IO.File]::WriteAllText($f.FullName, $text, $utf8)
    Write-Host "Corregido: $($f.FullName)" -ForegroundColor Green
  }
}
npx tsc --noEmit
if ($LASTEXITCODE -eq 0) {
  git add -A
  git commit -m "Normalize UTF-8 accents across src"
  git push origin main
}
