# PDF Reader MVP — Design Spec

**Date:** 2026-07-04
**Target:** Android (single APK that runs on GMS devices, HMS devices, and HarmonyOS-via-compat)
**Stack:** Tauri v2 + React 18 + TypeScript + Vite + Tailwind + Zustand + PDF.js

## Goal

A minimal, working PDF reader for Android that **does not render as a blank white screen on Huawei WebView cores** — the pain point from the previous attempt.

Out of scope for v1: search, bookmarks, annotations, table of contents, recent files, share-to-app intent, settings, file management.

## Architecture

Four layers, isolated so the WebView problem is contained to one module:

1. **Tauri shell** (`src-tauri/`) — Android wrapper, dialog + fs plugins. No custom Rust commands.
2. **PDF service** (`src/lib/pdf/`) — wraps PDF.js. Owns worker lifecycle, canvas hints, Huawei workarounds.
3. **UI layer** (`src/components/`) — `App`, `Toolbar`, `Viewer`, `PageCanvas`, `EmptyState`, `ErrorOverlay`.
4. **State** (`src/store.ts`) — Zustand store.

## Huawei WebView fix strategy (the core of v1)

Three concrete changes, all applied inside the `pdf/` module so the UI doesn't need to know:

### 1. Canvas 2D context hint
```ts
canvas.getContext('2d', { willReadFrequently: true })
```
Prevents Huawei WebView from promoting the canvas to a hardware-accelerated layer that renders blank on HMS builds.

### 2. PDF.js worker — local file, not CDN
```ts
pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
```
Bundled into the APK via Vite's `?url` import. CDN worker fails offline and on restricted HMS network profiles.

### 3. Android manifest — Huawei-specific tweaks
- `android:hardwareAccelerated="true"` on the activity (explicit, not default).
- `<meta-data android:name="android.webkit.WebView.MetricsOptOut" android:value="true"/>` — suppresses Huawei's WebView metrics path that can stall canvas compositing.
- `android:largeHeap="true"` on the application — Huawei EMUI/HarmonyOS aggressively kills WebView render processes under memory pressure; large heap keeps PDF.js alive on large PDFs.

### 4. Belt-and-braces render timeout
If a page hasn't produced non-blank pixels within **10 seconds**, render a "Tap to retry" overlay on that page. The retry button calls `renderPage` again with a fresh canvas context. This is a fallback, not the primary fix.

## Components

- **`App`** — root, owns theme.
- **`Toolbar`** — top bar: filename, `n / N` page counter, prev/next, zoom in/out, theme toggle, open file button.
- **`Viewer`** — scrollable area. Renders one `PageCanvas` per page; uses viewport-based lazy mounting.
- **`PageCanvas`** — single `<canvas>`. Calls `pdfService.renderPage(num, canvasRef)`. Memoized.
- **`EmptyState`** — full-screen "Tap to open a PDF" with icon.
- **`ErrorOverlay`** — non-blocking toast for global errors; per-page "Tap to retry" overlay lives inside `PageCanvas` for v1.

## Data flow

```
User taps "Open"
  → Tauri dialog plugin opens Android Storage Access Framework
  → user picks file
  → Tauri fs reads bytes, returns Uint8Array to JS
  → pdfService.loadDocument(bytes) returns { numPages }
  → store.set({ file, numPages, currentPage: 1 })
  → Viewer renders N PageCanvas (viewport-lazy)
  → scroll updates currentPage in store
  → Toolbar reads currentPage
```

## State (Zustand)

```ts
{
  file: { path: string, name: string, bytes: Uint8Array } | null
  numPages: number
  currentPage: number
  zoom: number          // 0.5 – 3.0, default 1.0
  theme: 'light' | 'dark'  // default follows system
}
```

## Permissions (Tauri capabilities, Android-scoped)

- `dialog:default` — open file picker
- `fs:allow-read-file` — read picked file bytes (scoped to user-picked path)

No camera, no location, no broad storage. Plays nicely with Huawei's permission model.

## Error handling

| Trigger | Behavior |
| --- | --- |
| File picker cancelled | Silent — stay on EmptyState |
| File read fail | Toast: "Couldn't read this PDF." |
| PDF.js load fail (corrupt/encrypted) | Toast: "This PDF can't be opened." |
| Page render timeout (10s) | Per-page overlay with "Tap to retry" |
| Out of memory on huge PDF | Toast: "PDF too large for this device." |
| 500-page PDF: per-page render over 10s | Per-page overlay fires on the slow pages; user can retry or scroll past |

## Testing

### Unit (vitest)
- `pdfService.loadDocument` with a sample 5-page PDF → returns `numPages = 5`.
- `pdfService.renderPage(1, canvas)` → produces non-blank ImageData (assert mean pixel intensity > threshold).
- `pdfService.destroy()` → releases worker (assert `worker.terminated === true`).
- Store: open file → currentPage resets to 1; zoom clamps to [0.5, 3.0].

### Manual device matrix
| Device | Why |
| --- | --- |
| Huawei P30 (HMS) | Main target — known WebView white-canvas bug |
| Huawei P40 (HMS) | Newer HMS WebView |
| Honor device (HarmonyOS-via-compat) | HarmonyOS compatibility layer |
| Samsung or Pixel (GMS) | Control — must also work |

Test PDFs: 1-page small, 20-page medium, 500-page large (stress test for memory and per-page render timeout).

Per device, verify: open file, page swipe, zoom in/out, theme toggle, 10s timeout overlay.

## DRM features

Three DRM layers to prevent content capture:

### 1. FLAG_SECURE (Android native)
Set `WindowManager.LayoutParams.FLAG_SECURE` on the Android activity. This blocks:
- Screenshots (hardware-level — screen goes blank)
- Screen recording (black output)
- Recent apps switcher preview (blank)

Implemented in `MainActivity.java` (generated Android project, one-time modification).

### 2. Copyright watermark overlay
A semi-transparent text overlay rendered on every page. CSS-backed, configurable text (e.g. "Copyright © Company"). Sits above the canvas in the DOM. FLAG_SECURE prevents capture anyway, but the watermark is a visible deterrent.

### 3. Focus hide
When the app loses focus (background, app switch, home button):
- Page Visibility API + `blur` event detect focus loss
- Content is replaced with a solid opaque overlay
- On return, show "Tap to view" button before revealing content

Also: CSS `user-select: none` disables text selection; `contextmenu` event prevented to block long-press menus.

## Build & ship

- `npm run tauri dev` — dev with hot reload (UI only; PDF changes need rebuild).
- `npm run tauri build` — release APK at `src-tauri/target/release/bundle/android/`.
- Min SDK: 24 (Android 7.0). Target SDK: 34. Tauri v2 default.
- Install: `adb install path/to/app.apk`.

## App identity

- App name: **PDF Reader**
- Android package id: `com.appdev.pdfreader`
- Display name: PDF Reader
