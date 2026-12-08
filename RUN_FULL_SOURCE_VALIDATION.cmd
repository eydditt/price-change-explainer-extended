@echo off
setlocal
cd /d "%~dp0"
title Scenario 2 - Full Lecturer Source Validation

echo ============================================================
echo SCENARIO 2 - FULL LECTURER DATA VALIDATION
echo ============================================================
echo This creates a separate validation database.
echo It does NOT overwrite the Scenario 2 application database.
echo It reads the original Capstone1_student files only.
echo.

set "SOURCE_ROOT=%~dp0..\Capstone1_student"
if not exist "%SOURCE_ROOT%\exports\SAP_EXPORT_BOM.csv" (
  echo ERROR: Could not find the original lecturer exports:
  echo "%SOURCE_ROOT%\exports"
  echo.
  echo Expected sibling folder: Capstone1_student
  pause
  exit /b 1
)
if not exist "%SOURCE_ROOT%\company_files\Old Product Bom" (
  echo ERROR: Could not find the Old Product Bom folder:
  echo "%SOURCE_ROOT%\company_files\Old Product Bom"
  pause
  exit /b 1
)
if not exist "data" mkdir "data"
set "RUN_ID=%RANDOM%_%RANDOM%"
set "APP_DB_PATH=%CD%\data\scenario2-full-source-%RUN_ID%.sqlite"
set "APP_SETTINGS_PATH=%CD%\data\scenario2-full-source-%RUN_ID%-settings.json"
set "SOURCE_COMPANY_DIR=%SOURCE_ROOT%\company_files"

echo Source folder:
echo "%SOURCE_ROOT%"
echo.
echo Validation database:
echo "%APP_DB_PATH%"
echo.

echo [1/3] Importing all lecturer SAP exports and FY2025 workbooks...
node scripts\import-data.mjs --exports "%SOURCE_ROOT%\exports" --company "%SOURCE_ROOT%\company_files"
if errorlevel 1 goto failed

echo.
echo [2/3] Verifying database integrity and SAP baseline reproduction...
node scripts\verify-import.mjs
if errorlevel 1 goto failed

echo.
echo [3/3] Verifying all 12 products, 214 current BOM lines and all source FY2025 rows...
node scripts\verify-full-source.mjs
if errorlevel 1 goto failed

echo.
echo ============================================================
echo FULL LECTURER DATA VALIDATION PASSED
echo The original lecturer files were not modified.
echo The separate validation database is under data\
echo ============================================================
pause
exit /b 0

:failed
echo.
echo ============================================================
echo FULL SOURCE VALIDATION FAILED
echo Read the first error above and keep the validation database
echo for diagnosis. The original lecturer files were not modified.
echo ============================================================
pause
exit /b 1
