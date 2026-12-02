-- AI 사용량 집계 (llm_usage_logs). 조회만 하며 다시 실행해도 된다. 사건 내용은 읽지 않는다.
--
-- 실행 (backend/ 의 로컬 DB가 떠 있을 때, 저장소 루트에서)
--   docker compose -f backend/docker-compose.yml exec -T postgres \
--     sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < docs/report/llm-usage.sql
--
-- 단가: USD / 100만 토큰
--   출처 https://platform.claude.com/docs/en/about-claude/pricing (2026-12-02 확인)
--   claude-haiku-5-5 는 프롬프트 10만 토큰 이하 단가다. 초과 요청은 단가가 달라 비용을 비워 둔다.
--   프롬프트 캐시·배치를 쓰지 않으므로 기본 입력·출력 단가만 적용한다.
--
-- 읽는 법
--   fake 제공자 기록(model 'fake%')은 제외한다.
--   실패 호출 등 사용량을 확인하지 못한 기록은 토큰·비용 합계에 0으로 넣지 않고 usage_unknown 으로 센다.
--   단가가 없는 모델은 cost_usd 가 비어 있고 unpriced 에 건수가 잡힌다.
--   section: 1_모델·유형 / 2_유형 합계(share_* 는 전체 대비 %) / 3_전체
--            4_세션(room_id)별 / 5_세션 평균 / 6_세션 최대
--   세션 구간에는 중간에 끝낸 점검 세션도 들어 있다.

WITH price(model, input_per_mtok, output_per_mtok) AS (
    VALUES ('claude-sonnet-5-5', 2.00::numeric, 10.00::numeric),
           ('claude-haiku-5-5', 0.10::numeric, 0.50::numeric)
),
calls AS (
    SELECT l.model, l.request_type, l.call_status, l.room_id, l.case_id,
           l.input_tokens, l.output_tokens,
           CASE WHEN l.model = 'claude-haiku-5-5' AND l.input_tokens > 100000 THEN NULL
                ELSE (l.input_tokens * p.input_per_mtok
                      + l.output_tokens * p.output_per_mtok) / 1000000
           END AS cost,
           p.model IS NULL AS unpriced
    FROM llm_usage_logs l
    LEFT JOIN price p ON p.model = l.model
    WHERE l.model NOT LIKE 'fake%'
),
grouped AS (
    SELECT CASE GROUPING(model, request_type)
               WHEN 0 THEN '1_모델·유형'
               WHEN 2 THEN '2_유형 합계'
               ELSE '3_전체'
           END AS section,
           model, request_type,
           NULL::bigint AS room_id, NULL::bigint AS case_id,
           COUNT(*) AS calls,
           COUNT(*) FILTER (WHERE call_status = 'SUCCEEDED') AS succeeded,
           COUNT(*) FILTER (WHERE call_status = 'FAILED') AS failed,
           COUNT(*) FILTER (WHERE input_tokens IS NULL OR output_tokens IS NULL) AS usage_unknown,
           COUNT(*) FILTER (WHERE unpriced) AS unpriced,
           SUM(input_tokens) AS input_sum,
           ROUND(AVG(input_tokens)) AS input_avg,
           MAX(input_tokens) AS input_max,
           SUM(output_tokens) AS output_sum,
           ROUND(AVG(output_tokens)) AS output_avg,
           MAX(output_tokens) AS output_max,
           SUM(cost) AS cost_usd
    FROM calls
    GROUP BY GROUPING SETS ((model, request_type), (request_type), ())
),
total AS (
    SELECT calls, input_sum + output_sum AS tokens, cost_usd FROM grouped WHERE section = '3_전체'
),
sessions AS (
    SELECT room_id, case_id,
           COUNT(*) AS calls,
           COUNT(*) FILTER (WHERE call_status = 'SUCCEEDED') AS succeeded,
           COUNT(*) FILTER (WHERE call_status = 'FAILED') AS failed,
           COUNT(*) FILTER (WHERE input_tokens IS NULL OR output_tokens IS NULL) AS usage_unknown,
           COUNT(*) FILTER (WHERE unpriced) AS unpriced,
           SUM(input_tokens) AS input_sum,
           SUM(output_tokens) AS output_sum,
           SUM(cost) AS cost_usd
    FROM calls
    WHERE room_id IS NOT NULL
    GROUP BY room_id, case_id
),
report AS (
    SELECT * FROM grouped
    UNION ALL
    SELECT '4_세션', NULL, NULL, room_id, case_id, calls, succeeded, failed, usage_unknown, unpriced,
           input_sum, NULL, NULL, output_sum, NULL, NULL, cost_usd
    FROM sessions
    UNION ALL
    SELECT '5_세션 평균', NULL, NULL, NULL, NULL, ROUND(AVG(calls), 1), NULL, NULL, NULL, NULL,
           ROUND(AVG(input_sum)), NULL, NULL, ROUND(AVG(output_sum)), NULL, NULL, AVG(cost_usd)
    FROM sessions
    UNION ALL
    SELECT '6_세션 최대', NULL, NULL, NULL, NULL, MAX(calls), NULL, NULL, NULL, NULL,
           MAX(input_sum), NULL, NULL, MAX(output_sum), NULL, NULL, MAX(cost_usd)
    FROM sessions
)
SELECT r.section, r.model, r.request_type, r.room_id, r.case_id,
       r.calls, r.succeeded, r.failed, r.usage_unknown, r.unpriced,
       r.input_sum, r.input_avg, r.input_max,
       r.output_sum, r.output_avg, r.output_max,
       ROUND(r.cost_usd, 4) AS cost_usd,
       CASE WHEN r.section = '2_유형 합계' THEN ROUND(100.0 * r.calls / t.calls, 1) END AS share_calls,
       CASE WHEN r.section = '2_유형 합계' THEN ROUND(100.0 * (r.input_sum + r.output_sum) / t.tokens, 1) END AS share_tokens,
       CASE WHEN r.section = '2_유형 합계' THEN ROUND(100.0 * r.cost_usd / t.cost_usd, 1) END AS share_cost
FROM report r CROSS JOIN total t
ORDER BY r.section, r.model, r.request_type, r.room_id;
