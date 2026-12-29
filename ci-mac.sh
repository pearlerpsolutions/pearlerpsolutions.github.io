#!/bin/bash
# $1 arm64 or x64, $2 file name: makes the disk image, installs from it, opens the app, runs the bike shop
set -e; mkdir -p s shots; tar -C s -xf out/$1.tar; ln -s /Applications s/Applications; codesign --verify --deep --strict --verbose=1 "s/PEARL ERP ONE.app"
for i in 1 2 3; do hdiutil create -volname "Pearl ERP One" -srcfolder s -format ULMO -ov "$2" && break; sleep 5; done; ls -la "$2"; [ $(stat -f%z "$2") -lt 104000000 ]
hdiutil attach "$2" -mountpoint /tmp/pearl -nobrowse; cp -R "/tmp/pearl/PEARL ERP ONE.app" /Applications/; hdiutil detach /tmp/pearl; codesign --verify --deep --strict "/Applications/PEARL ERP ONE.app"; sw_vers; uname -m
xattr -w com.apple.quarantine "0081;00000000;Chrome;" "/Applications/PEARL ERP ONE.app"; spctl -a -vv "/Applications/PEARL ERP ONE.app" || true; xattr -dr com.apple.quarantine "/Applications/PEARL ERP ONE.app"
npm i --no-save --no-audit --no-fund electron@45.8.2 playwright-core@1.66.1; node ci-open.js "/Applications/PEARL ERP ONE.app/Contents/MacOS/PEARL ERP ONE" shots/open-mac-$1.png; node ci-bike.js "/Applications/PEARL ERP ONE.app/Contents/Resources/app.asar" bike; for f in dash stock-all invoice; do cp bike/bike-$f.png shots/mac-$1-$f.png; done
