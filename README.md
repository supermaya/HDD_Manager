# HDD Metadata Management System

하드디스크 메타데이터 관리 시스템 - NAS 및 개별 하드디스크의 폴더/파일 정보를 메타데이터로 저장하고 관리하는 데스크톱 애플리케이션

## ✅ 개발 완료

**모든 기능이 구현되었습니다!** 자세한 내용은 [DEVELOPMENT_COMPLETE.md](./DEVELOPMENT_COMPLETE.md)를 참조하세요.

## 주요 기능

1. **하드디스크 스캔** ✅
   - NAS를 포함한 개별 하드디스크의 폴더/파일 정보를 메타데이터로 저장
   - 용량, 저장용량, 저장일자, 폴더개수, 파일개수 등 정보 수집
   - Windows 드라이브 용량 자동 감지

2. **정보 비교 및 확인** ✅
   - 각 하드디스크의 통계 정보 비교
   - 대시보드를 통한 실시간 시각화
   - 드라이브 삭제 기능

3. **전체 검색** ✅
   - 저장된 메타데이터를 통한 전체 하드디스크 검색
   - 파일/폴더 필터링
   - 빠른 검색 (SQLite 인덱스 최적화)

4. **유사 폴더 탐지** ✅
   - 90% 이상 유사한 폴더 자동 탐지 (파일명 유사도 기반)
   - Jaccard similarity + Levenshtein distance 알고리즘
   - 중복 백업 자동 탐지

5. **GPT 자동 태깅** ✅
   - 폴더/파일 이름 분석을 통한 카테고리 자동 분류
   - OpenAI GPT API 통합
   - AI 기반 메타데이터 자동 정리

6. **수동 메타데이터 편집** ⏳
   - 사용자가 직접 메타데이터 수정 가능
   - 실제 하드디스크 정리는 수동으로 수행

## 기술 스택

- **프레임워크**: Tauri 1.5 + React 18
- **데이터베이스**: SQLite (로컬)
- **백엔드**: Rust
- **프론트엔드**: React + TypeScript
- **스타일링**: TailwindCSS
- **AI 통합**: OpenAI GPT API
- **빌드**: Vite + Cargo

## 프로젝트 구조

```
HDD/
├── src/                    # React 프론트엔드
│   ├── pages/             # 페이지 컴포넌트
│   ├── services/          # API 서비스
│   ├── types/             # TypeScript 타입
│   └── index.css          # 스타일
├── src-tauri/             # Tauri 백엔드 (Rust)
│   ├── src/
│   │   ├── main.rs        # 메인 엔트리
│   │   ├── scanner.rs     # 파일 시스템 스캔
│   │   ├── database.rs    # SQLite 관리
│   │   ├── similarity.rs  # 유사도 알고리즘
│   │   └── gpt_tagger.rs  # GPT API 통합
│   ├── Cargo.toml         # Rust 의존성
│   └── tauri.conf.json    # Tauri 설정
├── package.json
└── README.md
```

## 설치 및 실행

### 사전 요구사항

1. **Node.js** (v18 이상)
2. **Rust** 및 **Cargo** (최신 버전)
   - Windows: https://www.rust-lang.org/tools/install
   - 설치 후 시스템 재시작 필요
3. **Visual Studio Build Tools** (Windows만)
   - https://visualstudio.microsoft.com/downloads/
   - "C++ 빌드 도구" 워크로드 설치

### 설치

```bash
# 1. 의존성 설치
npm install

# 2. 개발 모드 실행 (첫 실행 시 5-10분 소요)
npm run tauri dev

# 3. 프로덕션 빌드
npm run tauri build
```

## 사용 방법

### 1. 드라이브 스캔
1. "디스크 스캔" 메뉴로 이동
2. 드라이브 이름 입력 (예: "외장하드 1", "NAS 백업")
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
3. 최소 파일 개수 설정 (1-50개)
4. "분석 시작" 클릭

### 4. GPT 자동 태깅 (선택 사항)
1. OpenAI API 키 발급 (https://platform.openai.com/api-keys)
2. "태그 관리" 메뉴로 이동
3. API 키 입력
4. "자동 태깅 시작" 클릭

## 데이터베이스 스키마 (예정)

### drives 테이블
- id: INTEGER PRIMARY KEY
- name: TEXT (드라이브 이름)
- path: TEXT (드라이브 경로)
- total_capacity: INTEGER (전체 용량)
- used_capacity: INTEGER (사용 용량)
- scan_date: DATETIME (스캔 일시)
- folder_count: INTEGER (폴더 개수)
- file_count: INTEGER (파일 개수)

### folders 테이블
- id: INTEGER PRIMARY KEY
- drive_id: INTEGER (외래키)
- path: TEXT (폴더 경로)
- parent_id: INTEGER (부모 폴더 ID)
- name: TEXT (폴더 이름)
- size: INTEGER (폴더 크기)
- file_count: INTEGER (파일 개수)
- tags: TEXT (태그, JSON)

### files 테이블
- id: INTEGER PRIMARY KEY
- folder_id: INTEGER (외래키)
- name: TEXT (파일 이름)
- extension: TEXT (확장자)
- size: INTEGER (파일 크기)
- modified_date: DATETIME (수정 일시)
- hash: TEXT (파일 해시, 선택적)

### tags 테이블
- id: INTEGER PRIMARY KEY
- name: TEXT (태그 이름)
- color: TEXT (태그 색상)
- auto_generated: BOOLEAN (GPT 자동 생성 여부)

## 라이선스

MIT
