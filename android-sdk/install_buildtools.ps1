$env:ANDROID_HOME = 'C:\Users\Liukun\.trae\shnaghanlun-app\android-sdk'
$sdkmanager = 'C:\Users\Liukun\.trae\shnaghanlun-app\android-sdk\cmdline-tools\latest\bin\sdkmanager.bat'

Write-Host "Installing build-tools;34.0.0..."
& $sdkmanager 'build-tools;34.0.0'

Write-Host "Done!"
Write-Host "Verifying installation..."
& $sdkmanager '--list_installed'
