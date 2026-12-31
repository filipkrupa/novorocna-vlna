// Constants of the segmentation, copied 1:1 from the contract of Hviezdna noc (SegFrame layout must stay byte-compatible).
export { asset, bus, cropOf } from '../../contract.js';

/* ───────── categories ───────── */
// 12 mask channels + OTHER (implicit residual = 1 - sum of the 12). Order is the byte order of SegFrame.cat.
export const CAT = Object.freeze({
  SKY: 0, CLOUD: 1, TREE: 2, GRASS: 3,        // texture S0 = RGBA
  EARTH: 4, ROAD: 5, BUILDING: 6, WINDOW: 7,  // texture S1 = RGBA
  DOOR: 8, PERSON: 9, VEHICLE: 10, WATER: 11, // texture S2 = RGBA
  OTHER: 12,
});
export const CAT_NAMES = Object.freeze(['SKY', 'CLOUD', 'TREE', 'GRASS', 'EARTH', 'ROAD', 'BUILDING', 'WINDOW', 'DOOR', 'PERSON', 'VEHICLE', 'WATER', 'OTHER']);
export const NCAT = 13;
// Categories that lie on the ground plane (used by the pseudo-depth pass).
export const GROUND_CATS = Object.freeze([CAT.GRASS, CAT.EARTH, CAT.ROAD, CAT.WATER]);

export const SEG = Object.freeze({
  IN: 512,                 // model input is IN x IN RGBA8 (the visible, already mirrored frame squashed to a square)
  W: 64, H: 64,            // mask grid
  CAT_BYTES: 3 * 64 * 64 * 4,   // SegFrame.cat : 3 RGBA8 images (S0,S1,S2) back to back, row 0 = TOP of the visible frame
  GEOM_BYTES: 64 * 64 * 4,      // SegFrame.geom: 1 RGBA8 image, row 0 = TOP
  MODEL: 'models/seg12.onnx',   // relative to the web root, resolve with asset()
  MODEL_SHA256: '483bac1fb158ae22c5f4e364facb1f69e7b00ef6fb388a1b4d70a2a72b878a0d',
  ORT_DIR: 'vendor/ort/',       // onnxruntime-web 1.20.1, plain wasm build
  INPUT_NAME: 'rgba', OUTPUT_NAME: 'cat',
});
// geom channels (all 0..255):
//   R = inverse depth: 255 nearest .. 0 infinitely far (sky)
//   G = height above the ground-contact (foot) row of this vertical run: rows / 64 * 255 (clamped); 255 for sky
//   B = 255 on ground-plane pixels, else 0
//   A = horizon row * 255 / 64 used when the frame was built (same value in every pixel)

/* ───────── camera ───────── */
export const WORLD = Object.freeze({
  HFOV_LONG_DEG: 62,      // assumed full field of view along the LONG side of the sensor frame (1x back camera, video mode)
});
/**
 * @typedef {Object} SegFrame           produced by perception/seg.js, consumed by the engine
 * @property {number}     seq           increases by 1 with every new frame
 * @property {Uint8Array} cat           SEG.CAT_BYTES bytes, see section 2
 * @property {Uint8Array} geom          SEG.GEOM_BYTES bytes, see section 2
 * @property {number[]}   pan           FrameInfo.pan at the moment the input frame was captured
 * @property {number[]}   view          FrameInfo.view at that moment
 * @property {number}     t             FrameInfo.t at that moment
 * @property {'model'|'heur'} src       where the masks came from
 * @property {number}     ms            inference time of this frame
 */
