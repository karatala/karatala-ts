# Android launch screen

## Purpose

- Own the common start screen of Capacitor Android applications.

## Ownership

- `prepare.ts` has `applyAndroidLaunchScreen`. It changes the generated `styles.xml`: the Capacitor logo picture (stretched on white) becomes a plain black Theme.SplashScreen background with a transparent icon, so the screen is empty. The system crops any launcher icon to a circle, which cuts many logos badly. Applications call it in their native preparation after `cap add` or `cap sync`; they may pass another icon resource.

## Local Contracts

- Host-specific code (node:fs). It has its own import path and is never reached from a portable path. Nothing happens on import.
- The change is idempotent: a styles.xml without the Capacitor background line stays unchanged.
- The generated android folder stays outside Git. Do not commit the changed styles.xml.

## Verification

- `bun test tests/android-launch-screen` from packages/karatala-ts.

## Child DOX Index

- No child scopes.