# Makhzan desktop

An Electron shell around the same web build, packaged as a Windows installer and
a portable `.exe`. It loads the app from a local HTTP server on 127.0.0.1 so the
client-side router keeps working, and reads the API URL from configuration so one
build can point at any deployment.

## Where the API URL comes from

In order:

1. the `MAKHZAN_API_URL` environment variable
2. `config.json` next to the executable (see `config.example.json`), or in the
   user data folder (`%APPDATA%\Makhzan\config.json` on Windows)
3. `http://localhost:5000`, the API's development default

## Running it locally

```bash
# from the repository root
npm install && npm run build

cd desktop
npm install
npm start
```

## Building the Windows packages

The Windows build runs on a Windows runner, not cross-compiled:

```bash
cd desktop
npm install
npm run dist:win
```

Output lands in `desktop/release/`: an NSIS installer and a portable executable.
`.github/workflows/desktop.yml` does exactly this on `windows-latest` and
attaches both files to a GitHub release when a tag starting with `v` is pushed.
