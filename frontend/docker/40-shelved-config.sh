#!/bin/sh
# 컨테이너 시작 때 환경 변수로 실행 시 설정(/config.js)을 만든다. (src/shared/config/runtimeConfig.ts)
# 공개해도 되는 값만 넣는다: API 기준 주소, Google OAuth client ID.
set -eu

CONFIG_FILE=/usr/share/nginx/html/config.js

# JavaScript 문자열 안에 넣을 수 있게 역슬래시·큰따옴표를 이스케이프하고 줄바꿈·<는 지운다
js_string() {
    printf '%s' "$1" | tr -d '\r\n<' | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g'
}

API_BASE_URL=$(js_string "${SHELVED_API_BASE_URL:-}")
CLIENT_ID=$(js_string "${GOOGLE_CLIENT_ID:-}")

cat > "$CONFIG_FILE" <<CONFIG
// 컨테이너 시작 때 만든 실행 시 설정 (frontend/docker/40-shelved-config.sh)
window.__SHELVED_CONFIG__ = {
  apiBaseUrl: "${API_BASE_URL}",
  googleClientId: "${CLIENT_ID}",
};
CONFIG

if [ -n "$CLIENT_ID" ]; then
    echo "$0: config.js 생성 (Google client ID 설정됨)"
else
    echo "$0: config.js 생성 (Google client ID 없음: 로그인 버튼 대신 설정 안내가 보입니다)"
fi
