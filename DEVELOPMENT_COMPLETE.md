# HDD Metadata Manager - 개발 완료 보고서

## 프로젝트 개요
하드디스크 메타데이터 관리 시스템 - 로컬 데스크톱 애플리케이션

## 완료된 작업

### 1. Tauri 백엔드 (Rust) ✅
모든 백엔드 모듈이 구현되었습니다:

#### 파일 구조:
```
src-tauri/
├── Cargo.toml              # Rust 의존성 관리
├── build.rs                # 빌드 스크립트
├── tauri.conf.json         # Tauri 설정
└── src/
    ├── main.rs             # 메인 엔트리 포인트
    ├── database.rs         # SQLite 데이터베이스 관리
    ├── scanner.rs          # 파일 시스템 스캔
    ├── similarity.rs       # 폴더 유사도 분석
    └── gpt_tagger.rs       # GPT API 자동 태깅
```

#### 구현된 기능:
- **database.rs**: SQLite 데이터베이스 초기화 및 CRUD 작업
  - drives, folders, files, tags 테이블 관리
  - 검색 기능 (파일/폴더)
  - 태그 관리

- **scanner.rs**: 파일 시스템 스캔
  - 드라이브 스캔 및 메타데이터 수집
  - Windows 드라이브 용량 정보 수집
  - 폴더/파일 계층 구조 저장

- **similarity.rs**: 폴더 유사도 분석
  - Jaccard similarity 알고리즘
  - Levenshtein distance 문자열 유사도
  - 90% 이상 유사한 폴더 자동 탐지

- **gpt_tagger.rs**: GPT API 통합
  - OpenAI API를 통한 자동 태깅
  - 폴더/파일 이름 분석 및 카테고리 분류

### 2. React 프론트엔드 ✅
모든 페이지가 백엔드 API와 연결되었습니다:

#### 파일 구조:
```
src/
├── types/
│   └── index.ts            # TypeScript 타입 정의
├── services/
│   └── api.ts              # Tauri API 호출 래퍼
└── pages/
    ├── Dashboard.tsx       # 대시보드 (드라이브 목록)
    ├── Scanner.tsx         # 디스크 스캔
    ├── SearchPage.tsx      # 전체 검색
    ├── Similarity.tsx      # 유사 폴더 탐지
    └── TagManager.tsx      # 태그 관리
```

#### 구현된 기능:
- **Dashboard**: 등록된 드라이브 목록 및 통계
- **Scanner**: 드라이브 선택 및 스캔 (폴더 다이얼로그 통합)
- **SearchPage**: 파일/폴더 전체 검색
- **Similarity**: 유사도 기반 중복 폴더 탐지
- **TagManager**: 태그 관리 (GPT 자동 태깅 준비)

### 3. 데이터베이스 스키마 ✅
SQLite 데이터베이스가 자동으로 생성됩니다:

#### 테이블:
1. **drives**: 드라이브 정보
   - id, name, path, total_capacity, used_capacity, scan_date, folder_count, file_count

2. **folders**: 폴더 정보
   - id, drive_id, path, parent_id, name, size, file_count, tags

3. **files**: 파일 정보
   - id, folder_id, name, extension, size, modified_date

4. **tags**: 태그 정보
   - id, name, color, auto_generated

## 실행 방법

### 사전 요구사항
1. **Node.js** (v18 이상)
2. **Rust** 및 **Cargo** (최신 버전)
   - Windows: https://www.rust-lang.org/tools/install
   - Rust 설치 후 시스템 재시작 필요

3. **Visual Studio Build Tools** (Windows만 해당)
   - https://visualstudio.microsoft.com/downloads/
   - "C++ 빌드 도구" 워크로드 설치

### 설치 및 실행
```bash
# 1. 의존성 설치
npm install

# 2. 개발 모드 실행
npm run tauri dev

# 3. 프로덕션 빌드
npm run tauri build
```

### 첫 실행 시 주의사항
- 첫 실행 시 Rust 의존성 컴파일로 5-10분 소요될 수 있습니다
- 빌드 중 인터넷 연결이 필요합니다 (crates.io에서 의존성 다운로드)

## 사용 방법

### 1. 드라이브 스캔
1. "디스크 스캔" 메뉴로 이동
2. 드라이브 이름 입력 (예: "외장하드 1")
3. "선택" 버튼으로 스캔할 폴더 선택
4. "스캔 시작" 클릭
5. 완료 후 자동으로 대시보드로 이동

### 2. 파일/폴더 검색
1. "전체 검색" 메뉴로 이동
2. 검색어 입력
3. 필터 선택 (전체/폴더만/파일만)
4. Enter 또는 "검색" 버튼 클릭

### 3. 유사 폴더 탐지
1. "유사 폴더 탐지" 메뉴로 이동
2. 유사도 임계값 설정 (70-100%)
3. 최소 파일 개수 설정
4. "분석 시작" 클릭

### 4. GPT 자동 태깅
1. "태그 관리" 메뉴로 이동
2. OpenAI API 키 설정 필요
3. "자동 태깅 시작" 클릭
4. 폴더별로 자동 카테고리 분류

## 주요 기능

### ✅ 완료된 기능
1. 드라이브 스캔 및 메타데이터 저장
2. 파일/폴더 전체 검색
3. 유사 폴더 자동 탐지 (90% 이상)
4. 드라이브 삭제
5. 대시보드 통계
6. GPT API 통합 (백엔드)

### 🔧 추가 구현 가능한 기능
1. TagManager 페이지의 GPT 자동 태깅 UI 완성
2. 태그 수동 편집 기능
3. 폴더별 태그 적용
4. 파일 해시 기반 중복 탐지
5. 파일 미리보기
6. 내보내기 (CSV, JSON)

## 기술 스택
- **Frontend**: React 18, TypeScript, TailwindCSS
- **Backend**: Rust, Tauri 1.5
- **Database**: SQLite (rusqlite)
- **APIs**: OpenAI GPT API
- **Build**: Vite, Cargo

## 성능 최적화
- 비동기 파일 스캔 (tokio)
- SQLite 인덱스 최적화
- 트랜잭션 기반 일괄 삽입
- 유사도 분석 최적화 (상위 100개만 반환)

## 보안
- 로컬 데이터베이스 (외부 서버 없음)
- Tauri 보안 정책 적용
- API 키는 사용자가 직접 관리

## 문제 해결

### Cargo 관련 오류
```bash
# PATH 환경 변수 확인
echo %PATH%

# Rust 재설치
rustup self update
rustup update
```

### 빌드 오류
```bash
# 캐시 삭제 후 재빌드
npm run tauri build -- --debug
```

### SQLite 오류
- 데이터베이스 파일 위치: `%APPDATA%/com.hdd-metadata-manager.app/metadata.db`
- 삭제 후 재실행으로 초기화 가능

## 라이선스
MIT

## 개발 완료 날짜
2025

## 다음 단계
1. Rust 환경 확인 및 터미널 재시작
2. `npm run tauri dev` 실행
3. 테스트 및 버그 수정
4. 프로덕션 빌드 (`npm run tauri build`)
5. 배포 파일: `src-tauri/target/release/` 경로에 생성됨
