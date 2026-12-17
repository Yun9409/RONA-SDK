# RONA SDK (`RONA-SDK`)

**RONA**의 독립 OTA 모듈(`slot-override` · `workspace-tile` · `background`) 개발·빌드·배포를 위한 공식 TypeScript 선언, 매니페스트 스키마, 중앙 OTA 모듈 카탈로그 및 표준 스타터 템플릿 저장소입니다.

> **RONA Host Bridge Version**: `1.2.0` (`window.rona.bridgeVersion`)

---

## 비영리 개인 프로젝트 안내 (Notice & Disclaimer)

- 본 저장소(`RONA-SDK`)는 개인 학습 및 개인 사용 목적의 비영리 프로젝트 **RONA AI**의 독립 모듈 개발 규격 및 OTA 카탈로그를 분리 관리하기 위한 저장소입니다.
- 본 저장소 루트에는 별도 오픈소스 `LICENSE` 파일이 존재하지 않으며, 모든 고유 소스 코드·타입·스키마·문서의 권리는 저작권자에게 유보됩니다(**All Rights Reserved**).

---

## 저장소 구조 (Repository Structure)

| 경로 | 설명 |
| --- | --- |
| [`rona-sdk.d.ts`](./rona-sdk.d.ts) / [`types/index.d.ts`](./types/index.d.ts) | `window.rona` 전체 16개 네임스페이스(`fs`, `encoding`, `games`, `images`, `models`, `gallery`, `llm`, `memories`, `characters`, `audio`, `ui`, `storage`, `bus`, `ipc`, `registry`, `info`) 선언 |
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
