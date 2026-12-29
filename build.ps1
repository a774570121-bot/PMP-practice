# 一键重建 PMP 刷题 APK
# 依赖：JDK 17、Android SDK(build-tools 34 + platform 34)，路径见下方变量
# 用法：powershell -ExecutionPolicy Bypass -File build.ps1

$ErrorActionPreference = 'Stop'

$proj    = Split-Path -Parent $MyInvocation.MyCommand.Path
$jdk     = "C:\Android\jdk17\jdk-17.0.21.1+2"
$sdk     = "C:\Android\sdk"
$bt      = "$sdk\build-tools\34.0.0"
$androidJar = "$sdk\platforms\android-34\android.jar"
$work    = "C:\Android\work\pmpapp"      # 纯英文路径（aapt2 不支持中文路径）
$ks      = "$work\debug.keystore"
$ksPass  = "pmpquiz123"

$env:JAVA_HOME = $jdk
$env:Path = "$jdk\bin;$env:Path"

$need = @("$bt\aapt2.exe", "$bt\d8.bat", "$bt\zipalign.exe", "$bt\apksigner.bat", $androidJar)
foreach ($p in $need) {
  if (-not (Test-Path $p)) { throw "缺少构建组件: $p" }
}

# 1. 数据：4 个 JSON 合并为 bank.js
Write-Host "[1/7] 合并题库…" -ForegroundColor Cyan
$dataDir = "$proj\app\src\main\assets\www\data"
$all = @()
foreach ($f in 'bank_p.json', 'bank_r1.json', 'bank_r2.json', 'bank_b.json', 'bank_en.json', 'bank_sg.json', 'bank_pp.json', 'bank_ts.json', 'bank_ol.json', 'bank_br.json') {
  $fp = "$dataDir\$f"
  if (Test-Path $fp) { $all += Get-Content -LiteralPath $fp -Raw -Encoding UTF8 | ConvertFrom-Json }
}
$bankJs = "window.BANK=" + (ConvertTo-Json $all -Depth 6 -Compress) + ";"
$zhJs = "window.BANK_ZH={};"
$zhPath = "$dataDir\bank_zh.json"
if (Test-Path $zhPath) {
  $zh = Get-Content -LiteralPath $zhPath -Raw -Encoding UTF8 | ConvertFrom-Json
  $zhJs = "window.BANK_ZH=" + (ConvertTo-Json $zh -Depth 6 -Compress) + ";"
  Write-Host "      中文译文 $((($zh.PSObject.Properties) | Measure-Object).Count) 条"
}
[IO.File]::WriteAllText("$dataDir\bank.js", $bankJs + "`n" + $zhJs, (New-Object System.Text.UTF8Encoding($false)))
Write-Host "      共 $($all.Count) 题"

# 2. 同步到英文工作目录
Write-Host "[2/7] 同步源码…" -ForegroundColor Cyan
if (Test-Path $work) { Remove-Item "$work\src" -Recurse -Force -ErrorAction SilentlyContinue }
New-Item -ItemType Directory -Force $work | Out-Null
Copy-Item "$proj\app\src" "$work\src" -Recurse -Force
New-Item -ItemType Directory -Force "$work\build\gen", "$work\build\classes", "$work\build\dex" | Out-Null

# 3. 资源编译
Write-Host "[3/7] 编译资源…" -ForegroundColor Cyan
& "$bt\aapt2.exe" compile --dir "$work\src\main\res" -o "$work\build\compiled.zip"

# 4. 资源链接（注意：不带 -A，assets 稍后手动写入正斜杠路径）
Write-Host "[4/7] 链接资源与清单…" -ForegroundColor Cyan
& "$bt\aapt2.exe" link -o "$work\build\base.apk" -I $androidJar `
    --manifest "$work\src\main\AndroidManifest.xml" -R "$work\build\compiled.zip" `
    --java "$work\build\gen" --auto-add-overlay --min-sdk-version 24 --target-sdk-version 34

# 5. Java 编译 + dex
Write-Host "[5/7] 编译 Java 与 dex…" -ForegroundColor Cyan
& javac -encoding UTF-8 -source 8 -target 8 -nowarn -bootclasspath $androidJar `
    -d "$work\build\classes" `
    "$work\src\main\java\com\pmpquiz\app\MainActivity.java" `
    "$work\build\gen\com\pmpquiz\app\R.java"
$classes = (Get-ChildItem "$work\build\classes" -Recurse -Filter '*.class').FullName
& java -cp "$bt\lib\d8.jar" com.android.tools.r8.D8 --lib $androidJar --min-api 24 --output "$work\build\dex" $classes

# 6. 打包 assets + dex
Write-Host "[6/7] 打包 assets…" -ForegroundColor Cyan
Copy-Item "$work\build\base.apk" "$work\build\staged.apk" -Force
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open("$work\build\staged.apk", 'Update')
[System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
  $zip, "$work\build\dex\classes.dex", "classes.dex",
  [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
$www = "$work\src\main\assets\www"
Get-ChildItem $www -Recurse -File | Where-Object { $_.Extension -ne '.json' } | ForEach-Object {
  $rel = $_.FullName.Substring($www.Length + 1).Replace('\', '/')
  $name = "assets/www/$rel"
  $e = $zip.GetEntry($name); if ($e) { $e.Delete() }
  [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
    $zip, $_.FullName, $name, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
}
$zip.Dispose()

# 7. 对齐 + 签名
Write-Host "[7/7] 对齐与签名…" -ForegroundColor Cyan
& "$bt\zipalign.exe" -f -p 4 "$work\build\staged.apk" "$work\build\aligned.apk"

if (-not (Test-Path $ks)) {
  & keytool -genkeypair -keystore $ks -alias pmpquiz -storepass $ksPass -keypass $ksPass `
      -keyalg RSA -keysize 2048 -validity 10950 `
      -dname "CN=PMP Quiz, OU=Dev, O=PMPQuiz, L=Shenzhen, ST=Guangdong, C=CN"
}
& "$bt\apksigner.bat" sign --ks $ks --ks-pass "pass:$ksPass" --key-pass "pass:$ksPass" `
    --ks-key-alias pmpquiz --v1-signing-enabled true --v2-signing-enabled true `
    --out "$work\build\pmp-quiz-signed.apk" "$work\build\aligned.apk"
& "$bt\apksigner.bat" verify "$work\build\pmp-quiz-signed.apk"

New-Item -ItemType Directory -Force "$proj\dist" | Out-Null
Copy-Item "$work\build\pmp-quiz-signed.apk" "$proj\dist\PMP刷题-v1.9.apk" -Force
$size = [math]::Round((Get-Item "$proj\dist\PMP刷题-v1.9.apk").Length / 1KB, 1)
Write-Host "完成 → dist\PMP刷题-v1.9.apk ($size KB)" -ForegroundColor Green
