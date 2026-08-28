# 기능별 구현 계획

## 1. 문서 목적

이 문서는 현재 API-웹 연결 프로토타입을 실제 중고폰 재고관리 시스템으로 확장하기 위한 작업 명세다. 각 기능을 데이터베이스, 백엔드 API, 웹 화면, 테스트, 완료 조건 단위로 나누어 순서대로 구현한다.

모든 단계는 앞 단계가 완료된 상태를 전제로 한다. 한 단계 안에서는 DB부터 전부 만든 뒤 화면을 나중에 몰아서 만드는 대신, 사용자가 실제로 실행할 수 있는 하나의 업무 흐름을 끝까지 완성한다.

## 2. 공통 개발 규칙

각 기능은 다음 순서로 작업한다.

```text
업무 규칙 확정
→ Prisma 모델 및 마이그레이션
→ NestJS 모듈·서비스·API
→ Swagger 요청·응답 명세
→ Next.js 화면
→ 단위·통합 테스트
→ 브라우저 시나리오 확인
→ Git 커밋
```

기능 하나를 완료하기 전 다음 기능으로 넘어가지 않는다.

### 공통 완료 조건

- API 입력값을 서버에서 검증한다.
- 회사 소속과 사용자 권한을 서버에서 확인한다.
- 오류 응답에 일관된 오류 코드를 사용한다.
- 목록 API는 페이지네이션을 지원한다.
- 생성자와 생성시간, 수정자와 수정시간을 기록한다.
- Swagger에서 API를 직접 실행할 수 있다.
- 정상 흐름과 주요 실패 흐름의 자동 테스트가 있다.
- 웹에서 실제 API를 호출하며 임시 하드코딩 데이터를 제거한다.

## 3. 전체 구현 순서

현재 진행 상태:

| 기능 | 상태 |
|---|---|
| 기능 1: 개발 기반과 PostgreSQL | 완료 |
| 기능 2: 로그인과 계정 | 완료 |
| 기능 3 이후 | 미구현 |

| 순서 | 기능 묶음 | 최종 결과 |
|---:|---|---|
| 1 | 개발 기반과 DB | PostgreSQL에 데이터를 저장하고 다시 조회 |
| 2 | 로그인 | 계정 생성, 로그인, 로그아웃 |
| 3 | 회사·지점·직원 | 회사별 데이터와 직원 권한 분리 |
| 4 | 휴대폰 모델 | 재고 등록에 사용할 모델 기준정보 관리 |
| 5 | 거래처 | 매입처·판매처 관리 |
| 6 | 재고 | IMEI 단위 재고 등록·조회·수정 |
| 7 | 검수 | 기기 상태 검사와 등급 확정 |
| 8 | 재고 이동 | 상태와 지점·보관 위치 이력 관리 |
| 9 | 매입 | 매입 전표 확정 시 재고 생성 |
| 10 | 판매 | 판매 전표 확정 시 재고 출고 |
| 11 | 반품·취소 | 거래 취소와 재고 상태 복구 |
| 12 | 정산 | 입금·지급·미수금 관리 |
| 13 | 검색·통계 | 재고 현황과 손익 대시보드 |
| 14 | 감사 로그 | 중요 변경 작업 추적 |
| 15 | 파일·출력 | 사진, 엑셀, PDF 처리 |
| 16 | 모바일 | 현장 스캔·등록·검수 |

---

## 4. 기능 1: 개발 기반과 PostgreSQL

### 목표

현재 하드코딩 샘플 데이터를 PostgreSQL에 저장된 데이터로 교체할 수 있는 기반을 만든다.

### 작업 목록

#### 환경

- `docker-compose.yml`에 PostgreSQL 16 서비스를 추가한다.
- API와 DB를 같은 Docker 네트워크에 둔다.
- `.env.example`에 `DATABASE_URL`을 추가한다.
- DB 준비 완료 후 API가 시작되도록 healthcheck를 설정한다.

#### 백엔드

- Prisma 5와 Prisma Client를 설치한다.
- `PrismaModule`과 `PrismaService`를 만든다.
- `/api/v1/health`에서 API와 DB 상태를 함께 확인한다.
- 공통 오류 응답 필터와 요청 ID 미들웨어를 추가한다.

