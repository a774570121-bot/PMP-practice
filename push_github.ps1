# ============================================================
#  PMP 刷题 · 一键同步到 GitHub
#  把本地全部源码推送到 main，并把 dist 里当前版本的 APK 挂成 Release 资产
#
#  用法（在项目根执行）：
#    $env:GITHUB_TOKEN = 'ghp_xxx'      # 只需仓库 Contents + Releases 读写权限
#    .\push_github.ps1                  # 版本号自动从 app.js 的 APP_VER 读
#    .\push_github.ps1 -SkipRelease     # 只推源码，不建 Release
#
#  说明：本机 git 直连 github.com:443 不稳定，所以全程走 api.github.com
#        的 Git Data API（blob → tree → commit → ref），绕开 git 传输层。
# ============================================================
param(
    [string]$Token = $env:GITHUB_TOKEN,
    [string]$Owner = 'a774570121-bot',
    [string]$Repo  = 'PMP-practice',
    [string]$Branch = 'main',
    [string]$Ver,
    [string]$Message,
    [switch]$SkipRelease,
    [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
$PROJ = Split-Path -Parent $MyInvocation.MyCommand.Path

# 统一用无 BOM 的 UTF-8 与 git 通信；若沿用带 BOM 的 UTF8Encoding，
# 管道首行会被写入 U+FEFF，git hash-object 就会把路径读成「﻿.gitattributes」
$OutputEncoding = New-Object System.Text.UTF8Encoding $false
try { [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false } catch { }

if (-not $Token) { throw '缺少 token：先设置 $env:GITHUB_TOKEN，或用 -Token 传入' }

# ---------- 版本号与产物 ----------
if (-not $Ver) {
    $appPath = Join-Path $PROJ 'app\src\main\assets\www\app.js'
    $appTxt  = [IO.File]::ReadAllText($appPath, [Text.Encoding]::UTF8)
    if ($appTxt -match "var APP_VER = '([0-9.]+)'") { $Ver = $matches[1] }
    else { throw '读不到 app.js 里的 APP_VER' }
} else {
    $appPath = Join-Path $PROJ 'app\src\main\assets\www\app.js'
    $appTxt  = [IO.File]::ReadAllText($appPath, [Text.Encoding]::UTF8)
}
$tag = "v$Ver"
$apk = Join-Path $PROJ "dist\PMP-v$Ver.apk"
if (-not (Test-Path -LiteralPath $apk)) { throw "找不到安装包：$apk（先跑 .\build.ps1）" }
$apkInfo = Get-Item -LiteralPath $apk

$H = @{
    Authorization          = "Bearer $Token"
    Accept                 = 'application/vnd.github+json'
    'X-GitHub-Api-Version' = '2022-11-28'
    'User-Agent'           = 'pmp-quiz-push'
}
$api = "https://api.github.com/repos/$Owner/$Repo"

function ApiGet($uri) { Invoke-RestMethod -Uri $uri -Headers $H -Method Get -TimeoutSec 60 }
function ApiPost($uri, $json) {
    Invoke-RestMethod -Uri $uri -Method Post -Headers $H -Body $json -ContentType 'application/json; charset=utf-8' -TimeoutSec 180
}
function ApiPatch($uri, $json) {
    Invoke-RestMethod -Uri $uri -Method Patch -Headers $H -Body $json -ContentType 'application/json; charset=utf-8' -TimeoutSec 120
}

# ---------- 0. 校验 token ----------
try { $me = ApiGet 'https://api.github.com/user' } catch {
    throw "token 校验失败（可能已失效）：$($_.Exception.Message)"
}
Write-Host "[0/5] token 有效，账号：$($me.login)"

# ---------- 1. 远端基线 ----------
$ref = ApiGet "$api/git/ref/heads/$Branch"
$headSha = $ref.object.sha
$headCommit = ApiGet "$api/git/commits/$headSha"
$baseTreeSha = $headCommit.tree.sha
$remote = ApiGet "$api/git/trees/$baseTreeSha`?recursive=1"
$remoteMap = @{}
foreach ($e in $remote.tree) { if ($e.type -eq 'blob') { $remoteMap[$e.path] = $e.sha } }
Write-Host "[1/5] 远端 HEAD $($headSha.Substring(0,7))，已跟踪 blob $($remoteMap.Count) 个"

# ---------- 2. 本地跟踪文件与 blob sha ----------
# 直接用索引里的 blob sha（git ls-files -s 的第一列），等价于 hash-object，
# 但不必把 120 条路径回灌给 git 的 stdin——PowerShell 5.1 管道会给首行加 U+FEFF，
# 会让 git 把第一条路径读成「﻿.gitattributes」而整批失败。
$files = @()
$blobShas = @()
foreach ($ln in @(& git -C $PROJ ls-files -s)) {
    $ln = $ln.Trim().TrimStart([char]0xFEFF)
    if ($ln -match '^\d{6} ([0-9a-f]{40}) \d\t(.+)$') {
        $blobShas += $Matches[1]
        $files += $Matches[2]
    }
}
if ($files.Count -eq 0) { throw 'git ls-files 为空，检查是否在项目根执行' }
if ($blobShas.Count -ne $files.Count) { throw "blob 数量不匹配：$($blobShas.Count) vs $($files.Count)" }

$treeItems = @()
$changed = 0
$total = 0
for ($i = 0; $i -lt $files.Count; $i++) {
    $p = ($files[$i] -replace '\\', '/')
    $sha = $blobShas[$i]
    if ($remoteMap[$p] -ne $sha) {
        $total++
        if ($DryRun) {
            Write-Host "    [dry] 变更 $p"
        } else {
            $bytes = [IO.File]::ReadAllBytes((Join-Path $PROJ $p))
            $body = (@{ content = [Convert]::ToBase64String($bytes); encoding = 'base64' } | ConvertTo-Json -Compress)
            $blob = ApiPost "$api/git/blobs" $body
            $treeItems += (@{ path = $p; mode = '100644'; type = 'blob'; sha = $blob.sha })
        }
        $changed++
    }
}
# 远端有、本地已删（被 .gitignore 前的历史文件）→ 从 tree 里剔除
foreach ($rp in $remoteMap.Keys) {
    if (-not ($files -contains $rp)) {
        $treeItems += (@{ path = $rp; mode = '100644'; type = 'blob'; sha = $null })
        $changed++
        if (-not $DryRun) { Write-Host "    - 删除 $rp" }
    }
}
Write-Host "[2/5] 待更新文件 $changed 个（本地跟踪 $($files.Count) 个）"

if ($DryRun) { Write-Host "dry-run 结束"; return }

if ($changed -eq 0) {
    Write-Host '[3/5] 源码无变化，跳过 commit'
    $newSha = $headSha
} else {
    # ---------- 3. 建 tree 与 commit ----------
    $itemsJson = ($treeItems | ForEach-Object { $_ | ConvertTo-Json -Compress }) -join ','
    $treeBody = '{"base_tree":"' + $baseTreeSha + '","tree":[' + $itemsJson + ']}'
    $newTree = ApiPost "$api/git/trees" $treeBody

    if (-not $Message) {
        $Message = "v$Ver 源码与安装包同步`n`n安装包：dist/PMP-v$Ver.apk（$([math]::Round($apkInfo.Length/1KB)) KB）"
    }
    $commitBody = (@{ message = $Message; tree = $newTree.sha; parents = @($headSha) } | ConvertTo-Json -Compress)
    $newCommit = ApiPost "$api/git/commits" $commitBody
    $newSha = $newCommit.sha

    # ---------- 4. 移动分支 ----------
    ApiPatch "$api/git/refs/heads/$Branch" (@{ sha = $newSha; force = $true } | ConvertTo-Json -Compress) > $null
    Write-Host "[3/5] 已提交 $($newSha.Substring(0,7))，分支 $Branch 已前移"
}

if ($SkipRelease) {
    Write-Host '[4/5] -SkipRelease：跳过 Release'
    Write-Host "完成：$tag 源码已同步"
    return
}

# ---------- 5. Release + APK 资产 ----------
$rel = $null
try { $rel = ApiGet "$api/releases/tags/$tag" } catch { $rel = $null }
if (-not $rel) {
    # 从 app.js 的 VERSIONS 里抽当前版本的标题与要点做 Release 说明
    $seg = [regex]::Match($appTxt, "\{v:'" + [regex]::Escape($Ver) + "'.*?\]\}", 'Singleline').Value
    $notes = @()
    if ($seg) {
        $strs = [regex]::Matches($seg, "'([^']{4,})'") | ForEach-Object { $_.Groups[1].Value }
        foreach ($s in $strs) { $notes += "- $s" }
    }
    $relBody = "PMP 刷题 $tag`n`n" + ($notes -join "`n")
    $relBody += "`n`n安装包：``PMP-v$Ver.apk``（$([math]::Round($apkInfo.Length/1KB)) KB）`n源码与题库同步自本地 main。"
    $relJson = (@{
        tag_name         = $tag
        target_commitish = $newSha
        name             = "PMP 刷题 $tag"
        body             = $relBody
        draft            = $false
        prerelease       = $false
    } | ConvertTo-Json -Compress)
    $rel = ApiPost "$api/releases" $relJson
    Write-Host "[4/5] Release $tag 已创建（id $($rel.id)）"
} else {
    Write-Host "[4/5] Release $tag 已存在（id $($rel.id)），复用"
}

# 已存在同名资产先删，避免 422
foreach ($a in $rel.assets) {
    if ($a.name -eq "PMP-v$Ver.apk") {
        Invoke-RestMethod -Uri "$api/releases/assets/$($a.id)" -Method Delete -Headers $H -TimeoutSec 60
        Write-Host "    删除同名旧资产 $($a.name)"
    }
}
$upUrl = "https://uploads.github.com/repos/$Owner/$Repo/releases/$($rel.id)/assets?name=" + [uri]::EscapeDataString("PMP-v$Ver.apk")

# 上传：先试 .NET。uploads.github.com 在部分网络下会让 SslStream 收到
# "unexpected EOF or 0 bytes from the transport stream"，此时改用 curl.exe
# （必须带 --ssl-no-revoke，否则 Schannel 报 CRYPT_E_REVOKED / OFFLINE）
$asset = $null
try {
    $asset = Invoke-RestMethod -Uri $upUrl -Method Post -Headers $H -InFile $apk `
        -ContentType 'application/vnd.android.package-archive' -TimeoutSec 600
} catch {
    Write-Host "    .NET 上传失败（$($_.Exception.Message)），改用 curl.exe 重试"
    $curl = (Get-Command curl.exe -ErrorAction SilentlyContinue).Source
    if (-not $curl) { throw '上传失败，且系统里找不到 curl.exe' }
    $json = & $curl -sS --ssl-no-revoke -X POST `
        -H "Authorization: Bearer $Token" `
        -H 'Accept: application/vnd.github+json' `
        -H 'X-GitHub-Api-Version: 2022-11-28' `
        -H 'Expect:' `
        -H 'Content-Type: application/vnd.android.package-archive' `
        --data-binary "@$apk" $upUrl 2>&1
    try { $asset = $json | ConvertFrom-Json } catch { $asset = $null }
    if (-not $asset -or -not $asset.id) { throw "curl 上传失败：$json" }
}
if ($asset.size -ne $apkInfo.Length) {
    throw "上传后体积不一致：远端 $($asset.size) B / 本地 $($apkInfo.Length) B"
}
Write-Host "[5/5] 资产已上传：$($asset.name)  $([math]::Round($asset.size/1KB)) KB  digest=$($asset.digest)"

Write-Host ''
Write-Host "完成 ✔  $tag"
Write-Host "  仓库：https://github.com/$Owner/$Repo"
Write-Host "  发布：$($rel.html_url)"
Write-Host "  安装包：$($asset.browser_download_url)"
