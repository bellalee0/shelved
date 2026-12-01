import { NAME_LABEL_OFFSET_PX } from '../constants';

/** NPC 이름 글자의 위치. 글자 아랫단 가운데가 NPC 기준점(발밑)에서 NAME_LABEL_OFFSET_PX만큼 위에 온다 */
export function nameLabelPosition(npcX: number, npcY: number) {
  return { x: npcX, y: npcY - NAME_LABEL_OFFSET_PX };
}

/**
 * NPC 이름 글자 모양. 한글은 획이 많아 11px 이하에서 뭉개지므로 12px로 그린다.
 * 글자 + 위아래 여백이 NAME_LABEL_HEIGHT_PX를 넘지 않아야 안내와 겹치지 않는다.
 */
export function nameLabelStyle() {
  return {
    fontFamily: 'sans-serif',
    fontSize: '12px',
    color: '#ffffff',
    backgroundColor: '#000000aa',
    padding: { x: 4, y: 2 },
  };
}

const MIN_LABEL_RESOLUTION = 2;
const MAX_LABEL_RESOLUTION = 4;

/**
 * 이름 글자를 몇 배 해상도로 그릴지. 게임 화면(960×640)은 Scale.FIT으로 늘어나고
 * 레티나 화면은 화소가 2배라, 화면 배율의 2배로 그려 두어야 늘어나도 흐려지지 않는다.
 * 텍스처 메모리를 생각해 4배까지만 올린다.
 */
export function nameLabelResolution(devicePixelRatio: number) {
  const wanted = Math.ceil(devicePixelRatio * 2);
  return Math.min(MAX_LABEL_RESOLUTION, Math.max(MIN_LABEL_RESOLUTION, wanted));
}
