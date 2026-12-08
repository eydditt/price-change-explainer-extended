@echo off
setlocal
echo Scenario 2 public-release cleanup
echo This moves the old dependency backup OUTSIDE the project and removes obsolete patch notes.
echo It does not delete .env, data, node_modules, backups, or the current package-lock.json.
echo.

if exist "security-backup" (
  if exist "..\price-change-explainer-extended-security-backup" (
    echo Backup destination already exists. Move "security-backup" outside this project manually.
  ) else (
    move "security-backup" "..\price-change-explainer-extended-security-backup"
  )
)

for %%F in (
  "APPLY_FIX.txt"
  "APPLY_SCENARIO2_CORRECTION.txt"
  "APPLY_SCENARIO2_LINT_TYPECHECK_FIX.txt"
  "APPLY_SCENARIO2_MERGED_BOM_FIX.txt"
  "APPLY_SCENARIO2_NUXT_TSCONFIG_FIX.txt"
  "APPLY_SCENARIO2_SOURCE_REVIEW.md"
) do (
  if exist %%F del /q %%F
)

echo.
echo Cleanup finished. Review git status and staged files before committing.
endlocal
