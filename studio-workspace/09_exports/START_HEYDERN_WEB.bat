@echo off
chcp 65001 >nul
title HEYDERN — LANCEMENT 1-CLIC STUDIO COMPLET (WEB + PONT PC 8765 + OLLAMA)
echo ============================================================================
echo   HEYDERN — AI Video, Streaming ^& Business Studio
echo   Demarrage en 1 clic (Serveur Local + Ollama qwen3:8b + Pont PC 8765)
echo ============================================================================
set OLLAMA_MODELS=E:\Ollama\models
if exist "E:\Ollama\models" start "HEYDERN Ollama" /min cmd /c "ollama serve"
if exist "E:\PC_Bridge\pc_control_bridge.py" start "HEYDERN PC Bridge 8765" /min cmd /c "python E:\PC_Bridge\pc_control_bridge.py"
if not exist "node_modules" call npm install
start "HEYDERN Browser" cmd /c "timeout /t 4 /nobreak >nul && start http://127.0.0.1:3000"
call npm run dev
pause
