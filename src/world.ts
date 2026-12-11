import * as THREE from 'three';
import { Atelier } from './world-art';
import { height, terrainPassable } from './world-land';
import { scenery } from './world-scenery';
import { flora } from './world-flora';
import { wildlife } from './world-wildlife';
import { dressSurfaces } from './surfaces';

export { SPAWN, SITES } from './world-land';

export function createWorld(scene: THREE.Scene): {
  height: (x: number, z: number) => number;
  update: (time: number, dt: number) => void;
  passable: (x: number, z: number) => boolean;
} {
  const landscape = new THREE.Group();
  landscape.name = 'Ecos de la Sierra · Valle de Traslasierra';
  const atelier = new Atelier(landscape);
  const current = scenery(atelier);
  flora(atelier);
  const life = wildlife(atelier);
  atelier.finish();
  dressSurfaces(landscape);
  life(0);
  scene.add(landscape);
  return {
    height,
    passable: (x,z) => terrainPassable(x,z) && atelier.free(x,z),
    update(time) { current(time); life(time); },
  };
}
