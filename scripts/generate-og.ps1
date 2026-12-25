param(
  [string]$JsonPath = 'C:\Users\PC99-W11\.gemini\antigravity\brain\c54ad0e5-62f5-48b5-bd90-d7b2f2f68377\scratch\og-tools.json',
  [string]$OutDir = 'C:\Users\PC99-W11\.gemini\antigravity\scratch\hktools\public\og',
  [string]$Version = 'v1'
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

if (-not (Test-Path $OutDir)) {
  New-Item -ItemType Directory -Path $OutDir -Force | Out-Null
}

function New-RoundedRectPath {
  param([float]$X, [float]$Y, [float]$W, [float]$H, [float]$R)
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $R * 2
  $path.AddArc($X, $Y, $d, $d, 180, 90)
  $path.AddArc($X + $W - $d, $Y, $d, $d, 270, 90)
  $path.AddArc($X + $W - $d, $Y + $H - $d, $d, $d, 0, 90)
  $path.AddArc($X, $Y + $H - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

function Draw-CardBase {
  param([System.Drawing.Graphics]$G)

  $G.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $G.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $G.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

  # Outer brand bg #f5f6f8
  $bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(245, 246, 248))
  $G.FillRectangle($bgBrush, 0, 0, 1200, 630)
  $bgBrush.Dispose()

  # Soft card shadow
  $shadowPath = New-RoundedRectPath -X 52 -Y 56 -W 1104 -H 530 -R 28
  $shadowBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(16, 15, 23, 42))
  $G.FillPath($shadowBrush, $shadowPath)
  $shadowBrush.Dispose()
  $shadowPath.Dispose()

  # Main white card
  $cardPath = New-RoundedRectPath -X 48 -Y 48 -W 1104 -H 534 -R 28
  $cardBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
  $G.FillPath($cardBrush, $cardPath)
  $cardBrush.Dispose()

  # Subtle border
  $borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(220, 225, 232), 2)
  $G.DrawPath($borderPen, $cardPath)
  $borderPen.Dispose()

  # Clip decorative shapes inside card
  $G.SetClip($cardPath)

  # Top crimson accent stripe
  $crimson = [System.Drawing.Color]::FromArgb(200, 16, 46)
  $crimsonBrush = New-Object System.Drawing.SolidBrush($crimson)
  $G.FillRectangle($crimsonBrush, 48, 48, 1104, 12)
  $crimsonBrush.Dispose()

  # Soft decorative circles on right side (kept well clear of text)
  $softCircle1 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(16, 200, 16, 46))
  $G.FillEllipse($softCircle1, 910, -70, 380, 380)
  $softCircle1.Dispose()

  $softCircle2 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(12, 22, 27, 38))
  $G.FillEllipse($softCircle2, 980, 310, 260, 260)
  $softCircle2.Dispose()

  $G.ResetClip()
  $cardPath.Dispose()
}

function Draw-BrandBadge {
  param(
    [System.Drawing.Graphics]$G,
    [float]$X,
    [float]$Y,
    [float]$Size,
    [float]$FontSize
  )
  $r = [float]($Size * 0.24)
  $p = New-RoundedRectPath -X $X -Y $Y -W $Size -H $Size -R $r
  $b = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(200, 16, 46))
  $G.FillPath($b, $p)
  $b.Dispose()
  $p.Dispose()

  $f = New-Object System.Drawing.Font('Microsoft JhengHei', $FontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = [System.Drawing.StringAlignment]::Center
  $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
  $whiteBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
  $rect = New-Object System.Drawing.RectangleF($X, ($Y + 1), $Size, $Size)
  $G.DrawString('852', $f, $whiteBrush, $rect, $sf)
  $whiteBrush.Dispose()
  $sf.Dispose()
  $f.Dispose()
}

