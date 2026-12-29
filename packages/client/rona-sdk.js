export const RONA_SDK_VERSION = '1.5.1';
export const RONA_BRIDGE_VERSION = '1.5.1';

export class RonaSdkError extends Error {
  constructor(message) {
    super(message);
    this.name = 'RonaSdkError';
  }
}

export class RonaUnavailableError extends RonaSdkError {
  constructor(message = 'window.rona is unavailable. Open this mini-app inside RONA.') {
    super(message);
    this.name = 'RonaUnavailableError';
  }
}

export class RonaTimeoutError extends RonaSdkError {
  constructor(message = 'RONA SDK operation timed out.') {
    super(message);
    this.name = 'RonaTimeoutError';
  }
}

export function isRonaAvailable() {
  return typeof window !== 'undefined' && Boolean(window.rona);
}

export function getRona() {
  if (!isRonaAvailable()) {
    throw new RonaUnavailableError();
  }
  return window.rona;
}

export function waitForRona(timeoutMs = 3000) {
  if (isRonaAvailable()) {
    return Promise.resolve(window.rona);
  }
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const timer = setInterval(() => {
      if (isRonaAvailable()) {
        clearInterval(timer);
        resolve(window.rona);
        return;
      }
      if (Date.now() - start >= timeoutMs) {
        clearInterval(timer);
        reject(new RonaUnavailableError());
      }
    }, 25);
  });
}

export async function withTimeout(runWithSignal, timeoutMs = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(100, timeoutMs));
  try {
    return await runWithSignal(controller.signal);
  } catch (err) {
    if (controller.signal.aborted) {
      throw new RonaTimeoutError(`Operation timed out after ${timeoutMs}ms`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function collectStreamText(streamHandle, onDelta) {
  let latest = '';
  for await (const chunk of streamHandle) {
    latest = chunk.text || latest + (chunk.delta || '');
    if (typeof onDelta === 'function') {
      onDelta(latest, chunk);
    }
  }
  const final = await streamHandle.result;
  return final.text || latest;
}

let fallbackRpcSeq = 0;

function invokePostMessageRpc(method, params, timeoutMs = 30000) {
  if (typeof window === 'undefined' || !window.parent || window.parent === window) {
    return Promise.reject(new RonaUnavailableError());
  }
  const requestId = `sdk-rpc-${Date.now()}-${++fallbackRpcSeq}`;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      window.removeEventListener('message', onMessage);
      reject(new RonaTimeoutError(`RONA RPC "${method}" timed out after ${timeoutMs}ms`));
    }, Math.max(500, timeoutMs));

    const onMessage = (event) => {
      if (event.source !== window.parent) return;
      const data = event && event.data;
      if (!data || data.__ronaRpcRes !== true || data.requestId !== requestId) return;
      clearTimeout(timer);
      window.removeEventListener('message', onMessage);
      if (data.ok) {
        resolve(data.result);
      } else {
        reject(new RonaSdkError(data.error || `RONA RPC "${method}" failed`));
      }
    };

    window.addEventListener('message', onMessage);
    window.parent.postMessage(
      {
        __ronaRpc: true,
        requestId,
        method,
        params: params === undefined ? null : params,
      },
      '*'
    );
  });
}

function invokeHostDomainMethod(domain, methodName, args, rpcParams, ronaInstance, timeoutMs = 30000) {
  const rona = ronaInstance || (isRonaAvailable() ? window.rona : null);
  const direct = rona && rona[domain] && rona[domain][methodName];
  if (typeof direct === 'function') {
    return direct.apply(rona[domain], args);
  }
  const rpcMethod = `${domain}.${methodName}`;
  if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
    return invokePostMessageRpc(rpcMethod, rpcParams, timeoutMs);
  }
  if (rona && rona.ipc && typeof rona.ipc.call === 'function') {
    return rona.ipc.call('host', rpcMethod, rpcParams);
  }
  return Promise.reject(new RonaUnavailableError());
}

