# 一键重建 PMP 刷题 APK（项目根为唯一构建真相）
# 依赖：JDK 17、Android SDK build-tools 34 / platform android-34、Node（生成题库）
# 用法：powershell -ExecutionPolicy Bypass -File build.ps1
# 说明：所有中间产物落在英文路径 C:\Android\work\pmpapp（aapt2 不支持中文路径），
#       版本号只需改下面 $VER / $VCODE 两行，Manifest 会被自动注入，产物落 dist\PMP-v<VER>.apk

$ErrorActionPreference = 'Stop'

$PROJ = Split-Path -Parent $MyInvocation.MyCommand.Path
$SDK  = 'C:\Android\sdk'
$BT   = Join-Path $SDK 'build-tools\34.0.0'
$JAR  = Join-Path $SDK 'platforms\android-34\android.jar'
$JAVA = 'C:\Android\jdk17\jdk-17.0.21.1+2\bin'
$NODE = 'C:\Users\dd\AppData\Local\Doubao\User Data\sandbox_runtime\bases\443d029cf52a32ab98529bf54f395ce1\node\node.exe'
$W    = 'C:\Android\work\pmpapp'
$SRC  = Join-Path $W 'src'
$OUT  = Join-Path $W 'build'
$DATA = Join-Path $PROJ 'app\src\main\assets\www\data'

$VER   = '6.3'      # versionName（次版本 0-9，满 9 进主版本）
$VCODE = 54         # versionCode，连续递增

$GENB = Join-Path $PROJ 'gen_bank.js'
if (-not (Test-Path $GENB)) { $GENB = Join-Path $W 'gen_bank.js' }
if (-not (Test-Path $GENB)) { throw '缺少 gen_bank.js' }
if (-not (Test-Path $NODE)) { throw "缺少 node: $NODE" }

Write-Host '[1/7] 生成题库 bank.js' -ForegroundColor Cyan
& $NODE $GENB $DATA (Join-Path $DATA 'bank.js')
if ($LASTEXITCODE -ne 0) { throw 'gen_bank failed' }

Write-Host '[2/7] 同步源码到英文目录' -ForegroundColor Cyan
robocopy (Join-Path $PROJ 'app\src') $SRC /E /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { throw "robocopy failed: $LASTEXITCODE" }
if (Test-Path $OUT) { Remove-Item $OUT -Recurse -Force }
New-Item -ItemType Directory -Path $OUT, (Join-Path $OUT 'classes'), (Join-Path $OUT 'dex'), (Join-Path $OUT 'gen') -Force | Out-Null

Write-Host '[3/7] 编译资源' -ForegroundColor Cyan
& (Join-Path $BT 'aapt2.exe') compile --dir (Join-Path $SRC 'main\res') -o (Join-Path $OUT 'compiled.zip')
if ($LASTEXITCODE -ne 0) { throw 'aapt2 compile failed' }

Write-Host "[4/7] 链接资源与清单（versionName $VER / versionCode $VCODE）" -ForegroundColor Cyan
$maniSrc = [IO.File]::ReadAllText((Join-Path $SRC 'main\AndroidManifest.xml'), [Text.Encoding]::UTF8)
$maniSrc = [regex]::Replace($maniSrc, 'android:versionCode="\d+"', ('android:versionCode="' + $VCODE + '"'))
$maniSrc = [regex]::Replace($maniSrc, 'android:versionName="[^"]*"', ('android:versionName="' + $VER + '"'))
$maniOut = Join-Path $OUT 'AndroidManifest.xml'
[IO.File]::WriteAllText($maniOut, $maniSrc, (New-Object System.Text.UTF8Encoding($false)))
& (Join-Path $BT 'aapt2.exe') link -o (Join-Path $OUT 'base.apk') -I $JAR `
    --manifest $maniOut -R (Join-Path $OUT 'compiled.zip') `
    --java (Join-Path $OUT 'gen') --min-sdk-version 24 --target-sdk-version 34 --auto-add-overlay
if ($LASTEXITCODE -ne 0) { throw 'aapt2 link failed' }

