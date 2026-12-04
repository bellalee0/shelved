# 🔎 Shelved

> *Every case on the shelf is a story you already know — or do you?*

**Shelved**는 소설을 바탕으로 AI가 구성한 사건을 직접 수사하는 **2D 추리 웹 게임**입니다.
맵을 돌아다니며 용의자를 심문하고 물증을 조사해 범인과 트릭을 밝혀내세요.
어떤 소설이 바탕인지는 **마지막 순간에야** 공개됩니다.

**[주요 기능](#주요-기능)** · **[원작 선정](#원작-선정과-각색)** · **[게임 방법](#게임-방법)** · **[실행하기](#docker로-실행해-보기)** · **[개발](#로컬-실행)**

![메인 화면](docs/screenshots/main.png)

## 한눈에 보기

- 🕵️ **자유 질문 심문**: 정해진 선택지 없이, 하고 싶은 질문을 직접 입력합니다
- 🧠 **의미 기반 채점**: 단어가 똑같지 않아도 추리의 내용을 AI가 판정합니다
- 📕 **표지 없는 사건**: 원작을 모른 채 수사하고, 끝난 뒤에 확인합니다
- ⏱️ **시간제 수사**: 제한시간 안에 해결하고 랭킹에 기록을 남깁니다

> 현재는 **솔로 플레이 MVP**이며 PC 웹 브라우저(키보드·마우스)를 지원합니다.

## 수록 사건

| <img src="frontend/public/assets/covers/case-a.webp" width="260" alt="새벽 세 시의 비명 표지"> | <img src="frontend/public/assets/covers/case-b.webp" width="260" alt="새벽 네 시의 총성 표지"> | <img src="frontend/public/assets/covers/case-c.webp" width="260" alt="안개 낀 영지의 비보 표지"> |
|:---:|:---:|:---:|
| **새벽 세 시의 비명** | **새벽 네 시의 총성** | **안개 낀 영지의 비보** |
| 쉬움 | 쉬움 | 보통 |
| 밀실 · 의문의 목소리 · 파리 | 저택 · 폐허 · 새벽 · 도주자 | 저택 · 의문사 · 상속 |

## 원작 선정과 각색

> ⚠️ **스포일러 주의**: 아래에는 원작 제목, 범인, 트릭이 모두 나옵니다. 직접 플레이하려면 [실행 방법](#docker로-실행해-보기)으로 건너뛰세요.

### 선정 기준: 저작권이 만료된 작품

이 게임은 **AI에게 책의 전문을 넘겨** 사건을 구성합니다. 그래서 원문 전체를 저작권 문제 없이 사용할 수 있는 **퍼블릭 도메인 작품**을 골랐습니다.
작품마다 따로 선정 이유가 있는 것은 아니며, 게임의 주제는 **추리소설 전반**입니다.

### 각색 원칙

- **원작의 핵심 유지**: 범인·트릭·인과관계·인물 설정은 지키고, 대화 순서·조사 대상·맵은 게임에 맞게 재구성합니다
- **자백 없이 풀 수 있을 것**: 범인이 끝까지 침묵해도 물증과 다른 증언으로 추론할 수 있어야 합니다

| 게임 속 사건 | 원작 | 작가 | 난이도 |
|---|---|---|:---:|
| 새벽 세 시의 비명 | 《모르그가의 살인》 (1841) | 에드거 앨런 포 | 쉬움 |
| 새벽 네 시의 총성 | 《기암성》 (1909) | 모리스 르블랑 | 쉬움 |
| 안개 낀 영지의 비보 | 《바스커빌 가문의 개》 (1902) | 아서 코난 도일 | 보통 |

<details>
<summary><b>새벽 세 시의 비명</b> — 《모르그가의 살인》</summary>

<br>
<img src="frontend/public/assets/covers/source-a.webp" width="180" alt="모르그가의 살인 1843년판 표지">

**작품** — 근대 추리소설의 출발점으로 꼽히는 단편입니다. 탐정 뒤팽이 처음 등장하며, 안에서 잠긴 방의 수수께끼를 관찰과 추론으로 풉니다.

**게임으로 옮기며**
- 범인이 사람이 아니므로 지목 대상에 **"정체불명의 존재"** 를 두었습니다
- 등장인물 11명(대화 가능 6명), 물증 7개

**정답** — 범인은 선원이 몰래 기르던 **오랑우탄**입니다. 피뢰침과 덧문을 타고 4층 뒷창으로 들어갔고, 창이 숨은 용수철로 저절로 잠겨 밀실처럼 보였습니다.

</details>

<details>
<summary><b>새벽 네 시의 총성</b> — 《기암성》</summary>

<br>
<img src="frontend/public/assets/covers/source-b.webp" width="180" alt="기암성 연재 당시 잡지 표지">

**작품** — 아르센 뤼팽 시리즈의 장편으로, 고등학생 이지도르 보트를레가 성에서 벌어진 사건을 추리하며 뤼팽과 맞섭니다.

**게임으로 옮기며**
- 장편 전체가 아니라 **첫 두 장**(「총성」, 「고등학생 이지도르 보트를레」)만 플레이 범위로 삼았습니다
- 원작에서 확인된 사실과 등장인물의 추정을 리빌 해설에서 나눠 보여 줍니다
- 등장인물 9명(대화 가능 6명), 물증 12개

**정답** — 비서 다발을 찌른 사람은 **제브르 백작**입니다. 다발은 도둑 일당의 공범이었고, 일당은 루벤스 그림 네 점을 모작과 바꿔치기했습니다. 총에 맞은 두목은 폐허 안에 숨어 있었습니다.

</details>

<details>
<summary><b>안개 낀 영지의 비보</b> — 《바스커빌 가문의 개》</summary>

<br>
<img src="frontend/public/assets/covers/source-c.webp" width="180" alt="바스커빌 가문의 개 1902년 초판 표지">

**작품** — 셜록 홈즈 장편으로, 황량한 다트무어를 배경으로 가문의 저주 전설과 그 뒤의 계략을 파헤칩니다.

**게임으로 옮기며**
- 플레이어는 지금까지 모인 기록과 증언으로 두 죽음의 연관성을 조사합니다
- 범인과 방법뿐 아니라 **동기**까지 설명해야 하는 보통 난이도 사건입니다
- 등장인물 10명(대화 가능 6명), 물증 8개

**정답** — 범인은 **잭 스테이플턴**입니다. 거대한 개에 빛나는 반죽을 발라 전설 속 괴물처럼 꾸며, 심장이 약한 찰스 경을 공포로 죽게 했습니다. 그는 상속을 노린 숨은 바스커빌 혈족이었습니다.

</details>

## 주요 기능

> ⚠️ **스포일러 주의**: 아래 플레이 화면에는 범인과 트릭이 드러나는 장면이 있습니다.

### 🗺️ 현장 탐색

2D 맵을 걸어 다니며 인물에게 말을 걸고 물건을 조사합니다.

| 수사 시작 전 사전 정보 | 맵 탐색 |
|:---:|:---:|
| ![사전 정보](docs/screenshots/briefing.png) | ![맵 탐색](docs/screenshots/map.png) |

<details>
<summary><b>조작법</b></summary>

| 키 | 동작 |
|---|---|
| `W` `A` `S` `D` / 방향키 | 이동 |
| `E` | 가까운 인물과 대화, 물증 조사 |
| `Esc` | 가장 최근에 연 창 닫기 |

</details>

### 💬 NPC 심문과 🔍 물증 조사

| NPC 심문 | 물증 조사 |
|:---:|:---:|
| ![NPC 대화](docs/screenshots/npc-chat.png) | ![물증 조사](docs/screenshots/evidence.png) |

- 용의자는 **자기가 알 수 있는 사실**만 바탕으로 답합니다
- 인물에 따라 무언가를 숨기거나, 거짓말을 하거나, 끝까지 침묵합니다
- 증거를 들어 추궁할 수 있지만, "범인이 누구야?" 같은 **직접적인 정답 요구는 차단**됩니다
- 지난 대화는 대화 기록에서 언제든 다시 읽을 수 있습니다

### 📝 개인 노트와 💡 힌트

| 개인 노트 | 질문형 힌트 |
|:---:|:---:|
| ![개인 노트](docs/screenshots/note.png) | ![힌트](docs/screenshots/hint.png) |

- **노트**: 대화 창과 나란히 열어 두고 추리를 정리합니다. 자동 저장되며 창 크기를 조절할 수 있습니다
- **힌트**: 막힌 부분을 질문하면 정답을 직접 말하지 않는 선에서 방향을 알려 줍니다
- **보충 질문**: 힌트마다 한 번, 횟수 차감 없이 다시 물을 수 있습니다

### ⚖️ 범인 지목과 AI 채점

![범인 지목](docs/screenshots/accusation.png)

- 범인을 고르고 **트릭을 직접 서술**해 제출합니다. 기회는 최대 **3번**입니다
- 결과는 **정답 · 부분 정답 · 오답**으로 판정되고, 맞힌 부분과 빠진 부분을 알려 줍니다
- AI 요청이 실패하면 횟수는 차감되지 않고 다시 시도할 수 있습니다

### 📚 리빌과 랭킹

| 결과 · 원작 공개 | 사건별 랭킹 |
|:---:|:---:|
| ![결과 화면](docs/screenshots/result.png) | ![랭킹](docs/screenshots/ranking.png) |

- 성공하든 실패하든 사건이 끝나면 **원작 소설과 해설**이 공개됩니다
- 랭킹은 성공한 플레이만 집계하며, 사용자별 가장 빠른 기록이 올라갑니다

### ⏸️ 이어하기

- **저장 후 나가기**를 누르거나 접속이 끊기면 타이머가 멈춥니다
- 다시 들어오면 대화·힌트·조사 기록·노트·남은 시간이 그대로 이어집니다 (캐릭터는 시작 위치에서 출발)

## 게임 방법

1. Google 계정으로 로그인하고 닉네임을 정합니다
2. 책장에서 사건을 고르고 사전 정보를 읽은 뒤 수사를 시작합니다
3. 용의자를 심문하고 물증을 조사합니다
4. 노트에 추리를 정리하고, 막히면 힌트를 씁니다
5. 확신이 서면 범인과 트릭을 제출합니다
6. 원작을 확인하고 랭킹을 봅니다

| 난이도 | 제한시간 | 힌트 | 수사 스타일 |
|---|:---:|:---:|---|
| 쉬움 | 30분 | 5회 | NPC가 도움이 될 만한 이야기를 먼저 꺼내기도 합니다 |
| 보통 | 40분 | 3회 | NPC가 물어본 것에 친절하게 답합니다 |
| 어려움 | 55분 | 1회 | 질문을 잘 설계해 정보를 끌어내야 합니다 |

## 기술 스택

| 영역 | 기술 |
|---|---|
| Frontend | React, TypeScript, Phaser, Vite |
| Backend | Java 21, Spring Boot 4.1.0 |
| Database | PostgreSQL 17 |
| AI / Auth | Claude API / Google OAuth |
| Map / Asset | Tiled Map Editor, LPC 에셋 |

## Docker로 실행해 보기

Java·Node.js 없이 **Docker(Compose v2)** 만 있으면 됩니다.

**1. Google OAuth 클라이언트 ID 만들기**: [Google Cloud 콘솔](https://console.cloud.google.com/)에서 "웹 애플리케이션" 유형으로 만들고, 승인된 JavaScript 출처에 `http://localhost:8080`을 넣습니다.

**2. 환경 파일 만들기**: `.env`를 열어 아래 필수 값을 채웁니다.

```bash
cp .env.docker.example .env
```

```dotenv
SHELVED_IMAGE_NAMESPACE=bellalee0
DB_PASSWORD=임의의_비밀번호
JWT_SECRET_KEY=openssl_rand_-base64_48_결과
GOOGLE_CLIENT_ID=1단계에서_만든_ID
```

**3. 실행**: 실행 후 http://localhost:8080 에 접속합니다. 사건 3편은 자동으로 등록됩니다.

```bash
docker compose pull && docker compose up -d
```

> ⚠️ 기본 설정(`fake`)에서는 NPC·힌트·채점이 **고정 문장**으로 응답합니다. 실제 AI로 플레이하려면 아래 "실제 AI 사용"을 설정하세요.

<details>
<summary><b>실제 AI 사용</b> (비용 발생)</summary>

`.env`에 아래를 모두 넣고 `docker compose up -d`로 다시 띄웁니다. 질문·힌트·채점마다 **본인 API 키로 비용이 발생**합니다.

| 이름 | 용도 |
|---|---|
| `SHELVED_LLM_PROVIDER` | `claude`로 설정 (기본값 `fake`) |
| `CLAUDE_API_KEY` | Claude API 키 |
| `CLAUDE_MODEL` | NPC 대화·힌트·채점용 모델 |
| `CLAUDE_FILTER_MODEL` | 질문 분류용 작은 모델 |

</details>

<details>
<summary><b>종료 · 초기화 · 문제 해결</b></summary>

```bash
docker compose down       # 종료 (데이터 유지)
docker compose down -v    # 종료 + DB 데이터 삭제 (플레이 기록·계정 포함)
docker compose logs -f backend   # 서버 로그 확인
docker compose up -d --build     # 이미지를 받지 않고 직접 빌드해 실행
```

- 로그인 버튼 대신 설정 안내가 보이면 `GOOGLE_CLIENT_ID`가 비어 있는 것입니다
- OAuth 동의 화면이 **테스트** 상태면 로그인할 계정을 테스트 사용자로 추가해야 합니다
- 포트를 바꾸려면 `SHELVED_WEB_PORT`를 설정하고, OAuth 승인 출처의 포트도 맞춥니다
- 선택 값: `SHELVED_TAG`(기본 `latest`), `DB_NAME`·`DB_USERNAME`(기본 `shelved`)

</details>

## 로컬 실행

개발할 때 사용합니다. 필요한 도구: **Java 21 · Node.js 26 · Docker**

<details>
<summary><b>백엔드</b> (http://localhost:8080)</summary>

```bash
cd backend
cp .env.example .env              # 처음 한 번, 값 수정
docker compose up -d              # PostgreSQL 17 실행
set -a; source .env; set +a       # 환경 변수 주입 (.env는 자동으로 읽지 않음)
./gradlew bootRun
./gradlew test                    # 테스트 (Docker 필요)
```

| 환경 변수 | 용도 |
|---|---|
| `SPRING_PROFILES_ACTIVE` | `local`(개발) / `demo`(스키마 검증만) |
| `DB_HOST` `DB_PORT` `DB_NAME` `DB_USERNAME` `DB_PASSWORD` | PostgreSQL 접속 정보 |
| `GOOGLE_CLIENT_ID` | Google 로그인 검증 |
| `JWT_SECRET_KEY` | 토큰 서명 키 (32바이트 이상, 필수) |
| `SHELVED_CORS_ALLOWED_ORIGINS` | (선택) 기본값 `http://localhost:5173` |
| `SHELVED_LLM_PROVIDER` | (선택) `fake`(기본) / `claude` |
| `CLAUDE_API_KEY` `CLAUDE_MODEL` `CLAUDE_FILTER_MODEL` | `claude`일 때 필수 |

**DB 초기화**: `docker compose down -v && docker compose up -d` (`local` 프로필은 스키마를 자동 생성합니다)

</details>

<details>
<summary><b>프론트엔드</b> (http://localhost:5173)</summary>

```bash
cd frontend
cp .env.example .env.local        # 처음 한 번, 값 수정
npm ci
npm run dev
npm run lint && npm run typecheck && npm run test -- --run && npm run build
```

| 환경 변수 | 용도 |
|---|---|
| `VITE_API_BASE_URL` | 백엔드 API 주소 |
| `VITE_GOOGLE_CLIENT_ID` | Google 클라이언트 ID (승인 출처에 `http://localhost:5173` 추가) |
| `VITE_USE_MOCK` | `true`면 백엔드 없이 가짜 응답(MSW) 사용 |

</details>

<details>
<summary><b>정적 에셋 · 로그인 토큰</b></summary>

- 맵·타일셋·스프라이트·표지는 `frontend/public/assets/`에 있고 `/assets/...`로 제공됩니다. 목록은 `manifest.json`, 출처·라이선스는 [`CREDITS.md`](frontend/public/assets/CREDITS.md)에 있습니다
- 액세스 토큰은 메모리에만, 리프레시 토큰은 `localStorage`에 보관합니다
- API는 `Authorization: Bearer` 헤더를 쓰고, 만료되면 자동으로 한 번 재발급합니다 ([상세 흐름](docs/api/auth-user.md#토큰-처리-흐름))

</details>

> ⚠️ **스포일러 주의**: `backend/src/main/resources/dev-data/`의 시드 JSON에는 정답이 들어 있습니다. 플레이할 생각이라면 열지 마세요.

## 문서

| 문서 | 내용 |
|---|---|
| [기획서](project-spec.md) | 게임 설계 전반 (⚠️ 원작 정보 포함) |
| [개발·운영 안내](docs/development.md) | 환경 변수 상세, 개발용 시드, 목(MSW) 모드, 관리자 계정, AI 사용량 집계, 이미지 배포 |
| [API 명세](docs/api/README.md) | 공통 규칙과 도메인별 API |
| [컨벤션](docs/conventions/common.md) | 공통 · [백엔드](docs/conventions/backend.md) · [프론트엔드](docs/conventions/frontend.md) |
| [개발 체크리스트](dev-checklist.md) | 구현 현황과 알려진 제약 |

## 로드맵

- [x] **MVP — 솔로 플레이**: 사건 3편, 심문·조사·힌트·채점·리빌·랭킹
- [ ] **관리자 사건 제작 도구**: 원문을 업로드하고 AI와 대화하며 사건 제작·출시 (현재는 시드 데이터로 등록)
- [ ] **멀티플레이**: 여러 명이 한 사건을 함께 수사하는 협동 모드

## About

'게임과 디지털 네러티브' 수업의 학기 프로젝트입니다.
사건의 바탕이 되는 소설은 모두 저작권이 만료된 퍼블릭 도메인 작품입니다.