export function createVoiceClient(ronaInstance) {
  return {
    getStatus: () => invokeHostDomainMethod('voice', 'getStatus', [], null, ronaInstance),
    getCatalog: () => invokeHostDomainMethod('voice', 'getCatalog', [], null, ronaInstance),
    installModel: (payload) =>
      invokeHostDomainMethod('voice', 'installModel', [payload], payload || {}, ronaInstance),
    cancelInstall: (payload) =>
      invokeHostDomainMethod('voice', 'cancelInstall', [payload], payload || {}, ronaInstance),
    listVoiceBank: () => invokeHostDomainMethod('voice', 'listVoiceBank', [], null, ronaInstance),
    importVoice: (payload) =>
      invokeHostDomainMethod('voice', 'importVoice', [payload], payload || {}, ronaInstance),
    deleteVoice: (voiceId) => {
      const params =
        typeof voiceId === 'string' ? { voiceId } : voiceId && typeof voiceId === 'object' ? voiceId : { voiceId: '' };
      return invokeHostDomainMethod('voice', 'deleteVoice', [voiceId], params, ronaInstance);
    },
    listElevenLabsVoices: (params) =>
      invokeHostDomainMethod('voice', 'listElevenLabsVoices', [params], params || {}, ronaInstance),
    pullElevenLabs: (payload) =>
      invokeHostDomainMethod('voice', 'pullElevenLabs', [payload], payload || {}, ronaInstance),
    exportVoiceToDownloads: (params) =>
      invokeHostDomainMethod('voice', 'exportVoiceToDownloads', [params], params || {}, ronaInstance, 60000),
    openVoicesFolder: () =>
      invokeHostDomainMethod('voice', 'openVoicesFolder', [], null, ronaInstance),
    getRouting: () => invokeHostDomainMethod('voice', 'getRouting', [], null, ronaInstance),
    updateRouting: (patch) =>
      invokeHostDomainMethod('voice', 'updateRouting', [patch], patch || {}, ronaInstance),
    getAndroidQwen3Status: () =>
      invokeHostDomainMethod('voice', 'getAndroidQwen3Status', [], null, ronaInstance),
    downloadAndroidQwen3Model: (payload) =>
      invokeHostDomainMethod('voice', 'downloadAndroidQwen3Model', [payload], payload || {}, ronaInstance),
    deleteAndroidQwen3Model: (payload) =>
      invokeHostDomainMethod('voice', 'deleteAndroidQwen3Model', [payload], payload || {}, ronaInstance),
    designVoice: (payload) =>
      invokeHostDomainMethod('voice', 'designVoice', [payload], payload || {}, ronaInstance),
    synthesizeCustomVoice: (payload) =>
      invokeHostDomainMethod('voice', 'synthesizeCustomVoice', [payload], payload || {}, ronaInstance),
    previewSpeak: (payload) =>
      invokeHostDomainMethod('voice', 'previewSpeak', [payload], payload || {}, ronaInstance),
    stopSpeak: () => invokeHostDomainMethod('voice', 'stopSpeak', [], null, ronaInstance),
    listCharacters: () => invokeHostDomainMethod('voice', 'listCharacters', [], null, ronaInstance),
    updateCharacterVoice: (characterId, voiceProfile) =>
      invokeHostDomainMethod(
        'voice',
        'updateCharacterVoice',
        [characterId, voiceProfile],
        { characterId, voiceProfile: voiceProfile ?? null },
        ronaInstance
      ),
  };
}

export function createAiCoreClient(ronaInstance) {
  return {
    getState: () => invokeHostDomainMethod('aicore', 'getState', [], null, ronaInstance),
    checkCapabilities: () =>
      invokeHostDomainMethod('aicore', 'checkCapabilities', [], null, ronaInstance),
    downloadFeature: (feature) => {
      const params =
        typeof feature === 'string' ? { feature } : feature && typeof feature === 'object' ? feature : { feature: '' };
      return invokeHostDomainMethod('aicore', 'downloadFeature', [feature], params, ronaInstance);
    },
    cancelDownload: (feature) =>
      invokeHostDomainMethod('aicore', 'cancelDownload', [feature], { feature }, ronaInstance),
    releaseFeature: (feature) =>
      invokeHostDomainMethod('aicore', 'releaseFeature', [feature], { feature }, ronaInstance),
    updateSettings: (patch) =>
      invokeHostDomainMethod('aicore', 'updateSettings', [patch], patch || {}, ronaInstance),
    runPlayground: (payload) =>
      invokeHostDomainMethod('aicore', 'runPlayground', [payload], payload || {}, ronaInstance),
  };
}

export function createAgentsClient(ronaInstance) {
  return {
    getState: () => invokeHostDomainMethod('agents', 'getState', [], null, ronaInstance),
    saveAgent: (agent) =>
      invokeHostDomainMethod('agents', 'saveAgent', [agent], { agent }, ronaInstance),
    deleteAgent: (agentId) =>
      invokeHostDomainMethod('agents', 'deleteAgent', [agentId], { agentId }, ronaInstance),
    setActiveAgents: (ids) =>
      invokeHostDomainMethod('agents', 'setActiveAgents', [ids], ids || {}, ronaInstance),
    saveSkill: (skill) =>
      invokeHostDomainMethod('agents', 'saveSkill', [skill], { skill }, ronaInstance),
    deleteSkill: (skillId) =>
      invokeHostDomainMethod('agents', 'deleteSkill', [skillId], { skillId }, ronaInstance),
    updateRouting: (patch) =>
      invokeHostDomainMethod('agents', 'updateRouting', [patch], patch || {}, ronaInstance),
  };
}