#### 초기 데이터

- `SystemSetting` 또는 단순 `PrototypeItem` 모델 하나를 먼저 만든다.
- 마이그레이션과 seed 명령을 만든다.
- `/api/v1/prototype` 응답을 DB 조회 결과로 교체한다.

### 테스트

- DB 연결 성공 시 health가 `200`을 반환한다.
- DB 연결 실패 시 health가 `503`을 반환한다.
- 마이그레이션을 빈 DB에 적용할 수 있다.
- seed를 두 번 실행해도 중복 데이터가 생기지 않는다.

### 완료 조건

```text
docker compose up -d --build
→ PostgreSQL healthy
→ API 실행
→ 웹에서 DB 샘플 데이터 표시
```

---

## 5. 기능 2: 로그인과 계정

### 목표

로그인한 사용자만 관리자 화면과 업무 API를 사용할 수 있게 한다.

### DB 모델

#### User

- `id`: UUID
- `email`: 로그인 이메일, unique
- `passwordHash`: 암호화된 비밀번호
- `name`: 사용자명
- `phone`: 선택 입력
- `status`: ACTIVE, INACTIVE
- `lastLoginAt`
- `createdAt`, `updatedAt`

#### RefreshToken

- `id`
- `userId`
- `tokenHash`
- `expiresAt`
- `revokedAt`
- `createdAt`

### API

| Method | Path | 설명 |
|---|---|---|
| POST | `/api/v1/auth/register` | 초기 계정 생성 |
| POST | `/api/v1/auth/login` | 로그인 |
| POST | `/api/v1/auth/refresh` | Access Token 갱신 |
| POST | `/api/v1/auth/logout` | Refresh Token 폐기 |
| GET | `/api/v1/auth/me` | 현재 사용자 조회 |

### 웹 화면

- `/login`: 이메일과 비밀번호 로그인
- 로그인 실패 메시지
- 로그인 성공 후 `/dashboard` 이동
- 새로고침 후 로그인 상태 복원
- 로그아웃 버튼
- 인증되지 않은 사용자의 관리자 페이지 접근 차단

### 테스트

- 비밀번호가 평문으로 저장되지 않는다.
- 잘못된 비밀번호 로그인은 `401`이다.
- 만료되거나 폐기된 Refresh Token은 사용할 수 없다.
- 비활성 계정은 로그인할 수 없다.
- 로그인 없이 보호 API를 호출하면 `401`이다.

### 완료 조건

사용자가 로그인하고 대시보드에 진입한 뒤 새로고침해도 로그인 상태가 유지되며, 로그아웃 후 보호 API에 접근할 수 없다.

---

## 6. 기능 3: 회사, 지점, 직원과 권한

### 목표

여러 회사가 같은 시스템을 사용해도 데이터가 섞이지 않게 하고 직원별 권한을 적용한다.

### DB 모델

#### Organization

- `id`, `name`, `businessNumber`
- `status`
- `createdAt`, `updatedAt`

#### Branch

- `id`, `organizationId`
- `name`, `address`, `phone`
- `status`

#### Membership

- `id`, `organizationId`, `userId`
- `role`: OWNER, ADMIN, STAFF, VIEWER
- `status`
- `joinedAt`

#### MembershipBranch

- `membershipId`, `branchId`
- 직원이 접근할 수 있는 지점 연결

### API

| Method | Path | 설명 |
|---|---|---|
| POST | `/api/v1/organizations` | 회사 생성 |
| GET | `/api/v1/organizations` | 내 회사 목록 |
| GET | `/api/v1/organizations/:id` | 회사 상세 |
| POST | `/api/v1/branches` | 지점 생성 |
| GET | `/api/v1/branches` | 지점 목록 |
| POST | `/api/v1/members/invitations` | 직원 초대 |
| GET | `/api/v1/members` | 직원 목록 |
| PATCH | `/api/v1/members/:id/role` | 역할 변경 |
| PATCH | `/api/v1/members/:id/status` | 직원 비활성화 |

### 웹 화면

