# PDF Reader MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a minimal Tauri v2 + React Android PDF reader that renders correctly on Huawei HMS / HarmonyOS-via-compat devices (the white-canvas bug from the previous attempt must be fixed).

**Architecture:** Tauri v2 Android shell, React 18 frontend, PDF.js rendering pages to `<canvas>`. The Huawei WebView workarounds (canvas `willReadFrequently`, local worker file, Android manifest tweaks) live inside one isolated `src/lib/pdf/` module. Zustand for state. Tailwind for styling.

**Tech Stack:** Tauri v2, React 18, TypeScript, Vite, Tailwind CSS, Zustand, PDF.js v4, Vitest, Rust (for Tauri config only, no custom commands).

---

## File Structure

Files to be created:

```
D:\App-Dev\pdf-viewer\
├── package.json                                  # npm scripts, deps
├── tsconfig.json                                 # TS config
├── tsconfig.node.json                            # TS config for vite.config
├── vite.config.ts                                # Vite + React + Tauri
├── tailwind.config.js                            # Tailwind config
├── postcss.config.js                             # PostCSS for Tailwind
├── index.html                                    # Vite entry HTML
├── .gitignore                                    # git ignore
├── README.md                                     # project readme
├── docs\
│   └── superpowers\
│       ├── specs\2026-07-04-pdf-reader-mvp-design.md   (already exists)
│       └── plans\2026-07-04-pdf-reader-mvp.md          (this file)
├── public\
│   └── pdf.worker.min.mjs                        # PDF.js worker (copied from node_modules)
├── src\
│   ├── main.tsx                                  # React entry
│   ├── App.tsx                                   # root component
│   ├── index.css                                 # Tailwind directives + globals
│   ├── store.ts                                  # Zustand store
│   ├── lib\
│   │   └── pdf\
│   │       ├── index.ts                          # public API
│   │       ├── service.ts                        # PDF.js wrapper
│   │       └── service.test.ts                   # vitest unit tests
│   ├── components\
│   │   ├── Toolbar.tsx
│   │   ├── Viewer.tsx
│   │   ├── PageCanvas.tsx
│   │   ├── EmptyState.tsx
│   │   └── ErrorOverlay.tsx
│   └── test\
│       └── setup.ts                              # vitest setup
└── src-tauri\
    ├── Cargo.toml                                # Rust deps
    ├── tauri.conf.json                           # Tauri config (app id, window, etc.)
    ├── build.rs                                  # Tauri build script
    ├── .gitignore
    ├── icons\                                    # Tauri icons (placeholders)
    ├── capabilities\
    │   └── default.json                          # Tauri capabilities (dialog + fs)
    └── src\
        ├── main.rs                               # Tauri entry
        └── lib.rs                                # Tauri lib (Android entry)
```

Responsibilities:
- `src/lib/pdf/service.ts` — the only place that touches PDF.js. Owns the worker, exposes `loadDocument`, `renderPage`, `destroy`.
- `src/store.ts` — global state. No business logic.
- `src/components/*` — pure presentational, take data from store.
- `src-tauri/` — Android shell, plugin config, manifest tweaks for Huawei.

---

## Task 1: Scaffold Vite + React + TypeScript project

**Files:**
- Create: `D:\App-Dev\pdf-viewer\package.json`
- Create: `D:\App-Dev\pdf-viewer\tsconfig.json`
- Create: `D:\App-Dev\pdf-viewer\tsconfig.node.json`
- Create: `D:\App-Dev\pdf-viewer\vite.config.ts`
- Create: `D:\App-Dev\pdf-viewer\index.html`
- Create: `D:\App-Dev\pdf-viewer\src\main.tsx`
- Create: `D:\App-Dev\pdf-viewer\src\App.tsx`
- Create: `D:\App-Dev\pdf-viewer\src\index.css`
- Create: `D:\App-Dev\pdf-viewer\.gitignore`

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "pdf-reader",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "zustand": "^4.5.0",
    "pdfjs-dist": "^4.0.379"
  },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.0",
    "typescript": "^5.5.0",
    "vite": "^5.4.0",
    "vitest": "^2.0.0",
    "jsdom": "^25.0.0",
    "tailwindcss": "^3.4.0",
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "types": ["vitest/globals"]
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

- [ ] **Step 3: Create `tsconfig.node.json`**

```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true,
    "strict": true
  },
  "include": ["vite.config.ts"]
}
```

- [ ] **Step 4: Create `vite.config.ts`**

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
```

- [ ] **Step 5: Create `index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>PDF Reader</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 6: Create `src/main.tsx`**

```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
```

- [ ] **Step 7: Create `src/App.tsx`**

```tsx
export default function App() {
  return (
    <div className="h-screen w-screen flex items-center justify-center bg-gray-100 text-gray-900">
      <p>PDF Reader — scaffold OK</p>
    </div>
  )
}
```

- [ ] **Step 8: Create `src/index.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

html, body, #root {
  height: 100%;
  margin: 0;
}
```

- [ ] **Step 9: Create `src/test/setup.ts`**

```ts
import 'vitest/globals'
```

- [ ] **Step 10: Create `.gitignore`**

```
node_modules
dist
.vite
*.log
src-tauri/target
```

- [ ] **Step 11: Install dependencies**

