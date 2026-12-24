# Vimfari

Minimal Vimium-style keyboard navigation for Safari on macOS.

Keys: `j/k` scroll, `d/u` half page, `gg/G` top/bottom, `H/L` back/forward, `J/K` prev/next tab, `x` close tab, `f/F` link hints (current/new tab), `gi` focus first input, `/` find, `n/N` next/prev match, `yy` copy URL, `r` reload, `Esc` cancel. Keys are ignored inside text fields.

## Build

```
xcodebuild -project "xcode/Vimfari/Vimfari.xcodeproj" -scheme Vimfari \
  -configuration Debug -derivedDataPath xcode/build -allowProvisioningUpdates \
  DEVELOPMENT_TEAM=<your team id> build
```

Copy the built app to `~/Applications`, open it once, then enable it in Safari → Settings → Extensions.
