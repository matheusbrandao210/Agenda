@echo off
title Agenda da equipe
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto semnode

node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)"
if errorlevel 1 goto nodevelho

if not exist "server\node_modules" (
  echo Instalando dependencias do servidor, aguarde...
  pushd server
  call npm install
  if errorlevel 1 goto falha
  popd
)

if not exist "client\node_modules" (
  echo Instalando dependencias da interface, aguarde...
  pushd client
  call npm install
  if errorlevel 1 goto falha
  popd
)

echo Iniciando a agenda...
start "Agenda - Servidor (nao feche)" cmd /k "cd /d %~dp0server && npm start"
start "Agenda - Interface (nao feche)" cmd /k "cd /d %~dp0client && npm run dev"

timeout /t 7 >nul
start http://localhost:5173
echo.
echo A agenda abriu no navegador. Para encerrar, feche as duas janelas pretas.
echo Usuarios de teste (senha 123456): diretor@exemplo.com, ana@exemplo.com, bruno@exemplo.com
pause
exit /b 0

:semnode
echo Node.js nao encontrado.
echo Instale a versao LTS em https://nodejs.org e de dois cliques neste arquivo de novo.
pause
exit /b 1

:nodevelho
echo Seu Node.js e antigo. Este projeto precisa da versao 22 ou superior.
echo Instale a versao LTS em https://nodejs.org e tente de novo.
pause
exit /b 1

:falha
echo.
echo Falha ao instalar as dependencias. Veja a mensagem de erro acima.
pause
exit /b 1
