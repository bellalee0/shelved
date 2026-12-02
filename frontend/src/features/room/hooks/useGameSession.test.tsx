import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { setConnectionId } from '../../../shared/api/client';
import { EventBus } from '../../../game/EventBus';
import { GameEvents } from '../../../game/events';
import {
  getBriefing,
  getMap,
  getRoomState,
  heartbeat,
  pauseRoom,
  resumeRoom,
  startRoom,
} from '../api';
import type {
  RoomBriefingResponse,
  RoomConnectionResponse,
  RoomMapResponse,
  RoomStateResponse,
  RoomTimerResponse,
} from '../types';
import { useGameSession } from './useGameSession';
import { useSaveAndExit } from './useSaveAndExit';

vi.mock('../api', () => ({
  getRoomState: vi.fn(),
  getBriefing: vi.fn(),
  getMap: vi.fn(),
  pauseRoom: vi.fn(),
  startRoom: vi.fn(),
  resumeRoom: vi.fn(),
  heartbeat: vi.fn(),
}));

vi.mock('../../../shared/api/client', () => ({ setConnectionId: vi.fn() }));

const ROOM_ID = 3;
const USER_ID = 7;

function timerOf(override: Partial<RoomTimerResponse> = {}): RoomTimerResponse {
  return {
    status: 'READY',
    timeLimitSec: 1200,
    elapsedActiveMs: 0,
    remainingMs: 1_200_000,
    awaitingGrading: false,
    serverTime: '2026-11-10T10:00:00',
    ...override,
  };
}

function stateOf(timer: RoomTimerResponse): RoomStateResponse {
  return { roomId: ROOM_ID, timer } as RoomStateResponse;
}

/** 호출한 쪽에서 직접 끝낼 수 있는 응답 */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function connectionOf(status: RoomTimerResponse['status']): RoomConnectionResponse {
  return {
    connectionId: 'late-connection',
    heartbeatIntervalMs: 5000,
    timer: timerOf({ status }),
  };
}

function renderSession() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{children}</MemoryRouter>
    </QueryClientProvider>
  );
  return renderHook(() => useGameSession(ROOM_ID, USER_ID), { wrapper });
}

const placeAtSpawn = vi.fn();

/** setConnectionId가 실제 연결 값으로 불린 적이 있는지 */
function connectionWasSet() {
  return vi.mocked(setConnectionId).mock.calls.some(([id]) => id !== null);
}

beforeEach(() => {
  vi.mocked(pauseRoom).mockResolvedValue(timerOf());
  vi.mocked(getRoomState).mockResolvedValue(stateOf(timerOf()));
  vi.mocked(getBriefing).mockResolvedValue({} as RoomBriefingResponse);
  vi.mocked(getMap).mockResolvedValue({} as RoomMapResponse);
  EventBus.on(GameEvents.PLACE_AT_SPAWN, placeAtSpawn);
});

afterEach(() => {
  EventBus.off(GameEvents.PLACE_AT_SPAWN, placeAtSpawn);
  vi.clearAllMocks();
});

describe('useGameSession 늦게 도착한 시작·이어하기 응답', () => {
  it('start 응답 전에 화면을 떠나면 연결을 설정하지 않고 시작점 배치도 보내지 않는다', async () => {
    // given
    const pending = deferred<RoomConnectionResponse>();
    vi.mocked(startRoom).mockReturnValue(pending.promise);
    const { result, unmount } = renderSession();
    await waitFor(() => expect(result.current.phase).toBe('ready'));
    act(() => {
      void result.current.start();
    });

    // when
    unmount();
    await act(async () => pending.resolve(connectionOf('IN_PROGRESS')));

    // then
    expect(connectionWasSet()).toBe(false);
    expect(placeAtSpawn).not.toHaveBeenCalled();
  });

  it('resume 응답 전에 재입장 흐름이 시작되면 응답을 버리고 새 입장 결과를 따른다', async () => {
    // given
    vi.mocked(getRoomState).mockResolvedValue(
      stateOf(timerOf({ status: 'PAUSED', remainingMs: 600_000 })),
    );
    const pending = deferred<RoomConnectionResponse>();
    vi.mocked(resumeRoom).mockReturnValue(pending.promise);
    const { result } = renderSession();
    await waitFor(() => expect(result.current.phase).toBe('paused'));
    act(() => {
      void result.current.resume();
    });

    // when
    act(() => result.current.reenter());
    await waitFor(() => expect(result.current.phase).toBe('paused'));
    await act(async () => pending.resolve(connectionOf('IN_PROGRESS')));

    // then
    expect(result.current.phase).toBe('paused');
    expect(result.current.hasConnection).toBe(false);
    expect(result.current.isSubmitting).toBe(false);
    expect(connectionWasSet()).toBe(false);
    expect(placeAtSpawn).not.toHaveBeenCalled();
  });
});

