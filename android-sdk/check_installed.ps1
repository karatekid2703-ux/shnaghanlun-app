$env:ANDROID_HOME = 'C:\Users\Liukun\.trae\shnaghanlun-app\android-sdk'
$sdkmanager = 'C:\Users\Liukun\.trae\shnaghanlun-app\android-sdk\cmdline-tools\latest\bin\sdkmanager.bat'

Write-Host "Checking installed components..."
& $sdkmanager '--list_installed'