- 최초 로그인 후 회사 생성 화면
- 상단 회사·지점 선택기
- `/settings/branches`: 지점 관리
- `/settings/members`: 직원과 역할 관리
- 역할에 따라 메뉴와 버튼 표시 변경

### 서버 규칙

- 요청 헤더 또는 토큰 컨텍스트로 현재 회사를 식별한다.
- 모든 회사 소유 데이터 조회에 `organizationId` 조건을 강제한다.
- OWNER만 다른 OWNER를 만들 수 있다.
- ADMIN은 OWNER의 권한을 변경할 수 없다.

### 테스트

- A 회사 사용자가 B 회사 데이터를 조회할 수 없다.
- STAFF가 직원 권한을 변경하면 `403`이다.
- 비활성 직원은 해당 회사 데이터에 접근할 수 없다.
- 접근 허용되지 않은 지점의 데이터를 조회할 수 없다.

### 완료 조건

두 개 회사와 여러 계정을 만든 테스트에서 회사 간 데이터가 한 건도 노출되지 않는다.

---

## 7. 기능 4: 휴대폰 모델 기준정보

### 목표

재고 등록 시 반복 입력할 제조사와 모델 정보를 미리 관리한다.

### DB 모델

#### Manufacturer

- `id`, `name`, `status`

#### DeviceModel

- `id`, `manufacturerId`
- `name`, `modelNumber`
- `storageGb`
- `status`
- `releasedAt`

#### DeviceModelColor

- `id`, `deviceModelId`, `name`, `colorCode`

### API

| Method | Path | 설명 |
|---|---|---|
| GET | `/api/v1/manufacturers` | 제조사 목록 |
| POST | `/api/v1/manufacturers` | 제조사 등록 |
| GET | `/api/v1/device-models` | 모델 검색·목록 |
| POST | `/api/v1/device-models` | 모델 등록 |
| GET | `/api/v1/device-models/:id` | 모델 상세 |
| PATCH | `/api/v1/device-models/:id` | 모델 수정 |
| PATCH | `/api/v1/device-models/:id/status` | 사용 여부 변경 |

### 웹 화면

- `/settings/device-models`
- 제조사·모델명·모델번호 검색
- 모델 등록·수정 모달
- 용량과 색상 관리
- 비활성 모델 필터

### 테스트

- 제조사와 모델번호의 중복을 차단한다.
- 비활성 모델도 기존 재고 상세에서는 표시된다.
- STAFF와 VIEWER의 수정 권한을 검사한다.

### 완료 조건

웹에서 모델을 등록하고 재고 등록용 API에서 선택 가능한 목록으로 조회할 수 있다.

---

## 8. 기능 5: 거래처

### 목표

중고폰을 사고파는 매입처와 판매처를 관리한다.

### DB 모델

#### Partner

- `id`, `organizationId`
- `type`: PURCHASE, SALES, BOTH
- `name`, `businessNumber`
- `contactName`, `phone`, `email`, `address`
- `memo`, `status`
- 공통 생성·수정 필드

### API

| Method | Path | 설명 |
|---|---|---|
| GET | `/api/v1/partners` | 검색·필터·목록 |
| POST | `/api/v1/partners` | 거래처 등록 |
| GET | `/api/v1/partners/:id` | 거래처 상세 |
| PATCH | `/api/v1/partners/:id` | 거래처 수정 |
| PATCH | `/api/v1/partners/:id/status` | 활성·비활성 처리 |

### 웹 화면

- `/partners`: 거래처 목록
- 이름, 사업자번호, 유형 검색
- 거래처 등록·수정
- 상세 화면의 기본정보 탭
- 거래내역과 잔액 탭은 이후 기능에서 연결

### 테스트

- 다른 회사 거래처에 접근할 수 없다.
- 같은 회사의 사업자번호 중복 정책을 검사한다.
- 비활성 거래처는 신규 전표 선택 목록에서 제외된다.

### 완료 조건

거래처 등록·수정·검색·비활성화가 가능하고 이후 전표에서 선택할 수 있다.

---

## 9. 기능 6: IMEI 재고 등록과 조회

### 목표

