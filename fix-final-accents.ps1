$utf8NoBom = New-Object System.Text.UTF8Encoding $false
$utf8 = [System.Text.Encoding]::UTF8
$b = [string][char]0x2022

$eUpper = [string][char]0x00C9
$oUpper = [string][char]0x00D3
$eLower = [string][char]0x00E9
$oLower = [string][char]0x00F3

$files = Get-ChildItem "src" -Recurse -File -Include "*.ts","*.tsx"
$changed = 0

foreach ($f in $files) {
  $orig = [System.IO.File]::ReadAllText($f.FullName, $utf8)
  $t = $orig

  # Casos con espacios alrededor del punto (TEL ? FONO, SUSCRIPCI ? N, ACCI ? N)
  $t = $t -replace ("TEL\s*" + $b + "\s*FONO"), ("TEL" + $eUpper + "FONO")
  $t = $t -replace ("Tel\s*" + $b + "\s*fono"), ("Tel" + $eLower + "fono")
  $t = $t -replace ("tel\s*" + $b + "\s*fono"), ("tel" + $eLower + "fono")
  $t = $t -replace ("CI\s*" + $b + "\s*N"), ("CI" + $oUpper + "N")
  $t = $t -replace ("SI\s*" + $b + "\s*N"), ("SI" + $oUpper + "N")
  $t = $t -replace ("ci\s*" + $b + "\s*n"), ("ci" + $oLower + "n")
  $t = $t -replace ("si\s*" + $b + "\s*n"), ("si" + $oLower + "n")

  if ($t -ne $orig) {
    [System.IO.File]::WriteAllText($f.FullName, $t, $utf8NoBom)
    $changed++
    Write-Host "Corregido: $($f.FullName)" -ForegroundColor Green
  }
}

Write-Host "`nArchivos actualizados: $changed" -ForegroundColor Cyan

Write-Host "`n=== Busqueda recursiva real de puntos pegados a letras ===" -ForegroundColor Yellow
Get-ChildItem "src" -Recurse -File -Include "*.ts","*.tsx" | Select-String -Pattern ("[A-Za-z\u00C0-\u00FF]" + $b + "[A-Za-z\u00C0-\u00FF]") | ForEach-Object {
  "{0}:{1} -> {2}" -f $_.Path, $_.LineNumber, $_.Line.Trim()
}

npx tsc --noEmit
if ($LASTEXITCODE -eq 0) {
  git add -A
  git commit -m "Fix remaining accented headers and portal chart labels"
  git push origin main
}
