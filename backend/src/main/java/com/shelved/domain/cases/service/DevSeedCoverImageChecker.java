package com.shelved.domain.cases.service;

import com.shelved.common.config.AssetsProperties;
import com.shelved.common.config.CasebuilderProperties;
import com.shelved.domain.cases.dto.DevSeedFile;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 시드가 지정한 표지 이미지 파일 검사(사건 표지 coverImagePath, 원작 표지 source.coverImagePath).
 * 정적 에셋 폴더 안의 일반 파일이며 크기 한도 이하여야 한다.
 * 문자열 형식 검사(DevSeedValidator)를 통과한 시드에 사용한다. 이미지 내용은 검사하지 않는다.
 */
@Component
@RequiredArgsConstructor
class DevSeedCoverImageChecker {

    private final AssetsProperties assetsProperties;
    private final CasebuilderProperties casebuilderProperties;

    /**
     * @return 실패 사유 목록. 비어 있으면 통과 (표지를 지정하지 않은 시드 포함)
     */
    List<String> check(DevSeedFile seed) {

        List<String> reasons = new ArrayList<>();
        Path basePath = Path.of(assetsProperties.basePath()).toAbsolutePath().normalize();
        if (seed.hasCoverImage()) {
            checkFile(basePath, seed.coverImagePath(), "coverImagePath", reasons);
        }
        if (seed.source() != null && seed.source().hasCoverImage()) {
            checkFile(basePath, seed.source().coverImagePath(), "source.coverImagePath", reasons);
        }
        return reasons;
    }

    // 실패하면 사유 하나를 reasons에 더한다. field는 실패 사유에 붙일 필드 이름
    private void checkFile(Path basePath, String relativePath, String field, List<String> reasons) {
        try {
            Path imagePath = basePath.resolve(relativePath).normalize();
            if (!imagePath.startsWith(basePath)) {
                reasons.add(field + "가 에셋 폴더 밖을 가리킴");
                return;
            }
            if (!Files.isRegularFile(imagePath)) {
                reasons.add(field + "의 파일이 없음");
                return;
            }
            // 심볼릭 링크를 따라간 실제 위치도 에셋 폴더 안이어야 한다
            if (!imagePath.toRealPath().startsWith(basePath.toRealPath())) {
                reasons.add(field + "가 에셋 폴더 밖을 가리킴");
                return;
            }
            if (Files.size(imagePath) > casebuilderProperties.coverImageMaxSize().toBytes()) {
                reasons.add(field + "의 파일이 크기 한도를 넘음");
            }
        } catch (IOException | IllegalArgumentException e) {
            // IllegalArgumentException: 파일 시스템이 경로로 쓸 수 없는 문자 (InvalidPathException)
            reasons.add(field + "의 파일을 확인할 수 없음");
        }
    }
}
