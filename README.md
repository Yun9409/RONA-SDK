# RONA SDK (`rona-sdk`)

**RONA**의 샌드박스 미니앱(확장 팩) 개발을 위한 공식 타입 선언, 매니페스트 스키마, 경량 클라이언트 헬퍼 및 예제 저장소입니다.  
Official TypeScript declarations, manifest schema, lightweight client helpers, and starter templates for building **RONA** sandboxed mini-app extensions.

> **RONA Host Protocol Version**: `1.0.0` (`window.rona`)

---

## 비영리 개인 프로젝트 안내 (Notice & Disclaimer)

- 본 저장소(`rona-sdk`)는 개인 학습 및 개인 사용 목적의 비영리 프로젝트 **RONA AI**의 확장 미니앱 개발 규격을 분리 관리하기 위한 저장소입니다.
- 본 저장소 루트에는 별도 오픈소스 `LICENSE` 파일이 존재하지 않으며, 모든 고유 소스 코드·타입·스키마·문서의 권리는 저작권자에게 유보됩니다(**All Rights Reserved**).
- 본 프로젝트는 특정 게임, 기업 또는 지식재산권(IP) 보유자와 어떠한 제휴·후원·공식적 관계도 없으며, 공식 저작물 에셋을 포함하지 않습니다.

### English Notice

- This repository (`rona-sdk`) provides the standalone extension SDK definitions, schemas, helpers, and examples for the non-commercial personal project **RONA AI**.
- No root `LICENSE` file is provided (`All Rights Reserved`).
- This project is not affiliated with, sponsored by, endorsed by, or officially connected to any specific game, company, or intellectual property (IP) holder.

---

## 서드파티 의존성 고지 (Third-Party Dependencies)

- **외부 서드파티 의존성 없음 (Zero Third-Party Dependencies)**: 본 저장소(`rona-sdk`)의 모든 코드, 타입 정의(`types/index.d.ts`), JSON 스키마(`schema/manifest.schema.json`), 클라이언트 헬퍼(`packages/client/rona-sdk.js`), 스타터 템플릿(`templates/`) 및 문서는 외부 서드파티 패키지·바이너리·에셋을 포함하지 않는 순수 자체 작성 코드로 구성되어 있습니다.

---

## 저장소 구조 (Repository Structure)

| 경로 | 설명 |
| --- | --- |
| [`types/index.d.ts`](./types/index.d.ts) | `window.rona` 전체 13개 네임스페이스 TypeScript 선언 (본체 `ronaSdkTypes.ts`와 1:1 일치) |
| [`schema/manifest.schema.json`](./schema/manifest.schema.json) | 미니앱 `manifest.json` 검증용 JSON Schema (Draft 2020-12) |
| [`packages/client/rona-sdk.js`](./packages/client/rona-sdk.js) | 선택적으로 불러 쓸 수 있는 무의존 ESM 헬퍼·타임아웃·스트림 수집 유틸리티 |
| [`templates/hello-world/`](./templates/hello-world/) | LLM 스트리밍(`AbortSignal`), 이미지 생성, 갤러리 선택, 스토리지, 테마 연동 최소 예제 |
| [`templates/ipc-demo/`](./templates/ipc-demo/) | 미니앱 간 `bus` · `ipc` · `registry` 양방향 통신 최소 예제 |
| [`docs/API.md`](./docs/API.md) | `window.rona` 전체 API 명세 및 패키징 가이드 |

---

## 빠른 시작 (Quick Start)

1. `templates/hello-world/` 폴더를 복사해 `manifest.json`과 `index.html`을 작성합니다.
2. 폴더 내용을 `.zip`으로 압축합니다(`manifest.json`이 루트에 위치하도록 압축).
3. RONA 앱의 **앱 관리 → 파일 가져오기**에서 `.zip` 파일을 선택하면 즉시 데크에 장착되어 실행됩니다.
4. TypeScript 프로젝트에서 자동완성을 사용하려면 `types/index.d.ts`를 `tsconfig.json`의 `include` 또는 `files`에 추가하세요.

자세한 API 명세는 [docs/API.md](./docs/API.md)를 참고해 주세요.
