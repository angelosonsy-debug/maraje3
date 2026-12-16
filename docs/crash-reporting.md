# Crash reporting (Sentry) — why it was added and how to turn it on

## Why

The app has been force-closing on open on a real device, and every CI build
of it has succeeded — those are two different things. A CI build succeeding
only means the APK compiles; it says nothing about whether the app runs
correctly once installed, and a crash that happens at or near app startup
on the device can't show up in a GitHub Actions log at all.

Getting the actual reason requires a crash report from the device itself
(an Android `logcat` with a `FATAL EXCEPTION` stack trace, normally pulled
over a USB cable with `adb`). That path needs a computer with `adb`
installed and a one-time USB connection to the phone, which hasn't been
usable here so far.

Sentry is a free-tier crash-reporting service that avoids all of that: once
it's wired up, any crash on any install of the app — including a crash that
closes the app immediately, on any tester's phone, not just one connected
by USB — shows up automatically on a website, with the same kind of native
stack trace `adb logcat` would have given, within a minute or two of it
happening. No USB, no Termux, no adb.

## What was added (code side — already done)

- `@sentry/react-native` as a dependency.
- `Sentry.init()` in `app/_layout.tsx`, called as early as possible (module
  scope, before the first render) — this is deliberate: if the crash
  happens during the very first render, initializing any later would miss
  it.
- The `@sentry/react-native/expo` config plugin in `app.config.js`, so the
  native Sentry Android Gradle plugin gets wired into `android/build.gradle`
  / `android/app/build.gradle` on every `expo prebuild --clean` (those files
  are regenerated from scratch on every build, so this has to be done by a
  plugin, not a one-time manual edit).
- The matching env vars in `.github/workflows/android-apk-build.yml`
  (`EXPO_PUBLIC_SENTRY_DSN`, `SENTRY_ORG`, `SENTRY_PROJECT`,
  `SENTRY_AUTH_TOKEN`), all sourced from optional GitHub secrets.

**None of this changes anything about the app or the build until you add
one secret.** With no `SENTRY_DSN` secret set, `Sentry.init()` never runs,
nothing is sent anywhere, and the app/build behave exactly as they did
before — same as the existing AdMob test-ID fallback pattern already used
in this project.

## What you need to do (one-time, ~5 minutes, no card required)

1. Go to [sentry.io](https://sentry.io) and create a free account (the
   free tier covers far more events per month than a small app in testing
   will ever produce).
2. Create a new project, platform **React Native**.
3. Sentry shows you a DSN — a URL that looks like
   `https://abc123@o456.ingest.sentry.io/789`. Copy it.
4. In your GitHub repo: **Settings → Secrets and variables → Actions →
   New repository secret**. Add:
   - `SENTRY_DSN` = the DSN you copied.
   - (optional) `SENTRY_ORG` and `SENTRY_PROJECT` = your org/project slugs,
     shown in the project's Sentry URL — only needed if you later also add
     `SENTRY_AUTH_TOKEN` to upload source maps for de-minified stack
     traces. Skip both for now; crash capture works without them.
5. Push anything (or re-run the workflow) — the next build will include
   working crash reporting.
6. Install that APK, open the app (let it crash as it has been), then check
   the Sentry project's **Issues** page — the crash should appear there
   within a minute or two, with a stack trace.

Send that stack trace (or a screenshot of the Sentry issue page) back here
and the actual root cause can be diagnosed directly, instead of guessing.