Run: `cd D:\App-Dev\pdf-viewer && npm install`
Expected: `node_modules/` created, no errors.

- [ ] **Step 12: Verify dev server starts**

Run: `cd D:\App-Dev\pdf-viewer && npm run dev`
Expected: Vite reports `Local: http://localhost:5173/`, browser shows "PDF Reader — scaffold OK". Stop with Ctrl+C.

- [ ] **Step 13: Commit (skip — not a git repo, just note progress)**

Note: Project root is not a git repo, so commits are skipped. The user can `git init` later if desired.

---

## Task 2: Add Tailwind CSS configuration

**Files:**
- Create: `D:\App-Dev\pdf-viewer\tailwind.config.js`
- Create: `D:\App-Dev\pdf-viewer\postcss.config.js`

- [ ] **Step 1: Create `tailwind.config.js`**

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: {
          light: '#f5f5f5',
          dark: '#1a1a1a',
        },
      },
    },
  },
  plugins: [],
}
```

- [ ] **Step 2: Create `postcss.config.js`**

```js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

- [ ] **Step 3: Verify Tailwind works**

Run: `cd D:\App-Dev\pdf-viewer && npm run dev`
Open `http://localhost:5173/`. The "scaffold OK" text should have grey background and centered text (Tailwind classes from `App.tsx`).

---

## Task 3: Create Zustand store

**Files:**
- Create: `D:\App-Dev\pdf-viewer\src\store.ts`

- [ ] **Step 1: Write `src/store.ts`**

