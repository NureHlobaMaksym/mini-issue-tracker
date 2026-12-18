# Run from the repository root after npm ci. Keep browser tooling outside the project.
param([switch]$CaseOnly, [switch]$Offline)
$ErrorActionPreference = 'Stop'
$root = (Get-Location).Path.Replace('\', '/')
if (-not (Test-Path -LiteralPath 'frontend/node_modules/typescript/bin/tsc')) {
    throw 'Run npm.cmd ci from the project root first.'
}
$parent = (Resolve-Path -LiteralPath ([IO.Path]::GetTempPath())).Path
$name = 'lr3-playwright-' + [guid]::NewGuid().ToString('N')
$tools = Join-Path $parent $name
New-Item -ItemType Directory -Path $tools | Out-Null
try {
    $cacheMode = if ($Offline) { '--offline' } else { '--prefer-offline' }
    npm.cmd install --prefix $tools $cacheMode --ignore-scripts --no-package-lock --no-save --no-audit --no-fund playwright-core@1.65.2
    if ($LASTEXITCODE) { throw 'Browser tool installation failed' }
    $lock = Get-Content -Raw -Encoding UTF8 -LiteralPath "$tools/node_modules/.package-lock.json" | ConvertFrom-Json
    $integrity = 'sha512-aHu9F46Mx5ha9iiB+VLZMUUtex3PBw4am9MHptc0IXaJhz++6YXsH96eEyThwCwMkIUiB8TdZcwXqnb3xKDzmA=='
    if ($lock.packages.'node_modules/playwright-core'.integrity -cne $integrity) {
        throw 'Unexpected playwright-core package'
    }
    $config = Join-Path $tools 'tsconfig.json'
    $settings = @{
        extends = "$root/frontend/tsconfig.json"
        compilerOptions = @{
            types = @('node')
            typeRoots = @("$root/node_modules/@types")
            paths = @{ 'playwright-core' = @('./node_modules/playwright-core/index') }
        }
        include = @("$root/frontend/tests-corrections/*.ts")
    }
    [IO.File]::WriteAllText($config, ($settings | ConvertTo-Json -Depth 5))
    node frontend/node_modules/typescript/bin/tsc -p $config
    if ($LASTEXITCODE) { throw 'Browser test type check failed' }
    node node_modules/eslint/bin/eslint.js frontend/tests-corrections --max-warnings 0
    if ($LASTEXITCODE) { throw 'Browser test lint failed' }
    $pattern = if ($CaseOnly) { 'concurrent-editing.test.ts' } else { '*.test.ts' }
    node node_modules/tsx/dist/cli.mjs --tsconfig $config --test --test-concurrency=1 "frontend/tests-corrections/$pattern"
    $result = $LASTEXITCODE
} finally {
    $actual = (Resolve-Path -LiteralPath $tools).Path
    if ((Split-Path -Parent $actual) -eq $parent -and (Split-Path -Leaf $actual) -eq $name) {
        Remove-Item -LiteralPath $actual -Recurse -Force
    }
}
exit $result