실물 중고폰 한 대를 하나의 재고로 등록하고 찾을 수 있게 한다.

### DB 모델

#### Device

- `id`, `organizationId`, `branchId`
- `deviceModelId`, `colorId`
- `imei1`, `imei2`, `serialNumber`
- `carrier`
- `status`: PURCHASE_PENDING, INSPECTING, AVAILABLE, RESERVED, REPAIRING, SOLD, RETURNED, DISCARDED
- `grade`: 미확정, A, B, C, D
- `purchasePrice`
- `storageLocation`
- `memo`
- `version`: 동시 수정 방지
- 공통 생성·수정 필드

### API

| Method | Path | 설명 |
|---|---|---|
| GET | `/api/v1/devices` | 재고 목록과 검색 |
| POST | `/api/v1/devices` | 재고 한 대 등록 |
| GET | `/api/v1/devices/:id` | 재고 상세 |
| PATCH | `/api/v1/devices/:id` | 허용된 기본정보 수정 |
| GET | `/api/v1/devices/check-imei/:imei` | IMEI 중복 확인 |

### 웹 화면

- `/inventory`: 재고 목록
- `/inventory/new`: 재고 등록
- `/inventory/:id`: 상세
- IMEI, 모델, 상태, 등급, 지점 필터
- 입력 중 IMEI 중복 확인
- 상태별 배지

### 업무 규칙

- 같은 회사의 활성 재고에서 IMEI를 중복 등록할 수 없다.
- IMEI는 숫자 형식과 길이를 검증한다.
- 합계와 금액은 서버에서 정수로 처리한다.
- SOLD 재고의 핵심 정보는 일반 수정할 수 없다.

### 테스트

- IMEI 중복 등록 요청 중 하나만 성공한다.
- 다른 회사에서는 동일 IMEI 정책에 따라 독립 등록할 수 있다.
- VIEWER는 재고를 등록하거나 수정할 수 없다.
- 존재하지 않는 모델과 지점으로 등록할 수 없다.

### 완료 조건

웹에서 재고를 등록하면 DB에 저장되고, 목록과 상세에서 조회되며 새로고침 후에도 유지된다.

---

## 10. 기능 7: 단말기 검수와 등급

### 목표

기기의 외관과 기능 상태를 표준 항목으로 검사하고 등급을 확정한다.

### DB 모델

#### InspectionTemplate

- `id`, `organizationId`, `name`, `status`

#### InspectionTemplateItem

- `id`, `templateId`, `category`, `label`, `sortOrder`, `required`

#### Inspection

- `id`, `organizationId`, `deviceId`, `inspectorId`
- `grade`, `memo`, `completedAt`

#### InspectionResult

- `inspectionId`, `templateItemId`
- `result`: NORMAL, DEFECTIVE, UNTESTED
- `memo`

### API

| Method | Path | 설명 |
|---|---|---|
| GET | `/api/v1/inspection-templates` | 검수표 조회 |
| POST | `/api/v1/inspection-templates` | 회사별 검수표 생성 |
| POST | `/api/v1/devices/:id/inspections` | 검수 결과 저장 |
| GET | `/api/v1/devices/:id/inspections` | 검수 이력 |
| POST | `/api/v1/inspections/:id/complete` | 검수 완료와 등급 확정 |

### 웹 화면

- 재고 상세의 검수 탭
- 항목별 정상·불량·미검사 선택
- 불량 메모 입력
- 등급 선택
- 검수 완료 확인창
- 이전 검수 이력

### 업무 규칙

- 필수 항목이 미검사면 완료할 수 없다.
- 검수 시작 시 Device 상태를 INSPECTING으로 변경한다.
- 검수 완료 시 등급과 AVAILABLE 또는 REPAIRING 상태를 선택한다.
- 등급 변경 내역은 삭제하지 않는다.

### 테스트

- 필수 검수 누락을 차단한다.
- 다른 지점의 권한 없는 직원이 검수할 수 없다.
- 완료된 검수 결과의 직접 수정 정책을 검증한다.

### 완료 조건

재고 한 대를 검수하고 등급을 확정하면 재고 상세와 목록에 결과가 반영된다.

---

