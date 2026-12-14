$utf8NoBom = New-Object System.Text.UTF8Encoding $false
$win1252 = [System.Text.Encoding]::GetEncoding(1252)
$utf8Strict = [System.Text.Encoding]::UTF8

function Repair-Mojibake([string]$s) {
  if ([string]::IsNullOrEmpty($s)) { return $s }
  $cur = $s
  for ($pass = 0; $pass -lt 3; $pass++) {
    $bytes = $win1252.GetBytes($cur)
    $decoded = $utf8Strict.GetString($bytes)
    if ($decoded -eq $cur -or $decoded.Contains([char]0xFFFD)) {
      break
    }
    $cur = $decoded
  }
  $cur = $cur -replace ([char]0x20AC + [char]0x00A2), ([string][char]0x2022)
  $cur = $cur -replace ([char]0x00E2 + [char]0x20AC + [char]0x00A2), ([string][char]0x2022)
  $cur = $cur -replace ([char]0x00E2 + [char]0x00AC + [char]0x00A2 + [char]0x2261), ([string][char]0x2014)
  $cur = $cur -replace ([char]0x00E2 + [char]0x0080 + [char]0x0094), ([string][char]0x2014)
  $cur = $cur -replace ([char]0x00E2 + [char]0x0080 + [char]0x0093), ([string][char]0x2013)
  $cur = $cur -replace ([char]0x00E2 + [char]0x0080 + [char]0x00A2), ([string][char]0x2022)
  return $cur
}

$count = 0
Get-ChildItem "src" -Recurse -File -Include "*.ts","*.tsx" | ForEach-Object {
  $raw = [System.IO.File]::ReadAllText($_.FullName, $utf8Strict)
  $fixed = Repair-Mojibake $raw
  if ($fixed -ne $raw) {
    [System.IO.File]::WriteAllText($_.FullName, $fixed, $utf8NoBom)
    $count++
    Write-Host "Reparado: $($_.FullName)" -ForegroundColor Green
  }
}

Write-Host "`nTotal de archivos reparados: $count" -ForegroundColor Cyan

npx tsc --noEmit
if ($LASTEXITCODE -eq 0) {
  git add -A
  git commit -m "Fix double-encoded UTF-8 strings across all src files"
  git push origin main
}
