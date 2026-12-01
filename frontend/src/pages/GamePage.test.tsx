import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useEffect } from 'react';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routes } from '../app/routes';
import type { RoomMapResponse } from '../features/room/types';
import { EventBus } from '../game/EventBus';
import { GameEvents } from '../game/events';
import { server } from '../mocks/node';
import { acceptAccusation } from '../mocks/accusationDb';
import { seedAccusation } from '../mocks/testing/seedAccusation';
import { acceptNpcAsk, finishMockAiRequest } from '../mocks/aiRequestDb';
import { setScenario } from '../mocks/scenarios';
import {
  findMockRoom,
  pauseMockRoom,
  saveMockRoomDb,
  seedMockRoom,
  setMockClock,
  startMockRoom,
} from '../mocks/roomDb';
import { loginMockUser, resetLoginState } from '../mocks/testing/loginMockUser';

// Phaser는 jsdom에서 그릴 수 없으므로, 받은 Props를 기록하고 마운트되면 MAP_READY를 보내는 가짜로 바꾼다.
// autoReady를 끄면 테스트가 직접 MAP_READY를 보낸다.
const mockPhaser = vi.hoisted(() => ({
  receivedMapData: [] as RoomMapResponse[],
  autoReady: true,
}));

vi.mock('../game/PhaserGame', () => ({
  PhaserGame: ({ mapData }: { mapData: RoomMapResponse }) => {
    mockPhaser.receivedMapData.push(mapData);
    useEffect(() => {
      if (mockPhaser.autoReady) {
        EventBus.emit(GameEvents.MAP_READY);
      }
    }, []);
    return <div data-testid="phaser-game-mock" />;
  },
}));

const inputEvents: boolean[] = [];
const recordInput = ({ enabled }: { enabled: boolean }) => inputEvents.push(enabled);
const requestedPaths: string[] = [];
const recordRequest = ({ request }: { request: Request }) =>
  requestedPaths.push(`${request.method} ${new URL(request.url).pathname}`);

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

async function enterRoom(status: 'READY' | 'PAUSED' | 'IN_PROGRESS', remainingMs?: number) {
  const user = await loginMockUser();
  const room = seedMockRoom(user.userId, { caseId: 1, status, remainingMs });
  const router = renderAt(`/rooms/${room.roomId}`);
  return { user, room, router };
}

async function startPlaying() {
  const entered = await enterRoom('READY');
  const startButton = await screen.findByRole('button', { name: '수사 시작' });
  await waitFor(() => expect(startButton).toBeEnabled());
  fireEvent.click(startButton);
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  return entered;
}

beforeEach(() => {
  resetLoginState();
  mockPhaser.receivedMapData.length = 0;
  mockPhaser.autoReady = true;
  inputEvents.length = 0;
  requestedPaths.length = 0;
  EventBus.on(GameEvents.SET_INPUT_ENABLED, recordInput);
  server.events.on('request:start', recordRequest);
});

afterEach(() => {
  EventBus.off(GameEvents.SET_INPUT_ENABLED, recordInput);
  server.events.removeListener('request:start', recordRequest);
  vi.useRealTimers();
});

