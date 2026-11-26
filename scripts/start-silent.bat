@echo off
REM FamilyVault PDM - Silent Background Launcher
cd /d "d:\OneDrive\Documents\PDM\server"
start /B "FamilyVault" "C:\Program Files\nodejs\node.exe" dist/index.js > "d:\OneDrive\Documents\PDM\server\server.log" 2>&1
