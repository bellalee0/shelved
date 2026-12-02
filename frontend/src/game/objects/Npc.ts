import * as Phaser from 'phaser';
import type { RoomMapSuspect } from '../../features/room/types';
import {
  findSpriteEntry,
  frameIndexOf,
  spriteTextureKey,
  type AssetManifest,
  type SpriteEntry,
} from '../assets';
import { DEPTH_NAME_LABEL } from '../constants';
import { nameLabelPosition, nameLabelResolution, nameLabelStyle } from './nameLabel';
import {
  applyCharacterBody,
  ensureFallbackCharacterTexture,
  FALLBACK_CHARACTER_TEXTURE_KEY,
} from './character';

type PlacedSuspect = RoomMapSuspect & { x: number; y: number };

export function isPlaced(suspect: RoomMapSuspect): suspect is PlacedSuspect {
  return suspect.x !== null && suspect.y !== null;
}

function downIdleFrame(entry: SpriteEntry) {
  const walk = entry.animations.walk;
  return frameIndexOf(walk, 'down', walk.idleFrame);
}

/**
 * 맵에 서 있는 NPC. 아래를 보는 정지 자세로 그리고, 움직이지 않는 충돌 몸체로 플레이어를 막는다.
 * spriteKey가 manifest에 없으면 대체 그림으로 그리고 키만 경고로 남긴다.
 */
export function createNpc(
  scene: Phaser.Scene,
  suspect: PlacedSuspect,
  manifest: AssetManifest,
): Phaser.Physics.Arcade.Sprite {
  const entry = suspect.spriteKey === null ? null : findSpriteEntry(manifest, suspect.spriteKey);
  let sprite: Phaser.Physics.Arcade.Sprite;
  if (entry) {
    const textureKey = spriteTextureKey(suspect.spriteKey as string);
    sprite = scene.physics.add.sprite(suspect.x, suspect.y, textureKey, downIdleFrame(entry));
  } else {
    console.warn(`[game] manifest에 없는 spriteKey: ${suspect.spriteKey}`);
    ensureFallbackCharacterTexture(scene);
    sprite = scene.physics.add.sprite(suspect.x, suspect.y, FALLBACK_CHARACTER_TEXTURE_KEY);
  }
  applyCharacterBody(sprite);
  sprite.setImmovable(true);
  sprite.setPushable(false);
  (sprite.body as Phaser.Physics.Arcade.Body).moves = false;
  sprite.setDepth(suspect.y);
  return sprite;
}

/**
 * NPC 머리 위에 항상 떠 있는 이름. 픽셀 아트 위에서도 읽히도록 반투명 배경 상자를 깔고,
 * 화면 배율에 맞춘 해상도로 그린다. 이름은 화면에만 그리고 콘솔에는 남기지 않는다.
 *
 * 게임 설정 pixelArt: true 때문에 글자 텍스처도 NEAREST(가까운 픽셀만 고름)로 확대돼 흐릿하게 뭉개진다.
 * 글자만 LINEAR(부드럽게 섞음)로 바꾼다. Phaser는 글자를 다시 그릴 때(setText·setResolution)
 * 필터를 게임 설정값으로 되돌리므로, 필터 변경은 반드시 마지막에 한다. 이름은 만든 뒤 바뀌지 않는다.
 */
export function createNpcNameLabel(
  scene: Phaser.Scene,
  suspect: PlacedSuspect,
): Phaser.GameObjects.Text {
  const { x, y } = nameLabelPosition(suspect.x, suspect.y);
  const label = scene.add
    .text(x, y, suspect.name, nameLabelStyle())
    .setOrigin(0.5, 1)
    .setDepth(DEPTH_NAME_LABEL)
    .setResolution(nameLabelResolution(window.devicePixelRatio || 1));
  label.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  return label;
}
