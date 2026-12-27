$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path $root 'originals/textures'
$target = Join-Path $root 'optimized/textures'
$selected = @(
    @{Source='asphalt_track_diff_1k.jpg'; Target='road-color.jpg'; Max=1024; Quality=82},
    @{Source='asphalt_track_nor_gl_1k.jpg'; Target='road-normal.jpg'; Max=512; Quality=83},
    @{Source='asphalt_track_rough_1k.jpg'; Target='road-roughness.jpg'; Max=512; Quality=76},
    @{Source='concrete_wall_006_diff_1k.jpg'; Target='concrete-color.jpg'; Max=768; Quality=79},
    @{Source='concrete_wall_006_nor_gl_1k.jpg'; Target='concrete-normal.jpg'; Max=512; Quality=82},
    @{Source='metal_plate_diff_1k.jpg'; Target='metal-color.jpg'; Max=768; Quality=82},
    @{Source='metal_plate_arm_1k.jpg'; Target='metal-arm.jpg'; Max=512; Quality=80},
    @{Source='brick_crosswalk_diff_1k.jpg'; Target='paving-color.jpg'; Max=768; Quality=81},
    @{Source='brick_crosswalk_nor_gl_1k.jpg'; Target='paving-normal.jpg'; Max=512; Quality=82}
)
New-Item -Path $target -ItemType Directory -Force | Out-Null
$codec = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
$report = foreach ($item in $selected) {
    $original = Join-Path $source $item.Source
    $output = Join-Path $target $item.Target
    $image = [Drawing.Image]::FromFile($original)
    $scale = [Math]::Min(1.0, $item.Max / [Math]::Max($image.Width, $image.Height))
    $size = @([int]($image.Width * $scale), [int]($image.Height * $scale))
    $bitmap = [Drawing.Bitmap]::new($size[0], $size[1], [Drawing.Imaging.PixelFormat]::Format24bppRgb)
    $draw = [Drawing.Graphics]::FromImage($bitmap)
    $encoder = [Drawing.Imaging.EncoderParameters]::new(1)
    try {
        $draw.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $draw.DrawImage($image, 0, 0, $size[0], $size[1])
        $encoder.Param[0] = [Drawing.Imaging.EncoderParameter]::new([Drawing.Imaging.Encoder]::Quality, [long]$item.Quality)
        $bitmap.Save($output, $codec, $encoder)
        [pscustomobject]@{file=$item.Target; original=$item.Source; width=$size[0]; height=$size[1]; sourceBytes=(Get-Item $original).Length; bytes=(Get-Item $output).Length; sha256=(Get-FileHash $output).Hash}
    } finally { $encoder.Dispose(); $draw.Dispose(); $bitmap.Dispose(); $image.Dispose() }
}
$report | ConvertTo-Json -Depth 4 | Set-Content -Encoding utf8NoBOM (Join-Path $root 'reports/textures.json')
