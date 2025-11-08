# 문제 해결 가이드 (Troubleshooting)

## 폴더 선택 시 에러 발생

### 증상
디스크 스캔 페이지에서 "선택" 버튼을 클릭했을 때 에러가 발생합니다.

### 해결 방법

#### 1. 개발 모드로 실행 확인
```bash
npm run tauri dev
```

첫 실행 시 Rust 컴파일로 5-10분 소요될 수 있습니다.

#### 2. 브라우저 콘솔 확인
- 개발자 도구 열기 (F12)
- Console 탭에서 상세 에러 메시지 확인

#### 3. 일반적인 에러 원인

**에러: "타입 에러" 또는 "invoke is not defined"**
- 원인: Tauri가 제대로 초기화되지 않음
- 해결: `npm run tauri dev`로 실행 (npm run dev가 아님)

**에러: "권한 거부" 또는 "Permission denied"**
- 원인: Tauri 권한 설정 문제
- 해결: `src-tauri/tauri.conf.json` 확인
```json
"dialog": {
  "all": false,
  "open": true
}
```

**에러: "Failed to invoke"**
- 원인: Rust 백엔드 컴파일 실패
- 해결: 터미널에서 Rust 컴파일 에러 확인
```bash
cd src-tauri
cargo build
```

#### 4. Rust 환경 확인
```bash
# Rust 버전 확인
cargo --version
rustc --version

# 없다면 설치
# https://rustup.rs/
```

#### 5. 의존성 재설치
```bash
# npm 의존성 재설치
rm -rf node_modules
npm install

# Cargo 캐시 정리
cd src-tauri
cargo clean
cd ..

# 재실행
npm run tauri dev
```

## 스캔 중 에러 발생

### 증상
폴더 선택 후 스캔 시작하면 에러가 발생합니다.

### 해결 방법

**에러: "경로를 찾을 수 없음"**
- 원인: 네트워크 드라이브나 특수 경로
- 해결: 로컬 드라이브나 마운트된 네트워크 드라이브 선택

**에러: "권한 없음"**
- 원인: 관리자 권한 필요
- 해결: 프로그램을 관리자 권한으로 실행

**에러: "데이터베이스 오류"**
- 원인: SQLite 파일 권한 또는 손상
- 해결: 데이터베이스 파일 삭제 후 재실행
```bash
# Windows
del %APPDATA%\com.hdd-metadata-manager.app\metadata.db

# 또는 수동으로 삭제:
# C:\Users\[사용자명]\AppData\Roaming\com.hdd-metadata-manager.app\metadata.db
```

## 검색 기능 에러

### 증상
검색 시 결과가 없거나 에러가 발생합니다.

### 해결 방법

**검색 결과가 없음**
- 먼저 드라이브 스캔을 완료했는지 확인
- 대시보드에서 스캔된 드라이브 확인

**에러: "데이터베이스 연결 실패"**
- 데이터베이스가 손상되었을 수 있음
- 위의 데이터베이스 삭제 후 재스캔

## 유사 폴더 탐지 느림

### 증상
유사 폴더 탐지에 시간이 오래 걸립니다.

### 해결 방법
- 최소 파일 개수를 높게 설정 (예: 10-20개)
- 유사도 임계값을 높게 설정 (예: 95%)
- 대용량 드라이브는 분석에 시간 소요 정상

## 개발 모드 실행 안됨

### 증상
`npm run tauri dev` 실행 시 에러 발생

### 해결 방법

**에러: "cargo not found"**
```bash
# Rust 설치
# https://rustup.rs/

# 설치 후 터미널 재시작
cargo --version
```

**에러: "VCRUNTIME140.dll not found"**
- Visual Studio Build Tools 설치 필요
- https://visualstudio.microsoft.com/downloads/
- "C++를 사용한 데스크톱 개발" 워크로드 선택

**에러: "Compilation failed"**
```bash
# Cargo 캐시 정리
cd src-tauri
cargo clean
cargo build

# 에러 메시지 확인 후 필요한 의존성 설치
```

## 빌드 실패

### 증상
`npm run tauri build` 실행 시 에러 발생

### 해결 방법

**프론트엔드 빌드 먼저 확인**
```bash
npm run build
```

**백엔드 빌드 확인**
```bash
cd src-tauri
cargo build --release
```

**아이콘 에러**
- `tauri.conf.json`에서 아이콘 배열이 비어있는지 확인
- 또는 아이콘 파일 생성

## 로그 확인

### 개발 모드 로그
```bash
# 터미널에서 실행하면 모든 로그 출력됨
npm run tauri dev
```

### 브라우저 콘솔
- F12 키로 개발자 도구 열기
- Console 탭에서 JavaScript 에러 확인

### Rust 백엔드 로그
```bash
cd src-tauri
cargo run
```

## 추가 도움말

### Tauri 공식 문서
- https://tauri.app/v1/guides/

### Rust 학습
- https://doc.rust-lang.org/book/

### 이슈 리포트
문제가 해결되지 않으면 다음 정보와 함께 문의:
1. OS 버전 (Windows 10/11)
2. Node.js 버전 (`node --version`)
3. Rust 버전 (`cargo --version`)
4. 에러 메시지 전체 내용
5. 실행한 명령어
