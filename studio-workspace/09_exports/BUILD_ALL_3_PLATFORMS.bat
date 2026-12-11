@echo off
chcp 65001 >nul
title HEYDERN — COMPILATION DES 3 PLATEFORMES & GENERATION HEYDERN_RELEASE_PACKAGE.zip
echo ============================================================================
echo   HEYDERN — AI Video, Streaming ^& Business Studio
echo   BUILD MULTI-PLATEFORMES (WEB + .EXE + .APK) + ARCHIVE FINALE ZIP
echo   Dossier Cible : E:\HEYDERN-STUDIO\ (ou dossier projet courant)
echo ============================================================================
echo.

if not exist "dist-releases\webapp" mkdir "dist-releases\webapp"
if not exist "dist-releases\windows" mkdir "dist-releases\windows"
if not exist "dist-releases\android" mkdir "dist-releases\android"
if not exist "dist-releases\scripts" mkdir "dist-releases\scripts"

echo [1/5] Verification des dependances Node.js...
call npm install
if errorlevel 1 (
  echo [ERREUR] npm install a echoue.
  pause
  exit /b 1
)

echo.
echo [2/5] Compilation 1/3 : WEB APP PWA (dist-releases\webapp\)...
call npm run build
if exist "dist" (
  xcopy /E /I /Y "dist" "dist-releases\webapp" >nul
  echo   -> OK : Web App PWA copiee dans dist-releases\webapp\
)

echo.
echo [3/5] Compilation 2/3 : WINDOWS DESKTOP .EXE Electron (dist-releases\windows\)...
call npm list electron >nul 2>&1 || call npm install -D electron electron-builder
call npx electron-builder --win nsis portable --config electron-builder.json
if exist "release" (
  xcopy /E /I /Y "release" "dist-releases\windows" >nul
)
echo   -> OK : Installateur ^& Portable Windows .EXE dans dist-releases\windows\

echo.
echo [4/5] Compilation 3/3 : MOBILE ANDROID .APK Capacitor (dist-releases\android\)...
call npm list @capacitor/core >nul 2>&1 || call npm install @capacitor/core @capacitor/android
call npm list @capacitor/cli >nul 2>&1 || call npm install -D @capacitor/cli
if not exist "android" (
  call npx cap add android
)
if exist "android-template\AndroidManifest.xml" (
  copy /Y "android-template\AndroidManifest.xml" "android\app\src\main\AndroidManifest.xml" >nul
)
call npx cap sync android
if exist "android\gradlew.bat" (
  pushd android
  call gradlew.bat assembleDebug
  popd
  if exist "android\app\build\outputs\apk\debug\app-debug.apk" (
    copy /Y "android\app\build\outputs\apk\debug\app-debug.apk" "dist-releases\android\HEYDERN.apk" >nul
    echo   -> OK : APK Android genere dans dist-releases\android\HEYDERN.apk
  ) else (
    echo   -> INFO : Projet Android synchronise dans android\ (ouvrable dans Android Studio : npx cap open android)
  )
) else (
  echo   -> INFO : Ouvrez Android Studio avec "npx cap open android" pour signer l'APK final.
)

echo.
echo [5/5] Generation des scripts 1-Clic et compression HEYDERN_RELEASE_PACKAGE.zip...
if exist "studio-workspace\09_exports\START_HEYDERN_WEB.bat" copy /Y "studio-workspace\09_exports\START_HEYDERN_WEB.bat" "dist-releases\scripts\START_HEYDERN_WEB.bat" >nul
if exist "studio-workspace\09_exports\INSTALL_HEYDERN_PC.bat" copy /Y "studio-workspace\09_exports\INSTALL_HEYDERN_PC.bat" "dist-releases\scripts\INSTALL_HEYDERN_PC.bat" >nul
if exist "studio-workspace\09_exports\Lancer_HEYDERN_Bridge.bat" copy /Y "studio-workspace\09_exports\Lancer_HEYDERN_Bridge.bat" "dist-releases\scripts\Lancer_HEYDERN_Bridge.bat" >nul
if exist "README.md" copy /Y "README.md" "dist-releases\README_HEYDERN.md" >nul
powershell -NoProfile -Command "Compress-Archive -Path 'dist-releases\webapp','dist-releases\windows','dist-releases\android','dist-releases\scripts','dist-releases\README_HEYDERN.md' -DestinationPath 'dist-releases\HEYDERN_RELEASE_PACKAGE.zip' -Force"

echo.
echo ============================================================================
echo   TERMINE ! VERIFIEZ LES SORTIES FINALES :
echo   - dist-releases\webapp\
echo   - dist-releases\windows\ (HEYDERN Setup.exe ^& HEYDERN-Portable.exe)
echo   - dist-releases\android\ (HEYDERN.apk)
echo   - dist-releases\HEYDERN_RELEASE_PACKAGE.zip (Archive Generale)
echo ============================================================================
pause
