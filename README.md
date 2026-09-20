# 🎙️ 실시간 AI 찬반 토론 교육 플랫폼 (AI Debate Arena)

교육 현장과 교실에서 학생들이 실시간으로 찬성/반대 입장을 나누어 토론을 진행하고, AI 토론 코치 및 AI 토론 스파링 상대, AI 심사위원의 실시간 피드백을 받을 수 있는 웹 애플리케이션입니다.

---

## 🔑 1. API 키 설정 (가장 중요)

프로젝트 폴더 루트에 있는 **`.env`** 파일을 열고 발급받으신 Gemini API 키를 입력합니다.

1. 프로젝트 폴더의 **`.env`** 파일을 메모장이나 VS Code로 엽니다.
2. `GEMINI_API_KEY=` 뒤에 발급받은 키를 붙여넣고 저장합니다.

```env
GEMINI_API_KEY=AIzaSyD-여기에_발급받으신_Gemini_API_키_입력
PORT=3000
```

> 💡 **참고**: API 키가 없거나 비어있는 경우에도 기본적인 모의 토론, 타이머, 실시간 채팅, 룰 기반 판정 및 안전 폴백 기능이 자동으로 작동합니다.

---

## 🚀 2. 내 컴퓨터에서 실행하는 방법

### 필수 요구사항
- [Node.js](https://nodejs.org/) (v18 이상 권장)

### 실행 단계

1. **의존성 패키지 설치** (터미널 또는 명령 프롬프트):
   ```bash
   npm install
   ```

2. **개발 모드로 서버 실행**:
   ```bash
   npm run dev
   ```

3. **웹 브라우저 접속**:
   - 브라우저 주소창에 `http://localhost:3000` 입력하여 접속합니다.

4. **배포용 프로덕션 빌드 & 실행**:
   ```bash
   npm run build
   npm start
   ```

---

## 📁 3. 폴더 구조 안내

```
ai-debate-app/
├── .env                  # ★ 발급받은 Gemini API 키를 넣는 설정 파일
├── .env.example          # 환경 변수 예시 파일
├── README.md             # 본 사용 설명서
├── package.json          # 프로젝트 의존성 및 실행 스크립트 정의
├── server.ts             # Express 백엔드 서버 (토론 방 관리, WebSocket/SSE 통신, Gemini AI 연동)
├── vite.config.ts        # Vite 번들러 설정
├── tsconfig.json         # TypeScript 컴파일 설정
├── index.html            # 웹 앱 메인 HTML 템플릿
├── public/               # 정적 애셋 (아이콘 등)
└── src/
    ├── main.tsx          # 리액트 앱 진입점
    ├── App.tsx           # 메인 애플리케이션 레이아웃 및 뷰 라우팅
    ├── types.ts          # 토론 방, 단계, 참가자 등 타입 정의
    ├── utils.ts          # 시간 포맷 및 보조 유틸 함수
    └── components/
        ├── LobbyView.tsx       # 방 만들기 및 참여 로비
        ├── TopicInputView.tsx  # 토론 주제 입력 및 추천 뷰
        ├── TeamSelectView.tsx  # 찬성/반대 팀 선택 및 AI 토론자 추가 뷰
        ├── PrepView.tsx        # 10분 입론 준비 & AI 토론 코치 Q&A 뷰
        ├── DebateView.tsx      # 실시간 토론 채팅, 발언 순서 제어 & AI 1:1 스파링 뷰
        └── ResultView.tsx      # 최종 판정 결과 및 AI 심사 총평 뷰
```

---

## ✨ 4. 주요 기능

- **실시간 방 생성 & 링크/코드 공유**: 교사나 학생이 방을 개설하고 6자리 코드로 다자간 참여
- **10분 자료 조사 & AI 코칭**: 주제 배경 지식 제공 및 AI 코치와 1:1 질의응답
- **1:1 AI 토론 스파링 모드**: 혼자서 연습할 때 AI 토론자가 상대측으로 참여하여 실시간 반론 진행
- **비속어/욕설 실시간 필터링**: 건전한 토론 문화를 위한 자동 마스킹
- **AI 재판관 판정 및 논평**: 토론 내용 분석 후 논리적 우위 평가 및 피드백 제공

---

## ☁️ 5. Render로 인터넷에 호스팅하기

배포 방법은 두 가지입니다. **A. CMD 스크립트** 또는 **B. 웹 대시보드**.

### A. CMD로 배포 (권장)

프로젝트 폴더에서 다음 한 줄을 실행하세요.

```cmd
deploy.cmd
```

스크립트가 순서대로 처리합니다.

1. Render CLI 설치 (없으면 자동 다운로드)
2. `render login` — 브라우저가 한 번 열립니다 (계정 승인은 CMD로 대체할 수 없습니다)
3. 워크스페이스 선택
4. `.env` 에서 `GEMINI_API_KEY` 를 읽어 옵니다 (없으면 입력 요청)
5. `render services create` 로 웹 서비스 생성 및 배포 시작

> ⚠️ **키는 생성할 때 넣어야 합니다.** `render services update` 에는 환경 변수 플래그가 없어서,
> 나중에 키를 추가하려면 대시보드의 Environment 탭을 써야 합니다.

배포 후 자주 쓰는 명령:

```cmd
set PATH=%LOCALAPPDATA%\render-cli;%PATH%

render services -o text                        :: 서비스 목록과 상태
render logs --resources ai-debate-app --tail   :: 로그 실시간 보기
render deploys list ai-debate-app -o text      :: 배포 이력
git push                                       :: 재배포 (auto-deploy)
```

### B. 웹 대시보드로 배포

이 저장소에는 Render 배포 설정(`render.yaml`)이 포함되어 있어, GitHub 저장소만 연결하면 바로 배포됩니다.

### 배포 단계

1. [render.com](https://render.com) 에 GitHub 계정으로 로그인합니다.
2. 대시보드에서 **New → Blueprint** 를 선택합니다.
3. 이 프로젝트의 GitHub 저장소를 고르고 **Connect** 를 누릅니다.
   - Render가 `render.yaml` 을 자동으로 읽어 웹 서비스 설정을 채웁니다.
4. **Apply / Deploy** 를 누르면 빌드가 시작됩니다. (약 2~4분)
5. 배포 후 **Environment** 탭에서 `GEMINI_API_KEY` 값에 발급받은 키를 붙여넣고 저장합니다.
   - 저장하면 서비스가 자동으로 재시작되며 AI 기능이 켜집니다.
   - 키를 넣지 않아도 모의 토론·타이머·채팅·룰 기반 판정은 그대로 동작합니다.
6. `https://<서비스이름>.onrender.com` 주소가 발급됩니다. 이 주소를 학생들에게 공유하면 됩니다.

### 배포 설정 요약 (`render.yaml`)

| 항목 | 값 |
|---|---|
| 빌드 명령 | `npm install --include=dev && npm run build` |
| 실행 명령 | `npm start` |
| 헬스 체크 | `/api/health` |
| 리전 | 싱가포르 (한국에서 가장 가까움) |
| 요금제 | Free |

### 알아두실 점

- **무료 플랜은 15분간 접속이 없으면 잠듭니다.** 다시 접속하면 깨어나는 데 30초~1분 정도 걸립니다.
  수업 직전에 미리 주소를 한 번 열어 깨워두시면 좋습니다.
- **토론 방 정보는 서버 메모리에 저장됩니다.** 서버가 재시작되거나 잠들면 진행 중이던 방은 사라집니다.
  한 번의 수업은 문제없지만, 수업 중간에 오래 방치하지 마세요.
- **API 키는 GitHub에 올라가지 않습니다.** `.env` 는 `.gitignore` 로 제외되어 있고,
  실제 키는 Render 대시보드의 Environment 탭에만 저장됩니다.
- 소스 전체를 내려받는 `/api/download-zip` 엔드포인트는 키 노출을 막기 위해 **배포 환경에서는 비활성화**됩니다.
  (로컬 개발 모드에서는 그대로 동작합니다.)

### 다른 곳에 배포하려면

서버는 `PORT` 환경 변수를 따르고 `NODE_ENV=production` 이면 `dist/` 의 정적 파일을 서빙하므로,
Railway·Fly.io·Cloud Run 등 대부분의 Node 호스팅에서도 아래 설정만 맞추면 동작합니다.

```
build: npm install --include=dev && npm run build
start: npm start
env:   NODE_ENV=production, GEMINI_API_KEY=<발급받은 키>
```
