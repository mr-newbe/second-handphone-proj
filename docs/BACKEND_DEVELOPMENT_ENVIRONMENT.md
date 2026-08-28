# 백엔드 격리 개발환경

## 권장 방식: VS Code Dev Container

필요 프로그램:

- Docker Desktop
- VS Code
- VS Code Dev Containers 확장

실행 순서:

1. VS Code에서 `second-handphone-proj` 폴더를 연다.
2. 명령 팔레트에서 `Dev Containers: Reopen in Container`를 실행한다.
3. 컨테이너 생성이 끝나면 VS Code 터미널에서 `npm run dev:api`를 실행한다.
4. API 상태는 `http://localhost:3000/api/v1/health`에서 확인한다.
5. Swagger는 `http://localhost:3000/docs`에서 확인한다.

컨테이너 내부에서는 Node.js 20을 사용한다. 현재 프로토타입은 API 연결 확인에 집중하므로 데이터베이스는 포함하지 않는다.

## Docker Compose로 직접 실행

```powershell
docker compose up --build
```

백그라운드 실행:

```powershell
docker compose up --build -d
```

로그 확인:

```powershell
docker compose logs -f api
```

종료:

```powershell
docker compose down
```

`docker compose down`은 데이터 볼륨을 삭제하지 않는다. DB 데이터까지 삭제하는 `docker compose down -v`는 초기화가 명확히 필요한 경우에만 사용한다.

## 컨테이너 구성

| 서비스 | 역할 | 포트 |
|---|---|---:|
| api | NestJS 개발 서버 | 3000 |
| web | Next.js 프로토타입 화면 | 3001 |

소스 디렉터리가 컨테이너에 연결되어 파일을 수정하면 개발 서버가 변경 사항을 반영한다.
