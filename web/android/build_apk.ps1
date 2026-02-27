$env:ANDROID_HOME = 'C:\Users\Liukun\.trae\shnaghanlun-app\android-sdk'
$androidDir = 'C:\Users\Liukun\.trae\shnaghanlun-app\web\android'

Write-Host "Building APK..."
Set-Location $androidDir
& "$androidDir\gradlew.bat" assembleDebug

Write-Host "Build completed!"