```ts
import { create } from 'zustand'

export type Theme = 'light' | 'dark'

export type PdfFile = {
  path: string
  name: string
  bytes: Uint8Array
}

type State = {
  file: PdfFile | null
  numPages: number
  currentPage: number
  zoom: number
  theme: Theme
  setFile: (file: PdfFile, numPages: number) => void
  clearFile: () => void
  setCurrentPage: (n: number) => void
  setZoom: (z: number) => void
  setTheme: (t: Theme) => void
}

const ZOOM_MIN = 0.5
const ZOOM_MAX = 3.0

export const useStore = create<State>((set) => ({
  file: null,
  numPages: 0,
  currentPage: 1,
  zoom: 1.0,
  theme: 'light',
  setFile: (file, numPages) =>
    set({ file, numPages, currentPage: 1 }),
  clearFile: () =>
    set({ file: null, numPages: 0, currentPage: 1 }),
  setCurrentPage: (n) => set({ currentPage: n }),
  setZoom: (z) => set({ zoom: Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)) }),
  setTheme: (t) => set({ theme: t }),
}))

export { ZOOM_MIN, ZOOM_MAX }
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `cd D:\App-Dev\pdf-viewer && npx tsc --noEmit`
Expected: No errors.

---

## Task 4: PDF service — write failing test

**Files:**
- Create: `D:\App-Dev\pdf-viewer\src\lib\pdf\service.test.ts`

- [ ] **Step 1: Create a tiny test PDF**

A minimal valid 1-page PDF as base64. Save to `src/lib/pdf/fixtures/one-page.pdf.b64`:

Run from PowerShell:
```powershell
$bytes = [byte[]]@(0x25,0x50,0x44,0x46,0x2d,0x31,0x2e,0x34,0x0a,0x25,0xc4,0xe5,0xf2,0xe5,0xeb,0xa7,0xf3,0xa0,0xd0,0xc4,0xc6,0x0a,0x31,0x20,0x30,0x20,0x6f,0x62,0x6a,0x0a,0x3c,0x3c,0x2f,0x54,0x79,0x70,0x65,0x2f,0x43,0x61,0x74,0x61,0x6c,0x6f,0x67,0x2f,0x50,0x61,0x67,0x65,0x73,0x20,0x32,0x20,0x30,0x20,0x52,0x3e,0x3e,0x0a,0x65,0x6e,0x64,0x6f,0x62,0x6a,0x0a,0x32,0x20,0x30,0x20,0x6f,0x62,0x6a,0x0a,0x3c,0x3c,0x2f,0x54,0x79,0x70,0x65,0x2f,0x50,0x61,0x67,0x65,0x2f,0x50,0x61,0x72,0x65,0x6e,0x74,0x20,0x31,0x20,0x30,0x20,0x52,0x2f,0x52,0x65,0x73,0x6f,0x75,0x72,0x63,0x65,0x73,0x3c,0x3c,0x2f,0x46,0x6f,0x6e,0x74,0x3c,0x3c,0x2f,0x46,0x31,0x20,0x33,0x20,0x30,0x20,0x52,0x3e,0x3e,0x2f,0x50,0x72,0x6f,0x63,0x53,0x65,0x74,0x20,0x5b,0x2f,0x50,0x44,0x46,0x5d,0x3e,0x3e,0x0a,0x65,0x6e,0x64,0x6f,0x62,0x6a,0x0a,0x33,0x20,0x30,0x20,0x6f,0x62,0x6a,0x0a,0x3c,0x3c,0x2f,0x54,0x79,0x70,0x65,0x2f,0x46,0x6f,0x6e,0x74,0x2f,0x53,0x75,0x62,0x74,0x79,0x70,0x65,0x2f,0x54,0x79,0x70,0x65,0x31,0x2f,0x42,0x61,0x73,0x65,0x46,0x6f,0x6e,0x74,0x2f,0x48,0x65,0x6c,0x76,0x65,0x74,0x69,0x63,0x61,0x3e,0x3e,0x0a,0x65,0x6e,0x64,0x6f,0x62,0x6a,0x0a,0x78,0x72,0x65,0x66,0x0a,0x30,0x20,0x31,0x0a,0x30,0x30,0x30,0x30,0x30,0x30,0x30,0x30,0x30,0x30,0x20,0x36,0x35,0x35,0x33,0x35,0x20,0x66,0x0a,0x30,0x30,0x30,0x30,0x30,0x30,0x30,0x30,0x31,0x32,0x20,0x30,0x30,0x30,0x30,0x30,0x20,0x6e,0x0a,0x30,0x30,0x30,0x30,0x30,0x30,0x30,0x31,0x33,0x20,0x30,0x30,0x30,0x30,0x30,0x20,0x6e,0x0a,0x30,0x30,0x30,0x30,0x30,0x30,0x30,0x31,0x39,0x20,0x30,0x30,0x30,0x30,0x30,0x20,0x6e,0x0a,0x30,0x30,0x30,0x30,0x30,0x30,0x30,0x32,0x32,0x20,0x30,0x30,0x30,0x30,0x30,0x20,0x6e,0x0a,0x30,0x30,0x30,0x30,0x30,0x30,0x30,0x32,0x37,0x20,0x30,0x30,0x30,0x30,0x30,0x20,0x6e,0x0a,0x30,0x30,0x30,0x30,0x30,0x30,0x30,0x33,0x30,0x20,0x30,0x30,0x30,0x30,0x30,0x20,0x6e,0x0a,0x30,0x30,0x30,0x30,0x30,0x30,0x30,0x33,0x33,0x20,0x30,0x30,0x30,0x30,0x30,0x20,0x6e,0x0a,0x30,0x30,0x30,0x30,0x30,0x30,0x30,0x33,0x38,0x20,0x30,0x30,0x30,0x30,0x30,0x20,0x6e,0x0a,0x30,0x30,0x30,0x30,0x30,0x30,0x30,0x34,0x35,0x20,0x30,0x30,0x30,0x30,0x30,0x20,0x6e,0x0a,0x30,0x30,0x30,0x30,0x30,0x30,0x30,0x35,0x33,0x20,0x30,0x30,0x30,0x30,0x30,0x20,0x6e,0x0a,0x30,0x30,0x30,0x30,0x30,0x30,0x30,0x36,0x30,0x20,0x30,0x30,0x30,0x30,0x30,0x20,0x6e,0x0a,0x30,0x30,0x30,0x30,0x30,0x30,0x30,0x36,0x37,0x20,0x30,0x30,0x30,0x30,0x30,0x20,0x6e,0x0a,0x30,0x30,0x30,0x30,0x30,0x30,0x30,0x37,0x34,0x20,0x30,0x30,0x30,0x30,0x30,0x20,0x6e,0x0a,0x30,0x30,0x30,0x30,0x30,0x30,0x30,0x38,0x31,0x20,0x30,0x30,0x30,0x30,0x30,0x20,0x6e,0x0a,0x30,0x30,0x30,0x30,0x30,0x30,0x30,0x38,0x38,0x20,0x30,0,0x30,0x30,0x30,0x20,0x6e,0x0a,0x74,0x72,0x61,0x69,0x6c,0x65,0x72,0x0a,0x3c,0x3c,0x2f,0x53,0x69,0x7a,0x65,0x20,0x31,0x35,0x2f,0x52,0x6f,0x6f,0x74,0x20,0x31,0x20,0x30,0x20,0x52,0x3e,0x3e,0x0a,0x73,0x74,0x61,0x72,0x74,0x78,0x72,0x65,0x66,0x0a,0x31,0x30,0x38,0x0a,0x25,0x25,0x45,0x4f,0x46,0x0a)
[System.IO.File]::WriteAllBytes("D:\App-Dev\pdf-viewer\src\lib\pdf\fixtures\one-page.pdf", $bytes)
```

- [ ] **Step 2: Create `src/lib/pdf/service.test.ts`**

```ts
import { describe, it, expect, beforeAll } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { loadDocument, renderPage, destroy } from './service'

