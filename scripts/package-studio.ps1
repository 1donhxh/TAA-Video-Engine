param([string]$Revision = 'HEAD')

$ErrorActionPreference = 'Stop'
$repository = Split-Path -Parent $PSScriptRoot
$commit = git -C $repository rev-parse --verify --end-of-options "${Revision}^{commit}"
if ($LASTEXITCODE -ne 0) { throw 'Select a valid Git commit or tag.' }

$directory = Join-Path $repository 'out/releases'
$null = New-Item -ItemType Directory -Path $directory -Force
$name = "taa-studio-$($commit.Substring(0, 12)).zip"
$archive = Join-Path $directory $name
$temporary = Join-Path $directory ([guid]::NewGuid().ToString() + '.tmp')
try {
    git -C $repository archive --format=zip "--output=$temporary" $commit
    if ($LASTEXITCODE -ne 0) { throw 'Git could not package the selected commit.' }
    $hash = (Get-FileHash -LiteralPath $temporary -Algorithm SHA256).Hash.ToLowerInvariant()
    Move-Item -LiteralPath $temporary -Destination $archive -Force
    "$hash  $name" | Set-Content -LiteralPath "$archive.sha256" -Encoding ascii
    Get-Item -LiteralPath $archive, "$archive.sha256"
} finally {
    if (Test-Path -LiteralPath $temporary) { Remove-Item -LiteralPath $temporary }
}
