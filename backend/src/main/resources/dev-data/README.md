# 개발용 사건 시드

이 폴더의 JSON에는 사건 A·B·C의 정답(범인·트릭·채점 기준)이 들어 있습니다. **플레이하기 전에 열지 마세요.**

- 파일 하나 = 사건 하나(`case-*.json`). `local` 프로필 기동 시 `DevSeedLoader`→`DevSeedService`가 `*.json`만 읽어 등록하고, 형식 검사는 `DevSeedValidator`가 합니다.
- 자세한 사용법은 루트 `README.md`의 "개발용 시드" 절을 참고하세요.