## 11. 기능 8: 재고 상태와 위치 이동

### 목표

재고의 현재 상태뿐 아니라 과거 상태와 위치 변화를 모두 추적한다.

### DB 모델

#### InventoryMovement

- `id`, `organizationId`, `deviceId`
- `type`: STATUS_CHANGE, BRANCH_TRANSFER, LOCATION_CHANGE, REPAIR, DISCARD
- `fromBranchId`, `toBranchId`
- `fromLocation`, `toLocation`
- `previousStatus`, `nextStatus`
- `reason`, `performedBy`, `performedAt`

### API

| Method | Path | 설명 |
|---|---|---|
| POST | `/api/v1/devices/:id/movements` | 상태·위치 이동 |
| GET | `/api/v1/devices/:id/movements` | 단말기 이동 이력 |
| POST | `/api/v1/inventory/transfers` | 여러 재고 일괄 지점 이동 |

### 웹 화면

- 재고 상세의 이동 이력 타임라인
- 상태 변경 모달
- 지점·보관 위치 이동 모달
- 여러 재고를 선택하는 일괄 이동 화면

### 업무 규칙

- 현재 Device 정보와 Movement 기록을 같은 트랜잭션에서 저장한다.
- 허용된 상태 전이만 가능하다.
- SOLD 상태는 판매 취소 없이 AVAILABLE로 변경할 수 없다.
- DISCARDED는 ADMIN 이상 권한과 사유가 필요하다.

### 테스트

- 상태 변경 실패 시 Device와 Movement 모두 저장되지 않는다.
- 동시에 이동한 요청의 버전 충돌을 감지한다.
- 과거 이력을 수정·삭제할 수 없다.

### 완료 조건

현재 위치와 상태가 정확히 표시되고 모든 변경 과정이 타임라인에서 확인된다.

---

## 12. 기능 9: 매입 전표

### 목표

거래처에서 여러 기기를 매입하고 전표 확정과 동시에 재고를 생성한다.

### DB 모델

#### Purchase

- `id`, `organizationId`, `branchId`, `partnerId`
- `documentNumber`, `status`: DRAFT, CONFIRMED, CANCELED
- `transactionDate`
- `subtotal`, `discount`, `additionalCost`, `totalAmount`
- `memo`, 공통 생성·수정 필드

#### PurchaseItem

- `id`, `purchaseId`, `deviceId`
- `imei`, `deviceModelId`, `unitPrice`

### API

| Method | Path | 설명 |
|---|---|---|
| POST | `/api/v1/purchases` | 임시 전표 생성 |
| GET | `/api/v1/purchases` | 전표 목록 |
| GET | `/api/v1/purchases/:id` | 전표 상세 |
| PATCH | `/api/v1/purchases/:id` | 임시 전표 수정 |
| POST | `/api/v1/purchases/:id/confirm` | 전표 확정 |
| POST | `/api/v1/purchases/:id/cancel` | 확정 전표 취소 |

### 웹 화면

- `/purchases`: 매입 전표 목록
- `/purchases/new`: 거래처 선택과 여러 품목 입력
- 품목별 IMEI 중복 확인
- 합계 자동 표시
- 임시저장과 확정 버튼
- 상세 화면과 취소 처리

### 업무 규칙

- 클라이언트가 계산한 합계를 신뢰하지 않고 서버에서 다시 계산한다.
- 전표 확정, Device 생성, Movement 생성을 하나의 트랜잭션으로 처리한다.
- 확정된 전표는 일반 수정할 수 없다.
- 취소는 원본을 삭제하지 않고 상태와 취소 사유를 기록한다.

### 테스트

- 품목 중 하나라도 IMEI가 중복이면 전체 확정이 실패한다.
- 전표 합계 계산을 검증한다.
- 확정 요청을 반복해도 재고가 중복 생성되지 않는다.

### 완료 조건

하나의 매입 전표를 확정하면 모든 품목이 재고로 생성되고 전표 합계가 정확하다.

---

## 13. 기능 10: 판매 전표와 출고

### 목표

판매 가능한 재고를 거래처에 판매하고 확정과 동시에 출고 처리한다.

