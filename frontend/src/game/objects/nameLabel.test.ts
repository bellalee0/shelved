import { describe, expect, it } from 'vitest';
import {
  DEPTH_NAME_LABEL,
  DEPTH_PROMPT,
  NAME_LABEL_HEIGHT_PX,
  NAME_LABEL_OFFSET_PX,
  PROMPT_OFFSET_SUSPECT_PX,
} from '../constants';
import { nameLabelPosition, nameLabelResolution, nameLabelStyle } from './nameLabel';

describe('nameLabelPosition', () => {
  it('이름을 NPC 기준점 바로 위 가운데에 둔다', () => {
    // given
    const npc = { x: 368, y: 208 };

    // when
    const result = nameLabelPosition(npc.x, npc.y);

    // then
    expect(result).toEqual({ x: 368, y: 208 - NAME_LABEL_OFFSET_PX });
  });
});

describe('이름과 상호작용 안내의 배치', () => {
  it('이름은 안내보다 아래 깊이에 그린다', () => {
    // given, when, then
    expect(DEPTH_NAME_LABEL).toBeLessThan(DEPTH_PROMPT);
  });

  it('NPC 안내는 이름 상자 윗면보다 위에 뜬다', () => {
    // given
    const nameTopOffset = NAME_LABEL_OFFSET_PX + NAME_LABEL_HEIGHT_PX;

    // when, then
    expect(PROMPT_OFFSET_SUSPECT_PX).toBeGreaterThan(nameTopOffset);
  });
});

describe('nameLabelStyle', () => {
  it('한글 이름이 뭉개지지 않도록 12px로 그린다', () => {
    // given, when
    const style = nameLabelStyle();

    // then
    expect(style.fontSize).toBe('12px');
  });

  it('글자 상자(글자 + 위아래 여백)가 안내 배치에 쓰는 이름 상자 높이를 넘지 않는다', () => {
    // given
    const style = nameLabelStyle();

    // when
    const boxHeight = parseInt(style.fontSize, 10) + style.padding.y * 2;

    // then
    expect(boxHeight).toBeLessThanOrEqual(NAME_LABEL_HEIGHT_PX);
  });
});

describe('nameLabelResolution', () => {
  it('일반 화면(devicePixelRatio 1)에서는 2배로 그린다', () => {
    // given, when, then
    expect(nameLabelResolution(1)).toBe(2);
  });

  it('레티나 화면(devicePixelRatio 2)에서는 화면 확대까지 감안해 4배로 그린다', () => {
    // given, when, then
    expect(nameLabelResolution(2)).toBe(4);
  });

  it('배율이 아주 높아도 4배를 넘지 않는다', () => {
    // given, when, then
    expect(nameLabelResolution(3)).toBe(4);
  });
});
