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

## Names

All applications use the same names:

- `app-icons.json` in the application folder, and the package script `icons`: `bun vendor/shared/tools/app-icons.ts`.
- `assets/app.svg` is the original drawing. `assets/app-small.svg` is its simpler copy for 16 to 32 pixels, optional.
- `assets/tray.svg` is the drawing for the notification area, when it is different from the application icon. Add the variant to the name: `tray-dark.svg`, `tray-recording.svg`.
- A different state has its own short name, for example `assets/disabled.svg`. The key in `app-icons.json` is the file name without `.svg`.
- Files for a browser are in `public/icons`: `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `favicon.ico`, `favicon-32x32.png`, `tray.png` and `tray-16.png`.
- Build files: `app.icns` in `Contents/Resources` on macOS, `app.ico` on Windows, `<application ID>.png` and `<application ID>.desktop` on Linux.

Icons that the user can select, as in Rachana, stay in `public/icons/variants`.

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

## Native builds

Build scripts import the functions of `tools/app-icons.ts`. `readIconConfig("app-icons.json")` gives the icon for them.

- macOS: `await writeMacIcon(icon, "<bundle>/Contents/Resources/app.icns")`, write `app.icns` as `CFBundleIconFile`, sign, then `await refreshMacApp(bundle)` as the last step. Without this step Finder and the Dock show the old icon after a new build, because macOS reads the icon again only when the date of the `.app` folder changes.
- Windows: `await renderIco(icon)` for the icon of the `.exe` file.
- Linux: `await writeLinuxDesktopEntry(icon, { id: "org.komandir.app", name: "KoMandir", executable, categories: ["System", "FileManager"] })`. A program file on Linux cannot contain an icon. This function puts the picture next to the program and adds the program to the application menu of the user. Run the build again after you move the program.
- Android and iOS: `writeAndroidIcons` and `writeIosIcons`. See `scripts/app-icons.ts` in Rachana.

While the program runs, `showAppIcon` from `@karatala/karatala-ts/desktop-window` shows the icon in the macOS Dock or on the window. A Linux window has no icon without it. It takes PNG bytes, so an application can give the icon that the user selected.

If a macOS application has a small launcher that starts the main program, only one of the two can have a Dock icon. Call `application.setActivationPolicy(.accessory)` in the launcher, or the Dock shows two icons.
