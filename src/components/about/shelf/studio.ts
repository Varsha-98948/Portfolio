import { BackSide, BoxGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, Scene } from "three";

/** A small studio for the reflections: a window, a warm lamp and a dim room. */
export function studio() {
  const room = new Scene();
  const panel = (colour: string, much: number, w: number, h: number, at: [number, number, number]) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(much), side: DoubleSide }));
    m.position.set(...at);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  room.add(new Mesh(new BoxGeometry(20, 14, 20), new MeshBasicMaterial({ color: new Color("#8d7f75").multiplyScalar(0.5), side: BackSide })));
  panel("#fff6e8", 10, 6, 5, [-6.5, 5, 6]);
  panel("#fff1dc", 9, 1.4, 8, [8, 2.5, 5]);
  panel("#fff8ee", 7, 0.7, 6, [-1.5, 1, 9.5]);
  panel("#e6eef4", 3, 10, 4, [1, 6.6, 1]);
  panel("#7a4a30", 0.9, 12, 5, [0, -6, 4]);
  return room;
}
