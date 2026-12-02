# Shelved 백엔드 이미지 (Spring Boot)
# - 빌드 컨텍스트는 저장소 루트다(루트 .dockerignore). 표지 이미지가 frontend/ 아래에 있기 때문이다.
# - 빌드 시점의 backend/src/main/resources/dev-data/(개발용 사건 시드)를 그대로 포함한다. 폴더가 없어도 빌드되며 사건 0편으로 기동한다.
# - 시드가 가리키는 표지(frontend/public/assets/covers/)를 /app/assets/covers/로 복사한다. 시드 등록 때 표지 파일 검사
#   (DevSeedCoverImageChecker, shelved.assets.base-path)에 쓰인다. covers 폴더가 없어도 빌드된다.
# - 비밀 값(.env, API 키, JWT 키)은 이미지에 넣지 않고 실행할 때 환경 변수로 받는다.
# 빌드(저장소 루트에서): docker build -f backend/Dockerfile -t shelved-backend .   (실행 방법은 README "Docker로 실행해 보기")

# 1) JAR 빌드. JAR는 아키텍처와 무관하므로 빌드 머신의 플랫폼에서 한 번만 빌드한다.
#    테스트(Testcontainers)는 이미지 빌드에서 제외하고 따로 실행한다(./gradlew test).
FROM --platform=$BUILDPLATFORM eclipse-temurin:21-jdk AS build
WORKDIR /workspace
COPY backend/gradlew backend/settings.gradle backend/build.gradle ./
COPY backend/gradle gradle
RUN ./gradlew --no-daemon dependencies > /dev/null
COPY backend/src src
RUN ./gradlew --no-daemon bootJar -x test \
    && cp build/libs/*.jar /workspace/app.jar

# 2) 실행 이미지 (JRE만, 비루트 사용자)
FROM eclipse-temurin:21-jre-alpine
RUN addgroup -S shelved && adduser -S -G shelved -h /app shelved
WORKDIR /app
# 표지 이미지. 와일드카드(fronten[d]·cover[s])라 폴더가 없으면(컨텍스트에서 빠져도) 아무것도 복사하지 않고 넘어간다.
COPY fronten[d]/public/assets/cover[s] /app/assets/covers/
COPY --from=build /workspace/app.jar /app/app.jar
# 표지 이미지 저장 경로(shelved.casebuilder.cover-image-dir 기본 ./data/cover-images)를 쓸 수 있게 만든다
RUN mkdir -p /app/assets /app/data && chown -R shelved:shelved /app/data
USER shelved
# 서버 기준 시간대(Asia/Seoul)를 JVM에 적용한다 (테스트 JVM과 같은 설정)
# SHELVED_ASSETS_BASEPATH = shelved.assets.base-path (Spring 환경 변수 이름 규칙: 점→밑줄, 하이픈 제거)
ENV JAVA_TOOL_OPTIONS="-Duser.timezone=Asia/Seoul -XX:MaxRAMPercentage=75" \
    SHELVED_ASSETS_BASEPATH=/app/assets
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
