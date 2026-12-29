#!/bin/bash
# installs on Windows without questions, opens the app, runs the bike shop
set -e; mkdir -p shots; echo "a95d1ef560ec9a480ab938d1fceb83e75c1233ebcbbaa794ddb9837ffdfeb895  out/Pearl-ERP-One-Enterprise-Setup.exe" | sha256sum -c
cmd //c ver; powershell -c "Start-Process -Wait out/Pearl-ERP-One-Enterprise-Setup.exe -ArgumentList '/S'"; D="$(cygpath "$LOCALAPPDATA")/Programs/PEARL ERP ONE"; ls "$D"; taskkill //IM "PEARL ERP ONE.exe" //F || true
npm i --no-save --no-audit --no-fund electron@45.8.2 playwright-core@1.66.1; node ci-open.js "$D/PEARL ERP ONE.exe" shots/open-win.png; node ci-bike.js "$D/resources/app.asar" bike; for f in dash stock-all invoice; do cp bike/bike-$f.png shots/win-$f.png; done
