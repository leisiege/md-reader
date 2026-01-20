@echo off
echo 正在清除 Windows 图标缓存...

taskkill /f /im explorer.exe
timeout /t 2 /nobreak >nul

del /f /s /q /a "%userprofile%\AppData\Local\IconCache.db"
del /f /s /q /a "%userprofile%\AppData\Local\Microsoft\Windows\Explorer\*.db"

echo 图标缓存已清除，正在重启 Explorer...
start explorer.exe

echo 完成！请检查文件图标是否更新。
pause