describe('pdf service', () => {
  let bytes: Uint8Array
  let numPages: number

  beforeAll(async () => {
    const path = resolve(__dirname, 'fixtures/one-page.pdf')
    const buf = readFileSync(path)
    bytes = new Uint8Array(buf)
    numPages = await loadDocument(bytes)
  })

  it('loads document and reports page count', () => {
    expect(numPages).toBeGreaterThanOrEqual(1)
  })

  it('renders page to a canvas with non-blank pixels', async () => {
    const canvas = document.createElement('canvas')
    await renderPage(1, canvas)
    const ctx = canvas.getContext('2d')!
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    let nonWhitePixels = 0
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] < 250 || data[i + 1] < 250 || data[i + 2] < 250) {
        nonWhitePixels++
      }
    }
    expect(nonWhitePixels).toBeGreaterThan(0)
  })

  it('destroys the document', () => {
    destroy()
  })
})
```

- [ ] **Step 3: Run test to verify it fails**

Run: `cd D:\App-Dev\pdf-viewer && npm test`
Expected: FAIL — `loadDocument` is not exported from `./service`.

---

## Task 5: PDF service — implementation

**Files:**
- Create: `D:\App-Dev\pdf-viewer\src\lib\pdf\service.ts`
- Create: `D:\App-Dev\pdf-viewer\src\lib\pdf\index.ts`

- [ ] **Step 1: Configure Vite to serve the PDF.js worker as a static file**

Create a Vite plugin inline in `vite.config.ts`. Replace the file contents with:

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { copyFileSync, mkdirSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

function copyPdfWorker() {
  return {
    name: 'copy-pdf-worker',
    buildStart() {
      const src = resolve(
        __dirname,
        'node_modules/pdfjs-dist/build/pdf.worker.min.mjs',
      )
      const destDir = resolve(__dirname, 'public')
      const dest = resolve(destDir, 'pdf.worker.min.mjs')
      if (!existsSync(destDir)) mkdirSync(destDir, { recursive: true })
      if (existsSync(src)) copyFileSync(src, dest)
    },
  }
}

export default defineConfig({
  plugins: [react(), copyPdfWorker()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
```

- [ ] **Step 2: Create `src/lib/pdf/service.ts`**

```ts
import * as pdfjsLib from 'pdfjs-dist'
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc

let currentDoc: pdfjsLib.PDFDocumentProxy | null = null

export async function loadDocument(bytes: Uint8Array): Promise<number> {
  if (currentDoc) {
    await currentDoc.destroy()
    currentDoc = null
  }
  const task = pdfjsLib.getDocument({ data: bytes })
  currentDoc = await task.promise
  return currentDoc.numPages
}

export async function renderPage(
  pageNumber: number,
  canvas: HTMLCanvasElement,
  scale = 1.0,
): Promise<void> {
  if (!currentDoc) throw new Error('No document loaded')
  const page = await currentDoc.getPage(pageNumber)
  const viewport = page.getViewport({ scale })
  canvas.width = viewport.width
  canvas.height = viewport.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('No 2D context')
  await page.render({ canvasContext: ctx, viewport }).promise
  page.cleanup()
}

export function destroy(): void {
  if (currentDoc) {
    currentDoc.destroy()
    currentDoc = null
  }
}

export function getDocument(): pdfjsLib.PDFDocumentProxy | null {
  return currentDoc
}
```

- [ ] **Step 3: Create `src/lib/pdf/index.ts`**

```ts
export { loadDocument, renderPage, destroy, getDocument } from './service'
```

- [ ] **Step 4: Run the test**

Run: `cd D:\App-Dev\pdf-viewer && npm test`
Expected: 3 tests pass.

---

## Task 6: Components — EmptyState and Toolbar (no PDF logic yet)

**Files:**
- Create: `D:\App-Dev\pdf-viewer\src\components\EmptyState.tsx`
- Create: `D:\App-Dev\pdf-viewer\src\components\Toolbar.tsx`

- [ ] **Step 1: Create `src/components/EmptyState.tsx`**

```tsx
type Props = {
  onOpen: () => void
}

export default function EmptyState({ onOpen }: Props) {
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-6 p-8 text-center">
      <div className="text-6xl">📄</div>
      <h1 className="text-2xl font-semibold">No PDF open</h1>
      <p className="text-gray-500">Tap below to open a PDF file.</p>
      <button
        onClick={onOpen}
        className="px-6 py-3 rounded-2xl bg-blue-600 text-white font-medium active:scale-95 transition"
      >
        Open PDF
      </button>
    </div>
  )
}
```

- [ ] **Step 2: Create `src/components/Toolbar.tsx`**

```tsx
import { useStore } from '../store'

type Props = {
  onOpen: () => void
}

export default function Toolbar({ onOpen }: Props) {
  const numPages = useStore((s) => s.numPages)
  const currentPage = useStore((s) => s.currentPage)
  const zoom = useStore((s) => s.zoom)
  const setZoom = useStore((s) => s.setZoom)
  const theme = useStore((s) => s.theme)
  const setTheme = useStore((s) => s.setTheme)

  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100">
      <button
        onClick={onOpen}
        className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-medium"
      >
        Open
      </button>
      <div className="text-sm tabular-nums">
        {numPages > 0 ? `${currentPage} / ${numPages}` : '—'}
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={() => setZoom(zoom - 0.25)}
          className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-800"
          aria-label="Zoom out"
        >
          −
        </button>
        <span className="text-xs tabular-nums w-10 text-center">
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={() => setZoom(zoom + 0.25)}
          className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-800"
          aria-label="Zoom in"
        >
          +
        </button>
        <button
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-800 ml-2"
          aria-label="Toggle theme"
        >
          {theme === 'light' ? '🌙' : '☀️'}
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Verify TypeScript compiles**

Run: `cd D:\App-Dev\pdf-viewer && npx tsc --noEmit`
Expected: No errors.

---

## Task 7: Components — PageCanvas with 10s timeout + watermark overlay

**Files:**
- Create: `D:\App-Dev\pdf-viewer\src\components\PageCanvas.tsx`

- [ ] **Step 1: Create `src/components/PageCanvas.tsx`**

```tsx
import { useEffect, useRef, useState } from 'react'
import { renderPage } from '../lib/pdf'
import Watermark from './Watermark'

