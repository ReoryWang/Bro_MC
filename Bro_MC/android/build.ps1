$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/.."
$env:JAVA_HOME='D:/MyPro/Android_Studio/jbr'
$j="$env:JAVA_HOME/bin"
$t="$pwd/.android-build/android-15"
$a="$pwd/.android-build/android-35/android.jar"
$b="$pwd/.android-build/$([guid]::NewGuid())"
New-Item -ItemType Directory -Path "$b/assets","$b/classes" | Out-Null
Copy-Item index.html,css,js,texture -Destination "$b/assets" -Recurse
function Check-Result {if($LASTEXITCODE){throw "Build error $LASTEXITCODE"}}
& "$t/aapt2.exe" compile --dir android/res -o "$b/res.zip"
Check-Result
& "$t/aapt2.exe" link -I $a --manifest android/AndroidManifest.xml -o "$b/base.apk" "$b/res.zip"
Check-Result
& "$j/javac.exe" -encoding UTF-8 --release 8 -classpath $a -d "$b/classes" android/Game.java
Check-Result
& "$j/jar.exe" cf "$b/code.jar" -C "$b/classes" .
Check-Result
& "$j/java.exe" -cp "$t/lib/d8.jar" com.android.tools.r8.D8 --lib $a --min-api 26 --output $b "$b/code.jar"
Check-Result
& "$j/jar.exe" uf "$b/base.apk" -C $b classes.dex -C $b assets
Check-Result
& "$t/zipalign.exe" -f 4 "$b/base.apk" "$b/aligned.apk"
Check-Result
$out='dist/MINEBRO-Demo.apk'
& "$j/java.exe" -jar "$t/lib/apksigner.jar" sign --ks "$env:USERPROFILE/.android/debug.keystore" --ks-pass pass:android --v4-signing-enabled false --out $out "$b/aligned.apk"
Check-Result
& "$j/java.exe" -jar "$t/lib/apksigner.jar" verify --verbose $out
Check-Result
& "$t/zipalign.exe" -c 4 $out
Check-Result
& "$t/aapt.exe" dump badging $out | Select-Object -First 8
Get-Item $out | Select-Object Length
