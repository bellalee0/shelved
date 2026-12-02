// 백엔드 room 도메인 DTO와 같은 이름·필드의 타입 (docs/api/room.md)
import type {
  AccusationResponse,
  AiRequestStatusResponse,
  Difficulty,
  GradingStatus,
  RoomStatus,
} from '../../shared/api/types';

/** GET /api/rooms 의 status 쿼리. ACTIVE: READY·IN_PROGRESS·PAUSED, ENDED: CLEARED·FAILED·EXPIRED */
export type RoomListStatus = 'ACTIVE' | 'ENDED';

export type RoomListParams = {
  status?: RoomListStatus;
  page?: number;
  size?: number;
};

/** 메인 화면의 "이어하기 / 결과 보기" 목록 한 줄 */
export type RoomSummaryResponse = {
  roomId: number;
  caseId: number;
  displayTitle: string;
  difficulty: Difficulty;
  coverImageUrl: string | null;
  status: RoomStatus;
  /** 종료 세션은 0 */
  remainingMs: number;
  /** 채점 중(PENDING)·채점 실패(ERROR) 지목이 있으면 표시 */
  pendingGradingStatus: Extract<GradingStatus, 'PENDING' | 'ERROR'> | null;
  /** 최종 종료 시각. 종료 전 null */
  endedAt: string | null;
  /** 기록된 진행 시간(초). 종료 전 null */
  durationSec: number | null;
  createdAt: string;
};

export type RoomCreateRequest = {
  caseId: number;
};

export type RoomCreateResponse = {
  roomId: number;
  caseId: number;
  /** 항상 READY */
  status: RoomStatus;
};

/** 409 ROOM_ALREADY_EXISTS 의 detail */
export type RoomAlreadyExistsDetail = {
  roomId: number;
};

/** 시간 관련 API가 공통으로 돌려준다. 화면 타이머는 이 값을 받을 때마다 다시 맞춘다 */
export type RoomTimerResponse = {
  status: RoomStatus;
  timeLimitSec: number;
  /** 일시정지를 제외한 누적 진행 시간 */
  elapsedActiveMs: number;
  /** 남은 시간 (0 이상) */
  remainingMs: number;
  /** 시간은 소진됐지만 마감 전에 접수한 지목의 채점이 끝나지 않아 최종 결과를 보류 중 */
  awaitingGrading: boolean;
  serverTime: string;
};

export type UsageCount = {
  limit: number;
  /** 사용 확정 */
  used: number;
  /** 처리 중 임시 확보 (0 또는 1) */
  reserved: number;
  /** limit - used - reserved */
  remaining: number;
};

// AI 요청 상태는 NPC·힌트·지목이 함께 쓰므로 shared에 두고, 기존 import 경로를 위해 다시 내보낸다
export type { AiRequestInput, AiRequestStatusResponse } from '../../shared/api/types';

export type ConversationSummary = {
  suspectId: number;
  /** 양의 정수 */
  messageCount: number;
  lastMessageAt: string;
};

export type RoomStateResponse = {
  roomId: number;
  caseId: number;
  displayTitle: string;
  difficulty: Difficulty;
  /** 관리자 테스트 세션 여부 */
  isTest: boolean;
  /** 최초 "수사 시작" 시각. READY면 null */
  startedAt: string | null;
  timer: RoomTimerResponse;
  heartbeatIntervalMs: number;
  hintCount: UsageCount;
  accusationCount: UsageCount;
  /** 채점 중(PENDING)이거나 채점 실패(ERROR)한 지목. 없으면 null */
  pendingAccusation: AccusationResponse | null;
  /** PROCESSING이거나 재시도 대기 중인 FAILED 요청 */
  aiRequests: AiRequestStatusResponse[];
  conversations: ConversationSummary[];
};

/** 사전 정보의 등장인물 한 명 (지목 대상 전체, suspectId 오름차순) */
export type BriefingSuspect = {
  suspectId: number;
  name: string;
  /** 얼굴 표시용. 미배치 인물은 null일 수 있다 */
  spriteKey: string | null;
  /** 플레이어에게 공개하는 한 줄 소개. 없으면 null */
  publicIntro: string | null;
};

export type RoomBriefingResponse = {
  displayTitle: string;
  difficulty: Difficulty;
  introduction: string;
  investigationGoal: string;
  backgroundKnowledge: string;
  timeLimitSec: number;
  hintLimit: number;
  accusationLimit: number;
  suspects: BriefingSuspect[];
};

export type RoomMapSuspect = {
  suspectId: number;
  name: string;
  /** 미배치·대화 불가 인물은 null일 수 있다 */
  spriteKey: string | null;
  /** false여도 지목은 가능 */
  canConverse: boolean;
  /** 미배치 시 x, y 모두 null */
  x: number | null;
  y: number | null;
};

export type RoomMapEvidence = {
  evidenceId: number;
  name: string;
  x: number;
  y: number;
};

export type RoomMapResponse = {
  /** 정적 에셋 경로 (예: /assets/maps/clocktower-mansion.json) */
  mapUrl: string;
  spawnX: number;
  spawnY: number;
  /** 충돌 판정 레이어 이름 */
  collisionLayer: string;
  interactionRadiusPx: number;
  /** 지목 대상 전체 (미배치 인물 포함) */
  suspects: RoomMapSuspect[];
  evidences: RoomMapEvidence[];
};

/** 수사 시작·이어하기 응답. connectionId는 이후 조작 API의 X-Connection-Id 헤더 값이다 */
export type RoomConnectionResponse = {
  connectionId: string;
  heartbeatIntervalMs: number;
  timer: RoomTimerResponse;
};

/** 원작 공개 (결과 화면). 종료 전에는 어떤 응답에도 오지 않는다 */
export type RoomResultSource = {
  novelTitle: string;
  novelAuthor: string;
  novelIntro: string;
  /** 원작 책 표지 URL (예: /assets/covers/source-sample.webp). 없으면 null */
  coverImageUrl: string | null;
};

export type RoomResultCulprit = {
  suspectId: number;
  name: string;
};

/** GET /api/rooms/{roomId}/result. 종료(CLEARED/FAILED/EXPIRED)된 세션의 리빌·플레이 기록 */
export type RoomResultResponse = {
  roomId: number;
  caseId: number;
  displayTitle: string;
  /** 관리자 테스트 세션이면 랭킹·다시 도전을 숨긴다 */
  isTest: boolean;
  status: RoomStatus;
  endedAt: string;
  /** CLEARED: 정답 접수 시점까지, FAILED: 종료 시점까지, EXPIRED: 제한시간 */
  durationSec: number;
  hintUsedCount: number;
  /** 정상 채점 완료된 지목 수 */
  accusationCompletedCount: number;
  source: RoomResultSource;
  culprit: RoomResultCulprit;
  trickSummary: string;
  revealExplanation: string;
  /** 오래된 순 */
  accusations: AccusationResponse[];
};
