@echo off
setlocal
cd /d "d:\OneDrive\Documents\PDM"

echo [1/2] Syncing latest web app to Android project...
call npm run android:sync
if errorlevel 1 (
  echo Sync failed!
  pause
  exit /b 1
)

echo [2/2] Opening Android Studio...
call npm run android:open
pause
