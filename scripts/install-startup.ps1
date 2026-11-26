$startupFolder = [System.Environment]::GetFolderPath('Startup')
$shortcutPath = Join-Path $startupFolder 'FamilyVault.lnk'
$ws = New-Object -ComObject WScript.Shell
$sc = $ws.CreateShortcut($shortcutPath)
$sc.TargetPath = 'wscript.exe'
$sc.Arguments = '"d:\OneDrive\Documents\PDM\scripts\start-silent.vbs"'
$sc.WorkingDirectory = 'd:\OneDrive\Documents\PDM\scripts'
$sc.Description = 'FamilyVault Background Service'
$sc.Save()
Write-Output "Startup shortcut verified: $(Test-Path $shortcutPath)"