function Draw-Footer {
  param([System.Drawing.Graphics]$G)
  $dividerPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(238, 240, 244), 2)
  $G.DrawLine($dividerPen, 92, 488, 1108, 488)
  $dividerPen.Dispose()

  $leftFont = New-Object System.Drawing.Font('Microsoft JhengHei', 24, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
  $leftBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(85, 96, 114))
  $G.DrawString('香港日常工具箱', $leftFont, $leftBrush, 92, 512)
  $leftBrush.Dispose()
  $leftFont.Dispose()

  $rightFont = New-Object System.Drawing.Font('Microsoft JhengHei', 26, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $rightBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(200, 16, 46))
  $sfRight = New-Object System.Drawing.StringFormat
  $sfRight.Alignment = [System.Drawing.StringAlignment]::Far
  $rightRect = New-Object System.Drawing.RectangleF(700, 510, 408, 40)
  $G.DrawString('852kit.com', $rightFont, $rightBrush, $rightRect, $sfRight)
  $sfRight.Dispose()
  $rightBrush.Dispose()
  $rightFont.Dispose()
}

function Save-Png {
  param([System.Drawing.Bitmap]$Bmp, [string]$Path)
  $Bmp.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
}

function Render-DefaultCard {
  param([string]$OutPath)
  $bmp = New-Object System.Drawing.Bitmap(1200, 630, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  Draw-CardBase -G $g

  Draw-BrandBadge -G $g -X 92 -Y 108 -Size 76 -FontSize 30

  $titleFont = New-Object System.Drawing.Font('Microsoft JhengHei', 92, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $titleBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(22, 27, 38))
  $g.DrawString('852kit', $titleFont, $titleBrush, 88, 200)
  $titleBrush.Dispose()
  $titleFont.Dispose()

  $subFont = New-Object System.Drawing.Font('Microsoft JhengHei', 42, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $subBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(200, 16, 46))
  $g.DrawString('香港日常工具箱', $subFont, $subBrush, 92, 318)
  $subBrush.Dispose()
  $subFont.Dispose()

  $descFont = New-Object System.Drawing.Font('Microsoft JhengHei', 30, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
  $descBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(85, 96, 114))
  $g.DrawString('夾錢・格價・換算・訊息・唞吓', $descFont, $descBrush, 92, 392)
  $descBrush.Dispose()
  $descFont.Dispose()

  # Geometric 2x2 tile emblem on right side (zero emoji, pure brand mark)
  $tileColors = @(
    [System.Drawing.Color]::FromArgb(253, 241, 243),
    [System.Drawing.Color]::FromArgb(238, 240, 244),
    [System.Drawing.Color]::FromArgb(238, 240, 244),
    [System.Drawing.Color]::FromArgb(200, 16, 46)
  )
  $positions = @(@(852, 168), @(980, 168), @(852, 296), @(980, 296))
  for ($i = 0; $i -lt 4; $i++) {
    $tp = New-RoundedRectPath -X $positions[$i][0] -Y $positions[$i][1] -W 112 -H 112 -R 24
    $tb = New-Object System.Drawing.SolidBrush($tileColors[$i])
    $g.FillPath($tb, $tp)
    $tb.Dispose()
    $tp.Dispose()
  }

  # Simple clean white lines inside the crimson tile
  $lineBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
  $g.FillRectangle($lineBrush, 1008, 330, 56, 8)
  $g.FillRectangle($lineBrush, 1008, 350, 56, 8)
  $g.FillRectangle($lineBrush, 1008, 370, 36, 8)
  $lineBrush.Dispose()

  # Subtle crimson bars inside top-left tile
  $accentBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(200, 16, 46))
  $g.FillRectangle($accentBrush, 882, 206, 52, 8)
  $g.FillRectangle($accentBrush, 882, 226, 34, 8)
  $accentBrush.Dispose()

  Draw-Footer -G $g
  Save-Png -Bmp $bmp -Path $OutPath
  $g.Dispose()
  $bmp.Dispose()
}