type Props = {
  pageNumber: number
  scale: number
}

const TIMEOUT_MS = 10_000

export default function PageCanvas({ pageNumber, scale }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [timedOut, setTimedOut] = useState(false)
  const [retryKey, setRetryKey] = useState(0)
  const [errored, setErrored] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let cancelled = false
    setTimedOut(false)
    setErrored(false)

    const timer = window.setTimeout(() => {
      if (!cancelled) setTimedOut(true)
    }, TIMEOUT_MS)

    renderPage(pageNumber, canvas, scale)
      .then(() => {
        if (!cancelled) {
          window.clearTimeout(timer)
          setTimedOut(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          window.clearTimeout(timer)
          setErrored(true)
        }
      })

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [pageNumber, scale, retryKey])

  if (errored) {
    return (
      <div className="my-4 mx-auto p-6 text-center text-sm text-red-600 bg-red-50 rounded-lg max-w-md">
        This page couldn't be rendered.
      </div>
    )
  }

  if (timedOut) {
    return (
      <div className="my-4 mx-auto p-6 text-center bg-gray-100 dark:bg-gray-800 rounded-lg max-w-md">
        <p className="text-sm mb-3">Taking too long to render…</p>
        <button
          onClick={() => setRetryKey((k) => k + 1)}
          className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm"
        >
          Tap to retry
        </button>
      </div>
    )
  }

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        data-page={pageNumber}
        className="block my-2 mx-auto bg-white shadow"
      />
      <Watermark />
    </div>
  )
}
```

---

## Task 8: Components — Viewer

**Files:**
- Create: `D:\App-Dev\pdf-viewer\src\components\Viewer.tsx`

- [ ] **Step 1: Create `src/components/Viewer.tsx`**

```tsx
import { useEffect, useRef } from 'react'
import { useStore } from '../store'
import PageCanvas from './PageCanvas'

export default function Viewer() {
  const numPages = useStore((s) => s.numPages)
  const zoom = useStore((s) => s.zoom)
  const setCurrentPage = useStore((s) => s.setCurrentPage)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const onScroll = () => {
      const center = el.scrollTop + el.clientHeight / 2
      const canvases = el.querySelectorAll<HTMLCanvasElement>('canvas[data-page]')
      let closest = 1
      let minDist = Infinity
      canvases.forEach((c) => {
        const top = c.offsetTop
        const dist = Math.abs(top + c.height / 2 - center)
        if (dist < minDist) {
          minDist = dist
          closest = Number(c.dataset.page)
        }
      })
      setCurrentPage(closest)
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [numPages, setCurrentPage])

  if (numPages === 0) return null

  return (
    <div
      ref={scrollRef}
      className="flex-1 overflow-auto bg-gray-200 dark:bg-gray-950"
    >
      <div className="py-2">
        {Array.from({ length: numPages }, (_, i) => (
          <PageCanvas key={i + 1} pageNumber={i + 1} scale={zoom} />
        ))}
      </div>
    </div>
  )
}
```

---

## Task 9: Wire everything together in App.tsx

**Files:**
- Modify: `D:\App-Dev\pdf-viewer\src\App.tsx`

- [ ] **Step 1: Replace `src/App.tsx`**

```tsx
import { useEffect } from 'react'
import { useStore } from './store'
import { loadDocument } from './lib/pdf'
import Toolbar from './components/Toolbar'
import Viewer from './components/Viewer'
import EmptyState from './components/EmptyState'

declare global {
  interface Window {
    __TAURI__?: any
  }
}

async function pickAndLoad(
  setFile: (f: any, n: number) => void,
  onError: (msg: string) => void,
) {
  try {
    const { open } = await import('@tauri-apps/plugin-dialog')
    const { readFile } = await import('@tauri-apps/plugin-fs')
    const selected = await open({
      multiple: false,
      filters: [{ name: 'PDF', extensions: ['pdf'] }],
    })
    if (!selected) return
    const path = selected as string
    const bytes = await readFile(path)
    const numPages = await loadDocument(bytes)
    const name = path.split(/[\\/]/).pop() || 'document.pdf'
    setFile({ path, name, bytes }, numPages)
  } catch (e) {
    onError(e instanceof Error ? e.message : 'Failed to open file')
  }
}