### DB 모델

#### Sale

- `id`, `organizationId`, `branchId`, `partnerId`
- `documentNumber`, `status`: DRAFT, CONFIRMED, CANCELED, PARTIALLY_RETURNED, RETURNED
- `transactionDate`
- `subtotal`, `discount`, `additionalCost`, `totalAmount`
- 공통 생성·수정 필드

#### SaleItem

- `id`, `saleId`, `deviceId`, `unitPrice`
- `status`: SOLD, RETURNED

### API

| Method | Path | 설명 |
|---|---|---|
| POST | `/api/v1/sales` | 임시 판매 전표 |
| GET | `/api/v1/sales` | 판매 목록 |
| GET | `/api/v1/sales/:id` | 판매 상세 |
| PATCH | `/api/v1/sales/:id` | 임시 전표 수정 |
| POST | `/api/v1/sales/:id/confirm` | 판매 확정과 출고 |
| POST | `/api/v1/sales/:id/cancel` | 판매 취소 |

### 웹 화면

- `/sales`: 판매 전표 목록
- `/sales/new`: 거래처와 재고 선택
- IMEI 검색 또는 스캔 입력
- 판매 가능 재고만 선택
- 품목별 판매가와 전체 합계
- 확정, 상세, 취소

### 업무 규칙

- AVAILABLE 또는 RESERVED 상태만 판매할 수 있다.
- 판매 확정과 Device의 SOLD 변경을 같은 트랜잭션으로 처리한다.
- 동일 재고를 동시에 판매하는 두 요청 중 하나만 성공한다.
- 서버에서 매입가와 판매가를 이용한 품목 수익을 계산한다.

### 테스트

- 판매 불가능 상태 재고를 차단한다.
- 동시 판매 요청을 차단한다.
- 다른 회사 또는 다른 지점 재고의 판매를 차단한다.
- 전표 확정 실패 시 재고 상태가 유지된다.

### 완료 조건

판매 확정 후 재고가 SOLD로 변경되고 재고 목록의 판매 가능 수량에서 제외된다.

---

## 14. 기능 11: 반품과 거래 취소

### 목표

이미 확정된 거래를 기록 손실 없이 되돌리고 재고와 금액을 복구한다.

### DB 모델

#### Return

- `id`, `organizationId`
- `type`: PURCHASE_RETURN, SALES_RETURN
- `purchaseId` 또는 `saleId`
- `reason`, `status`
- `createdBy`, `createdAt`

#### ReturnItem

- `returnId`, `deviceId`, `amount`, `conditionMemo`

### API

| Method | Path | 설명 |
|---|---|---|
| POST | `/api/v1/purchases/:id/returns` | 매입 반품 |
| POST | `/api/v1/sales/:id/returns` | 판매 반품 |
| GET | `/api/v1/returns` | 반품 내역 |

### 웹 화면

- 전표 상세의 전체 취소
- 판매 품목별 부분 반품
- 반품 사유와 금액 입력
- 반품 후 재고 상태 선택
- 원거래와 반품거래 상호 링크

### 업무 규칙

- 반품된 재고는 검수 필요 여부에 따라 INSPECTING 또는 AVAILABLE로 돌아간다.
- 취소와 반품은 별도 역거래 이력을 만든다.
- 이미 반품된 품목을 다시 반품할 수 없다.
- 정산 내역이 있는 거래 취소 정책을 명시한다.

### 테스트

- 전체 취소 후 모든 재고와 금액이 복구된다.
- 부분 반품은 선택 품목에만 적용된다.
- 중복 반품을 차단한다.

### 완료 조건

원거래, 반품, 재고 상태와 금액 합계가 모두 연결되고 과거 기록이 보존된다.

---

## 15. 기능 12: 입금, 지급과 미수금

### 목표

전표 금액과 실제 현금 흐름을 분리해서 관리한다.

### DB 모델

#### Payment

- `id`, `organizationId`, `partnerId`
- `direction`: IN, OUT
- `method`: CASH, BANK_TRANSFER, CARD, OTHER
- `amount`
- `purchaseId` 또는 `saleId`
- `paidAt`, `memo`
- `status`: COMPLETED, CANCELED