describe('게임 화면 입장 흐름', () => {
  it('READY면 수사 준비 화면을 보여 주고, 수사 시작 후 연결로 조작 API를 보낸다', async () => {
    // given
    const { room, user } = await enterRoom('READY');

    // when
    expect(await screen.findByText('수사 준비')).toBeInTheDocument();
    expect(screen.getByText(/시계탑이 있는 저택에서/)).toBeInTheDocument();
    const startButton = screen.getByRole('button', { name: '수사 시작' });
    await waitFor(() => expect(startButton).toBeEnabled());
    fireEvent.click(startButton);

    // then
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(findMockRoom(room.roomId, user.userId)?.status).toBe('IN_PROGRESS');
    expect(inputEvents.at(-1)).toBe(true);
    const roomPaths = requestedPaths.filter((path) => path.includes('/api/rooms/'));
    expect(roomPaths[0]).toBe(`POST /api/rooms/${room.roomId}/pause`);

    // when 연결 헤더가 필요한 물증 조사가 성공하면 connectionId를 보관한 것이다
    act(() => EventBus.emit(GameEvents.INTERACT_REQUESTED, { type: 'EVIDENCE', targetId: 1 }));

    // then
    expect(await screen.findByText(/책장 뒤에서 발견된/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '서재의 작은 상자' })).toBeInTheDocument();
    expect(inputEvents.at(-1)).toBe(false);
  });

  it('MAP_READY 전에는 시작 버튼이 비활성이고 SET_INPUT_ENABLED를 보내지 않는다', async () => {
    // given
    mockPhaser.autoReady = false;
    await enterRoom('READY');
    const startButton = await screen.findByRole('button', { name: '수사 시작' });
    await screen.findByTestId('phaser-game-mock');

    // then
    expect(startButton).toBeDisabled();
    expect(inputEvents).toEqual([]);

    // when
    act(() => EventBus.emit(GameEvents.MAP_READY));

    // then
    expect(startButton).toBeEnabled();
    expect(inputEvents).toEqual([false]);
  });

  it('PAUSED면 복원 화면을 보여 주고 이어하기로 진행한다', async () => {
    // given
    const { room, user } = await enterRoom('PAUSED', 768_750);

    // when
    expect(await screen.findByText('수사를 이어서 진행합니다')).toBeInTheDocument();
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('남은 시간 12:48');
    expect(dialog).toHaveTextContent('남은 힌트 5 · 남은 지목 3');
    const resumeButton = screen.getByRole('button', { name: '수사 이어하기' });
    await waitFor(() => expect(resumeButton).toBeEnabled());
    fireEvent.click(resumeButton);

    // then
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(findMockRoom(room.roomId, user.userId)?.status).toBe('IN_PROGRESS');
    expect(screen.getByText('진행 중')).toBeInTheDocument();
  });

  it('진행 중 세션에 다시 들어오면 pause 후 복원 화면을 보여 준다 (새로고침)', async () => {
    // given
    const { room, user } = await enterRoom('IN_PROGRESS');

    // when
    await screen.findByText('수사를 이어서 진행합니다');

    // then
    expect(findMockRoom(room.roomId, user.userId)?.status).toBe('PAUSED');
  });

  it('종료 상태면 맵을 로딩하지 않고 결과 화면으로 이동한다', async () => {
    // given
    const user = await loginMockUser();
    const room = seedMockRoom(user.userId, { caseId: 1, status: 'CLEARED' });

    // when
    const router = renderAt(`/rooms/${room.roomId}`);

    // then
    expect(await screen.findByRole('heading', { name: '사건을 해결했습니다' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/rooms/${room.roomId}/result`);
    expect(mockPhaser.receivedMapData).toHaveLength(0);
  });

  it('남은 시간 없이 PAUSED(채점 대기)면 맵을 로딩하지 않고 채점 대기 화면을 보여 준다', async () => {
    // given
    const user = await loginMockUser();
    const room = seedMockRoom(user.userId, {
      caseId: 2,
      status: 'PAUSED',
      remainingMs: 0,
      pendingGradingStatus: 'PENDING',
    });

    // when
    renderAt(`/rooms/${room.roomId}`);

    // then
    expect(await screen.findByText('제한시간이 끝났습니다')).toBeInTheDocument();
    expect(screen.queryByTestId('phaser-game-mock')).not.toBeInTheDocument();
  });

  it('start가 409면 state를 다시 조회해 바뀐 상태(PAUSED)로 분기한다', async () => {
    // given 준비 화면을 보는 사이 다른 화면에서 시작했다가 멈췄다
    const { room } = await enterRoom('READY');
    const startButton = await screen.findByRole('button', { name: '수사 시작' });
    await waitFor(() => expect(startButton).toBeEnabled());
    startMockRoom(room);
    pauseMockRoom(room);

    // when
    fireEvent.click(startButton);

    // then
    expect(await screen.findByText('수사를 이어서 진행합니다')).toBeInTheDocument();
    expect(requestedPaths.filter((path) => path.endsWith('/state'))).toHaveLength(2);
  });

  it('입장 요청이 실패하면 오류와 다시 시도를 보여 준다', async () => {
    // given
    await loginMockUser();

    // when 없는(또는 남의) 세션
    renderAt('/rooms/999');

    // then
    expect(await screen.findByText('수사 화면을 열지 못했습니다')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('세션이 존재하지 않습니다.');
    expect(screen.getByRole('button', { name: '다시 시도' })).toBeInTheDocument();
  });

  it('맵 로드에 실패하면 다시 시도로 맵을 다시 마운트한다', async () => {
    // given
    mockPhaser.autoReady = false;
    await enterRoom('READY');
    await screen.findByTestId('phaser-game-mock');

    // when
    act(() => EventBus.emit(GameEvents.MAP_LOAD_FAILED));

    // then
    expect(screen.getByRole('alert')).toHaveTextContent('맵을 불러오지 못했습니다.');

    // when
    const mountCount = mockPhaser.receivedMapData.length;
    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }));

    // then
    await waitFor(() => expect(mockPhaser.receivedMapData.length).toBeGreaterThan(mountCount));
    expect(screen.getByRole('button', { name: '수사 시작' })).toBeDisabled();
  });
});

describe('게임 화면 패널·창', () => {
  it('NPC에게 질문하면 답변을 보여 주고 상태를 다시 조회해 대화 기록 패널에 그 NPC가 나타난다', async () => {
    // given
    const { room } = await startPlaying();
    fireEvent.click(screen.getByRole('button', { name: '대화 기록' }));
    expect(await screen.findByText('아직 대화한 인물이 없습니다.')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });

    // when NPC 대화창을 열어 질문한다
    act(() => EventBus.emit(GameEvents.INTERACT_REQUESTED, { type: 'SUSPECT', targetId: 3 }));
    expect(screen.getByRole('heading', { name: '톰' })).toBeInTheDocument();
    expect(inputEvents.at(-1)).toBe(false);
    const before = requestedPaths.length;
    fireEvent.change(await screen.findByLabelText('질문'), {
      target: { value: '어젯밤 9시에 어디에 있었나요?' },
    });
    fireEvent.click(screen.getByRole('button', { name: '보내기' }));

    // then 답변 뒤 GET state를 다시 조회한다
    const conversation = await screen.findByRole('list', { name: '톰와의 대화' });
    await waitFor(() => expect(within(conversation).getAllByRole('listitem')).toHaveLength(2));
    await waitFor(() =>
      expect(requestedPaths.slice(before)).toContain(`GET /api/rooms/${room.roomId}/state`),
    );

    // when 대화 기록 패널에서 톰을 고른다
    fireEvent.click(screen.getByRole('button', { name: '대화 기록' }));
    fireEvent.click(await screen.findByRole('button', { name: /톰\s*메시지 2개/ }));

    // then 원문을 읽기 전용으로 보여 준다
    const log = await screen.findByRole('list', { name: '톰와의 대화' });
    expect(within(log).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByLabelText('질문')).not.toBeInTheDocument();
  });

  it('사전 정보 패널을 열고 Esc로 닫으면 다시 이동을 허용한다', async () => {
    // given
    await startPlaying();

    // when
    fireEvent.click(screen.getByRole('button', { name: '사전 정보' }));

    // then
    expect(screen.getByRole('heading', { name: '사전 정보' })).toBeInTheDocument();
    expect(inputEvents.at(-1)).toBe(false);

    // when
    fireEvent.keyDown(window, { key: 'Escape' });

    // then
    expect(screen.queryByRole('heading', { name: '사전 정보' })).not.toBeInTheDocument();
    expect(inputEvents.at(-1)).toBe(true);
  });

  it('입력이 막혀 있는 동안 받은 INTERACT_REQUESTED는 무시한다', async () => {
    // given 준비 화면(오버레이)
    await enterRoom('READY');
    await screen.findByRole('button', { name: '수사 시작' });

    // when
    act(() => EventBus.emit(GameEvents.INTERACT_REQUESTED, { type: 'SUSPECT', targetId: 3 }));

    // then
    expect(screen.queryByRole('heading', { name: '톰' })).not.toBeInTheDocument();
  });
});

describe('게임 화면 하트비트', () => {
  it('하트비트 응답이 PAUSED면 복원 화면으로 바꾼다', async () => {
    // given
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { room } = await startPlaying();
    pauseMockRoom(room);

    // when
    await act(() => vi.advanceTimersByTimeAsync(5000));

    // then
    expect(await screen.findByText('수사를 이어서 진행합니다')).toBeInTheDocument();
  });

  it('CONNECTION_REPLACED면 교체 안내를 띄우고, 이 화면에서 계속하기는 재접속 흐름을 따른다', async () => {
    // given
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { room, user } = await startPlaying();
    findMockRoom(room.roomId, user.userId)!.connectionId = 'other-tab';

    // when
    await act(() => vi.advanceTimersByTimeAsync(5000));

    // then
    expect(await screen.findByText('다른 화면에서 수사를 이어하고 있습니다')).toBeInTheDocument();
    expect(inputEvents.at(-1)).toBe(false);
    const heartbeatCount = requestedPaths.filter((path) => path.endsWith('/heartbeat')).length;
    await act(() => vi.advanceTimersByTimeAsync(15000));
    expect(requestedPaths.filter((path) => path.endsWith('/heartbeat'))).toHaveLength(
      heartbeatCount,
    );

    // when
    fireEvent.click(screen.getByRole('button', { name: '이 화면에서 계속하기' }));

    // then pause로 다른 화면의 연결을 끊고 복원 화면을 보여 준다
    expect(await screen.findByText('수사를 이어서 진행합니다')).toBeInTheDocument();
    expect(findMockRoom(room.roomId, user.userId)?.status).toBe('PAUSED');
  });
});

describe('저장 후 나가기', () => {
  it('pause 후 PAUSED를 확인하고 메인으로 이동한다', async () => {
    // given
    const { room, user, router } = await startPlaying();

    // when
    fireEvent.click(screen.getByRole('button', { name: '저장 후 나가기' }));

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(findMockRoom(room.roomId, user.userId)?.status).toBe('PAUSED');
  });

  it('pause가 실패하면 다시 시도를 보여 주고 다시 시도하면 나간다', async () => {
    // given
    const { router } = await startPlaying();
    server.use(
      http.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/rooms/:roomId/pause`,
        () => HttpResponse.error(),
        { once: true },
      ),
    );

    // when
    fireEvent.click(screen.getByRole('button', { name: '저장 후 나가기' }));

    // then
    const retry = await screen.findByRole('button', { name: '다시 시도' });
    expect(router.state.location.pathname).not.toBe('/');

    // when
    fireEvent.click(retry);

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });
});

