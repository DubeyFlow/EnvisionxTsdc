$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$root = Split-Path -Parent $PSScriptRoot
$sets = @(
    @{Archive='architecture/modular-scifi'; Folder='modular-scifi'; Models=@('Column_MetalSupport_Curve.gltf','Prop_AccessPoint.gltf','Prop_Vent_Wide.gltf','Prop_Computer.gltf')},
    @{Archive='props/scifi-essentials'; Folder='scifi-essentials'; Models=@('Prop_SatelliteDish.gltf')}
)
foreach ($set in $sets) {
$archive = Join-Path $root "originals/$($set.Archive)"
$target = Join-Path $root "previews/decoded-maps/$($set.Folder)"
New-Item -Path $target -ItemType Directory -Force | Out-Null
$maps = foreach ($name in $set.Models) {
    $file = Get-ChildItem $archive -Recurse -File -Filter $name | Select-Object -First 1
    $gltf = Get-Content -Raw -LiteralPath $file.FullName | ConvertFrom-Json
    if ($gltf.materials | Where-Object { $_.alphaMode -and $_.alphaMode -ne 'OPAQUE' }) { throw "The selected model needs an alpha-preserving pipeline: $name" }
    $gltf.images | ForEach-Object { [IO.Path]::GetFileName([uri]::UnescapeDataString($_.uri)) }
}
$codec = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
foreach ($name in ($maps | Sort-Object -Unique)) {
    $files = @(Get-ChildItem $archive -Recurse -File -Filter $name)
    if ($files.Count -gt 1) { $files = @($files | Where-Object { $_.Directory.Name -eq 'glTF' }) }
    if ($files.Count -ne 1) { throw "Missing or ambiguous map: $name" }
    $image = [Drawing.Image]::FromFile($files[0].FullName)
    $limit = if($set.Folder -eq 'scifi-essentials') {384} elseif($name -match 'BaseColor') {768} else {512}
    $scale = [Math]::Min(1.0, $limit / [Math]::Max($image.Width, $image.Height))
    $bitmap = [Drawing.Bitmap]::new([int]($image.Width * $scale), [int]($image.Height * $scale), [Drawing.Imaging.PixelFormat]::Format24bppRgb)
    $draw = [Drawing.Graphics]::FromImage($bitmap)
    $encoder = [Drawing.Imaging.EncoderParameters]::new(1)
    try {
        $draw.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $draw.DrawImage($image, 0, 0, $bitmap.Width, $bitmap.Height)
        $encoder.Param[0] = [Drawing.Imaging.EncoderParameter]::new([Drawing.Imaging.Encoder]::Quality, [long]86)
        $bitmap.Save((Join-Path $target ([IO.Path]::ChangeExtension($name,'jpg'))), $codec, $encoder)
    } finally { $encoder.Dispose(); $draw.Dispose(); $bitmap.Dispose(); $image.Dispose() }
}
}