describe('useGameSession 입장 시 맵 조회 실패', () => {
  it('종료 상태면 맵 조회가 실패해도 ended로 간다', async () => {
    // given
    vi.mocked(getRoomState).mockResolvedValue(stateOf(timerOf({ status: 'CLEARED' })));
    vi.mocked(getMap).mockRejectedValue(new Error('맵 실패'));

    // when
    const { result } = renderSession();

    // then
    await waitFor(() => expect(result.current.phase).toBe('ended'));
  });

  it('채점 대기면 맵·사전 정보 조회가 실패해도 awaitingGrading으로 간다', async () => {
    // given
    vi.mocked(getRoomState).mockResolvedValue(
      stateOf(timerOf({ status: 'PAUSED', remainingMs: 0, awaitingGrading: true })),
    );
    vi.mocked(getMap).mockRejectedValue(new Error('맵 실패'));
    vi.mocked(getBriefing).mockRejectedValue(new Error('사전 정보 실패'));

    // when
    const { result } = renderSession();

    // then
    await waitFor(() => expect(result.current.phase).toBe('awaitingGrading'));
    expect(result.current.mapData).toBeNull();
    expect(result.current.briefing).toBeNull();
  });

  it('진행할 수 있는 상태면 맵 조회가 실패했을 때 enterFailed로 간다', async () => {
    // given
    vi.mocked(getMap).mockRejectedValue(new Error('맵 실패'));

    // when
    const { result } = renderSession();

    // then
    await waitFor(() => expect(result.current.phase).toBe('enterFailed'));
    expect(result.current.enterError).toBe('맵 실패');
  });

  it('state 조회가 실패하면 enterFailed로 간다', async () => {
    // given
    vi.mocked(getRoomState).mockRejectedValue(new Error('상태 실패'));

    // when
    const { result } = renderSession();

    // then
    await waitFor(() => expect(result.current.phase).toBe('enterFailed'));
    expect(result.current.enterError).toBe('상태 실패');
  });

  it('세 요청은 응답을 기다리지 않고 함께 보낸다', async () => {
    // given
    vi.mocked(getRoomState).mockReturnValue(new Promise(() => undefined));

    // when
    renderSession();

    // then
    await waitFor(() => expect(getMap).toHaveBeenCalled());
    expect(getBriefing).toHaveBeenCalled();
  });
});

const INTERVAL_MS = 20;
const GRACE = timerOf({ status: 'IN_PROGRESS', remainingMs: 0, awaitingGrading: true });
const sleep = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));

/** 수사를 시작해 연결을 가진 화면 (playing) */
async function enterPlaying() {
  vi.mocked(startRoom).mockResolvedValue({
    connectionId: 'live-connection',
    heartbeatIntervalMs: INTERVAL_MS,
    timer: timerOf({ status: 'IN_PROGRESS' }),
  });
  vi.mocked(heartbeat).mockResolvedValue(timerOf({ status: 'IN_PROGRESS' }));
  const view = renderSession();
  await waitFor(() => expect(view.result.current.phase).toBe('ready'));
  await act(() => view.result.current.start());
  return view;
}

/** 수사를 시작한 뒤, 상태 재조회가 유예 구간(진행 중 + 남은 시간 0 + 채점 대기)을 돌려준 화면 */
async function enterGracePeriod() {
  const view = await enterPlaying();
  vi.mocked(heartbeat).mockResolvedValue(GRACE);
  vi.mocked(getRoomState).mockResolvedValue(stateOf(GRACE));
  await act(() => view.result.current.checkState());
  return view;
}

