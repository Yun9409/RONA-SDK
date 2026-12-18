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

## 3. Server 백엔드 (SDK v1.2.1)

PC에서 실행하는 `rona-pc-server`에 LLM과 이미지 생성을 맡기는 `server` 실행 백엔드가 추가되었습니다. 브리지 버전(`1.2.0`)은 그대로이며 모든 항목은 선택(optional)입니다.

- `RonaLlmChatRequest.runtime`, `RonaLlmVisionRequest.runtime`: `'server'` 추가
- `RonaImageGenerateRequest.backend`: `'server'` 추가
- `RonaImageGenerateRequest`: `serverModelId`, `serverVaeId`, `serverClipLId`, `serverClipGId`, `serverT5xxlId`, `serverLlmEncoderId`
- `RonaSdStudioSnapshot`: `serverBaseUrl`, `serverSelected*`, `serverModels`, `serverStatus`
- `rona.models.listServerModels({ rescan? })`: 서버의 `GET /api/models` 결과(`RonaServerModelsCatalog`)
- `rona.models.getServerStatus()`: GPU·CUDA·VRAM·모델 수·엔진 상태(`RonaServerStatusSnapshot`)
- `rona.models.unloadServerEngine()`: 서버의 LLM·이미지 엔진을 모두 종료하고 VRAM 반환

이미지 생성 단계 표시는 `LLM 종료 중` → `이미지 모델 로드 중` → `생성 중` → `메모리 정리 중` 순서로 `onProgress.phase` 에 전달됩니다.
