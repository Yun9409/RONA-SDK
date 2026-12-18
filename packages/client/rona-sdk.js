export const RONA_SDK_VERSION = '1.2.0';
export const RONA_BRIDGE_VERSION = '1.2.0';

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
