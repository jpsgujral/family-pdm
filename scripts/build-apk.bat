@echo off
setlocal
cd /d "d:\OneDrive\Documents\PDM"

echo [1/3] Building web app and syncing Capacitor Android...
call npm run android:sync
if errorlevel 1 (
  echo Build/sync failed!
  pause
  exit /b 1
)

echo [2/3] Building Debug APK via Gradle...
set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
cd /d "d:\OneDrive\Documents\PDM\client\android"
call gradlew.bat assembleDebug --no-daemon
if errorlevel 1 (
  echo Gradle APK build failed!
  pause
  exit /b 1
)

echo [3/3] Copying APK to output folder and opening...
if not exist "d:\OneDrive\Documents\PDM\client\android\app\build\outputs\apk\debug" mkdir "d:\OneDrive\Documents\PDM\client\android\app\build\outputs\apk\debug"
copy /Y "%LOCALAPPDATA%\FamilyVaultAndroidBuild\app\outputs\apk\debug\app-debug.apk" "d:\OneDrive\Documents\PDM\client\android\app\build\outputs\apk\debug\app-debug.apk"
explorer "d:\OneDrive\Documents\PDM\client\android\app\build\outputs\apk\debug"
pause
