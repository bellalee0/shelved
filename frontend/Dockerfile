# Shelved 웹(프론트엔드) 이미지: 빌드한 정적 파일 + nginx
# - /api/ 요청은 nginx가 백엔드 컨테이너로 넘긴다(같은 출처라 CORS 설정 불필요).
# - Google client ID 등 공개 설정은 컨테이너 시작 때 환경 변수로 /config.js를 만들어 주입한다(docker/40-shelved-config.sh).
# 빌드: docker build -t shelved-web ./frontend   (실행 방법은 README "Docker로 실행해 보기")

# 1) 정적 파일 빌드. 결과물(HTML·JS·에셋)은 아키텍처와 무관하므로 빌드 머신의 플랫폼에서 한 번만 빌드한다.
FROM --platform=$BUILDPLATFORM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# 이미지에는 VITE_ 값을 박지 않는다. API는 같은 출처, client ID는 실행 시 config.js로 받는다.
RUN npm run build

# 2) 실행 이미지
FROM nginx:1.29-alpine
# 공식 이미지의 시작 스크립트가 /etc/nginx/templates/*.template을 envsubst로 conf.d에 만든다.
# NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1이면 컨테이너의 DNS 서버를 ${NGINX_LOCAL_RESOLVERS}로 넘겨 준다.
ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1 \
    SHELVED_BACKEND_URL=http://backend:8080 \
    SHELVED_API_BASE_URL= \
    GOOGLE_CLIENT_ID=
RUN rm /etc/nginx/conf.d/default.conf
COPY docker/default.conf.template /etc/nginx/templates/default.conf.template
COPY --chmod=755 docker/40-shelved-config.sh /docker-entrypoint.d/40-shelved-config.sh
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
