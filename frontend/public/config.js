// 실행 시 설정 (src/shared/config/runtimeConfig.ts 참고).
// 개발 서버·npm run build에서는 비워 두어 frontend/.env.local의 VITE_ 값을 쓴다.
// Docker 웹 이미지는 컨테이너 시작 때 이 파일을 환경 변수 값으로 다시 만든다 (frontend/docker/).
window.__SHELVED_CONFIG__ = {};
