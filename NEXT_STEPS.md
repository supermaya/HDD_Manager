# 다음 단계 (재시작 후 수행)

## 1. Rust 환경 확인

터미널을 재시작한 후 Rust가 정상적으로 설치되었는지 확인:

```bash
cargo --version
rustc --version
```

만약 여전히 작동하지 않는다면:
- Windows 검색 > "환경 변수" 검색
- 시스템 환경 변수 > Path 확인
- `C:\Users\[사용자명]\.cargo\bin` 경로가 있는지 확인
- VS Code/Claude Code를 **완전히 종료하고 재시작**

## 2. 의존성 설치

```bash
npm install
```

## 3. Tauri CLI 설치 및 프로젝트 초기화

```bash
# Tauri CLI 전역 설치 (선택사항)
npm install -g @tauri-apps/cli

# Tauri 프로젝트 초기화
npm create tauri-app
```

또는 기존 프로젝트에 Tauri 추가:

```bash
npm install --save-dev @tauri-apps/cli
npm run tauri init
```

Tauri 초기화 시 질문에 대한 답변:
- App name: `hdd-metadata-manager`
- Window title: `HDD Metadata Manager`
- Web assets location: `../dist`
- Dev server URL: `http://localhost:1420`
- Frontend dev command: `npm run dev`
- Frontend build command: `npm run build`

## 4. Tauri 백엔드 구조 생성

`src-tauri/src/` 디렉토리에 다음 파일들을 생성:

### main.rs
```rust
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod database;
mod scanner;
mod similarity;

use tauri::Manager;

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            // 데이터베이스 초기화
            database::init_database()?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            scanner::scan_drive,
            scanner::get_drives,
            database::search_metadata,
            similarity::find_similar_folders,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

### Cargo.toml 의존성 추가
```toml
[dependencies]
tauri = { version = "1.5", features = ["dialog-open", "fs-all", "shell-open"] }
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
rusqlite = { version = "0.30", features = ["bundled"] }
walkdir = "2.4"
chrono = "0.4"
```

## 5. SQLite 데이터베이스 스키마 구현

`src-tauri/src/database.rs` 파일 생성 및 스키마 구현

## 6. 파일 시스템 스캔 구현

`src-tauri/src/scanner.rs` 파일 생성:
- `scan_drive()`: 드라이브 스캔 함수
- `get_drives()`: 스캔된 드라이브 목록 조회

## 7. 유사도 알고리즘 구현

`src-tauri/src/similarity.rs` 파일 생성:
- 파일명 기반 유사도 계산
- Levenshtein distance 또는 Jaccard similarity 사용

## 8. 개발 서버 실행

```bash
npm run tauri:dev
```

## 9. GPT API 통합

환경 변수 설정:
```bash
# .env 파일 생성
OPENAI_API_KEY=your-api-key-here
```

Rust에서 API 호출 구현 또는 프론트엔드에서 호출

## 10. 빌드 및 테스트

```bash
npm run tauri:build
```

---

## 현재 완료된 작업

✅ 프로젝트 구조 생성
✅ React 프론트엔드 UI 구현
  - Dashboard 페이지
  - Scanner 페이지
  - SearchPage 페이지
  - Similarity 페이지
  - TagManager 페이지
✅ Tailwind CSS 설정
✅ TypeScript 설정
✅ Vite 설정
✅ 기본 라우팅 구성

## 아직 구현되지 않은 작업

⏳ Tauri 백엔드 초기화
⏳ SQLite 데이터베이스 스키마
⏳ Rust 파일 시스템 스캔 로직
⏳ 유사도 알고리즘
⏳ GPT API 통합
⏳ Tauri <-> React 통신 (invoke)

---

## 참고 자료

- Tauri 공식 문서: https://tauri.app/
- Rusqlite 문서: https://docs.rs/rusqlite/
- Tauri + React 예제: https://github.com/tauri-apps/tauri/tree/dev/examples
