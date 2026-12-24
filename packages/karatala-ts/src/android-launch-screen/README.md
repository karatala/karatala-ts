# Android launch screen

The Capacitor Android template shows its own logo, stretched on a white screen, while the application starts. `applyAndroidLaunchScreen` replaces it with an empty black screen. The icon is transparent because the system crops an icon to a circle.

```ts
import { applyAndroidLaunchScreen } from "@karatala/karatala-ts/android-launch-screen/prepare";

await applyAndroidLaunchScreen("android");
// or with another icon: await applyAndroidLaunchScreen("android", "@drawable/my_icon");
```

Call it after `cap add` or `cap sync`. Calling it again changes nothing.