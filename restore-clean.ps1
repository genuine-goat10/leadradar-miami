$utf8NoBom = New-Object System.Text.UTF8Encoding $false
$utf8 = [System.Text.Encoding]::UTF8
$b = [string][char]0x2022

# Construir patrones exactos con codigos de caracter para evitar problemas de consola
$pTel = "TEL" + $b + [char]0x00C6 + $b + [char]0x2122 + $b + "FONO"
$pSub = "SUSCRIPCI" + $b + [char]0x00C6 + $b + [char]0x2122 + $b + "N"
$pAcc = "ACCI" + $b + [char]0x00C6 + $b + [char]0x2122 + $b + "N"
$pMgr = $b + [char]0x00C6 + $b + ",\u00AC\u0161" + $b + ",\u00AC" + $b
$pMgrSimple = [char]0x00C6 + $b + ",\u00AC\u0161" + $b + ",\u00AC" + $b

$files = Get-ChildItem "src" -Recurse -File -Include "*.ts","*.tsx"
$changed = 0

foreach ($f in $files) {
  $orig = [System.IO.File]::ReadAllText($f.FullName, $utf8)
  $t = $orig

  # Encabezados y etiquetas especificas de contratistas y equipo
  $t = $t.Replace($pTel, ([char]0x0054 + [char]0x0045 + [char]0x004C + [char]0x00C9 + [char]0x0046 + [char]0x004F + [char]0x004E + [char]0x004F))
  $t = $t.Replace($pSub, ([char]0x0053 + [char]0x0055 + [char]0x0053 + [char]0x0043 + [char]0x0052 + [char]0x0049 + [char]0x0050 + [char]0x0043 + [char]0x0049 + [char]0x00D3 + [char]0x004E))
  $t = $t.Replace($pAcc, ([char]0x0041 + [char]0x0043 + [char]0x0043 + [char]0x0049 + [char]0x00D3 + [char]0x004E))
  $t = $t.Replace("ACCI" + $b + "N", ([char]0x0041 + [char]0x0043 + [char]0x0043 + [char]0x0049 + [char]0x00D3 + [char]0x004E))

  # Separadores rotos tipo "???,???,??" o "?,??" -> " ? "
  $t = $t -replace ($b + '[^\x00-\x7F\r\n]+' + $b + '[^\x00-\x7F\r\n]+'), (" " + $b + " ")
  $t = $t -replace ($b + '[^\x00-\x7F\r\n]{1,12}'), (" " + $b + " ")

  # Palabras comunes en espanol donde quedo un punto en lugar de vocal acentuada o enie
  $t = $t.Replace("electr" + $b + "nico", ([char]0x0065 + [char]0x006C + [char]0x0065 + [char]0x0063 + [char]0x0074 + [char]0x0072 + [char]0x00F3 + [char]0x006E + [char]0x0069 + [char]0x0063 + [char]0x006F))
  $t = $t.Replace("cortes" + $b + "as", ([char]0x0063 + [char]0x006F + [char]0x0072 + [char]0x0074 + [char]0x0065 + [char]0x0073 + [char]0x00ED + [char]0x0061 + [char]0x0073))
  $t = $t.Replace("eliminaci" + $b + "n", ([char]0x0065 + [char]0x006C + [char]0x0069 + [char]0x006D + [char]0x0069 + [char]0x006E + [char]0x0061 + [char]0x0063 + [char]0x0069 + [char]0x00F3 + [char]0x006E))
  $t = $t.Replace("el" + $b + "ctricos", ([char]0x0065 + [char]0x006C + [char]0x00E9 + [char]0x0063 + [char]0x0074 + [char]0x0072 + [char]0x0069 + [char]0x0063 + [char]0x006F + [char]0x0073))
  $t = $t.Replace("el" + $b + "ctrico", ([char]0x0065 + [char]0x006C + [char]0x00E9 + [char]0x0063 + [char]0x0074 + [char]0x0072 + [char]0x0069 + [char]0x0063 + [char]0x006F))
  $t = $t.Replace("biling" + $b + "e", ([char]0x0062 + [char]0x0069 + [char]0x006C + [char]0x0069 + [char]0x006E + [char]0x0067 + [char]0x00FC + [char]0x0065))
  $t = $t.Replace("Espa" + $b + "ol", ([char]0x0045 + [char]0x0073 + [char]0x0070 + [char]0x0061 + [char]0x00F1 + [char]0x006F + [char]0x006C))
  $t = $t.Replace("espa" + $b + "ol", ([char]0x0065 + [char]0x0073 + [char]0x0070 + [char]0x0061 + [char]0x00F1 + [char]0x006F + [char]0x006C))
  $t = $t.Replace("Ubicaci" + $b + "n", ([char]0x0055 + [char]0x0062 + [char]0x0069 + [char]0x0063 + [char]0x0061 + [char]0x0063 + [char]0x0069 + [char]0x00F3 + [char]0x006E))
  $t = $t.Replace("C" + $b + "digo", ([char]0x0043 + [char]0x00F3 + [char]0x0064 + [char]0x0069 + [char]0x0067 + [char]0x006F))
  $t = $t.Replace("c" + $b + "digos", ([char]0x0063 + [char]0x00F3 + [char]0x0064 + [char]0x0069 + [char]0x0067 + [char]0x006F + [char]0x0073))
  $t = $t.Replace("r" + $b + "pido", ([char]0x0072 + [char]0x00E1 + [char]0x0070 + [char]0x0069 + [char]0x0064 + [char]0x006F))
  $t = $t.Replace("instalaci" + $b + "n", ([char]0x0069 + [char]0x006E + [char]0x0073 + [char]0x0074 + [char]0x0061 + [char]0x006C + [char]0x0061 + [char]0x0063 + [char]0x0069 + [char]0x00F3 + [char]0x006E))
  $t = $t.Replace("iluminaci" + $b + "n", ([char]0x0069 + [char]0x006C + [char]0x0075 + [char]0x006D + [char]0x0069 + [char]0x006E + [char]0x0061 + [char]0x0063 + [char]0x0069 + [char]0x00F3 + [char]0x006E))
  $t = $t.Replace("pondr" + $b, ([char]0x0070 + [char]0x006F + [char]0x006E + [char]0x0064 + [char]0x0072 + [char]0x00E1))

  if ($t -ne $orig) {
    [System.IO.File]::WriteAllText($f.FullName, $t, $utf8NoBom)
    $changed++
    Write-Host "Corregido: $($f.FullName)" -ForegroundColor Green
  }
}

Write-Host "`nArchivos modificados: $changed" -ForegroundColor Cyan

Write-Host "`n=== Lineas con puntos rodeados de letras o simbolos raros ===" -ForegroundColor Yellow
Select-String -Path "src\**\*.ts*" -Pattern "[A-Za-z\u00C0-\u00FF]\u2022[A-Za-z\u00C0-\u00FF]|\u2022[^\x20-\x7E\u00C0-\u00FF]" | Select-Object -First 30 | ForEach-Object {
  "{0}:{1} -> {2}" -f $_.Path, $_.LineNumber, $_.Line.Trim()
}

npx tsc --noEmit
if ($LASTEXITCODE -eq 0) {
  git add -A
  git commit -m "Restore Spanish accents and clean broken bullet sequences across src"
  git push origin main
}
