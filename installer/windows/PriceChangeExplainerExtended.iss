#define MyAppName "Price Change Explainer Extended"
#define MyAppVersion "1.0.0"
#define MyAppPublisher "Randicor Epic Sdn Bhd - Capstone Scenario 2"
#define MyAppExeName "launch.ps1"

[Setup]
AppId={{8C05B8C2-62EF-4B89-A0CF-4F1B1D7A21D4}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={autopf}\Price Change Explainer Extended
DefaultGroupName={#MyAppName}
OutputDir=..\output
OutputBaseFilename=PriceChangeExplainerExtended-Setup-{#MyAppVersion}
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
ArchitecturesInstallIn64BitMode=x64
PrivilegesRequired=admin
UninstallDisplayIcon={app}\runtime\node.exe
LicenseFile=..\..\LICENSE

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; GroupDescription: "Additional shortcuts:"; Flags: unchecked

[Files]
Source: "payload\*"; DestDir: "{app}"; Flags: recursesubdirs createallsubdirs ignoreversion

[Icons]
Name: "{group}\Start Price Change Explainer Extended"; Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\launch.ps1"""; WorkingDir: "{app}"
Name: "{group}\Stop Price Change Explainer Extended"; Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\stop.ps1"""; WorkingDir: "{app}"
Name: "{autodesktop}\Price Change Explainer Extended"; Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\launch.ps1"""; WorkingDir: "{app}"; Tasks: desktopicon

[Run]
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\launch.ps1"""; Description: "Start Price Change Explainer Extended"; Flags: postinstall nowait skipifsilent

[Code]
procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
var
  PidFile: String;
  PidText: String;
  ResultCode: Integer;
begin
  if CurUninstallStep = usUninstall then
  begin
    PidFile := ExpandConstant('{userappdata}\PriceChangeExplainerExtended\server.pid');
    if FileExists(PidFile) then
    begin
      if LoadStringFromFile(PidFile, PidText) then
        Exec(ExpandConstant('{sys}\taskkill.exe'), '/PID ' + Trim(PidText) + ' /T /F', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
      DeleteFile(PidFile);
    end;
  end;
  if CurUninstallStep = usPostUninstall then
  begin
    if MsgBox('Also remove the local database, administrator settings and AI key from this computer?', mbConfirmation, MB_YESNO) = IDYES then
      DelTree(ExpandConstant('{userappdata}\PriceChangeExplainerExtended'), True, True, True);
  end;
end;
