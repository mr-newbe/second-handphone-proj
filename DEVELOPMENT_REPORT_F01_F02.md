# 기능 1·2 개발 및 문제 보고서

## 구현 범위

### 기능 1: PostgreSQL과 Prisma

- PostgreSQL 16 Docker 서비스
- 영구 데이터 볼륨과 healthcheck
- Prisma Client와 마이그레이션
- 중복 실행 가능한 seed
- DB 기반 `/api/v1/prototype`
- API·DB 통합 `/api/v1/health`
- DB 장애 시 HTTP 503

### 기능 2: 로그인과 계정

- 사용자와 Refresh Token DB 모델
- 회원가입
- 로그인
- Access Token과 Refresh Token 발급
- Refresh Token 회전
- 로그아웃과 Refresh Token 폐기
- 현재 사용자 조회
- Access Token Guard
- 보호된 Prototype API
- 웹 로그인·회원가입 화면
- Access Token 만료 시 갱신 후 재요청
- 웹 로그아웃

## 검증 결과

| 검증 항목 | 결과 |
|---|---|
| PostgreSQL healthcheck | 성공 |
| 마이그레이션 2개 적용 | 성공 |
| seed 중복 실행 | 성공 |
| DB 기반 샘플 3건 조회 | 성공 |
| DB 중단 중 health | HTTP 503 |
| DB 재시작 후 health 복구 | 성공 |
| DB 재시작 후 샘플 데이터 유지 | 3건 유지 |
| 회원가입과 토큰 발급 | 성공 |
| 무인증 보호 API 접근 | HTTP 401 |
| 중복 이메일 가입 | HTTP 409 |
| 잘못된 비밀번호 로그인 | HTTP 401 |
| `/auth/me` | 성공 |
| Refresh Token 회전 | 성공 |
| 회전 전 Refresh Token 재사용 | HTTP 401 |
| 로그아웃 후 Refresh Token 재사용 | HTTP 401 |
| 비밀번호 저장 | bcrypt 60자 해시 확인 |
| API ESLint | 통과 |
| API 자동 테스트 | 4 suites, 8 tests 통과 |
| API production build | 통과 |
| Web production build | 통과 |
| 로그인 화면 | HTTP 200 |

## 개발 중 발생한 문제

### 1. Prisma 루트 스크립트 누락

- 현상: Docker 빌드에서 `Missing script: prisma:generate` 발생
- 원인: Prisma 스크립트가 API workspace에만 있고 Docker는 루트에서 실행
- 처리: 루트 스크립트가 API workspace 명령을 호출하도록 연결
- 현재 상태: 해결

### 2. API 이미지의 OpenSSL 누락

- 현상: Prisma가 OpenSSL 버전을 찾지 못하고 schema engine이 실패
- 원인: `node:20-bookworm-slim` 이미지에 OpenSSL 미포함
- 처리: API Dockerfile에 OpenSSL 설치 단계 추가
- 현재 상태: 해결

### 3. NestJS Guard 의존성 범위

- 현상: PrototypeModule에서 `JwtService` 주입 실패
- 원인: AuthModule이 Guard만 export하고 JwtModule을 노출하지 않음
- 처리: AuthModule에서 JwtModule도 export
- 현재 상태: 해결

### 4. Windows 명령행 따옴표 처리

- 현상: PostgreSQL camelCase 컬럼과 Node 한 줄 검증 명령의 따옴표가 제거됨
- 영향: 보조 검증 명령만 실패했으며 애플리케이션과 DB 데이터에는 영향 없음
- 처리: 따옴표가 필요 없는 PostgreSQL JSON 키 조합 쿼리로 bcrypt 해시 길이 확인
- 현재 상태: 해결

### 5. ESLint 미사용 변수

- 현상: 내부 Refresh Token DB 필드를 제외하기 위한 변수가 미사용으로 판정
- 처리: 공개 응답 필드를 명시적으로 반환
- 현재 상태: 해결

### 6. 비승격 Docker 상태 조회 권한

- 현상: 일부 일반 권한 `docker compose ps`에서 Windows Docker pipe 접근 거부
- 영향: 컨테이너나 서비스 실행에는 영향 없음
- 처리: Docker 관리 명령은 승인된 권한으로 실행하고 HTTP 상태를 별도로 확인
- 현재 상태: 개발환경 제약, 기능 영향 없음

## 남아 있는 문제와 기술 부채

### 운영 의존성 보안 경고

`npm audit --omit=dev` 결과:

- high: 6건
- moderate: 6건

주요 원인은 NestJS 10에 연결된 Express, Multer, Swagger, lodash, js-yaml 하위 의존성이다. 자동 수정은 NestJS 12 등 파괴적 메이저 업그레이드를 요구하므로 기능 1·2 작업에서는 강제로 적용하지 않았다.

실서비스 배포 전 별도의 기술 스택 업그레이드 작업으로 처리해야 한다. 현재 프로토타입은 외부에 공개하지 않고 로컬에서만 실행한다.

### 로컬 Node 버전

- 로컬 설치 버전: Node 18.16, npm 9.5
- 프로젝트 요구사항: Node 20.11 이상, npm 10 이상
- 실제 실행환경: Docker Node 20.20.2

로컬 `npm install`에서는 engine 경고가 발생하지만 Docker 실행에는 영향이 없다. Docker를 사용하지 않고 로컬에서 직접 실행하려면 Node를 20 이상으로 업그레이드해야 한다.

### 웹 토큰 저장 방식

현재 프로토타입은 Access Token과 Refresh Token을 브라우저 `localStorage`에 저장한다. 연결과 토큰 회전 확인에는 적합하지만 XSS 공격 시 탈취될 수 있으므로 운영 버전에는 적합하지 않다.

실서비스 단계에서는 Refresh Token을 `HttpOnly`, `Secure`, `SameSite` 쿠키로 전환하고 Access Token은 짧게 유지하거나 메모리에서 관리한다.

### 테스트 계정

검증 과정에서 로컬 개발 DB에 테스트 계정 한 건이 생성되었다. 운영 데이터가 아니며 Docker 개발 볼륨에만 존재한다.

## 다음 작업 전 조건

기능 3인 회사·지점·직원 권한을 시작하기 전에 다음 중 하나를 결정한다.

1. 프로토타입 속도를 우선하여 현재 NestJS 10을 유지한다.
2. 보안 경고 해소를 우선하여 NestJS 12 업그레이드를 별도 작업으로 진행한다.

기능 3 자체는 현재 구조 위에서 구현 가능하다.

