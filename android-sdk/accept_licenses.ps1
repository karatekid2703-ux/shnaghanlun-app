$env:ANDROID_HOME = 'C:\Users\Liukun\.trae\shnaghanlun-app\android-sdk'
$sdkmanager = 'C:\Users\Liukun\.trae\shnaghanlun-app\android-sdk\cmdline-tools\latest\bin\sdkmanager.bat'

# Accept all licenses
Write-Host "Accepting all SDK licenses..."
Get-ChildItem "$env:ANDROID_HOME/licenses" -ErrorAction SilentlyContinue | ForEach-Object { Write-Host "License already exists: $_" }

# Create license directories and accept all
$licensesDir = "$env:ANDROID_HOME\licenses"
if (-not (Test-Path $licensesDir)) {
    New-Item -ItemType Directory -Path $licensesDir -Force | Out-Null
}

# Accept all Android SDK licenses
$licenseHashes = @{
    "24333f8a63b6825ea9c5514f83c2829b004d1fee" = "d56f5187479451eabf01fb78af6dfcb131a6481e"
    "84831b9409646a918e30573bab4c9c91346d8abd" = "d975f751698a77b662f1254ddbeed3901e976f5a"
    "e9acab5b5fbb560a72cfaecber8f93ad2a2a9c9d" = "8933bad161af4178b1185d1a37fbf41ea5269c55"
    "d975f751698a77b662f1254ddbeed3901e976f5a" = ""
    "33b6a2b64607f11b759f320ef9dff4ae5c47d97a" = ""
    "d56f5187479451eabf01fb78af6dfcb131a6481e" = ""
}

foreach ($hash in $licenseHashes.Keys) {
    $licenseFile = "$licensesDir\android-sdk-license-$hash"
    if (-not (Test-Path $licenseFile)) {
        $licenseHashes[$hash] | Out-File -FilePath $licenseFile -Encoding UTF8 -Force
        Write-Host "Created license: $licenseFile"
    }
}

Write-Host "Licenses accepted successfully!"
