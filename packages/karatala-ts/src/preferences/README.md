# Preferences

```ts
import { definePreference, localStorageStore } from "@karatala/karatala-ts/preferences";

const volume = definePreference(localStorageStore(), "player.volume", {
  defaultValue: 0.8,
  parse: value => typeof value === "number" && value >= 0 && value <= 1 ? value : undefined,
});
volume.set(0.5);
const stop = volume.subscribe(value => console.log(value));
```

A native bridge or a profile file can be a store: implement `read`, `write` and `remove`.

Source: the per-setting files in Shravanam (`*-preferences.ts`) and Rachana `src/infrastructure/storage/preference-storage.ts`. License: [LICENSE](../../LICENSE).