### API

| Method | Path | 설명 |
|---|---|---|
| POST | `/api/v1/payments` | 입금·지급 등록 |
| GET | `/api/v1/payments` | 결제 내역 |
| POST | `/api/v1/payments/:id/cancel` | 결제 취소 |
| GET | `/api/v1/partners/:id/balance` | 거래처 잔액 |

### 웹 화면

- 전표 상세의 입금·지급 등록
- 부분 결제 이력
- 잔액과 정산 완료 표시
- `/settlements`: 거래처별 미수·미지급 목록

### 업무 규칙

- 결제 합계가 전표 잔액을 넘는 경우 정책에 따라 차단한다.
- 결제 취소는 원본을 삭제하지 않는다.
- 거래처 잔액은 전표와 Payment에서 계산한다.

### 테스트

- 부분 입금 후 잔액 계산
- 여러 차례 입금 후 정산 완료
- 결제 취소 후 잔액 복구
- 다른 거래처 또는 거래에 잘못 연결하는 요청 차단

### 완료 조건

전표 총액, 지급·입금 합계와 남은 금액이 모든 화면에서 일치한다.

---

## 16. 기능 13: 검색, 대시보드와 통계

### 목표

관리자가 현재 재고와 거래 실적을 빠르게 확인한다.

### API

| Method | Path | 설명 |
|---|---|---|
| GET | `/api/v1/search` | IMEI·모델·거래처·전표 통합검색 |
| GET | `/api/v1/reports/dashboard` | 대시보드 요약 |
| GET | `/api/v1/reports/inventory` | 재고 현황 |
| GET | `/api/v1/reports/profit` | 기간별 손익 |
| GET | `/api/v1/reports/aging` | 장기재고 |
| GET | `/api/v1/reports/inventory-at` | 특정 시점 재고 |

### 웹 화면

- `/dashboard`
- 전체 재고, 판매 가능, 검수 중, 판매 완료 카드
- 기간별 매입·판매·이익 차트
- 모델별·지점별 재고 표
- 장기재고 목록
- 상단 통합검색

### 계산 규칙

- 매출총이익은 판매가에서 해당 재고 매입가와 정의된 비용을 뺀 값이다.
- 취소된 거래는 통계에서 제외한다.
- 시점재고는 Movement 이력으로 재현한다.
- 모든 통계는 회사와 사용자 지점 권한을 적용한다.

### 테스트

- 동일 기간의 원본 전표 합계와 통계값을 비교한다.
- 취소·반품 후 통계가 정확히 변경된다.
- 특정 시점 재고를 알려진 테스트 데이터와 비교한다.

### 완료 조건

대시보드 숫자를 원본 재고와 전표 데이터로 역산했을 때 모두 일치한다.

---

## 17. 기능 14: 감사 로그

### 목표

금액, 권한과 재고 상태를 누가 변경했는지 추적한다.

### DB 모델

#### AuditLog

- `id`, `organizationId`, `userId`
- `action`, `entityType`, `entityId`
- `before`, `after`: JSON
- `reason`
- `requestId`, `ipAddress`, `createdAt`

### 기록 대상

- 로그인 성공·실패
- 직원 권한과 상태 변경
- 재고 등급·상태·위치 변경
- 전표 확정·취소·반품
- 금액 변경
- 입금·지급 등록과 취소

### API와 화면

- `GET /api/v1/audit-logs`
- `/settings/audit-logs`
- 사용자, 작업, 대상, 기간 필터
- 변경 전후 내용 비교

### 테스트

- 업무 트랜잭션 성공 시 감사 로그 생성
- 업무 트랜잭션 실패 시 성공 로그가 남지 않음
- 비밀번호와 토큰은 로그에 포함되지 않음
- 일반 직원은 전체 감사 로그에 접근할 수 없음

### 완료 조건

중요 업무 하나를 선택했을 때 수행자, 시간, 변경 전후와 사유를 확인할 수 있다.

---

## 18. 기능 15: 사진, 엑셀과 PDF

### 목표

재고 증빙 사진을 관리하고 데이터를 가져오거나 문서로 출력한다.

