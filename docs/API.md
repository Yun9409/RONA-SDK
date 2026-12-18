# RONA SDK v1.2.0 API Reference

## 1. Packaging & Manifest (`manifest.json`)

RONA loads mini-apps from `.zip` archives containing a `manifest.json` (or `index.html`) and injects the sandboxed `window.rona` client runtime before any user script runs.

### Minimum `manifest.json`
```json
{
  "schemaVersion": "1.0",
  "id": "my-miniapp",
  "name": "My Mini-App",
  "version": "1.0.0",
  "tagline": "Short subtitle shown in RONA deck",
  "entry": "index.html",
  "accent": "#29B6F6",
  "permissions": ["llm", "images", "gallery", "ui"]
}
```

## 2. `window.rona` Namespaces

### `rona.info`
- `rona.info.get(): Promise<RonaHostInfo>` — Returns `{ appName: 'RONA', sdkVersion: '1.2.0', bridgeVersion: '1.2.0', platform, theme, themeMode, language, extensionId, capabilities, launchPayload }`.

### `rona.llm`
- `rona.llm.chat(req)` — Single-turn or multi-turn completion across `llama.cpp` (GGUF), `LiteRT-LM`, `AICore`, or Remote APIs. Supports `AbortSignal` and `jsonSchema`.
- `rona.llm.stream(req)` — Returns an `AsyncIterable<RonaLlmStreamChunk>` with `.abort()` and `.result: Promise<RonaLlmChatResponse>`.
- `rona.llm.vision(req)` — Multimodal vision prompt (`images: string[]` data URLs) with automatic routing to active Vision / AICore Image Description backend.
- `rona.llm.abort(requestId?)` — Cancels a specific request or all active requests from this extension.

### `rona.images`
- `rona.images.generate(req)` — Runs image generation against Lana (`sd`), `comfyui`, `forge`, `novelai`, `openrouter`, or `custom_api`. Supports `onProgress`, `signal`, and `saveToGallery`.
- `rona.images.listBackends()` — Lists image backends and registered Lana models.

### `rona.gallery`
- `rona.gallery.list(opts?)` — Reads items from RONA's unified gallery (`limit`, `offset`).
- `rona.gallery.save(input)` — Saves a `data:image/*` image to the unified gallery and notifies listeners.
- `rona.gallery.pick(opts?)` — Opens RONA's native unified gallery picker modal and resolves with the selected `RonaGalleryItem | null`.

### `rona.memories`
- `rona.memories.list(opts?)` — Lists long-term constellation memory nodes.
- `rona.memories.search(query, opts?)` — Retrieves relevant LTM nodes using RONA's token + recency + importance engine.
- `rona.memories.add(input)` — Inserts or merges a non-protected LTM memory node.
- `rona.memories.remove(id)` — Deletes a memory node. **Protected nodes (`manual-solo`, `manual-group`, `imported`, `pinned`, `ltm-manual-*`) are strictly protected and never overwritten or deleted.**

### `rona.characters` & `rona.models`
- `rona.characters.list()` / `get(id)` / `getActiveChat()`
- `rona.models.list()` / `getStatus()`

### `rona.audio`
- `rona.audio.speak(text, opts?)`, `stopSpeaking()`, `listVoices(locale?)`, `listen(opts?)` — Uses Android on-device ML Kit TTS/STT when available, falling back cleanly to Web Speech APIs.

### `rona.storage`
- App-isolated KV & binary Blob storage (`scope: 'app'`, default) or cross-extension shared namespace (`scope: 'shared'`).
- Methods: `get`, `set`, `remove`, `keys`, `getBlob`, `setBlob`.

### `rona.ui`
- `rona.ui.toast(message, opts?)`
- `rona.ui.onThemeChange(handler)` — Fires `'light'` (Arona) or `'dark'` (Plana) on theme switch; returns an unsubscribe function.
- `rona.ui.navigate(target)` — Navigates RONA shell (`'home'`, `'chat'`, `'sd_studio'`, `'image'`, `'ltm'`, `'workshop'`, `'model_hub'`, `'aicore'`, `'settings'`, etc.).
- `rona.ui.openMiniApp(extensionId, launchPayload?)` — Launches another installed mini-app and passes `launchPayload` into its `rona.info.get().launchPayload`.

### `rona.bus`, `rona.ipc`, `rona.registry`
- `rona.bus.emit(topic, payload?)` & `rona.bus.on(topic, handler)` — Global Pub/Sub across host and mounted mini-apps (`'*'` wildcard supported).
- `rona.ipc.handle(method, handler)` & `rona.ipc.call(targetExtensionId, method, params?, opts?)` — Targeted request/reply RPC between mini-apps.
- `rona.registry.registerProvider(service, handler?)`, `listProviders(capability?)`, `invokeProvider(providerId, params?, opts?)` — Dynamic capability discovery and invocation across extensions.
