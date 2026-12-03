# 바탕화면에 "정의 석 편집기" 아이콘을 만듭니다. 한 번만 실행하면 됩니다.
#   powershell -ExecutionPolicy Bypass -File editor\install-desktop.ps1
$ErrorActionPreference = "Stop"
$dir = $PSScriptRoot
$ico = Join-Path $dir "app.ico"

# 아이콘: 검은 바탕에 흰 "정" (맑은 고딕)
Add-Type -AssemblyName System.Drawing
$size = 256
$bmp = New-Object System.Drawing.Bitmap $size, $size
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = "AntiAlias"; $g.TextRenderingHint = "AntiAliasGridFit"
$g.Clear([System.Drawing.Color]::Transparent)
$path = New-Object System.Drawing.Drawing2D.GraphicsPath
$r = 56; $w = $size - 1
$path.AddArc(0, 0, $r, $r, 180, 90); $path.AddArc($w - $r, 0, $r, $r, 270, 90)
$path.AddArc($w - $r, $w - $r, $r, $r, 0, 90); $path.AddArc(0, $w - $r, $r, $r, 90, 90); $path.CloseFigure()
$g.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 24, 24, 24))), $path)
$font = New-Object System.Drawing.Font "Malgun Gothic", 132, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
$fmt = New-Object System.Drawing.StringFormat; $fmt.Alignment = "Center"; $fmt.LineAlignment = "Center"
$g.DrawString("정", $font, [System.Drawing.Brushes]::White, (New-Object System.Drawing.RectangleF 0, 8, $size, $size), $fmt)
$g.Dispose()
$ms = New-Object System.IO.MemoryStream
$bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png); $png = $ms.ToArray()
# PNG 하나를 담은 .ico 파일
$fs = [System.IO.File]::Create($ico); $bw = New-Object System.IO.BinaryWriter $fs
$bw.Write([UInt16]0); $bw.Write([UInt16]1); $bw.Write([UInt16]1)
$bw.Write([Byte]0); $bw.Write([Byte]0); $bw.Write([Byte]0); $bw.Write([Byte]0)
$bw.Write([UInt16]1); $bw.Write([UInt16]32); $bw.Write([UInt32]$png.Length); $bw.Write([UInt32]22)
$bw.Write($png); $bw.Close()

# 바탕화면 바로가기
$lnk = Join-Path ([Environment]::GetFolderPath("Desktop")) "정의 석 편집기.lnk"
$sh = New-Object -ComObject WScript.Shell
$s = $sh.CreateShortcut($lnk)
$s.TargetPath = Join-Path $env:WINDIR "System32\wscript.exe"
$s.Arguments = '"' + (Join-Path $dir "app.vbs") + '"'
$s.WorkingDirectory = Split-Path $dir -Parent
$s.IconLocation = "$ico,0"
$s.Description = "정의 석 JUSTICE STONE 편집기"
$s.Save()
Write-Output "바탕화면에 만들었습니다: $lnk"
