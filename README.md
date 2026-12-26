English | [简体中文](README.zh-CN.md)

# Vimfari

Minimal Vimium-style keyboard navigation for Safari on macOS.

Vimfari is an independent implementation and is not affiliated with, or derived from, the Vimium project.

Keys: `j/k` scroll, `d/u` half page, `gg/G` top/bottom, `H/L` back/forward, `J/K` prev/next tab, `x` close tab, `X` restore closed tab, `f/F` link hints (current/new tab), `gi` focus first input, `/` find, `n/N` next/prev match, `yy` copy URL, `r` reload, `Esc` cancel. Keys are ignored inside text fields.

## Build

```
xcodebuild -project "xcode/Vimfari/Vimfari.xcodeproj" -scheme Vimfari \
  -configuration Debug -derivedDataPath xcode/build -allowProvisioningUpdates \
  DEVELOPMENT_TEAM=<your team id> build
```

Or run `DEVELOPMENT_TEAM=<your team id> scripts/install.sh`: it builds, installs the single copy into `~/Applications`, removes the build folder, re-registers the extension with Safari and opens the app once. Then enable it in Safari → Settings → Extensions.

## License

MIT — see [LICENSE](LICENSE).
