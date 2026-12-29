# RONA SDK (`RONA-SDK`)

**RONA**의 독립 OTA 모듈(`slot-override` · `workspace-tile` · `background`) 개발·빌드·배포를 위한 공식 TypeScript 선언, 매니페스트 스키마, 중앙 OTA 모듈 카탈로그 및 표준 스타터 템플릿 저장소입니다.

> **RONA SDK Version**: `1.5.1` · **Host Bridge Version**: `1.5.1` (`window.rona.bridgeVersion`)

---

## 비영리 개인 프로젝트 안내 (Notice & Disclaimer)

- 본 저장소(`RONA-SDK`)는 개인 학습 및 개인 사용 목적의 비영리 프로젝트 **RONA AI**의 독립 모듈 개발 규격 및 OTA 카탈로그를 분리 관리하기 위한 저장소입니다.
- 본 저장소 루트에는 별도 오픈소스 `LICENSE` 파일이 존재하지 않으며, 모든 고유 소스 코드·타입·스키마·문서의 권리는 저작권자에게 유보됩니다(**All Rights Reserved**).

---

## 저장소 구조 (Repository Structure)

| 경로 | 설명 |
| --- | --- |
| [`rona-sdk.d.ts`](./rona-sdk.d.ts) / [`types/index.d.ts`](./types/index.d.ts) | `window.rona` 전체 18개 네임스페이스(`info`, `llm`, `images`, `videos?`, `gallery`, `memories`, `characters`, `models`, `fs`, `encoding`, `games`, `media`, `audio`, `storage`, `ui`, `bus`, `ipc`, `registry`) 선언 |
| [`manifest.schema.json`](./manifest.schema.json) / [`schema/manifest.schema.json`](./schema/manifest.schema.json) | 모듈 `.zip` 내부 `manifest.json` 표준 스키마 (`slot-override` · `workspace-tile` · `background`) |
| [`ota-modules.json`](./ota-modules.json) | RONA 본체 `앱 관리` 및 `설정 → OTA 업데이트`가 조회하는 중앙 OTA 모듈 카탈로그 |
| [`template/`](./template/) | 신규 독립 모듈(`Yun9409/rona-mod-<name>`) 제작용 표준 스타터 템플릿 (`npm run build:zip` + `.github/workflows/release-module.yml`) |
| [`packages/client/rona-sdk.js`](./packages/client/rona-sdk.js) | 경량 ESM 클라이언트 헬퍼 |
| [`templates/`](./templates/) | 순수 단일 HTML 미니앱 예제 (`hello-world`, `ipc-demo`) |
| [`docs/API.md`](./docs/API.md) | `window.rona` API 명세 |

---

## 신규 독립 모듈 제작 & OTA 배포 워크플로

1. [`template/`](./template/) 폴더를 `../rona-mod-<name>`으로 복사하고 GitHub 저장소 `Yun9409/rona-mod-<name>`을 개설합니다.
2. `manifest.json`에 `id`, `name`, `version`, `mode`(`"workspace-tile"` | `"background"` | `"slot-override"`), `repo`, `minBridgeVersion`을 작성합니다.
3. 본체 코드를 직접 import하지 않고 오직 `window.rona` 브릿지만 사용해 기능을 구현합니다.
4. `npm install && npm run build:zip`으로 `release/rona-mod-<name>-v1.0.0.zip`을 빌드·검증하고 GitHub Release(`v1.0.0`)에 게시합니다.
5. 본 저장소(`Yun9409/RONA-SDK`)의 [`ota-modules.json`](./ota-modules.json)에 해당 모듈의 최신 버전과 `downloadUrl`을 등록·푸시하면 RONA 본체 APK 재빌드 없이 모든 기기에서 원탭 OTA 설치·업데이트·롤백이 활성화됩니다.

---

## 외부 브라우저 개발용 `window.rona` 모킹 가이드

`window.rona` 브릿지는 RONA 앱 WebView 호스트가 모듈을 마운트할 때 자동 주입합니다. 일반 데스크톱 브라우저(`npm run dev`)에서 독립적으로 UI를 개발·검증할 때는 `window.rona`가 `undefined`이므로, 개발 환경에서만 조건부 모킹을 주입해 실행할 수 있습니다.

```ts
// src/main.tsx (개발 모드 전용 모킹 예시)
if (import.meta.env.DEV && !window.rona) {
  window.rona = {
    version: '1.5.1',
    bridgeVersion: '1.5.1',
    extensionId: 'my-dev-module',
    info: {
      get: async () => ({
        appName: 'RONA',
        sdkVersion: '1.5.1',
        bridgeVersion: '1.5.1',
        platform: 'web',
        theme: 'light',
        palette: 'arona',
        themeMode: 'light',
        language: 'ko',
        extensionId: 'my-dev-module',
        capabilities: ['llm', 'ui', 'storage.shared'],
      }),
    },
    ui: {
      toast: async (msg) => console.info('[mock toast]', msg),
      onThemeChange: () => () => {},
      navigate: async () => {},
      openMiniApp: async () => false,
      useBuiltinFallback: async () => {},
    },
    // 모듈에서 실제로 호출하는 네임스페이스만 필요한 형태로 추가 모킹
  } as unknown as Window['rona'];
}
```

- 실제 기기/호스트에 배포될 프로덕션 번들에는 모킹 코드가 포함되지 않도록 반드시 `import.meta.env.DEV` 조건으로 감싸고, `window.rona`가 이미 존재할 때는 덮어쓰지 마세요.
- 선택 네임스페이스(`window.rona.videos?.getCapabilities?.()` 등)는 옵셔널 체이닝으로 방어 호출해야 구버전 호스트나 제한된 환경에서도 안전합니다.

---

## 릴리스 태그와 `manifest.json` 버전 일치 규칙

[`template/.github/workflows/release-module.yml`](./template/.github/workflows/release-module.yml)은 단일 `.zip` 릴리스 산출물 무결성을 검증하기 위해 아래 규칙을 강제합니다.

1. `npm run build:zip`은 `manifest.json`의 `id`와 `version`을 읽어 `release/<id>-v<version>.zip` 파일을 생성합니다.
2. 워크플로우는 푸시된 Git 태그(`v*`, 또는 `workflow_dispatch`의 `tag` 입력값)와 `manifest.json`의 `id`를 조합해 `release/<id>-<TAG>.zip` 파일이 존재하는지 확인합니다.
3. 따라서 **Git 태그 `vX.Y.Z`는 반드시 `manifest.json`의 `"version": "X.Y.Z"`와 정확히 일치**해야 합니다. 버전이 다르면 `Expected single release zip not found` 오류로 릴리스 워크플로우가 실패합니다.
4. `release/` 디렉터리는 빌드 산출물 전용이므로 `.gitignore`로 Git 추적에서 제외하고, 태그 푸시(`git tag vX.Y.Z && git push origin vX.Y.Z`)를 통해 GitHub Release 자산으로만 배포합니다.