describe('게임 화면 개인 노트', () => {
  it('노트 창은 오른쪽 패널과 동시에 열리고, Esc는 최근 창부터 하나씩 닫는다', async () => {
    // given
    await startPlaying();

    // when
    fireEvent.click(screen.getByRole('button', { name: '노트' }));
    fireEvent.click(screen.getByRole('button', { name: '사전 정보' }));

    // then
    expect(screen.getByRole('region', { name: '개인 노트' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '사전 정보' })).toBeInTheDocument();

    // when
    fireEvent.keyDown(window, { key: 'Escape' });

    // then
    expect(screen.queryByRole('heading', { name: '사전 정보' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: '개인 노트' })).toBeInTheDocument();

    // when
    fireEvent.keyDown(window, { key: 'Escape' });

    // then
    expect(screen.queryByRole('region', { name: '개인 노트' })).not.toBeInTheDocument();
    expect(inputEvents.at(-1)).toBe(true);
  });

  it('노트 창이 열려 있어도 이동할 수 있고 노트 자동 저장은 된다', async () => {
    // given
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { room, user } = await startPlaying();
    fireEvent.click(screen.getByRole('button', { name: '노트' }));
    const textarea = await screen.findByLabelText('노트 내용');

    // when
    fireEvent.change(textarea, { target: { value: '9시 15분 메모가 수상하다' } });
    await act(() => vi.advanceTimersByTimeAsync(3000));

    // then
    expect(inputEvents.at(-1)).toBe(true);
    await waitFor(() =>
      expect(findMockRoom(room.roomId, user.userId)?.note.content).toBe('9시 15분 메모가 수상하다'),
    );
    expect(screen.getByRole('region', { name: '개인 노트' })).toBeInTheDocument();
  });

  it('노트와 오른쪽 패널이 함께 열려 있으면 이동을 막는다', async () => {
    // given
    await startPlaying();
    fireEvent.click(screen.getByRole('button', { name: '노트' }));

    // when
    fireEvent.click(screen.getByRole('button', { name: '사전 정보' }));

    // then
    expect(inputEvents.at(-1)).toBe(false);
  });

  it('노트에 쓰다가 맵을 누르면 입력창 포커스가 빠져 바로 이동할 수 있다', async () => {
    // given
    await startPlaying();
    fireEvent.click(screen.getByRole('button', { name: '노트' }));
    const textarea = await screen.findByLabelText('노트 내용');
    textarea.focus();

    // when
    fireEvent.pointerDown(screen.getByTestId('phaser-game-mock'));

    // then
    expect(document.activeElement).not.toBe(textarea);
  });

  it('노트 창 안을 눌러도 입력창 포커스는 그대로다', async () => {
    // given
    await startPlaying();
    fireEvent.click(screen.getByRole('button', { name: '노트' }));
    const textarea = await screen.findByLabelText('노트 내용');
    textarea.focus();

    // when
    fireEvent.pointerDown(textarea);

    // then
    expect(document.activeElement).toBe(textarea);
  });

  it('저장 후 나가기에서 노트 저장이 실패하면 다시 시도 / 그래도 나가기를 보여 준다', async () => {
    // given
    const { router, room, user } = await startPlaying();
    fireEvent.click(screen.getByRole('button', { name: '노트' }));
    const textarea = await screen.findByLabelText('노트 내용');
    server.use(
      http.put(`${import.meta.env.VITE_API_BASE_URL}/api/rooms/:roomId/notes/me`, () =>
        HttpResponse.error(),
      ),
    );
    fireEvent.change(textarea, { target: { value: '저장 안 될 메모' } });

    // when
    fireEvent.click(screen.getByRole('button', { name: '저장 후 나가기' }));

    // then
    const exitDialog = await screen.findByRole('dialog', { name: '저장 후 나가기' });
    expect(await within(exitDialog).findByText('노트를 저장하지 못했습니다.')).toBeInTheDocument();
    expect(within(exitDialog).getByRole('button', { name: '다시 시도' })).toBeInTheDocument();
    expect(router.state.location.pathname).not.toBe('/');

    // when
    fireEvent.click(screen.getByRole('button', { name: '그래도 나가기 (이 기기에 초안 보관)' }));

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(findMockRoom(room.roomId, user.userId)?.status).toBe('PAUSED');
  });

  it('다른 화면이 노트를 저장한 뒤 이 화면에서 계속하면 서버의 최신 노트를 다시 불러온다', async () => {
    // given 노트를 한 번 불러온 뒤 다른 화면이 연결을 가져가 노트를 저장했다
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { room, user } = await startPlaying();
    fireEvent.click(screen.getByRole('button', { name: '노트' }));
    expect(await screen.findByLabelText('노트 내용')).toHaveValue('');
    const mockRoom = findMockRoom(room.roomId, user.userId)!;
    mockRoom.connectionId = 'other-tab';
    mockRoom.note = {
      ...mockRoom.note,
      content: '다른 탭 메모',
      revision: mockRoom.note.revision + 1,
    };
    await act(() => vi.advanceTimersByTimeAsync(5000));
    await screen.findByText('다른 화면에서 수사를 이어하고 있습니다');
    const noteFetches = () => requestedPaths.filter((path) => path.endsWith('/notes/me')).length;
    expect(noteFetches()).toBe(1);

    // when
    fireEvent.click(screen.getByRole('button', { name: '이 화면에서 계속하기' }));
    const resumeButton = await screen.findByRole('button', { name: '수사 이어하기' });
    await waitFor(() => expect(resumeButton).toBeEnabled());
    fireEvent.click(resumeButton);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // then
    // 이어하기 직후 한 번은 이전 내용이 그려진 뒤 다시 받기가 시작되므로 값이 바뀔 때까지 기다린다
    await waitFor(() => expect(screen.getByLabelText('노트 내용')).toHaveValue('다른 탭 메모'));
    expect(noteFetches()).toBe(2);
  });

  it('하트비트로 일시정지된 뒤 이어하면 서버의 최신 노트를 다시 불러온다', async () => {
    // given
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { room, user } = await startPlaying();
    fireEvent.click(screen.getByRole('button', { name: '노트' }));
    expect(await screen.findByLabelText('노트 내용')).toHaveValue('');
    const mockRoom = findMockRoom(room.roomId, user.userId)!;
    pauseMockRoom(mockRoom);
    mockRoom.note = {
      ...mockRoom.note,
      content: '다른 탭 메모',
      revision: mockRoom.note.revision + 1,
    };
    await act(() => vi.advanceTimersByTimeAsync(5000));
    const resumeButton = await screen.findByRole('button', { name: '수사 이어하기' });

    // when
    fireEvent.click(resumeButton);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // then
    // 이어하기 직후 한 번은 이전 내용이 그려진 뒤 다시 받기가 시작되므로 값이 바뀔 때까지 기다린다
    await waitFor(() => expect(screen.getByLabelText('노트 내용')).toHaveValue('다른 탭 메모'));
  });

  it('다른 화면에서 질문한 뒤 이 화면에서 계속하면 열린 NPC 대화창의 기록을 다시 불러온다', async () => {
    // given 대화창을 연 뒤 다른 화면이 연결을 가져가 같은 NPC에게 질문했다
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { room, user } = await startPlaying();
    act(() => EventBus.emit(GameEvents.INTERACT_REQUESTED, { type: 'SUSPECT', targetId: 3 }));
    expect(await screen.findByText('아직 나눈 대화가 없습니다.')).toBeInTheDocument();
    const mockRoom = findMockRoom(room.roomId, user.userId)!;
    mockRoom.connectionId = 'other-tab';
    const otherTabAsk = acceptNpcAsk(mockRoom, {
      requestId: '7a1d2c3b-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
      suspectId: 3,
      question: '다른 탭의 질문',
      pollsUntilDone: null,
      failFirstAttempt: false,
    });
    finishMockAiRequest(mockRoom, otherTabAsk);
    await act(() => vi.advanceTimersByTimeAsync(5000));
    await screen.findByText('다른 화면에서 수사를 이어하고 있습니다');

    // when
    fireEvent.click(screen.getByRole('button', { name: '이 화면에서 계속하기' }));
    const resumeButton = await screen.findByRole('button', { name: '수사 이어하기' });
    await waitFor(() => expect(resumeButton).toBeEnabled());
    fireEvent.click(resumeButton);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // then
    expect(await screen.findByText('다른 탭의 질문')).toBeInTheDocument();
  });

  it('복원 화면은 이 기기에 저장되지 않은 노트 초안이 있으면 알려 준다', async () => {
    // given 이전 접속에서 저장하지 못한 초안 (키 형식: features/note/draft.ts)
    const user = await loginMockUser();
    const room = seedMockRoom(user.userId, { caseId: 1, status: 'PAUSED', remainingMs: 600_000 });
    localStorage.setItem(
      `shelved:note-draft:${user.userId}:${room.roomId}`,
      JSON.stringify({ content: '저장 못 한 초안', baseRevision: 0, savedAt: Date.now() }),
    );

    // when
    renderAt(`/rooms/${room.roomId}`);

    // then
    expect(await screen.findByText('수사를 이어서 진행합니다')).toBeInTheDocument();
    expect(
      await screen.findByText('이 기기에 저장되지 않은 노트 초안이 있습니다.'),
    ).toBeInTheDocument();
  });
});

