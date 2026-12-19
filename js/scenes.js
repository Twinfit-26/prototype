/* 3D 장면은 처음 쓸 때 만들어요 */
import { RunScene } from './three/run.js';
import { ArenaScene, ShowScene } from './three/arena.js';
import { RoomScene } from './three/room.js';
import { MapScene } from './three/map.js';
import { HubScene } from './three/hub.js';
import { S, MOCK, curSkin, bodyShape } from './state.js';
const made = {}, lazy = (k, C, f) => ({ enumerable: true, get: () => { if (!made[k]) { made[k] = new C(); if (f) f(made[k]); } return made[k]; } });
export const scenes = Object.defineProperties({}, { run: lazy('run', RunScene), arena: lazy('arena', ArenaScene), show: lazy('show', ShowScene), room: lazy('room', RoomScene, R => { R.yard = () => scenes.hub; }), map: lazy('map', MapScene), hub: lazy('hub', HubScene) });
/* 내 대표 동물 */
export const me = () => ({ animal: S.animal, skin: curSkin(), body: bodyShape() });
export const isNight = () => { if (MOCK.night != null) return MOCK.night; const h = new Date().getHours(); return h < 6 || h >= 19; };