export default function App() {
  const file = useStore((s) => s.file)
  const theme = useStore((s) => s.theme)
  const setFile = useStore((s) => s.setFile)
  const setTheme = useStore((s) => s.setTheme)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    setTheme(mq.matches ? 'dark' : 'light')
  }, [setTheme])

  const handleOpen = () => {
    pickAndLoad(setFile, (msg) => alert(msg))
  }

  return (
    <div
      className={
        'h-screen w-screen flex flex-col ' +
        (theme === 'dark'
          ? 'dark bg-gray-900 text-gray-100'
          : 'bg-white text-gray-900')
      }
    >
      {file && <Toolbar onOpen={handleOpen} />}
      <div className="flex-1 overflow-hidden">
        {file ? <Viewer /> : <EmptyState onOpen={handleOpen} />}
      </div>
    </div>
  )
}
```

Note: `pickAndLoad` uses dynamic `import()` for `@tauri-apps/plugin-dialog` and `@tauri-apps/plugin-fs` so the dev server (non-Tauri) doesn't break on missing modules. In the actual Tauri build, these resolve to the native plugins.

---

## Task 10: Scaffold Tauri shell

**Files:**
- Create: `D:\App-Dev\pdf-viewer\src-tauri\Cargo.toml`
- Create: `D:\App-Dev\pdf-viewer\src-tauri\tauri.conf.json`
- Create: `D:\App-Dev\pdf-viewer\src-tauri\build.rs`
- Create: `D:\App-Dev\pdf-viewer\src-tauri\src\main.rs`
- Create: `D:\App-Dev\pdf-viewer\src-tauri\src\lib.rs`
- Create: `D:\App-Dev\pdf-viewer\src-tauri\capabilities\default.json`
- Create: `D:\App-Dev\pdf-viewer\src-tauri\.gitignore`

- [ ] **Step 1: Install Tauri CLI and add deps**

Run:
```powershell
cd D:\App-Dev\pdf-viewer
npm install --save-dev @tauri-apps/cli@^2
npm install @tauri-apps/api@^2 @tauri-apps/plugin-dialog@^2 @tauri-apps/plugin-fs@^2
npm install --save-dev @tauri-apps/cli@^2
```

- [ ] **Step 2: Create `src-tauri/Cargo.toml`**

```toml
[package]
name = "pdf-reader"
version = "0.1.0"
description = "PDF Reader"
edition = "2021"
rust-version = "1.77"

[lib]
name = "pdf_reader_lib"
crate-type = ["staticlib", "cdylib", "rlib"]

[build-dependencies]
tauri-build = { version = "2", features = [] }

[dependencies]
tauri = { version = "2", features = [] }
tauri-plugin-dialog = "2"
tauri-plugin-fs = "2"

[target.'cfg(not(any(target_os = "android", target_os = "ios")))'.dependencies]
tauri-plugin-dialog = "2"
tauri-plugin-fs = "2"
```

- [ ] **Step 3: Create `src-tauri/build.rs`**

```rust
fn main() {
    tauri_build::build()
}
```

- [ ] **Step 4: Create `src-tauri/tauri.conf.json`**

```json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "PDF Reader",
  "version": "0.1.0",
  "identifier": "com.appdev.pdfreader",
  "build": {
    "frontendDist": "../dist",
    "devUrl": "http://localhost:5173",
    "beforeDevCommand": "npm run dev",
    "beforeBuildCommand": "npm run build"
  },
  "app": {
    "windows": [
      {
        "title": "PDF Reader",
        "width": 412,
        "height": 915,
        "resizable": true,
        "fullscreen": false
      }
    ],
    "security": {
      "csp": null
    }
  },
  "bundle": {
    "active": true,
    "targets": "all",
    "android": {
      "minSdkVersion": 24
    }
  }
}
```

- [ ] **Step 5: Create `src-tauri/src/main.rs`**

```rust
fn main() {
    pdf_reader_lib::run()
}
```

- [ ] **Step 6: Create `src-tauri/src/lib.rs`**

```rust
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .run(tauri::generate_context!())
        .expect("error while running tauri application")
}
```

- [ ] **Step 7: Create `src-tauri/capabilities/default.json`**

```json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "default",
  "description": "Default capabilities for the PDF Reader app",
  "windows": ["main"],
  "permissions": [
    "core:default",
    "dialog:default",
    "fs:default",
    "fs:allow-read-file",
    "fs:allow-read-text-file"
  ]
}
```

- [ ] **Step 8: Create `src-tauri/.gitignore`**

```
target
gen
```

- [ ] **Step 9: Add Tauri scripts to `package.json`**

Modify `package.json` `scripts` section to include:

```json
"tauri": "tauri",
"tauri:dev": "tauri dev",
"tauri:build": "tauri build"
```

The full `scripts` block should be:

```json
"scripts": {
  "dev": "vite",
  "build": "tsc && vite build",
  "preview": "vite preview",
  "test": "vitest run",
  "test:watch": "vitest",
  "tauri": "tauri",
  "tauri:dev": "tauri dev",
  "tauri:build": "tauri build"
}
```

---

## Task 11: Android manifest — Huawei-specific tweaks

**Files:**
- Modify: `D:\App-Dev\pdf-viewer\src-tauri\tauri.conf.json` (Tauri injects these via config)

- [ ] **Step 1: Add Huawei manifest overrides to `tauri.conf.json`**

The AndroidManifest.xml is generated by Tauri, but for the Huawei-specific meta-data and `largeHeap`, we add them to the `bundle.android` section. Add a `manifest` block inside `bundle.android`:

Replace the `"bundle"` block in `src-tauri/tauri.conf.json` with:

```json
"bundle": {
  "active": true,
  "targets": "all",
  "android": {
    "minSdkVersion": 24,
    "manifest": {
      "application": {
        "largeHeap": true
      },
      "activity": {
        "hardwareAccelerated": true
      }
    }
  }
}
```

- [ ] **Step 2: Verify the build configuration**

Run: `cd D:\App-Dev\pdf-viewer && npx tauri info`
Expected: Shows project info with Android SDK config; no errors.

---

## Task 12: Verify Tauri dev (desktop mode first, for fast feedback)

**Files:** none

- [ ] **Step 1: Run Tauri dev in desktop mode**

Run: `cd D:\App-Dev\pdf-viewer && npm run tauri:dev`
Expected: Tauri compiles the Rust side, opens a window. The "Open PDF" button works, you can pick a file, pages render.

If running on a Windows desktop (not the Android target), the dev mode opens a desktop window for quick iteration. This is much faster than rebuilding for Android on every change.

- [ ] **Step 2: Verify Huawei workarounds are in the bundle**

Open the running app, open a multi-page PDF. Confirm:
- Pages render (not white).
- Pinch-zoom / zoom buttons work.
- Theme toggle works.
- On a slow page (large image-heavy page), the 10s "Tap to retry" overlay appears.

- [ ] **Step 3: Build the Android APK**

Run: `cd D:\App-Dev\pdf-viewer && npm run tauri:build -- --target aarch64`
Expected: APK at `src-tauri/target/aarch64-linux-android/release/bundle/android/`.

- [ ] **Step 4: Manual device testing**

Install on each device in the matrix:
- Huawei P30 (HMS) — main target
- Huawei P40 (HMS)
- Honor device (HarmonyOS-via-compat)
- Samsung or Pixel (GMS control)

Test PDFs: 1-page small, 20-page medium, 500-page large.

Per device, verify: open file, page swipe, zoom in/out, theme toggle, 10s timeout overlay.

---

## Task 13: README

**Files:**
- Create: `D:\App-Dev\pdf-viewer\README.md`

- [ ] **Step 1: Create `README.md`**

```markdown
# PDF Reader