function Render-ToolCard {
  param(
    [string]$Title,
    [string]$Desc,
    [string]$CategoryLabel,
    [string]$OutPath
  )
  $bmp = New-Object System.Drawing.Bitmap(1200, 630, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  Draw-CardBase -G $g

  # Header: 852 badge + 852kit + category pill
  Draw-BrandBadge -G $g -X 92 -Y 96 -Size 54 -FontSize 22

  $brandFont = New-Object System.Drawing.Font('Microsoft JhengHei', 32, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $brandBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(22, 27, 38))
  $g.DrawString('852kit', $brandFont, $brandBrush, 160, 102)
  $brandBrush.Dispose()
  $brandFont.Dispose()

  if ($CategoryLabel) {
    $catFont = New-Object System.Drawing.Font('Microsoft JhengHei', 22, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $catSize = $g.MeasureString($CategoryLabel, $catFont)
    $pillW = [math]::Ceiling($catSize.Width + 36)
    $pillH = 44
    $pillX = 1108 - $pillW
    $pillY = 101
    $pillPath = New-RoundedRectPath -X $pillX -Y $pillY -W $pillW -H $pillH -R 22
    $pillBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(253, 241, 243))
    $g.FillPath($pillBg, $pillPath)
    $pillBg.Dispose()
    $pillPath.Dispose()

    $pillBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(156, 12, 35))
    $sfCenter = New-Object System.Drawing.StringFormat
    $sfCenter.Alignment = [System.Drawing.StringAlignment]::Center
    $sfCenter.LineAlignment = [System.Drawing.StringAlignment]::Center
    $pillRect = New-Object System.Drawing.RectangleF($pillX, ($pillY + 1), $pillW, $pillH)
    $g.DrawString($CategoryLabel, $catFont, $pillBrush, $pillRect, $sfCenter)
    $sfCenter.Dispose()
    $pillBrush.Dispose()
    $catFont.Dispose()
  }

  # Main title (auto-size so long titles wrap cleanly inside 2 lines)
  $titleLen = $Title.Length
  if ($titleLen -le 10) {
    $tSize = 66
  } elseif ($titleLen -le 15) {
    $tSize = 56
  } else {
    $tSize = 48
  }
  $titleFont = New-Object System.Drawing.Font('Microsoft JhengHei', $tSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $titleBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(22, 27, 38))
  $sfTitle = New-Object System.Drawing.StringFormat
  $sfTitle.Trimming = [System.Drawing.StringTrimming]::EllipsisCharacter
  $titleRect = New-Object System.Drawing.RectangleF(92, 186, 1008, 152)
  $g.DrawString($Title, $titleFont, $titleBrush, $titleRect, $sfTitle)
  $sfTitle.Dispose()
  $titleBrush.Dispose()
  $titleFont.Dispose()

  # Short description (up to 2 crisp lines)
  $descFont = New-Object System.Drawing.Font('Microsoft JhengHei', 29, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
  $descBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(85, 96, 114))
  $sfDesc = New-Object System.Drawing.StringFormat
  $sfDesc.Trimming = [System.Drawing.StringTrimming]::EllipsisCharacter
  $descRect = New-Object System.Drawing.RectangleF(92, 348, 990, 108)
  $g.DrawString($Desc, $descFont, $descBrush, $descRect, $sfDesc)
  $sfDesc.Dispose()
  $descBrush.Dispose()
  $descFont.Dispose()

  Draw-Footer -G $g
  Save-Png -Bmp $bmp -Path $OutPath
  $g.Dispose()
  $bmp.Dispose()
}

$data = Get-Content -Raw -Encoding UTF8 $JsonPath | ConvertFrom-Json
$catMap = @{}
foreach ($c in $data.cats) {
  $catMap[$c.id] = $c.label
}

# 1. Brand default image
$defaultPath = Join-Path $OutDir "og-default-$Version.png"
Render-DefaultCard -OutPath $defaultPath

# 2. Per-tool images
$count = 0
foreach ($tool in $data.tools) {
  $catLabel = $catMap[$tool.category]
  $outPath = Join-Path $OutDir "og-$($tool.id)-$Version.png"
  Render-ToolCard -Title $tool.title -Desc $tool.shortDesc -CategoryLabel $catLabel -OutPath $outPath
  $count += 1
}

$files = Get-ChildItem $OutDir -Filter "*-$Version.png"
$totalKB = [math]::Round(($files | Measure-Object -Property Length -Sum).Sum / 1KB, 1)
$maxFile = $files | Sort-Object Length -Descending | Select-Object -First 1
$maxKB = [math]::Round($maxFile.Length / 1KB, 1)
Write-Host "Generated default + $count tool cards ($($files.Count) PNGs), total ${totalKB} KB, largest: $($maxFile.Name) (${maxKB} KB)"
