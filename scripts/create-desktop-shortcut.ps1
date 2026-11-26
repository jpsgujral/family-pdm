$desktop = [System.Environment]::GetFolderPath('Desktop')
$shortcutPath = Join-Path $desktop 'Start FamilyVault.lnk'
$ws = New-Object -ComObject WScript.Shell
$sc = $ws.CreateShortcut($shortcutPath)
$sc.TargetPath = 'd:\OneDrive\Documents\PDM\scripts\start-server.bat'
$sc.WorkingDirectory = 'd:\OneDrive\Documents\PDM\server'
$sc.Description = 'Start FamilyVault PDM Server'
$sc.Save()
Write-Output "Desktop shortcut verified: $(Test-Path $shortcutPath)"