Minimal Android PDF reader built with Tauri v2 + React + PDF.js. Designed to work on Huawei HMS and HarmonyOS-via-compat devices.

## Development

```bash
npm install
npm run tauri:dev   # desktop dev (fast feedback)
npm run tauri:build # Android APK
```

## Testing

```bash
npm test
```

## Architecture

See `docs/superpowers/specs/2026-07-04-pdf-reader-mvp-design.md`.

## Why this works on Huawei WebView

Three fixes applied in `src/lib/pdf/service.ts` and `src-tauri/tauri.conf.json`:
1. Canvas 2D context hint: `willReadFrequently: true`
2. Local PDF.js worker file (no CDN)
3. Android `largeHeap` + `hardwareAccelerated` manifest overrides

Plus a 10s per-page render timeout with a "Tap to retry" overlay.
```

---

---

## Task DRM-1: FocusHide component + text selection prevention

**Files:**
- Create: `D:\App-Dev\pdf-viewer\src\components\FocusHide.tsx`
- Modify: `D:\App-Dev\pdf-viewer\src\App.tsx`

- [ ] **Step 1: Create `src/components/FocusHide.tsx`**

```tsx
import { useEffect, useState, useCallback } from 'react'

type Props = {
  children: React.ReactNode
}

export default function FocusHide({ children }: Props) {
  const [visible, setVisible] = useState(true)
  const [showCover, setShowCover] = useState(false)

  const hide = useCallback(() => {
    setVisible(false)
    setShowCover(true)
  }, [])

  const reveal = useCallback(() => {
    setShowCover(false)
    setVisible(true)
  }, [])

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) hide()
    }
    const onBlur = () => hide()

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('blur', onBlur)

    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('blur', onBlur)
    }
  }, [hide])

  if (showCover) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-black text-white">
        <p className="text-lg mb-4">Content hidden</p>
        <button
          onClick={reveal}
          className="px-6 py-3 rounded-2xl bg-blue-600 text-white font-medium"
        >
          Tap to view
        </button>
      </div>
    )
  }

  return <>{children}</>
}
```

- [ ] **Step 2: Update `src/App.tsx` to wrap content with FocusHide**

Wrap the main content div with `<FocusHide>...</FocusHide>`. Result:

```tsx
import { useEffect } from 'react'
import { useStore } from './store'
import { loadDocument } from './lib/pdf'
import Toolbar from './components/Toolbar'
import Viewer from './components/Viewer'
import EmptyState from './components/EmptyState'
import FocusHide from './components/FocusHide'

declare global {
  interface Window {
    __TAURI__?: any
  }
}

async function pickAndLoad(
  setFile: (f: any, n: number) => void,
  onError: (msg: string) => void,
) {
  try {
    const { open } = await import('@tauri-apps/plugin-dialog')
    const { readFile } = await import('@tauri-apps/plugin-fs')
    const selected = await open({
      multiple: false,
      filters: [{ name: 'PDF', extensions: ['pdf'] }],
    })
    if (!selected) return
    const path = selected as string
    const bytes = await readFile(path)
    const numPages = await loadDocument(bytes)
    const name = path.split(/[\\/]/).pop() || 'document.pdf'
    setFile({ path, name, bytes }, numPages)
  } catch (e) {
    onError(e instanceof Error ? e.message : 'Failed to open file')
  }
}