export function createWebUiClient(ronaInstance) {
  return {
    getState: () => invokeHostDomainMethod('webui', 'getState', [], null, ronaInstance),
    saveState: (patch) =>
      invokeHostDomainMethod('webui', 'saveState', [patch], patch || {}, ronaInstance),
    openNativeBrowser: (payload) =>
      invokeHostDomainMethod('webui', 'openNativeBrowser', [payload], payload || {}, ronaInstance),
    drainCapturedImages: () =>
      invokeHostDomainMethod('webui', 'drainCapturedImages', [], null, ronaInstance),
    importCapturedToGallery: (payload) =>
      invokeHostDomainMethod(
        'webui',
        'importCapturedToGallery',
        [payload],
        payload || {},
        ronaInstance
      ),
  };
}

export function createTagsClient(ronaInstance) {
  return {
    getStatus: () => invokeHostDomainMethod('tags', 'getStatus', [], null, ronaInstance),
    search: (params) =>
      invokeHostDomainMethod('tags', 'search', [params], params || { query: '' }, ronaInstance),
    importCsv: (params) =>
      invokeHostDomainMethod('tags', 'importCsv', [params], params || { csvText: '' }, ronaInstance, 120000),
    clearDictionary: () =>
      invokeHostDomainMethod('tags', 'clearDictionary', [], null, ronaInstance),
    listCustomTags: () =>
      invokeHostDomainMethod('tags', 'listCustomTags', [], null, ronaInstance),
    upsertCustomTag: (entry) =>
      invokeHostDomainMethod('tags', 'upsertCustomTag', [entry], entry || {}, ronaInstance),
    deleteCustomTag: (tag) =>
      invokeHostDomainMethod(
        'tags',
        'deleteCustomTag',
        [tag],
        typeof tag === 'string' ? { tag } : tag || { tag: '' },
        ronaInstance
      ),
  };
}

export function createWorkshopClient(ronaInstance) {
  return {
    listCharacters: () =>
      invokeHostDomainMethod('workshop', 'listCharacters', [], null, ronaInstance),
    getCharacter: (id) =>
      invokeHostDomainMethod('workshop', 'getCharacter', [id], { id }, ronaInstance),
    saveCharacter: (character) =>
      invokeHostDomainMethod('workshop', 'saveCharacter', [character], { character }, ronaInstance),
    deleteCharacter: (id) =>
      invokeHostDomainMethod('workshop', 'deleteCharacter', [id], { id }, ronaInstance),
    importCharacterFile: (params) =>
      invokeHostDomainMethod('workshop', 'importCharacterFile', [params], params || {}, ronaInstance, 60000),
    exportCharacterCard: (params) =>
      invokeHostDomainMethod('workshop', 'exportCharacterCard', [params], params || {}, ronaInstance, 60000),
    runCopilot: (params) =>
      invokeHostDomainMethod('workshop', 'runCopilot', [params], params || {}, ronaInstance, 120000),
    listPresets: () =>
      invokeHostDomainMethod('workshop', 'listPresets', [], null, ronaInstance),
  };
}

export function createModelHubClient(ronaInstance) {
  return {
    getState: () => invokeHostDomainMethod('modelHub', 'getState', [], null, ronaInstance),
    searchHuggingFace: (params) =>
      invokeHostDomainMethod('modelHub', 'searchHuggingFace', [params], params || {}, ronaInstance, 45000),
    fetchRepoFiles: (params) =>
      invokeHostDomainMethod('modelHub', 'fetchRepoFiles', [params], params || {}, ronaInstance, 45000),
    startDownload: (params) =>
      invokeHostDomainMethod('modelHub', 'startDownload', [params], params || {}, ronaInstance),
    pauseDownload: (id) =>
      invokeHostDomainMethod('modelHub', 'pauseDownload', [id], { id }, ronaInstance),
    resumeDownload: (id) =>
      invokeHostDomainMethod('modelHub', 'resumeDownload', [id], { id }, ronaInstance),
    cancelDownload: (id) =>
      invokeHostDomainMethod('modelHub', 'cancelDownload', [id], { id }, ronaInstance),
    deleteLocalModel: (id) =>
      invokeHostDomainMethod('modelHub', 'deleteLocalModel', [id], { id }, ronaInstance, 60000),
    importExternalModelFile: (params) =>
      invokeHostDomainMethod('modelHub', 'importExternalModelFile', [params], params || {}, ronaInstance, 120000),
    saveHfToken: (token) =>
      invokeHostDomainMethod('modelHub', 'saveHfToken', [token], { token: String(token ?? '') }, ronaInstance),
    verifyModelIntegrity: (id) =>
      invokeHostDomainMethod('modelHub', 'verifyModelIntegrity', [id], { id }, ronaInstance, 120000),
  };
}

