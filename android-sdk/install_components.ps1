$env:ANDROID_HOME = 'C:\Users\Liukun\.trae\shnaghanlun-app\android-sdk'
$sdkmanager = 'C:\Users\Liukun\.trae\shnaghanlun-app\android-sdk\cmdline-tools\latest\bin\sdkmanager.bat'

Write-Host "Installing platform-tools..."
& $sdkmanager 'platform-tools'

Write-Host "Installing platforms;android-34..."
& $sdkmanager 'platforms;android-34'

Write-Host "Installing build-tools;34.0.0..."
& $sdkmanager 'build-tools;34.0.0'

Write-Host "All SDK components installed successfully!"
Write-Host "Installed components:"
& $sdkmanager '--list_installed'
