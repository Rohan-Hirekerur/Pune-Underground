// The piece of the city that the website's map shows, in the metres of the game (x east, z south). Used by the build (tools/site/home.mjs) and by map.js
const X0 = -4720,
  X1 = 1230,
  Z0 = -1080,
  Z1 = 2380;
export const VIEW = {
  wide: X1 - X0,
  high: Z1 - Z0,
  // from 0 to 1 along both sides of the picture
  at: (x, z) => [(x - X0) / (X1 - X0), (z - Z0) / (Z1 - Z0)],
};