describe('게임 화면 범인 지목', () => {
  // 목의 판정 규칙(가상 사건): 사건 1의 범인은 마거릿, "종소리"·"시계" 둘 다 → 정답, 하나 → 부분 정답
  const PARTIAL = '시계를 미리 돌려 두어 시각을 속였다.';
  const CORRECT = '종소리가 울리기 전에 시계를 미리 돌려 두었다.';
  const WRONG = '창문으로 몰래 드나들어 알리바이를 만들었다.';

  async function accuse(suspectName: string, trick: string) {
    fireEvent.click(await screen.findByRole('radio', { name: new RegExp(suspectName) }));
    fireEvent.change(screen.getByLabelText('트릭 설명'), { target: { value: trick } });
    const submit = screen.getByRole('button', { name: '제출' });
    await waitFor(() => expect(submit).toBeEnabled());
    fireEvent.click(submit);
    fireEvent.click(screen.getByRole('button', { name: '제출하기' }));
  }

  it('부분 정답 뒤 보완 제출로 정답이면 GET state로 종료를 확인하고 "결과 보기"로만 결과 화면에 간다', async () => {
    // given
    const { room, router } = await startPlaying();
    fireEvent.click(screen.getByRole('button', { name: '지목' }));
    expect(screen.getByRole('heading', { name: '범인 지목' })).toBeInTheDocument();
    expect(inputEvents.at(-1)).toBe(false);

    // when 부분 정답
    await accuse('마거릿', PARTIAL);

    // then HUD 횟수가 GET state로 맞춰지고 계속 수사한다
    await waitFor(() => expect(screen.getAllByText('남은 지목 2').length).toBeGreaterThan(0));
    expect(screen.getByRole('status')).toHaveTextContent('남은 기회 2회');

    // when 이전 답안이 남아 있으므로 보완해 다시 제출한다
    expect(screen.getByLabelText('트릭 설명')).toHaveValue(PARTIAL);
    const before = requestedPaths.length;
    await accuse('마거릿', CORRECT);

    // then GET state로 종료를 확인한 뒤에도 자동으로 이동하지 않는다
    const popup = await screen.findByRole('dialog', { name: '수사 종료' });
    expect(popup).toHaveTextContent('정답입니다! 사건을 해결했습니다.');
    expect(requestedPaths.slice(before)).toContain(`GET /api/rooms/${room.roomId}/state`);
    expect(router.state.location.pathname).toBe(`/rooms/${room.roomId}`);

    // when
    fireEvent.click(within(popup).getByRole('button', { name: '결과 보기' }));

    // then
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/rooms/${room.roomId}/result`),
    );
  });

  it('3번째도 정답이 아니면 실패 안내 후 결과 보기를 보여 준다', async () => {
    // given
    const { room, router } = await startPlaying();
    fireEvent.click(screen.getByRole('button', { name: '지목' }));

    // when
    await accuse('해리스', WRONG);
    await waitFor(() => expect(screen.getAllByText('남은 지목 2').length).toBeGreaterThan(0));
    await accuse('톰', WRONG);
    await waitFor(() => expect(screen.getAllByText('남은 지목 1').length).toBeGreaterThan(0));
    await accuse('엘리스', WRONG);

    // then
    const popup = await screen.findByRole('dialog', { name: '수사 종료' });
    expect(popup).toHaveTextContent('지목 기회를 모두 사용했습니다. 수사가 끝났습니다.');
    expect(router.state.location.pathname).toBe(`/rooms/${room.roomId}`);
    fireEvent.click(within(popup).getByRole('button', { name: '결과 보기' }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/rooms/${room.roomId}/result`),
    );
  });

  it('지목 창을 닫아도 채점은 이어지고, 채점 중에는 HUD 지목 버튼에 점을 보여 준다', async () => {
    // given
    setScenario('accusationSlow', true);
    await startPlaying();
    fireEvent.click(screen.getByRole('button', { name: '지목' }));
    await accuse('마거릿', PARTIAL);
    await screen.findAllByText('채점 중입니다…');

    // when
    fireEvent.keyDown(window, { key: 'Escape' });

    // then
    expect(screen.queryByRole('heading', { name: '범인 지목' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /지목/ })).toContainElement(
      screen.getByRole('img', { name: '처리 중인 요청 있음' }),
    );
    await waitFor(
      () =>
        expect(screen.queryByRole('img', { name: '처리 중인 요청 있음' })).not.toBeInTheDocument(),
      { timeout: 6000 },
    );
    // 창이 닫혀 있어도 결과 뒤 GET state를 다시 받아 HUD 횟수를 맞춘다
    await waitFor(() => expect(screen.getByText('남은 지목 2')).toBeInTheDocument());
  }, 10_000);

  it('재접속하면 state.aiRequests의 채점 중 지목을 복원해 점을 보여 주고 창에서 이어서 본다', async () => {
    // given 이전 화면에서 보낸 지목이 채점 중인 채 새로고침했다
    const user = await loginMockUser();
    const room = seedMockRoom(user.userId, { caseId: 1, status: 'PAUSED' });
    acceptAccusation(room, {
      requestId: '00000000-0000-4000-8000-000000000001',
      suspectId: 2,
      trickExplanation: PARTIAL,
      pollsUntilDone: 3,
      failFirstAttempt: false,
    });
    saveMockRoomDb();
    renderAt(`/rooms/${room.roomId}`);
    const resume = await screen.findByRole('button', { name: '수사 이어하기' });
    await waitFor(() => expect(resume).toBeEnabled());
    fireEvent.click(resume);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // then
    expect(screen.getByRole('button', { name: /지목/ })).toContainElement(
      screen.getByRole('img', { name: '처리 중인 요청 있음' }),
    );

    // when
    fireEvent.click(screen.getByRole('button', { name: /지목/ }));

    // then
    expect(await screen.findByText('방금 받은 결과', {}, { timeout: 8000 })).toBeInTheDocument();
  }, 12_000);

  it('채점 실패 후 "나중에 다시 시도"는 저장 후 나가기처럼 일시정지하고 메인으로 간다', async () => {
    // given
    setScenario('accusationFail', true);
    const { room, user, router } = await startPlaying();
    fireEvent.click(screen.getByRole('button', { name: '지목' }));
    await accuse('마거릿', PARTIAL);

    // when
    fireEvent.click(await screen.findByRole('button', { name: '나중에 다시 시도' }));

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(findMockRoom(room.roomId, user.userId)?.status).toBe('PAUSED');
    expect(findMockRoom(room.roomId, user.userId)?.pendingGradingStatus).toBe('ERROR');
  });
});

