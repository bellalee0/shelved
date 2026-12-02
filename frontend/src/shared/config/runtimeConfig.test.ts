import { afterEach, describe, expect, it, vi } from 'vitest';
import { getApiBaseUrl, getGoogleClientId } from './runtimeConfig';

describe('runtimeConfig', () => {
  afterEach(() => {
    delete window.__SHELVED_CONFIG__;
    vi.unstubAllEnvs();
  });

  it('실행 시 설정이 없으면 VITE_ 환경 변수를 쓴다', () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://localhost:8080');
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'build-time-client-id');

    expect(getApiBaseUrl()).toBe('http://localhost:8080');
    expect(getGoogleClientId()).toBe('build-time-client-id');
  });

  it('실행 시 설정 객체에 키가 없으면 VITE_ 환경 변수를 쓴다 (개발용 빈 config.js)', () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://localhost:8080');
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'build-time-client-id');
    window.__SHELVED_CONFIG__ = {};

    expect(getApiBaseUrl()).toBe('http://localhost:8080');
    expect(getGoogleClientId()).toBe('build-time-client-id');
  });

  it('실행 시 설정 값이 있으면 그 값을 쓴다', () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://localhost:8080');
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'build-time-client-id');
    window.__SHELVED_CONFIG__ = { apiBaseUrl: '/backend', googleClientId: 'runtime-client-id' };

    expect(getApiBaseUrl()).toBe('/backend');
    expect(getGoogleClientId()).toBe('runtime-client-id');
  });

  it('실행 시 설정의 빈 문자열도 값으로 쓴다 (같은 출처 API, 로그인 미설정)', () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://localhost:8080');
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'build-time-client-id');
    window.__SHELVED_CONFIG__ = { apiBaseUrl: '', googleClientId: '' };

    expect(getApiBaseUrl()).toBe('');
    expect(getGoogleClientId()).toBe('');
  });
});
