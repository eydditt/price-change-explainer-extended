# Windows installer build

The installer is built on Windows with Node.js 22.13+ and Inno Setup 6.

1. Install the project dependencies with `npm install`.
2. Install Inno Setup 6.
3. Open PowerShell in the repository root.
4. Run `powershell -ExecutionPolicy Bypass -File .\installer\windows\build-windows.ps1`.
5. The setup file is written to `installer\output\PriceChangeExplainerExtended-Setup-1.0.0.exe`.

The installer bundles the Node.js runtime and Nuxt production output. It does not bundle `.env`, a database, supplier accounts, a real AI key or the full lecturer data. On first launch, the local setup wizard creates the administrator and asks the user to test and save their own AI key. The built-in three-product sample can be selected. Local database and settings are stored under `%APPDATA%\PriceChangeExplainerExtended`, outside the installation directory.

The Inno Setup script is a build configuration. A Windows build, antivirus scan, clean-machine install, first-run wizard and uninstall/data-retention test must be completed before describing the installer as verified or attaching it to a public Release.