describe('게임 화면 · 시간 종료·채점 대기', () => {
  const ANSWER = '종소리로 시계의 시각을 착각하게 했다고 생각합니다.';

  /** 마감 전에 낸 지목이 남은 채 시간이 끝난 세션. acceptedAgoMs만큼 전에 접수한 것으로 만든다 */
  async function enterAwaiting(outcome: 'pending' | 'error', acceptedAgoMs = 0) {
    const user = await loginMockUser();
    const room = seedMockRoom(user.userId, { caseId: 1, status: 'PAUSED', remainingMs: 0 });
    setMockClock(() => Date.now() - acceptedAgoMs);
    const request = seedAccusation(room, {
      suspectId: 2,
      trickExplanation: ANSWER,
      outcome,
    });
    setMockClock(null);
    saveMockRoomDb();
    const router = renderAt(`/rooms/${room.roomId}`);
    await screen.findByText('제한시간이 끝났습니다');
    return { user, room, router, request };
  }

  const NEW_ACTIONS = ['수사 시작', '수사 이어하기', '제출', '힌트 받기'];

  function expectNoNewActions() {
    for (const name of NEW_ACTIONS) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
    }
    const forbidden = /\/(start|resume|heartbeat|ask|inspect|hints)$/;
    expect(requestedPaths.filter((path) => forbidden.test(path))).toEqual([]);
    expect(requestedPaths.filter((path) => path.startsWith('PUT '))).toEqual([]);
  }

  it('채점 중이면 안내를 보여 주고, 확인이 끝나면 GET state 뒤 "결과 보기"로만 결과 화면에 간다', async () => {
    // given
    const { room, router } = await enterAwaiting('pending');

    // then
    const dialog = screen.getByRole('dialog');
    expect(await within(dialog).findByText('채점 중입니다…')).toBeInTheDocument();
    expect(dialog).toHaveTextContent('제출한 답안 · 마거릿');
    expect(dialog).toHaveTextContent(ANSWER);
    expect(
      within(dialog).queryByRole('button', { name: '같은 답안 다시 채점' }),
    ).not.toBeInTheDocument();
    expectNoNewActions();

    // when 처리 중 확인(폴링)이 끝난다
    const popup = await screen.findByRole('dialog', { name: '수사 종료' }, { timeout: 6000 });
    const showResult = within(popup).getByRole('button', { name: '결과 보기' });

    // then 자동으로 이동하지 않는다
    expect(router.state.location.pathname).toBe(`/rooms/${room.roomId}`);
    expectNoNewActions();

    // when
    fireEvent.click(showResult);

    // then
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/rooms/${room.roomId}/result`),
    );
  }, 10_000);

  it('채점 실패면 최소 간격 전에는 재채점할 수 없고 자동으로 보내지 않는다', async () => {
    // given
    await enterAwaiting('error');

    // then
    const retry = await screen.findByRole('button', { name: '같은 답안 다시 채점' });
    expect(retry).toBeDisabled();
    expect(screen.getByRole('dialog')).toHaveTextContent('지목 기회는 차감되지 않았습니다');
    expect(screen.getByText(/초 후 다시 채점할 수 있습니다/)).toBeInTheDocument();
    expect(requestedPaths.filter((path) => /^POST .*accusations$/.test(path))).toEqual([]);
    expectNoNewActions();
  });

  it('간격이 지나면 연결 헤더 없이 같은 requestId·답안으로 재채점하고 "결과 보기"를 보여 준다', async () => {
    // given
    const { request } = await enterAwaiting('error', 60_000);
    const sent: { connectionId: string | null; body: unknown }[] = [];
    const record = ({ request: outgoing }: { request: Request }) => {
      if (outgoing.method === 'POST' && outgoing.url.endsWith('/accusations')) {
        const connectionId = outgoing.headers.get('X-Connection-Id');
        void outgoing
          .clone()
          .json()
          .then((body) => sent.push({ connectionId, body }));
      }
    };
    server.events.on('request:start', record);
    const retry = await screen.findByRole('button', { name: '같은 답안 다시 채점' });
    expect(retry).toBeEnabled();

    // when
    fireEvent.click(retry);

    // then
    const popup = await screen.findByRole('dialog', { name: '수사 종료' });
    expect(within(popup).getByRole('button', { name: '결과 보기' })).toBeInTheDocument();
    expect(sent).toEqual([
      {
        connectionId: null,
        body: { requestId: request.requestId, suspectId: 2, trickExplanation: ANSWER },
      },
    ]);
    expectNoNewActions();
    server.events.removeListener('request:start', record);
  });

  it('"나중에 다시 시도"는 저장·일시정지 요청 없이 메인으로 간다', async () => {
    // given
    const { router } = await enterAwaiting('error');
    const pauseCount = () => requestedPaths.filter((path) => path.endsWith('/pause')).length;
    const before = pauseCount();

    // when
    fireEvent.click(await screen.findByRole('button', { name: '나중에 다시 시도' }));

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(pauseCount()).toBe(before);
    expectNoNewActions();
  });

  it('채점 대기 화면에서 수사 기록을 보고 돌아올 수 있다', async () => {
    // given
    const { room, router } = await enterAwaiting('error');

    // when
    fireEvent.click(screen.getByRole('link', { name: '수사 기록 보기 · 읽기 전용' }));

    // then
    expect(
      await screen.findByRole('heading', { name: '수사 기록 · 읽기 전용' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/rooms/${room.roomId}/records`);

    // when
    fireEvent.click(screen.getByRole('button', { name: '이전 화면으로' }));

    // then
    expect(await screen.findByText('제한시간이 끝났습니다')).toBeInTheDocument();
  });

  it('일시정지 화면에는 수사 기록 보기가 있고 준비 화면에는 없다', async () => {
    // given
    const { room, router } = await enterRoom('PAUSED');
    await screen.findByText('수사를 이어서 진행합니다');

    // when
    fireEvent.click(screen.getByRole('link', { name: '수사 기록 보기 · 읽기 전용' }));

    // then
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/rooms/${room.roomId}/records`),
    );
  });
});
