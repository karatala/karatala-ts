# Application, tray and status icons

`tools/app-icons.ts` makes all icon files of an application from its original SVG files. Run it from the application folder:

```
bun vendor/shared/tools/app-icons.ts
```

It reads `app-icons.json` in the current folder, or the file given as the argument. Paths in that file are relative to its folder. The application needs the `sharp` package (`bun add --dev sharp`).

```json
{
  "icons": {
    "app": {
      "source": "assets/app.svg",
      "small": "assets/app-small.svg",
      "outputs": [
        { "file": "assets/app.ico" },
        { "file": "public/icons/icon-512.png", "size": 512 },
        { "file": "public/icons/apple-touch-icon.png", "size": 180, "background": "#000000" }
      ]
    },
    "tray-disabled": {
      "source": "assets/app.svg",
      "colors": { "#ED1C24": "#0B0B0D", "#FFB30F": "#FFFFFF" },
      "outputs": [{ "file": "assets/disabled.ico" }]
    },
    "tray-recording": {
      "source": "assets/app.svg",
      "badge": "#E5484D",
      "outputs": [{ "file": "assets/recording.ico" }]
    }
  }
}
```

## Icon

- `source`: the original SVG. Give a status its own SVG here when it has a different drawing.
- `small`: a simpler SVG for small sizes, optional. It is used up to 32 pixels; `smallUpTo` changes this limit.
- `colors`: colors to replace, as they are written in the SVG. The letter case is not important.
- `hide`: id values of elements to leave out, for example a background.
- `badge`: the color of a round status mark in the lower right corner.

## Output

- `.ico`: `sizes` is optional. The default is 16, 20, 24, 32, 40, 48, 64, 128 and 256.
- `.png`: `size` is required.
- `background`: fills the transparent parts, for example for iOS.

Each size is drawn from the SVG again. The tool writes only changed files, and writes nothing when one icon has an error. It never changes an SVG. Convert text in an SVG to paths, because fonts are different on each computer.

Native build scripts can import `renderIcon`, `renderIco`, `writeAndroidIcons`, `writeIosIcons` and `writeMacIconset`. See `scripts/app-icons.ts` in Rachana.