### 사진

- S3 호환 개발용 저장소로 MinIO를 사용한다.
- `Attachment` 모델에 파일 메타데이터를 저장한다.
- 이미지 형식, 크기와 개수를 제한한다.
- 업로드 URL 또는 API 업로드 방식을 선택한다.
- 재고 상세에서 사진 추가·조회·삭제를 지원한다.

### 엑셀

- 모델과 재고 등록 양식 다운로드
- 재고 대량 등록
- 행별 검증 결과 미리보기
- 성공·실패 행 결과 파일 제공
- 재고와 거래내역 내보내기

### PDF

- 매입 전표 PDF
- 판매 전표 PDF
- 회사정보, 거래처, 품목, 금액과 발급시간 표시

### 테스트

- 실행파일과 허용되지 않은 파일 업로드 차단
- 권한 없는 파일 접근 차단
- 엑셀 일부 행 오류가 전체 결과에 미치는 정책 확인
- PDF 금액과 원본 전표 금액 비교

### 완료 조건

사진 업로드와 조회, 재고 엑셀 등록·내보내기, 전표 PDF 생성이 가능하다.

---

## 19. 기능 16: 모바일 앱

### 목표

현장에서 IMEI를 스캔하고 재고를 등록·검수·이동한다.

### 프로젝트

- `apps/mobile`에 Expo + React Native 앱을 생성한다.
- API 타입과 클라이언트는 `packages/api-client`로 분리한다.
- 인증 토큰은 모바일 보안 저장소에 보관한다.

### 화면 순서

1. 로그인
2. 회사와 지점 선택
3. 홈 요약
4. QR·바코드 스캔
5. IMEI 중복 확인
6. 재고 빠른 등록
7. 검수 체크리스트
8. 사진 촬영
9. 재고 상세와 이동

### 모바일 API 재사용

모바일 전용 백엔드를 따로 만들지 않고 웹과 같은 API를 사용한다. 화면에 필요한 응답이 지나치게 크거나 복잡한 경우에만 모바일 조회용 경량 endpoint를 추가한다.

### 테스트

- 카메라 권한 허용·거부
- 스캔 실패 후 직접 입력
- 중복 IMEI 안내
- 사진 업로드 실패 후 재시도
- 로그인 만료 후 토큰 갱신
- 네트워크 단절 시 입력 내용 보존

### 완료 조건

모바일에서 IMEI를 스캔해 재고를 등록하고 검수한 결과가 웹 재고 목록에 바로 표시된다.

---

## 20. 첫 번째 구현 목표

다음 개발 작업은 기능 1인 PostgreSQL 연결이다. 한 번에 인증이나 전체 데이터 모델까지 만들지 않는다.

### 작업 티켓

#### F01-01 PostgreSQL 컨테이너

- PostgreSQL 16 서비스 추가
- 개발용 볼륨과 healthcheck 추가
- API의 `DATABASE_URL` 설정

#### F01-02 Prisma 설치

- Prisma와 Prisma Client 설치
- `PrismaModule`, `PrismaService` 생성
- 컨테이너 빌드 시 Client 생성

#### F01-03 첫 마이그레이션

- `PrototypeItem` 모델 생성
- 마이그레이션 생성·적용
- seed 데이터 3건 생성

#### F01-04 API 교체

- `/prototype` 하드코딩 배열 제거
- DB의 `PrototypeItem` 조회
- DB 장애 오류 처리

#### F01-05 웹 확인

- 기존 웹 화면을 그대로 사용
- API에서 받은 DB 데이터 표시
- 로딩과 오류 상태 확인

#### F01-06 검증

- API 테스트
- 웹·API 빌드
- 컨테이너 재시작 후 데이터 유지
- Swagger 응답 확인

### 기능 1 최종 시연

```text
1. Docker를 실행한다.
2. 웹에서 DB의 샘플 재고 3건을 확인한다.
3. 컨테이너를 재시작한다.
4. 같은 데이터가 유지되는 것을 확인한다.
5. Swagger에서 동일한 API 결과를 확인한다.
```

기능 1이 완료된 다음에만 기능 2 로그인 구현을 시작한다.
