# Second Handphone Prototype

중고폰 재고관리 서비스의 백엔드-프론트엔드 연결 확인용 프로토타입입니다.

## 실행

Docker Desktop을 실행한 후 프로젝트 루트에서 다음 명령을 사용합니다.

```powershell
docker compose up -d --build
```

접속 주소:

- 웹 프로토타입: http://localhost:3001
- 샘플 API: http://localhost:3000/api/v1/prototype
- 상태 API: http://localhost:3000/api/v1/health
- Swagger: http://localhost:3000/docs
- PostgreSQL: localhost:5432

종료:

```powershell
docker compose down
```

## 현재 범위

- NestJS 백엔드
- Next.js 프론트엔드
- 회원가입, 로그인, 토큰 갱신과 로그아웃
- Access Token으로 보호되는 재고 현황 API
- 샘플 재고 현황 API
- PostgreSQL에 저장되는 샘플 재고 데이터
- 프론트엔드의 DB 기반 API 호출 및 화면 표시
- Node.js 20 Docker 개발환경

현재 데이터는 연결 확인용 샘플이며 PostgreSQL에 저장됩니다. 컨테이너를 재시작해도 Docker 볼륨에 데이터가 유지됩니다.

