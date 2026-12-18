#!/bin/bash
# From the project checkout on a Mac with Xcode Command Line Tools: bash mac/build.sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p build
out=$(mktemp -d "$PWD/build/native-mac.XXXXXXXX")
app="$out/攘夷猫猫观察日记.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
cp mac/Info.plist "$app/Contents/"
cp mac/Pair.icns assets/katsura-*.png assets/takasugi-*.png assets/together.png "$app/Contents/Resources/"
xcrun clang -O2 -Wall -UNDEBUG mac/BehaviorTest.c -o "$out/BehaviorTest"
"$out/BehaviorTest"
xcrun clang -mmacosx-version-min=13.0 -arch arm64 -arch x86_64 -O2 -fobjc-arc -Wall \
  -framework AppKit -framework Foundation -framework ServiceManagement \
  mac/main.m -o "$app/Contents/MacOS/JouiCats"
plutil -lint "$app/Contents/Info.plist"
codesign --force --sign - --timestamp=none "$app"
codesign --verify --deep --strict --verbose=2 "$app"
lipo -archs "$app/Contents/MacOS/JouiCats"
ditto -c -k --keepParent "$app" "$out/Mac.zip"
printf 'Local build: %s\n' "$app"
