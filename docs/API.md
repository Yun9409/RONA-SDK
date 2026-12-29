# RONA SDK v1.5.1 API Reference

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
  "mode": "workspace-tile",
  "accent": "#29B6F6",
  "permissions": ["llm", "images", "gallery", "ui"]
}
```

## 2. `window.rona` Namespaces

### `rona.info`
- `rona.info.get(): Promise<RonaHostInfo>` — Returns `{ appName: 'RONA', sdkVersion: '1.5.1', bridgeVersion: '1.5.1', platform, isDesktop, theme, palette, themeMode, language, extensionId, capabilities, launchPayload }`.

### `rona.llm`
- `rona.llm.chat(req)` — Single-turn or multi-turn completion across `llama.cpp` (GGUF), `LiteRT-LM`, `AICore`, or Remote APIs. Supports `AbortSignal` and `jsonSchema`.
- `rona.llm.stream(req)` — Returns an `AsyncIterable<RonaLlmStreamChunk>` with `.abort()` and `.result: Promise<RonaLlmChatResponse>`.
- `rona.llm.vision(req)` — Multimodal vision prompt (`images: string[]` data URLs) with automatic routing to active Vision / AICore Image Description backend.
- `rona.llm.abort(requestId?)` — Cancels a specific request or all active requests from this extension.

### `rona.images`
- `rona.images.generate(req)` — Runs image generation against Lana (`sd`), `comfyui`, `forge`, `novelai`, `openrouter`, `server`, or `custom_api`. Supports `onProgress`, `signal`, and `saveToGallery`.
- `rona.images.cancel()` — Cancels the active image generation job.
- `rona.images.listBackends()` — Lists image backends and registered Lana models.

### `rona.videos?` (Optional Namespace)
Optional namespace for local, PC server, or external API video generation (`T2V` / `I2V`). Check `window.rona.videos` before calling.
- `rona.videos.getCapabilities(): Promise<RonaVideoCapabilitiesSnapshot>` — Returns backend availability (`local`, `server`, `external_api`), detected/available models, and recommended video model metadata (`recommendedModels`).
- `rona.videos.generate(req: RonaVideoGenerateRequest): Promise<RonaVideoGenerateResponse>` — Generates a video with `{ mode, inputMode, prompt, negativePrompt?, modelPreset?, width, height, durationSec, fps, targetFrames?, steps?, cfgScale?, seed?, initImageDataUrl?, framing?, externalApi?, signal?, onProgress? }` and returns video URL, dimensions, timing breakdown (`stageTimings`), and saved gallery metadata.
- `rona.videos.cancel(): Promise<void>` — Cancels the active video generation job.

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

### `rona.fs` (Requires `"fs"` permission)
Native filesystem mojibake inspection/repair and Android storage permission helpers.
- `rona.fs.pickAndPreviewMojibake(opts: { sourceCharset: string }): Promise<RonaMojibakeRepairResult>` — Opens a folder picker and previews broken filename recovery without modifying files.
- `rona.fs.repairMojibakeFolder(opts: { path: string; sourceCharset: string; dryRun?: boolean }): Promise<RonaMojibakeRepairResult>` — Scans and repairs mojibake filenames inside `path` (or previews when `dryRun: true`).
- `rona.fs.requestStoragePermission(): Promise<{ granted: boolean; openedSettings?: boolean }>` — Requests Android external storage access permission.
- `rona.fs.hasStoragePermission(): Promise<boolean>` — Checks whether external storage access permission is currently granted.

### `rona.encoding` (Requires `"encoding"` permission)
Locale profile configuration and text mojibake restoration helpers.
- `rona.encoding.getConfig(): Promise<RonaLocaleConfig>` — Reads the current locale/encoding profile configuration and per-game overrides.
- `rona.encoding.saveConfig(config: RonaLocaleConfig): Promise<RonaLocaleConfig>` — Persists updated locale/encoding settings.
- `rona.encoding.repairText(opts: { text: string; sourceCharset: RonaLocaleCharset }): Promise<{ before: string; after: string; changed: boolean }>` — Restores mojibake text encoded in `MS932`, `GBK`, `Big5`, `EUC-KR`, or `UTF-8`.
- `rona.encoding.listGames(): Promise<RonaGameEntry[]>` — Lists registered games for per-game locale override mapping.

### `rona.games` (Requires `"games"` permission)
Game library management, ZIP/folder import, runtime bridge, live session control, and in-game translation.
- Library & Import: `list(): Promise<RonaGameEntry[]>`, `saveLibrary(games: RonaGameEntry[]): Promise<void>`, `getPrefs(): Promise<Record<string, unknown>>`, `savePrefs(patch: Record<string, unknown>): Promise<Record<string, unknown>>`, `pickFolder(): Promise<RonaGameEntry | null>`, `importZip(opts?: { charset?: string }): Promise<RonaGameEntry | null>`, `scanDevice(): Promise<{ games: RonaGameEntry[]; addedCount: number; hasAllFilesAccess: boolean }>`, `registerPath(path: string): Promise<RonaGameEntry>`, `remove(id: string): Promise<{ ok: boolean }>`.
- PC Runtime & Container: `getPcRuntimeStatus(): Promise<RonaPcRuntimeInfo | null>`, `installPcRuntime()`, `openPcRuntimeApp(opts?: { packageName?: string; startOverlay?: boolean })`, `uninstallPcRuntime(packageName: string)`, `startPcImeOverlay(opts?: { stop?: boolean })`, `requestPcImeOverlayPermission()`, `launchPcGame(opts: Record<string, unknown>)`, `updatePcGameConfig(opts: Record<string, unknown>): Promise<RonaGameEntry>`, `readPcGameLaunchLog(opts: { exePath?: string; rootPath?: string })`.
- Session & Translation: `startSession(opts: { gameId: string; directTouch?: boolean; orientation?: 'landscape' | 'portrait' | 'auto' })`, `stopSession()`, `setSessionLayout(opts: { directTouch?: boolean; topInsetPx?: number; bottomInsetPx?: number; orientation?: 'landscape' | 'portrait' | 'auto'; immersive?: boolean })`, `sendSessionCommand(payload: Record<string, unknown>)`, `translateDialogue(opts: { speaker?: string; text: string; choices?: string[]; targetLang?: string })`, `translateScreen(opts: { imageDataUrl: string; targetLang?: string })`.

### `rona.media` (Requires `"media"` permission)
Offline media vault management, ZIP/file import, LibVLC playback, playlists, real-time Korean subtitles, and optional scene search.
- Vault & Import: `listVault(): Promise<{ items: RonaMediaVaultItem[]; vaultPath: string; legacyVaultPath?: string }>`, `importZip(opts?: { charset?: string; signal?: AbortSignal }): Promise<RonaMediaImportZipResult | null>`, `pickFiles(opts?: { multiple?: boolean; title?: string }): Promise<{ item: RonaMediaVaultItem; importedCount: number } | null>`, `deleteItem(id: string): Promise<{ ok: boolean }>`, `deleteSourceZip(opts: { sourceZipToken?: string; sourceZipPath?: string }): Promise<{ ok: boolean; deleted: boolean; message: string }>`, `getStreamUrl(opts: { itemId: string; trackIndex?: number; relPath?: string })`.
- Playback & Playlists: `openPlayer(opts: { itemId?: string; trackIndex?: number; playlistId?: string; startPositionMs?: number; backgroundPlay?: boolean; koSubtitle?: boolean })`, `openExternalPlayer(opts: { itemId: string; trackIndex?: number; relPath?: string })`, `getPlaybackState(): Promise<RonaMediaPlaybackState>`, `controlPlayback(opts: { action: 'play' | 'pause' | 'toggle' | 'seek_delta' | 'next' | 'prev' | 'stop'; deltaMs?: number }): Promise<RonaMediaPlaybackState>`, `getPlaylists(): Promise<RonaMediaPlaylist[]>`, `savePlaylists(playlists: RonaMediaPlaylist[]): Promise<RonaMediaPlaylist[]>`.
- Settings, Subtitles & Scene Search: `getSettings(): Promise<RonaMediaSettings>`, `saveSettings(patch: Partial<RonaMediaSettings>): Promise<RonaMediaSettings>`, `getSubtitleStatus(): Promise<RonaMediaSubtitleEngineStatus>`, `downloadAsrModel(opts?: { signal?: AbortSignal; onProgress?: (progress: { phase: string; percent: number; downloadedMB?: number; totalMB?: number }) => void }): Promise<RonaMediaSubtitleEngineStatus>`, `clearSubtitleCache(opts: { itemId: string; trackIndex?: number }): Promise<{ ok: boolean; deletedCount: number }>`, `searchScenes?(opts: { itemId?: string; trackIndex?: number; query: string; topK?: number })`, `getEmbeddingStatus?(): Promise<RonaEmbeddingStatus>`.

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
