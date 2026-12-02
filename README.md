# Shelved

> *Every case on the shelf is a story you already know — or do you?*

**Shelved**는 소설을 바탕으로 AI가 구성한 사건을 플레이어가 직접 수사하는 추리 웹 게임입니다.
플레이어는 2D 맵을 돌아다니며 용의자를 심문하고 물증을 조사한 뒤, 범인과 트릭을 밝혀냅니다.
사건의 바탕이 된 소설이 무엇인지는 마지막 순간에야 공개됩니다.

> 🎮 **솔로 플레이 MVP**가 구현되어 있습니다. 바로 실행해 보려면 [Docker로 실행해 보기](#docker로-실행해-보기), 개발 환경은 [로컬 실행](#로컬-실행)을 참고하세요.

<br>

## 컨셉

### 표지 없는 사건
메인 화면의 사건 카드에는 원작과 무관한 독자적인 사건명과 표지 이미지만 표시됩니다.
플레이어는 어떤 소설이 바탕인지 모른 채 수사를 시작하고, 게임이 끝나면 성공 여부와 관계없이 원작 소설이 공개됩니다.
플레이 도중 원작을 눈치채는 것도 재미의 일부입니다.

### AI와 함께 만들고, AI와 함께 푸는 사건
- **NPC 심문**: 각 용의자는 원작 속 인물이 알 수 있는 사실만을 바탕으로 자유 질문에 답합니다. 인물에 따라 무언가를 숨기거나, 거짓말을 하거나, 끝까지 침묵하기도 합니다.
- **의미 기반 채점**: 플레이어가 제출한 범인과 트릭 설명을 AI가 사건별 핵심 요소와 대조해 정답·부분 정답·오답으로 판정하고, 무엇이 맞았고 무엇이 빠졌는지 피드백합니다.
- **사건 제작 파이프라인** (MVP 이후 예정): 관리자가 저작권이 만료된 소설 원문을 업로드하면, AI와의 대화를 통해 등장인물·물증·트릭 등 사건 데이터를 만들고 검수합니다.

<br>

## 게임 플레이

1. 책장에서 사건 카드를 하나 고릅니다. 난이도는 사건마다 정해져 있습니다.
2. 맵 위에서 캐릭터를 움직여 용의자에게 말을 걸고, 오브젝트를 조사해 물증을 확인합니다.
3. 대화 기록을 다시 읽고, 개인 노트에 직접 추리를 정리합니다.
4. 막히면 질문형 힌트를 요청할 수 있습니다. 힌트 횟수는 난이도에 따라 다릅니다.
5. 확신이 서면 범인과 트릭을 함께 제출합니다. 기회는 최대 3번입니다.
6. 사건이 끝나면 바탕이 된 원작 소설이 공개되고, 기록이 랭킹에 남습니다.

| 난이도 | 힌트 | 수사 스타일 |
|---|---|---|
| 쉬움 | 5회 | NPC가 도움이 될 만한 이야기를 먼저 꺼내주기도 합니다 |
| 보통 | 3회 | NPC는 물어본 것에 친절하게 답합니다 |
| 어려움 | 1회 | 스스로 질문을 설계해 정보를 끌어내야 합니다 |

<br>

## 기술 스택

| 영역 | 기술 |
|---|---|
| Frontend | React, Phaser.js |
| Backend | Spring Boot |
| Database | PostgreSQL |
| AI | Claude API |
| Auth | Google OAuth |
| Map / Asset | Tiled Map Editor, LPC(Liberated Pixel Cup) 에셋 |

<br>

## 로드맵

- [x] **MVP — 솔로 플레이**: 사건 3편, NPC 심문·물증 조사·힌트·채점·리빌·랭킹
- [ ] **관리자 사건 제작 도구**: 원문 업로드, AI와 대화하며 사건 제작, 테스트·출시 (현재 사건은 시드 데이터로 등록)
- [ ] **멀티플레이 확장**: 여러 명이 한 사건을 실시간으로 함께 수사하는 협동 모드

<br>

## About

'게임과 디지털 네러티브' 수업의 학기 프로젝트로 진행하며, 2026년 12월 MVP 완성을 목표로 했습니다.
사건의 바탕이 되는 소설은 모두 저작권이 만료된 퍼블릭 도메인 작품입니다.

<br>

## Docker로 실행해 보기

빌드된 이미지를 받아 내 컴퓨터에서 게임 전체(웹·백엔드·DB)를 띄웁니다. Java·Node.js 설치가 필요 없습니다.

| 서비스 | 이미지 | 역할 |
|---|---|---|
| `web` | `bellalee0/shelved-web` | 빌드한 프론트엔드 + nginx. `/api/` 요청을 백엔드로 넘깁니다(같은 출처라 CORS 설정 불필요) |
| `backend` | `bellalee0/shelved-backend` | Spring Boot 서버 (`local` 프로필) |
| `db` | `postgres:17-alpine` | PostgreSQL. 데이터는 이름 있는 볼륨에 저장됩니다 |

호스트에는 웹 포트 하나만 열리고, 백엔드·DB는 compose 내부 네트워크에서만 접근합니다.

### 1. 필요한 것

- Docker (Compose v2 포함, `docker compose version`으로 확인)
- 저장소의 [`compose.yaml`](compose.yaml)과 [`.env.docker.example`](.env.docker.example) 두 파일 (저장소를 클론하지 않았다면 두 파일만 같은 폴더에 받아도 됩니다)

### 2. Google OAuth client ID 만들기

로그인은 Google 계정으로만 합니다. 실행하는 사람이 직접 OAuth 클라이언트를 만들어 ID를 넣습니다.

1. [Google Cloud 콘솔](https://console.cloud.google.com/) → API 및 서비스 → 사용자 인증 정보 → **OAuth 클라이언트 ID 만들기** → 애플리케이션 유형 **웹 애플리케이션**
2. **승인된 JavaScript 출처**에 `http://localhost:8080`을 넣습니다. 웹 포트(`SHELVED_WEB_PORT`)를 바꿨다면 그 포트로 넣습니다. 리디렉션 URI는 필요 없습니다.
3. OAuth 동의 화면이 **테스트** 상태면, 로그인할 Google 계정을 **테스트 사용자**로 추가해야 로그인됩니다.
4. 만들어진 클라이언트 ID(`....apps.googleusercontent.com`)를 다음 단계의 `GOOGLE_CLIENT_ID`에 넣습니다. 클라이언트 보안 비밀번호는 쓰지 않습니다.

client ID는 이미지에 들어 있지 않고 컨테이너가 시작할 때 환경 변수로 주입됩니다(웹은 `/config.js`, 백엔드는 ID 토큰 대상 검증). 비워 두면 서버는 뜨지만 로그인 화면에 버튼 대신 설정 안내가 보입니다.

### 3. `.env` 만들기

`compose.yaml`과 같은 폴더에서 `.env.docker.example`을 `.env`로 복사해 값을 채웁니다. `docker compose`가 이 파일을 자동으로 읽습니다. `.env`는 Git에서 제외됩니다.

```bash
cp .env.docker.example .env
openssl rand -base64 48   # JWT_SECRET_KEY에 넣을 임의 값 만들기
```

| 이름 | 필수 | 용도 |
|---|---|---|
| `SHELVED_IMAGE_NAMESPACE` | 필수 | 이미지 이름 앞부분(Docker Hub 계정). 받은 이미지로 실행하면 `bellalee0`, 저장소에서 직접 빌드하면 아무 이름(예: `local`) |
| `DB_PASSWORD` | 필수 | compose 안 PostgreSQL 비밀번호 (임의 값) |
| `JWT_SECRET_KEY` | 필수 | 액세스 토큰 서명 키 (UTF-8 32바이트 이상). 없으면 실행되지 않습니다 |
| `GOOGLE_CLIENT_ID` | 로그인에 필요 | 2단계에서 만든 OAuth 클라이언트 ID |
| `SHELVED_WEB_PORT` | 선택 | 브라우저로 접속할 포트. 기본값 `8080` |
| `SHELVED_TAG` | 선택 | 이미지 태그. 기본값 `latest` |
| `DB_NAME`, `DB_USERNAME` | 선택 | DB 이름·사용자. 기본값 모두 `shelved` |
| `SHELVED_LLM_PROVIDER` | 선택 | 기본값 `fake`. 아래 "AI 응답" 참고 |
| `CLAUDE_API_KEY`, `CLAUDE_MODEL`, `CLAUDE_FILTER_MODEL` | `claude`일 때 필수 | Claude API 키, 본 응답용 모델, 질문 분류용 작은 모델 |

변수 이름과 뜻은 아래 "로컬 실행 > 백엔드 > 환경 변수"와 같습니다. 백엔드의 `DB_HOST`·`DB_PORT`·`SPRING_PROFILES_ACTIVE`는 compose가 정하므로 `.env`에 넣지 않습니다.

### 4. 실행

```bash
docker compose pull        # 이미지 받기
docker compose up -d       # 백그라운드 실행 (DB가 준비된 뒤 백엔드가 뜹니다)
docker compose logs -f backend   # 기동 로그 확인 (Ctrl+C로 빠져나와도 서버는 계속 실행)
```

브라우저에서 http://localhost:8080 (또는 `SHELVED_WEB_PORT`)을 엽니다.

저장소를 클론했다면 이미지를 받지 않고 직접 빌드해 실행할 수도 있습니다. `docker compose up -d --build`

### 5. AI 응답

- 기본값 `SHELVED_LLM_PROVIDER=fake`: 실제 AI를 호출하지 않고 NPC 대화·힌트·채점이 고정 문장으로 응답합니다. 비용이 들지 않으며 화면 흐름을 확인하는 용도입니다.
- 실제 Claude로 플레이하려면 `.env`에 `SHELVED_LLM_PROVIDER=claude`와 `CLAUDE_API_KEY`·`CLAUDE_MODEL`·`CLAUDE_FILTER_MODEL`을 모두 넣고 `docker compose up -d`로 다시 띄웁니다. **질문·힌트·채점마다 본인 API 키로 비용이 발생합니다.** 키는 이미지에 들어 있지 않습니다.

### 6. 사건 시드

백엔드 이미지에 포함된 사건이 처음 기동할 때 자동으로 등록됩니다(`local` 프로필의 개발용 시드 로더). 이미 등록된 사건은 다시 기동해도 중복으로 들어가지 않습니다.

### 7. 종료와 정리

```bash
docker compose down      # 컨테이너 종료 (DB 데이터는 볼륨에 남아 다음 실행 때 이어집니다)
docker compose down -v   # 컨테이너와 DB 데이터(볼륨)까지 모두 삭제
```

`down -v`는 플레이 기록·계정까지 지우므로 처음부터 다시 시작하고 싶을 때만 사용합니다.

### 참고

- 프로필: compose의 DB는 새로 만든(버려도 되는) DB이므로 백엔드는 `local` 프로필(스키마 자동 생성·갱신, 시드 자동 등록)로 실행합니다. Swagger UI는 백엔드 포트를 열지 않으므로 이 구성에서는 볼 수 없습니다.
- 관리자 계정이 필요하면 "로컬 실행 > 백엔드 > 관리자 계정 만들기"와 같이 DB에서 역할을 바꿉니다. DB 접속은 `docker compose exec db psql -U shelved -d shelved`입니다.
- 정적 에셋(맵·타일셋·스프라이트)과 라이선스 고지(`assets/CREDITS.md`, `assets/licenses/`)는 웹 이미지에 함께 들어 있습니다.

<br>

## 로컬 실행

### 백엔드

#### 필요한 도구와 버전

| 항목 | 버전 |
|---|---|
| Java | 21 |
| Spring Boot | 4.1.0 (Gradle Wrapper 사용, Gradle 별도 설치 불필요) |
| PostgreSQL | 17 (Docker 이미지 `postgres:17-alpine`) |
| Docker | Docker Compose v2 포함 (로컬 DB 실행, Testcontainers 통합 테스트) |

#### 환경 변수

`backend/.env.example`을 `backend/.env`로 복사한 뒤 값을 채웁니다. `.env`는 Git에서 제외됩니다.

| 이름 | 용도 |
|---|---|
| `SPRING_PROFILES_ACTIVE` | 실행 프로필. `local`(폐기 가능한 로컬 DB, 스키마 자동 갱신, Swagger UI 노출) / `demo`(보존할 DB, 스키마 검증만) |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD` | PostgreSQL 접속 정보. `docker-compose.yml`도 같은 값으로 DB를 만든다 |
| `GOOGLE_CLIENT_ID` | Google 로그인 ID 토큰의 대상(client ID) 검증 |
| `JWT_SECRET_KEY` | 액세스 토큰 서명 키 (UTF-8 32바이트 이상). 없거나 짧으면 서버가 기동하지 않는다 |
| `SHELVED_CORS_ALLOWED_ORIGINS` | (선택) 브라우저에서 API를 호출할 수 있는 출처. 기본값 `http://localhost:5173` |
| `SHELVED_LLM_PROVIDER` | (선택) LLM 호출 제공자. 기본값 `fake`(실제 API를 호출하지 않고 고정 문장 응답) / `claude`(실제 Claude API 호출, 비용 발생) |
| `CLAUDE_API_KEY` | Claude API 키 |
| `CLAUDE_MODEL` | 본 응답용 Claude 모델 (NPC 대화·힌트·채점·사건 제작) |
| `CLAUDE_FILTER_MODEL` | 질문 분류용 작은 Claude 모델 (직접적인 정답 요구 차단) |

`SHELVED_LLM_PROVIDER`가 `fake`(기본값)이면 Claude 관련 변수가 비어 있어도 서버가 기동되고 AI 기능은 고정 문장으로 응답합니다. 직접 정답 요구 차단(질문 분류)은 fake에서 기본 "허용"이며, 화면 확인용으로 질문에 `범인이 누구`가 들어 있을 때만 차단합니다(fake 전용 규칙, 실제 분류는 작은 모델이 판정). `claude`로 지정하면 `CLAUDE_API_KEY`·`CLAUDE_MODEL`·`CLAUDE_FILTER_MODEL`이 모두 있어야 기동됩니다.
`GOOGLE_CLIENT_ID`가 비어 있어도 서버는 기동되지만 Google 로그인 요청은 모두 `GOOGLE_TOKEN_INVALID`로 실패합니다.

`JWT_SECRET_KEY`는 아래 명령으로 만든 임의 값을 `.env`에 넣습니다. 이 값이 바뀌면 이미 발급된 액세스 토큰은 모두 `INVALID_TOKEN`이 됩니다.

```bash
openssl rand -base64 32
```

CORS 허용 출처는 `application.yml`의 `shelved.cors.allowed-origins`(기본값 `http://localhost:5173`)입니다. 프론트엔드를 다른 주소에서 띄우면 `.env`에 쉼표로 구분해 지정합니다. 쿠키를 쓰지 않으므로 credentials는 허용하지 않습니다.

```bash
SHELVED_CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

#### `.env` 주입 방법

애플리케이션은 `.env`를 자동으로 읽지 않습니다. 서버를 실행하는 **같은 셸**에서 아래처럼 환경 변수로 내보낸 뒤 실행합니다.

```bash
set -a; source .env; set +a
```

`docker compose`는 같은 폴더의 `.env`를 변수 치환에 자동으로 사용하므로 별도 주입이 필요 없습니다. IDE에서 실행할 때는 실행 구성의 환경 변수에 `.env` 내용을 직접 지정합니다.

#### 실행 명령 (작업 디렉터리: `backend/`)

```bash
cd backend
cp .env.example .env          # 처음 한 번, 값 수정

# DB 실행
docker compose up -d

# 서버 실행 (http://localhost:8080)
set -a; source .env; set +a
./gradlew bootRun

# 테스트 (Docker 실행 중이어야 함: Testcontainers PostgreSQL 사용)
./gradlew test

# 빌드 (테스트 포함)
./gradlew build
```

- Swagger UI: `local` 프로필에서만 열립니다. http://localhost:8080/swagger-ui.html
- DB 종료: `docker compose down` (데이터 유지)

#### 관리자 계정 만들기

관리자 가입 절차는 없습니다. Google로 한 번 로그인해 사용자를 만든 뒤 DB에서 역할을 직접 바꿉니다. 역할은 요청마다 DB 값으로 확인하므로 다시 로그인하지 않아도 바로 반영됩니다.

1. 프론트엔드에서 관리자로 쓸 Google 계정으로 로그인합니다 (닉네임도 설정해 둡니다. 닉네임이 없으면 관리자 API도 `NICKNAME_REQUIRED`).
2. DB에 접속해 해당 사용자를 찾습니다. `id`는 로그인 응답이나 `GET /api/users/me`의 `userId`로도 확인할 수 있습니다.

   ```bash
   cd backend
   docker compose exec postgres psql -U "$DB_USERNAME" -d "$DB_NAME"   # .env를 셸에 주입한 상태에서
   ```

   ```sql
   SELECT id, nickname, role FROM users ORDER BY id;
   ```

3. 역할을 바꾸고 확인합니다.

   ```sql
   UPDATE users SET role = 'ADMIN' WHERE id = 7;   -- 위에서 확인한 id
   SELECT id, nickname, role FROM users WHERE id = 7;
   ```

4. 확인: `GET /api/users/me` 응답의 `role`이 `ADMIN`이면 됩니다. 되돌릴 때는 `role = 'PLAYER'`로 바꿉니다.

#### 개발용 시드

`local` 프로필로 서버를 띄우면 기동이 끝난 뒤 개발용 사건 시드를 한 번 읽어 공개(`PUBLISHED`) 사건으로 넣습니다.

- 위치: `backend/src/main/resources/dev-data/*.json` (파일 하나 = 사건 하나). 사건 A·B·C 시드 3편이 저장소에 포함되어 있어, `local` 프로필로 실행하면 기본 경로(`classpath:dev-data/`)에서 처음 기동할 때 자동으로 등록됩니다.
- **스포일러 경고**: 이 JSON에는 사건의 정답(범인·트릭·채점 기준)이 들어 있습니다. 플레이할 생각이라면 열어 보지 마세요.
- 형식: 관리자 제작 초안([docs/api/admin-draft-schema.md](docs/api/admin-draft-schema.md))과 같은 JSON에 최상위 `map` 블록(맵 경로·시작 위치·충돌 레이어·상호작용 반경·`hotspots`)을 더한 형태입니다. 가상 사건으로 쓴 예시: [`backend/src/test/resources/dev-seed/clocktower-sample.json`](backend/src/test/resources/dev-seed/clocktower-sample.json)
- 표지(선택): 최상위(`map`과 같은 층) `coverImagePath`에 정적 에셋 폴더(`shelved.assets.base-path`) 기준 상대 경로를 쓰면(예: `covers/sample.webp`) `/assets/covers/sample.webp`로 저장합니다. `covers/` 아래에 실제로 있는 `webp`·`png`·`jpg`·`jpeg` 파일(5MB 이하)만 허용하며, 원작 표지는 쓰지 않습니다. 이미 넣은 사건의 표지를 바꾸려면 아래 방법으로 다시 넣습니다.
- 원작 표지(선택): `source.coverImagePath`에 같은 규칙의 경로를 쓰면(예: `covers/source-sample.webp`) `/assets/covers/source-sample.webp`로 저장하고, 게임이 끝난 뒤 결과 화면(`GET /api/rooms/{roomId}/result`의 `source.coverImageUrl`)에서만 보여 줍니다.
- 같은 표시명(`card.displayTitle`)의 공개 사건이 이미 있으면 건너뜁니다. 그래서 다시 기동해도 중복으로 들어가지 않고, **시드 파일을 고쳐도 자동으로 반영되지 않습니다.**
- 검사(범인 1명, 없는 키 참조, 대화 가능 인물·모든 물증 배치, 좌표 0 이상, 배치된 인물의 `spriteKey`, 대화 가능 인물의 `persona.statements`·`pressureResponse`, 지정한 `coverImagePath`·`source.coverImagePath`)를 통과하지 못한 파일은 건너뛰고, 서버 로그에 파일 이름과 실패 사유만 남깁니다.
- 폴더를 바꾸려면 `--shelved.dev-seed.path=file:/절대/경로/`처럼 실행 인자로 지정합니다(기본값 `classpath:dev-data/`).

- 대화 가능 인물의 `persona`는 넣을 때 NPC 설정 텍스트(`suspects.persona_prompt`)로 변환됩니다(원문 근거 `sourceRefs`는 제외). persona를 고친 경우에도 아래처럼 다시 넣어야 반영됩니다.

고친 시드를 다시 넣으려면, 기존 사건을 비공개로 돌린 뒤 서버를 다시 띄웁니다. 기존 사건과 그 세션 기록은 DB에 남지만 사건 목록에는 나오지 않습니다.

```sql
SELECT id, display_title, status FROM cases ORDER BY id;
UPDATE cases SET status = 'DRAFT' WHERE id = 3;   -- 위에서 확인한 시드 사건 id
```

#### AI 사용량 집계

실제 AI 호출의 요청 유형별 호출 수·토큰·예상 비용은 [`docs/report/llm-usage.sql`](docs/report/llm-usage.sql)로 조회합니다(조회만 함). 실행 방법과 단가 출처는 파일 맨 위에 있습니다.

#### DB 초기화

- **local**: 스키마는 JPA가 자동으로 만들고 갱신합니다(`ddl-auto=update`). 데이터를 모두 지우고 처음부터 시작하려면 볼륨까지 삭제한 뒤 다시 실행합니다.

  ```bash
  cd backend
  docker compose down -v
  docker compose up -d
  ```

- **demo**: 보존할 DB이므로 스키마를 자동으로 바꾸지 않습니다(`ddl-auto=validate`). 스키마 생성·변경은 백업 후 명시적인 SQL로 수행합니다. 현재는 이 프로필을 쓰지 않으며 스키마 SQL과 절차는 마련되어 있지 않습니다.
- **test**: 테스트마다 Testcontainers가 임시 DB를 띄우고 `create-drop`으로 스키마를 만듭니다. 로컬 DB와 분리되어 있습니다.

### 프론트엔드

- Node.js 26 (Active LTS). 버전은 `frontend/.nvmrc`에 고정되어 있으며, nvm을 쓰면 `frontend/`에서 `nvm use`로 맞출 수 있습니다.
- 패키지 매니저는 npm이며, 설치는 잠금 파일(`package-lock.json`) 기준의 `npm ci`로 합니다.

처음 실행하기 전에 아래 [환경 변수](#환경-변수-1)를 설정합니다. Google 로그인을 쓰려면 OAuth 클라이언트의 **승인된 JavaScript 출처**에 `http://localhost:5173`을 넣고, 같은 클라이언트 ID를 `backend/.env`의 `GOOGLE_CLIENT_ID`에도 넣습니다.

```bash
cd frontend
cp .env.example .env.local  # 처음 한 번, 값 수정
npm ci                  # 의존성 설치 (package-lock.json 기준)
npm run dev             # 개발 서버 실행 (http://localhost:5173)

npm run lint            # ESLint 검사
npm run typecheck       # TypeScript 타입 검사
npm run test -- --run   # 테스트 1회 실행 후 종료 (--run 없이 실행하면 파일 변경을 감시)
npm run build           # 배포용 빌드 (frontend/dist)
npm run format          # Prettier로 코드 정렬
```

#### 환경 변수

`frontend/.env.example`을 `frontend/.env.local`로 복사한 뒤 값을 채웁니다. Vite가 `npm run dev`·`npm run build` 실행 시 이 파일을 자동으로 읽습니다. `.env.local`은 Git에서 제외됩니다.

| 이름 | 용도 |
|---|---|
| `VITE_API_BASE_URL` | 백엔드 API 기본 주소 |
| `VITE_GOOGLE_CLIENT_ID` | Google 로그인 클라이언트 ID |
| `VITE_USE_MOCK` | `true`면 개발 서버에서 MSW 목 응답 사용 |

`VITE_`로 시작하는 변수는 빌드 결과에 그대로 포함되어 누구나 볼 수 있으므로, 공개해도 되는 값만 넣습니다.

Docker 웹 이미지는 이 값을 빌드에 넣지 않고, 컨테이너 시작 때 환경 변수로 `/config.js`(`window.__SHELVED_CONFIG__`)를 만들어 API 기준 주소·Google client ID를 주입합니다(`frontend/docker/`). 앱은 `src/shared/config/runtimeConfig.ts`에서 이 값이 있으면 그것을, 없으면 `VITE_` 값을 씁니다. 개발 서버에서는 `public/config.js`가 빈 객체라 지금처럼 `.env.local` 값을 씁니다.

#### 목(MSW) 모드

백엔드 없이 사전 설계 명세(`docs/api/`)대로 가짜 응답을 받아 개발할 때 사용합니다.

1. `frontend/.env.local`에 `VITE_USE_MOCK=true`를 설정하거나, 실행할 때 `VITE_USE_MOCK=true npm run dev`로 지정합니다.
2. 브라우저 개발자 도구 콘솔에 `[MSW] Mocking enabled.`가 표시되면 목 모드입니다.

목은 개발 서버에서만 동작하며, `npm run build` 결과에는 목 코드와 워커 파일(`mockServiceWorker.js`)이 포함되지 않습니다. 목 핸들러가 없는 요청은 실제 서버(`VITE_API_BASE_URL`)로 그대로 전달됩니다.

목 모드의 로그인 화면(`/login`)에는 실제 Google 대신 가짜 ID 토큰으로 로그인하는 **목 로그인** 버튼이 나타납니다.

- `목 로그인 · 새 사용자`: 누를 때마다 닉네임이 없는 새 사용자로 로그인해 닉네임 설정 화면부터 확인할 수 있습니다.
- `목 로그인 · 관리자`: `role=ADMIN` 사용자로 로그인합니다.
- 목 사용자·토큰은 새로고침 후 복원을 확인할 수 있도록 브라우저 `localStorage`의 `shelved.mock.authDb`에 저장됩니다. 처음 상태로 되돌리려면 개발자 도구에서 이 값을 지웁니다.

목 모드에는 2주차 API(`GET /api/cases`, 세션 생성·조회·시작·하트비트·일시정지·이어하기, 물증 조사, 개인 노트)도 들어 있습니다. 가상 사건 「시계탑 저택의 마지막 종소리」와 「안개 낀 등대의 빈 의자」 두 건만 쓰며(`frontend/src/mocks/data/clocktowerCase.ts`), 세션은 로그인한 목 사용자별로 `localStorage`의 `shelved.mock.roomDb`에 저장됩니다. 하트비트가 15초 넘게 없으면 `PAUSED`로, 제한시간이 지나면 `EXPIRED`로 바뀝니다.

정상 흐름으로는 나오지 않는 상황은 브라우저 개발자 도구 콘솔의 `window.shelvedMock`으로 재현합니다. (목 모드에서 로그인한 뒤 사용합니다.)

| 호출 | 효과 |
|---|---|
| `shelvedMock.setScenario('casesError')` | 사건 목록 조회가 `500`으로 실패 (`false`를 두 번째 인자로 주면 끔) |
| `shelvedMock.setScenario('roomsError')` | 내 세션 목록 조회가 `500`으로 실패 |
| `shelvedMock.setScenario('networkError')` | 사건·세션·물증·노트·NPC 요청이 네트워크 오류로 실패 |
| `shelvedMock.setScenario('npcSlow')` | NPC 질문이 `202`(처리 중)로 응답하고, 상태 조회 두 번째(약 4초 뒤)에 답변 완료 |
| `shelvedMock.setScenario('npcFail')` | NPC 질문의 첫 실행이 `502 NPC_ANSWER_FAILED`, "다시 보내기"(같은 `requestId`)는 성공. `npcSlow`와 함께 켜면 상태 조회 결과가 실패 |
| `shelvedMock.setScenario('npcNoResponse')` | 서버는 질문을 접수했지만 응답 없이 연결이 끊긴 상황. 상태 조회 첫 번째에 답변 완료 |
| `shelvedMock.setScenario('accusationSlow')` | 지목이 `202`(채점 중)로 응답하고, 상태 조회 두 번째(약 4초 뒤)에 채점 완료 |
| `shelvedMock.setScenario('rankingError')` | 랭킹 조회가 `500`으로 실패 (결과 화면의 리빌은 그대로 보이는지 확인) |
| `shelvedMock.setScenario('accusationFail')` | 지목의 첫 채점이 `502 GRADING_FAILED`(기회 미차감). 10초 전 재채점은 `429`, 10초 뒤 "같은 답안 다시 채점"은 성공 |
| `shelvedMock.clearScenarios()` | 켜 둔 스위치를 모두 끔 (스위치는 `shelved.mock.scenario`에 저장되어 새로고침 후에도 유지) |
| `shelvedMock.seedRooms('active')` | 시계탑 사건의 일시정지 세션 추가 → 카드에 "진행 중" 배지. 종류: `active`, `gradingError`(다시 채점하기 → 채점 대기 화면에서 10초 뒤 재채점하면 해결), `gradingPending`(채점 대기 화면을 열면 약 6초 뒤 해결), `ended`(지난 수사 → 결과 화면) |
| `shelvedMock.replaceConnection()` | 다른 탭에서 이어하기를 한 상황: 진행 중 세션의 다음 하트비트·조작이 `409 CONNECTION_REPLACED` |
| `shelvedMock.conflictNote(roomId)` | 다른 탭에서 노트를 먼저 저장한 상황: 다음 저장이 `409 NOTE_REVISION_CONFLICT` |
| `shelvedMock.shortenTime(roomId, ms)` | 진행 중 세션의 남은 시간을 `ms`(기본 5000)로 줄임 → 마감 후 새 지목 `409 ROOM_TIME_EXPIRED`·채점 대기 확인용 |
| `shelvedMock.resetRooms()` | 목 세션·노트·NPC 대화를 모두 지움 (목 사용자·토큰은 유지) |

결과·랭킹 목은 별도 스위치 없이 목 세션 상태를 따릅니다. 결과(`GET result`)는 종료한 세션에서만 지어낸 리빌을 돌려주고, 그 전에는 `409 ROOM_NOT_ENDED`입니다. 랭킹은 시계탑 사건에 가상 기록 24건(2페이지, 1·2·2·4 공동 순위)이 있고 등대 사건은 비어 있으며, 내가 해결한 목 세션의 기록이 더해집니다. 없는 사건(`/cases/999/ranking`)은 `404`입니다.

NPC 질문 목은 약 1초 뒤 중립적인 문장으로 답합니다. 지목 목의 판정 규칙(가상 사건 전용)은 `frontend/src/mocks/accusationDb.ts` 맨 위 주석에 있습니다. 질문에 `범인`이 들어 있으면 `400 QUESTION_BLOCKED`(기록되지 않음)로 차단합니다.

#### 정적 에셋

- 맵(Tiled JSON)·타일셋·캐릭터 스프라이트는 `frontend/public/assets/`에 있고, 사이트에서는 `/assets/...` 경로로 제공됩니다.
- `manifest.json`이 스프라이트 키·맵 경로의 유일한 목록이고, 출처·라이선스는 `CREDITS.md`에 기록합니다.
- Tiled로 사건 맵을 만드는 규칙은 [docs/conventions/frontend.md](docs/conventions/frontend.md#맵-제작-규칙-tiled)에 있습니다.
- 백엔드 `shelved.assets.base-path`(기본 `../frontend/public/assets`)가 같은 폴더를 가리킵니다.

#### 로그인 토큰 처리

상세 흐름은 [docs/api/auth-user.md](docs/api/auth-user.md#토큰-처리-흐름)를 따릅니다.

| 항목 | 방식 |
|---|---|
| 액세스 토큰 | 메모리(Zustand)에만 보관하고 모든 인증 API에 `Authorization: Bearer` 헤더로 보냅니다. 새로고침하면 사라집니다 |
| 리프레시 토큰 | `localStorage`의 `shelved.auth.refreshToken`에만 보관합니다. 브라우저 저장소에 두는 인증 정보는 이것 하나입니다. 계정 변경 감지용으로 비밀이 아닌 `userId`를 `shelved.auth.userId`에 함께 둡니다 |
| 새로고침 후 복원 | 앱 시작 시 리프레시 토큰이 있으면 `POST /api/auth/refresh` → `GET /api/users/me` 순서로 복원하고, 그동안 로딩 화면을 보여줍니다 |
| 만료 시 재발급 | API가 `401 EXPIRED_TOKEN`이면 공통 axios 인스턴스가 한 번 재발급한 뒤 원래 요청을 한 번만 다시 보냅니다. 동시에 만료된 요청은 재발급 하나를 함께 기다립니다 |
| 유효하지 않은 토큰 | API가 `401 INVALID_TOKEN`·`LOGIN_REQUIRED`이면 재발급하지 않고 로그아웃과 같이 정리한 뒤 로그인 화면으로 보냅니다. 동시에 여러 요청이 받아도 정리는 한 번만 합니다 |
| 여러 탭 조정 | 토큰 저장·재발급·로그아웃은 Web Locks(`shelved-auth` 잠금)로 탭 간 순서를 맞추고, 다른 탭의 로그아웃과 다른 계정 로그인은 `storage` 이벤트로 반영합니다 |
| 로그아웃 | `POST /api/auth/logout` 후 메모리·`localStorage` 토큰과 TanStack Query 캐시를 지웁니다. 요청이 실패해도 이 브라우저의 로그인 상태는 정리합니다 |

<br>

## 이미지 배포 (관리자용)

Docker Hub에 이미지를 올리는 절차입니다. 저장소 루트에서 `docker login` 후 실행합니다. 두 이미지 모두 `linux/amd64`·`linux/arm64`로 함께 빌드합니다(Intel·Apple Silicon 모두 실행 가능). 백엔드 이미지는 표지 이미지를 함께 넣기 위해 **저장소 루트를 빌드 컨텍스트**로 씁니다(`-f backend/Dockerfile .`, 넣는 파일은 루트 `.dockerignore`가 정함). 빌드 시점의 `backend/src/main/resources/dev-data/` 시드와 `frontend/public/assets/covers/` 표지(이미지 안 `/app/assets/covers/`, `shelved.assets.base-path=/app/assets`)가 그대로 들어갑니다.

```bash
NS=bellalee0
VERSION=0.1.0
docker buildx build --platform linux/amd64,linux/arm64 -f backend/Dockerfile \
  -t $NS/shelved-backend:$VERSION -t $NS/shelved-backend:latest --push .
docker buildx build --platform linux/amd64,linux/arm64 \
  -t $NS/shelved-web:$VERSION -t $NS/shelved-web:latest --push ./frontend
```
