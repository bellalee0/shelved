/**
 * 실행 시 설정. 빌드할 때 박히는 import.meta.env(VITE_ 변수) 대신, Docker 이미지처럼 컨테이너를 시작할 때
 * 값을 정하는 환경에서 쓴다. index.html이 앱보다 먼저 /config.js를 읽고, config.js가 window.__SHELVED_CONFIG__를 채운다.
 *
 * - 개발 서버·테스트: public/config.js가 빈 객체만 두므로 지금처럼 import.meta.env 값을 쓴다.
 * - Docker 웹 이미지: 컨테이너 시작 스크립트가 환경 변수로 config.js를 새로 만든다 (frontend/docker/).
 *
 * 공개해도 되는 값(API 기준 주소, Google OAuth client ID)만 둔다. 비밀 값은 넣지 않는다.
 */
export type RuntimeConfig = {
  /** 백엔드 API 기준 주소. 빈 문자열이면 웹과 같은 출처(nginx가 /api/를 백엔드로 넘김) */
  apiBaseUrl?: string;
  /** Google 로그인 OAuth 클라이언트 ID */
  googleClientId?: string;
};

declare global {
  interface Window {
    __SHELVED_CONFIG__?: RuntimeConfig;
  }
}

/** window.__SHELVED_CONFIG__에 문자열 값이 있으면 그 값(빈 문자열 포함), 없으면 undefined */
function readRuntimeValue(key: keyof RuntimeConfig): string | undefined {
  const value: unknown = window.__SHELVED_CONFIG__?.[key];
  return typeof value === 'string' ? value : undefined;
}

/** 백엔드 API 기준 주소. 실행 시 설정 → VITE_API_BASE_URL 순서로 정한다 */
export function getApiBaseUrl(): string | undefined {
  return readRuntimeValue('apiBaseUrl') ?? import.meta.env.VITE_API_BASE_URL;
}

/** Google OAuth 클라이언트 ID. 실행 시 설정 → VITE_GOOGLE_CLIENT_ID 순서로 정한다 */
export function getGoogleClientId(): string | undefined {
  return readRuntimeValue('googleClientId') ?? import.meta.env.VITE_GOOGLE_CLIENT_ID;
}
