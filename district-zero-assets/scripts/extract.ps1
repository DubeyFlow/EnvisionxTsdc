$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$packs = @(
    @{Category='architecture'; Zip='modular-scifi-standard.zip'; Folder='modular-scifi'},
    @{Category='props'; Zip='scifi-essentials-standard.zip'; Folder='scifi-essentials'},
    @{Category='animations'; Zip='universal-animation-standard.zip'; Folder='universal-animation'},
    @{Category='characters'; Zip='cyberpunk-game-kit.zip'; Folder='cyberpunk-game-kit'}
)
$records = foreach ($pack in $packs) {
    $base = Join-Path $root "originals/$($pack.Category)"
    $zipPath = Join-Path $base $pack.Zip
    if (!(Test-Path -LiteralPath $zipPath) -or (Get-Item -LiteralPath $zipPath).Length -lt 100) { continue }
    $output = [IO.Path]::GetFullPath((Join-Path $base $pack.Folder))
    $prefix = $output + [IO.Path]::DirectorySeparatorChar
    $archive = [IO.Compression.ZipFile]::OpenRead($zipPath)
    try {
        $bytes=0
        $count=0
        foreach ($entry in $archive.Entries) {
            $name = $entry.FullName.Replace('\','/')
            $isLicense = $name -match '(?i)(^|/)licen[cs]e[^/]*\.txt$'
            $isModelData = $name -match '(?i)\.(gltf|glb|bin|png|jpg|jpeg|webp)$'
            if (!$isLicense -and !$isModelData) { continue }
            $file = [IO.Path]::GetFullPath((Join-Path $output $name))
            if (!$file.StartsWith($prefix,[StringComparison]::OrdinalIgnoreCase) -or ($name.Split('/') -match '^\.\.?$')) { throw 'The archive contains an unsafe member path.' }
            if ($entry.Length -gt 100MB -or ($bytes + $entry.Length) -gt 350MB) { throw 'The archive exceeds its extraction budget.' }
            New-Item -ItemType Directory -Force (Split-Path -Parent $file) | Out-Null
            [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,$file,$true)
            if ($isLicense) { Copy-Item -LiteralPath $file -Destination (Join-Path $root "licenses/$($pack.Folder).txt") }
            $bytes += $entry.Length
            $count++
        }
        [pscustomobject]@{archive=$pack.Zip; extracted=$count; bytes=$bytes; allEntries=$archive.Entries.Count; category=$pack.Category}
    } finally { $archive.Dispose() }
}
@($records) | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8NoBOM (Join-Path $root 'reports/extraction.json')