describe('useGameSession 채점 대기 중 하트비트', () => {
  const beats = () => vi.mocked(heartbeat).mock.calls.length;

  it('채점 대기 화면이어도 서버가 진행 중이면 연결을 유지하고 하트비트를 계속 보낸다', async () => {
    // given
    const { result, unmount } = await enterGracePeriod();
    const before = beats();

    // when
    await sleep(INTERVAL_MS * 4);

    // then
    expect(result.current.phase).toBe('awaitingGrading');
    expect(result.current.hasConnection).toBe(true);
    expect(beats()).toBeGreaterThan(before + 1);
    unmount();
  });

  it.each<[string, Partial<RoomTimerResponse>, string]>([
    [
      '시간을 확정한 PAUSED(채점 대기)',
      { status: 'PAUSED', remainingMs: 0, awaitingGrading: true },
      'awaitingGrading',
    ],
    ['EXPIRED', { status: 'EXPIRED', remainingMs: 0 }, 'ended'],
    ['CLEARED', { status: 'CLEARED', remainingMs: 0 }, 'ended'],
  ])('하트비트 응답이 %s면 연결을 지우고 하트비트를 멈춘다', async (_, override, phase) => {
    // given
    const { result, unmount } = await enterGracePeriod();

    // when
    vi.mocked(heartbeat).mockResolvedValue(timerOf(override));
    await waitFor(() => expect(result.current.hasConnection).toBe(false));
    const stopped = beats();
    await sleep(INTERVAL_MS * 4);

    // then
    expect(result.current.phase).toBe(phase);
    expect(beats()).toBe(stopped);
    unmount();
  });

  it('유예 구간에 채점이 끝나도 맵으로 돌아가지 않고, 다음 하트비트가 종료를 확정할 때까지 기다린다', async () => {
    // given
    const { result, unmount } = await enterGracePeriod();
    const resolved = timerOf({ status: 'IN_PROGRESS', remainingMs: 0 });
    vi.mocked(heartbeat).mockResolvedValue(resolved);
    vi.mocked(getRoomState).mockResolvedValue(stateOf(resolved));

    // when
    await act(() => result.current.checkState());
    await sleep(INTERVAL_MS * 3);

    // then
    expect(result.current.phase).toBe('awaitingGrading');
    expect(result.current.hasConnection).toBe(true);

    // when
    vi.mocked(heartbeat).mockResolvedValue(timerOf({ status: 'EXPIRED', remainingMs: 0 }));

    // then
    await waitFor(() => expect(result.current.phase).toBe('ended'));
    unmount();
  });

  it('연결 없이 들어온 유예 구간(새로고침·다른 화면)은 하트비트를 보내지 않는다', async () => {
    // given
    vi.mocked(getRoomState).mockResolvedValue(stateOf(GRACE));

    // when
    const { result } = renderSession();
    await waitFor(() => expect(result.current.phase).toBe('awaitingGrading'));
    await sleep(INTERVAL_MS * 3);

    // then
    expect(result.current.hasConnection).toBe(false);
    expect(heartbeat).not.toHaveBeenCalled();
  });
});