export function createGalleryClient(ronaInstance) {
  return {
    list: (opts) => invokeHostDomainMethod('gallery', 'list', [opts], opts || {}, ronaInstance),
    save: (input) => invokeHostDomainMethod('gallery', 'save', [input], input || {}, ronaInstance),
    pick: (opts) => invokeHostDomainMethod('gallery', 'pick', [opts], opts || {}, ronaInstance),
    open: () => invokeHostDomainMethod('gallery', 'open', [], null, ronaInstance),
    search: (opts) => invokeHostDomainMethod('gallery', 'search', [opts], opts || {}, ronaInstance),
    getEmbeddingStatus: () =>
      invokeHostDomainMethod('gallery', 'getEmbeddingStatus', [], null, ronaInstance),
    listImages: (params) =>
      invokeHostDomainMethod('gallery', 'listImages', [params], params || {}, ronaInstance),
    getImage: (id) =>
      invokeHostDomainMethod('gallery', 'getImage', [id], { id }, ronaInstance),
    deleteImages: (ids) =>
      invokeHostDomainMethod(
        'gallery',
        'deleteImages',
        [ids],
        Array.isArray(ids) ? { ids } : ids || { ids: [] },
        ronaInstance
      ),
    toggleFavorite: (id) =>
      invokeHostDomainMethod('gallery', 'toggleFavorite', [id], { id }, ronaInstance),
    exportImage: (id) =>
      invokeHostDomainMethod('gallery', 'exportImage', [id], { id }, ronaInstance, 60000),
    sendToStudio: (params) =>
      invokeHostDomainMethod('gallery', 'sendToStudio', [params], params || {}, ronaInstance),
  };
}

export function createGroupChatClient(ronaInstance) {
  return {
    getState: () => invokeHostDomainMethod('groupChat', 'getState', [], null, ronaInstance),
    listSessions: () => invokeHostDomainMethod('groupChat', 'listSessions', [], null, ronaInstance),
    saveSession: (session) =>
      invokeHostDomainMethod('groupChat', 'saveSession', [session], { session }, ronaInstance),
    deleteSession: (id) =>
      invokeHostDomainMethod('groupChat', 'deleteSession', [id], { id }, ronaInstance),
    listWorldviews: () =>
      invokeHostDomainMethod('groupChat', 'listWorldviews', [], null, ronaInstance),
    saveWorldview: (wv) =>
      invokeHostDomainMethod('groupChat', 'saveWorldview', [wv], { worldview: wv, wv }, ronaInstance),
    deleteWorldview: (id) =>
      invokeHostDomainMethod('groupChat', 'deleteWorldview', [id], { id }, ronaInstance),
    runTurn: (params) =>
      invokeHostDomainMethod('groupChat', 'runTurn', [params], params || {}, ronaInstance, 180000),
    stopTurn: () => invokeHostDomainMethod('groupChat', 'stopTurn', [], null, ronaInstance),
    speakMessage: (params) =>
      invokeHostDomainMethod('groupChat', 'speakMessage', [params], params || {}, ronaInstance, 60000),
  };
}

export function createMemoryDocsClient(ronaInstance) {
  return {
    getMemoryState: () =>
      invokeHostDomainMethod('memoryDocs', 'getMemoryState', [], null, ronaInstance),
    upsertMemories: (nodes) =>
      invokeHostDomainMethod('memoryDocs', 'upsertMemories', [nodes], { nodes }, ronaInstance),
    deleteMemories: (ids) =>
      invokeHostDomainMethod(
        'memoryDocs',
        'deleteMemories',
        [ids],
        Array.isArray(ids) ? { ids } : ids || { ids: [] },
        ronaInstance
      ),
    updateMemorySettings: (patch) =>
      invokeHostDomainMethod('memoryDocs', 'updateMemorySettings', [patch], patch || {}, ronaInstance),
    consolidateNow: (params) =>
      invokeHostDomainMethod('memoryDocs', 'consolidateNow', [params], params || {}, ronaInstance, 120000),
    listDocuments: () =>
      invokeHostDomainMethod('memoryDocs', 'listDocuments', [], null, ronaInstance),
    importDocument: (params) =>
      invokeHostDomainMethod('memoryDocs', 'importDocument', [params], params || {}, ronaInstance, 120000),
    deleteDocument: (docId) =>
      invokeHostDomainMethod('memoryDocs', 'deleteDocument', [docId], { docId }, ronaInstance),
    searchKnowledge: (params) =>
      invokeHostDomainMethod('memoryDocs', 'searchKnowledge', [params], params || {}, ronaInstance, 60000),
  };
}

