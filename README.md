# Vimium Lite for Safari

Minimal Vimium-style keyboard navigation for Safari on macOS.

Keys: `j/k` scroll, `d/u` half page, `gg/G` top/bottom, `H/L` back/forward, `J/K` prev/next tab, `x` close tab, `f/F` link hints (current/new tab), `/` find, `n/N` next/prev match, `yy` copy URL, `Esc` cancel. Keys are ignored inside text fields.

## Build

```
xcodebuild -project "xcode/Vimium Lite/Vimium Lite.xcodeproj" -scheme "Vimium Lite" \
  -configuration Debug -derivedDataPath xcode/build -allowProvisioningUpdates \
  DEVELOPMENT_TEAM=<your team id> build
```

Copy the built app to `~/Applications`, open it once, then enable it in Safari → Settings → Extensions.