describe('useGameSession 유예 구간에 화면을 떠날 때', () => {
  /** 입장 흐름의 pause는 빼고, 화면을 떠난 뒤 보낸 pause 횟수만 센다 */
  function pausesAfterUnmount(unmount: () => void) {
    vi.mocked(pauseRoom).mockClear();
    unmount();
    return vi.mocked(pauseRoom).mock.calls.length;
  }

  it('채점 대기 화면에서 서버가 진행 중일 때 떠나면 pause를 한 번 보낸다', async () => {
    // given
    const { result, unmount } = await enterGracePeriod();
    expect(result.current.phase).toBe('awaitingGrading');
    expect(result.current.hasConnection).toBe(true);

    // when
    const pauses = pausesAfterUnmount(unmount);

    // then
    expect(pauses).toBe(1);
    expect(pauseRoom).toHaveBeenCalledWith(ROOM_ID);
  });

  it('수사 진행 중(playing)에 떠나면 pause를 보내지 않는다', async () => {
    // given
    const { result, unmount } = await enterPlaying();
    expect(result.current.phase).toBe('playing');

    // when
    const pauses = pausesAfterUnmount(unmount);

    // then
    expect(pauses).toBe(0);
  });

  it.each<[string, RoomTimerResponse, string]>([
    ['ready', timerOf(), 'ready'],
    ['paused', timerOf({ status: 'PAUSED', remainingMs: 600_000 }), 'paused'],
    ['ended', timerOf({ status: 'EXPIRED', remainingMs: 0 }), 'ended'],
    [
      '연결 없는 채점 대기',
      timerOf({ status: 'PAUSED', remainingMs: 0, awaitingGrading: true }),
      'awaitingGrading',
    ],
  ])('%s 화면에서 떠나면 pause를 보내지 않는다', async (_, timer, phase) => {
    // given
    vi.mocked(getRoomState).mockResolvedValue(stateOf(timer));
    const { result, unmount } = renderSession();
    await waitFor(() => expect(result.current.phase).toBe(phase));

    // when
    const pauses = pausesAfterUnmount(unmount);

    // then
    expect(pauses).toBe(0);
  });

  it('유예 구간에서 시작한 하트비트가 일시정지(채점 대기)를 확정해 연결을 지운 뒤 떠나면 pause를 보내지 않는다', async () => {
    // given
    const { result, unmount } = await enterGracePeriod();
    vi.mocked(heartbeat).mockResolvedValue(
      timerOf({ status: 'PAUSED', remainingMs: 0, awaitingGrading: true }),
    );
    await waitFor(() => expect(result.current.hasConnection).toBe(false));

    // when
    const pauses = pausesAfterUnmount(unmount);

    // then
    expect(pauses).toBe(0);
  });

  it('StrictMode의 개발용 이중 마운트에서 입장 직후 pause를 더 보내지 않는다', async () => {
    // given
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>{children}</MemoryRouter>
      </QueryClientProvider>
    );

    // when
    const { result, unmount } = renderHook(() => useGameSession(ROOM_ID, USER_ID), {
      wrapper,
      reactStrictMode: true,
    });
    await waitFor(() => expect(result.current.phase).toBe('ready'));

    // then: 입장 흐름의 pause(헤더 없음)만 나간다. 첫 effect 정리에서 추가 pause가 없다
    vi.mocked(pauseRoom).mock.calls.forEach(([roomId]) => expect(roomId).toBe(ROOM_ID));
    expect(pausesAfterUnmount(unmount)).toBe(0);
  });

  it('저장 후 나가기로 이미 pause를 보낸 뒤 떠나면 pause를 더 보내지 않는다', async () => {
    // given
    vi.mocked(startRoom).mockResolvedValue({
      connectionId: 'live-connection',
      heartbeatIntervalMs: INTERVAL_MS,
      timer: timerOf({ status: 'IN_PROGRESS' }),
    });
    vi.mocked(heartbeat).mockResolvedValue(GRACE);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>{children}</MemoryRouter>
      </QueryClientProvider>
    );
    const { result, unmount } = renderHook(
      () => {
        const session = useGameSession(ROOM_ID, USER_ID);
        const exit = useSaveAndExit({
          roomId: ROOM_ID,
          flushNote: () => Promise.resolve('NO_CHANGES'),
          onLeave: session.disconnect,
        });
        return { session, exit };
      },
      { wrapper },
    );
    await waitFor(() => expect(result.current.session.phase).toBe('ready'));
    await act(() => result.current.session.start());
    vi.mocked(getRoomState).mockResolvedValue(stateOf(GRACE));
    await act(() => result.current.session.checkState());
    expect(result.current.session.phase).toBe('awaitingGrading');

    // when: "나중에 다시 시도"와 같은 저장 후 나가기 흐름
    vi.mocked(pauseRoom).mockClear();
    vi.mocked(pauseRoom).mockResolvedValue(
      timerOf({ status: 'PAUSED', remainingMs: 0, awaitingGrading: true }),
    );
    await act(() => result.current.exit.start());
    unmount();

    // then
    expect(pauseRoom).toHaveBeenCalledTimes(1);
  });

  it.each<[string, Error]>([
    [
      '네트워크 오류',
      new ApiError({
        status: null,
        message: '네트워크 오류',
        code: null,
        detail: null,
        isNetworkError: true,
      }),
    ],
    [
      '409',
      new ApiError({
        status: 409,
        message: '상태 충돌',
        code: 'ROOM_NOT_IN_PROGRESS',
        detail: null,
        isNetworkError: false,
      }),
    ],
  ])('떠날 때 보낸 pause가 %s로 실패해도 오류를 내지 않는다', async (_, error) => {
    // given
    const { unmount } = await enterGracePeriod();
    vi.mocked(pauseRoom).mockRejectedValue(error);

    // when
    const pauses = pausesAfterUnmount(unmount);
    // 거부된 요청이 처리되도록 한 틱 기다린다 (처리하지 않은 거부가 있으면 Vitest가 실패시킨다)
    await sleep(0);

    // then
    expect(pauses).toBe(1);
  });

  it('떠날 때 보낸 pause가 실패(네트워크 오류·409)해도 오류 표시·예외 없이 끝난다', async () => {
    // given
    const errors = [
      new ApiError({
        status: null,
        message: '네트워크 오류',
        code: null,
        detail: null,
        isNetworkError: true,
      }),
      new ApiError({
        status: 409,
        message: '상태 충돌',
        code: 'ROOM_NOT_IN_PROGRESS',
        detail: null,
        isNetworkError: false,
      }),
    ];
    const consoleError = vi.spyOn(console, 'error');

    for (const error of errors) {
      // 회차마다 입장 흐름의 응답을 처음 상태(READY)로 되돌린다
      vi.mocked(pauseRoom).mockResolvedValue(timerOf());
      vi.mocked(getRoomState).mockResolvedValue(stateOf(timerOf()));
      const { result, unmount } = await enterGracePeriod();
      vi.mocked(pauseRoom).mockClear();
      vi.mocked(pauseRoom).mockRejectedValue(error);

      // when
      unmount();
      // 거부된 요청이 처리되도록 한 틱 기다린다 (처리하지 않은 거부가 있으면 Vitest가 실패시킨다)
      await sleep(0);

      // then
      expect(pauseRoom).toHaveBeenCalledTimes(1);
      expect(result.current.actionError).toBeNull();
      expect(result.current.phase).toBe('awaitingGrading');
    }
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
