#!/bin/bash
# puts the tested files back together and proves they are the same ones
set -e; mkdir -p out x; cat win.* > out/Pearl-ERP-One-Enterprise-Setup.exe; echo "a95d1ef560ec9a480ab938d1fceb83e75c1233ebcbbaa794ddb9837ffdfeb895  out/Pearl-ERP-One-Enterprise-Setup.exe" | sha256sum -c
get(){ curl -fsSL -o $1.zip https://github.com/electron/electron/releases/download/v45.8.2/electron-v45.8.2-darwin-$1.zip; echo "$2  $1.zip" | sha256sum -c; python3 macdiff.py apply $1.zip mac-$1.patch x/$1; tar -C x/$1 -cf out/$1.tar "PEARL ERP ONE.app"; }
get arm64 4b70082b29acbb746d1a0d4f20290ca7f988f2c07a29a2082b2b3b88bac79b1e; get x64 5f24b6b10fdc4c40ca1ff4927cc4f7f29a3743f63230a4970d10c282f5b8ab2f; ls -la out