export function createPresetsClient(ronaInstance) {
  return {
    listPresets: () => invokeHostDomainMethod('presets', 'listPresets', [], null, ronaInstance),
    getActivePresetId: () =>
      invokeHostDomainMethod('presets', 'getActivePresetId', [], null, ronaInstance),
    setActivePresetId: (id) =>
      invokeHostDomainMethod('presets', 'setActivePresetId', [id], { id: id ?? null }, ronaInstance),
    savePreset: (preset) =>
      invokeHostDomainMethod('presets', 'savePreset', [preset], { preset }, ronaInstance),
    deletePreset: (id) =>
      invokeHostDomainMethod('presets', 'deletePreset', [id], { id }, ronaInstance),
    importPresetJson: (jsonText) =>
      invokeHostDomainMethod(
        'presets',
        'importPresetJson',
        [jsonText],
        typeof jsonText === 'string' ? { jsonText } : jsonText || {},
        ronaInstance
      ),
    exportPresetJson: (id) =>
      invokeHostDomainMethod('presets', 'exportPresetJson', [id], { id }, ronaInstance),
  };
}

export function createDeviceSyncClient(ronaInstance) {
  return {
    getState: () => invokeHostDomainMethod('deviceSync', 'getState', [], null, ronaInstance),
    updatePcServerConfig: (patch) =>
      invokeHostDomainMethod('deviceSync', 'updatePcServerConfig', [patch], patch || {}, ronaInstance),
    testPcConnection: () =>
      invokeHostDomainMethod('deviceSync', 'testPcConnection', [], null, ronaInstance, 30000),
    getPcAdminSnapshot: () =>
      invokeHostDomainMethod('deviceSync', 'getPcAdminSnapshot', [], null, ronaInstance, 30000),
    triggerPcRuntimeAction: (params) =>
      invokeHostDomainMethod('deviceSync', 'triggerPcRuntimeAction', [params], params || {}, ronaInstance, 60000),
    triggerPcRemoteUpdate: (params) =>
      invokeHostDomainMethod('deviceSync', 'triggerPcRemoteUpdate', [params], params || {}, ronaInstance, 60000),
    getMobileNodeState: () =>
      invokeHostDomainMethod('deviceSync', 'getMobileNodeState', [], null, ronaInstance),
    updateMobileNodeConfig: (patch) =>
      invokeHostDomainMethod('deviceSync', 'updateMobileNodeConfig', [patch], patch || {}, ronaInstance),
    getSyncStatus: () =>
      invokeHostDomainMethod('deviceSync', 'getSyncStatus', [], null, ronaInstance),
    runManualSync: (params) =>
      invokeHostDomainMethod('deviceSync', 'runManualSync', [params], params || {}, ronaInstance, 120000),
  };
}

export const voice = createVoiceClient();
export const aicore = createAiCoreClient();
export const agents = createAgentsClient();
export const webui = createWebUiClient();
export const tags = createTagsClient();
export const workshop = createWorkshopClient();
export const modelHub = createModelHubClient();
export const gallery = createGalleryClient();
export const groupChat = createGroupChatClient();
export const memoryDocs = createMemoryDocsClient();
export const presets = createPresetsClient();
export const deviceSync = createDeviceSyncClient();

export function createRonaClient(ronaInstance) {
  const base = ronaInstance || getRona();
  return {
    base,
    voice: createVoiceClient(base),
    aicore: createAiCoreClient(base),
    agents: createAgentsClient(base),
    webui: createWebUiClient(base),
    tags: createTagsClient(base),
    workshop: createWorkshopClient(base),
    modelHub: createModelHubClient(base),
    gallery: createGalleryClient(base),
    groupChat: createGroupChatClient(base),
    memoryDocs: createMemoryDocsClient(base),
    presets: createPresetsClient(base),
    deviceSync: createDeviceSyncClient(base),
  };
}