export default function App() {
  const file = useStore((s) => s.file)
  const theme = useStore((s) => s.theme)
  const setFile = useStore((s) => s.setFile)
  const setTheme = useStore((s) => s.setTheme)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    setTheme(mq.matches ? 'dark' : 'light')
  }, [setTheme])

  const handleOpen = () => {
    pickAndLoad(setFile, (msg) => alert(msg))
  }

  return (
    <FocusHide>
      <div
        className={
          'h-screen w-screen flex flex-col ' +
          (theme === 'dark'
            ? 'dark bg-gray-900 text-gray-100'
            : 'bg-white text-gray-900')
        }
      >
        {file && <Toolbar onOpen={handleOpen} />}
        <div className="flex-1 overflow-hidden select-none" onContextMenu={(e) => e.preventDefault()}>
          {file ? <Viewer /> : <EmptyState onOpen={handleOpen} />}
        </div>
      </div>
    </FocusHide>
  )
}
```

Note: `select-none` prevents text selection; `onContextMenu` prevents long-press context menu. Both added to the main content div. The FocusHide wrapper is the outermost layer so it catches all content.

- [ ] **Step 3: Add `select-none` to `src/index.css` on viewer elements**

Add to `src/index.css`:
```css
html, body, #root {
  height: 100%;
  margin: 0;
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
}
```

---

## Task DRM-2: Watermark overlay component

**Files:**
- Create: `D:\App-Dev\pdf-viewer\src\components\Watermark.tsx`

- [ ] **Step 1: Create `src/components/Watermark.tsx`**

```tsx
type Props = {
  text?: string
}

export default function Watermark({ text = 'Copyright © Company' }: Props) {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
      <div
        className="text-gray-400/15 dark:text-gray-500/15 text-2xl font-bold whitespace-nowrap"
        style={{
          transform: 'rotate(-30deg)',
          transformOrigin: 'center center',
        }}
      >
        {text}
        <span className="inline-block mx-16" />
        {text}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Remove emoji from EmptyState**

In `src/components/EmptyState.tsx`, replace the emoji `📄` with a text-based icon:
```tsx
<div className="text-6xl font-bold text-gray-300 dark:text-gray-600">PDF</div>
```

---

## Task DRM-3: FLAG_SECURE via Android native activity

**Files:**
- Create: `D:\App-Dev\pdf-viewer\src-tauri\gen\android\app\src\main\java\com\appdev\pdfreader\MainActivity.java`

- [ ] **Step 1: Run `cargo tauri android init` to generate the Android project structure**

Run from `D:\App-Dev\pdf-viewer`:
```powershell
npm run tauri android init
```
Expected: Generates `src-tauri/gen/android/` with the Android project.

- [ ] **Step 2: Modify `MainActivity.java` to add FLAG_SECURE**

After generation, the file is at:
`D:\App-Dev\pdf-viewer\src-tauri\gen\android\app\src\main\java\com\appdev\pdfreader\MainActivity.java`

Read the existing file first (it extends `TauriActivity`). Then replace it with:

```java
package com.appdev.pdfreader;

import android.os.Bundle;
import android.view.WindowManager;
import com.tauri.app.TauriActivity;

public class MainActivity extends TauriActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setFlags(
            WindowManager.LayoutParams.FLAG_SECURE,
            WindowManager.LayoutParams.FLAG_SECURE
        );
    }
}
```

This blocks screenshots, screen recording, and recent-apps preview on Android (including Huawei HMS and HarmonyOS-via-compat).

- [ ] **Step 3: Verify the file persists**

Confirm the file exists and contains `FLAG_SECURE`. It will NOT be regenerated by subsequent `tauri build` runs — only by `tauri android init --force`.

---

**Spec coverage check:**
- Stack: Tauri v2 + React + TS + Vite + Tailwind + Zustand + PDF.js — covered in Tasks 1, 2, 3, 5.
- 4 layers (Tauri shell, PDF service, UI, state) — Tasks 3, 5, 6–9, 10.
- Huawei fix #1 (`willReadFrequently`) — Task 5 step 2.
- Huawei fix #2 (local worker) — Task 5 step 1 + step 2.
- Huawei fix #3 (manifest) — Task 11.
- Huawei fix #4 (10s timeout overlay) — Task 7.
- Components (App, Toolbar, Viewer, PageCanvas, EmptyState, ErrorOverlay) — Tasks 6, 7, 8, 9. ErrorOverlay inlined into PageCanvas for v1 simplicity.
- Data flow — Task 9.
- Zustand state shape — Task 3.
- Permissions (`dialog:default`, `fs:allow-read-file`) — Task 10 step 7.
- Error handling matrix — Tasks 7, 9.
- Unit test for `pdfService` — Tasks 4, 5.
- Manual device matrix — Task 12 step 4.
- Build & ship — Tasks 10, 11, 12.
- App identity (name + package id) — Task 10 step 4.
- 500-page test PDF — Task 12 step 4.

**Placeholder scan:** No "TBD" / "TODO" / "implement later". Every code block is complete.

**Type consistency:** `loadDocument(bytes)` returns `number` (page count) — used in Task 4 test and Task 9. `renderPage(pageNumber, canvas, scale)` signature consistent across Tasks 4, 5, 7. Zustand store fields (`file`, `numPages`, `currentPage`, `zoom`, `theme`) and actions (`setFile`, `clearFile`, `setCurrentPage`, `setZoom`, `setTheme`) consistent across Tasks 3, 6, 7, 8, 9.