Write-Host '[5/7] 编译 Java 与 dex' -ForegroundColor Cyan
$javaFiles = @(Get-ChildItem (Join-Path $SRC 'main\java') -Recurse -Filter *.java | ForEach-Object { $_.FullName })
$javaFiles += @(Get-ChildItem (Join-Path $OUT 'gen') -Recurse -Filter *.java | ForEach-Object { $_.FullName })
Write-Host ("      java 文件 " + $javaFiles.Count + " 个")
& (Join-Path $JAVA 'javac.exe') -encoding UTF-8 -source 8 -target 8 -nowarn -bootclasspath $JAR -cp $JAR -d (Join-Path $OUT 'classes') $javaFiles
if ($LASTEXITCODE -ne 0) { throw 'javac failed' }
$env:JAVA_HOME = 'C:\Android\jdk17\jdk-17.0.21.1+2'
$env:PATH = $JAVA + ';' + $env:PATH
$classFiles = @(Get-ChildItem (Join-Path $OUT 'classes') -Recurse -Filter *.class | ForEach-Object { $_.FullName })
& (Join-Path $BT 'd8.bat') --lib $JAR --release --min-api 24 --output (Join-Path $OUT 'dex') $classFiles
if ($LASTEXITCODE -ne 0) { throw 'd8 failed' }

Write-Host '[6/7] 打包 assets 与 dex' -ForegroundColor Cyan
Add-Type -AssemblyName System.IO.Compression.FileSystem
$staged = Join-Path $OUT 'staged.apk'
Copy-Item (Join-Path $OUT 'base.apk') $staged -Force
$zip = [System.IO.Compression.ZipFile]::Open($staged, 'Update')
function Add-Entry($zip, $entryName, $srcPath) {
  $old = $zip.GetEntry($entryName)
  if ($old) { $old.Delete() }
  $e = $zip.CreateEntry($entryName, [System.IO.Compression.CompressionLevel]::Optimal)
  $s = $e.Open()
  $bytes = [System.IO.File]::ReadAllBytes($srcPath)
  $s.Write($bytes, 0, $bytes.Length)
  $s.Close()
}
Add-Entry $zip 'classes.dex' (Join-Path $OUT 'dex\classes.dex')
$www = Join-Path $SRC 'main\assets\www'
foreach ($f in Get-ChildItem $www -Recurse -File) {
  if ($f.DirectoryName -eq (Join-Path $www 'data') -and $f.Extension -eq '.json') { continue }
  $rel = $f.FullName.Substring($www.Length).TrimStart('\').Replace('\', '/')
  Add-Entry $zip ('assets/www/' + $rel) $f.FullName
}
$zip.Dispose()

Write-Host '[7/7] 对齐与签名' -ForegroundColor Cyan
& (Join-Path $BT 'zipalign.exe') -f 4 $staged (Join-Path $OUT 'aligned.apk')
if ($LASTEXITCODE -ne 0) { throw 'zipalign failed' }
$ks = Join-Path $W 'debug.keystore'
& (Join-Path $BT 'apksigner.bat') sign --ks $ks --ks-key-alias pmpquiz `
    --ks-pass pass:pmpquiz123 --key-pass pass:pmpquiz123 `
    --out (Join-Path $OUT "PMP-v$VER.apk") (Join-Path $OUT 'aligned.apk')
if ($LASTEXITCODE -ne 0) { throw 'apksigner failed' }
& (Join-Path $BT 'apksigner.bat') verify (Join-Path $OUT "PMP-v$VER.apk")
if ($LASTEXITCODE -ne 0) { throw 'apksigner verify failed' }

New-Item -ItemType Directory -Force (Join-Path $PROJ 'dist') | Out-Null
$dst = Join-Path $PROJ "dist\PMP-v$VER.apk"
Copy-Item (Join-Path $OUT "PMP-v$VER.apk") $dst -Force
$apk = Get-Item -LiteralPath $dst
Write-Host ("完成 → dist\{0}  {1:N0} KB" -f $apk.Name, ($apk.Length / 1024)) -ForegroundColor Green




