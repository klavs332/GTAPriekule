# Run from the repository root. Explicit environment paths take priority.
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path "$PSScriptRoot\..\..").Path
$portable = Join-Path (Split-Path $root) 'priekule-gatis-blender\.work'
function Find-KinoProgram($override, $localFile, $name) {
    if ($override) { return $override }
    $item = Get-ChildItem -Path $localFile -File -ErrorAction SilentlyContinue |
        Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($item) { return $item.FullName }
    return (Get-Command $name -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
}
$python = Find-KinoProgram $env:KINO_PYTHON "$env:USERPROFILE\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe" 'python'
$env:BLENDER = Find-KinoProgram $env:BLENDER "$portable\blender-4.5*\blender.exe" 'blender'
$env:FFMPEG = Find-KinoProgram $env:FFMPEG "$portable\lib\imageio_ffmpeg\binaries\ffmpeg*.exe" 'ffmpeg'
$env:PYTHONUTF8 = '1'
& $python -B "$PSScriptRoot\kino.py" @args
exit $LASTEXITCODE
