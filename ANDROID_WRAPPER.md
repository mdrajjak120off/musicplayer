# Wrapping SonicTube Studio for Android (Capacitor)

SonicTube Studio stores all state strictly with WebView-safe browser APIs (`localStorage`, `IndexedDB`, `HTMLAudioElement`, and `navigator.mediaSession`) and zero Node-only dependencies, so the production `dist/` bundle runs directly inside Capacitor.

## 1. Install Capacitor & Add Android

```bash
npm run build
npm install @capacitor/core @capacitor/android
npm install -D @capacitor/cli
npx cap add android
npx cap sync android
```

Open the Android project in Android Studio:

```bash
npx cap open android
```

Whenever you update the web app, rebuild and sync:

```bash
npm run build && npx cap sync android
```

## 2. Background Audio & Foreground Service Permissions

In `android/app/src/main/AndroidManifest.xml`, add these permissions above `<application>`:

```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.WAKE_LOCK" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
```

Inside `<application>`, register a media playback foreground service (Android 14+ requires `foregroundServiceType="mediaPlayback"`):

```xml
<service
    android:name=".MusicPlaybackService"
    android:enabled="true"
    android:exported="false"
    android:foregroundServiceType="mediaPlayback" />
```

## 3. Recommended Playback Strategy on Android

- **`local-audio-queue` & `demo-fallback`**: Play through native HTML5 `<audio>` / `<video>` elements with `Media Session API` metadata and handlers (`play`, `pause`, `nexttrack`, `previoustrack`). For reliable locked-screen continuity when Android kills background WebViews, pair the WebView with a foreground service holding a `PARTIAL_WAKE_LOCK` and MediaStyle notification (or a Capacitor plugin such as `@capacitor-community/media` / `capacitor-audio-player`).
- **`youtube-embed`**: Embedded YouTube IFrame playback is governed by YouTube's embed policies; Android WebView and mobile browsers may pause audio when the screen locks or the app moves to the background.
- **API Keys**: Supply `VITE_YOUTUBE_API_KEY` at build time via CI/environment variables (restricted in Google Cloud Console). Never expose API key inputs inside the app UI.
