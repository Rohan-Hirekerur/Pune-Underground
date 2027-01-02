// The graphics levels: which one a device gets, which ones the settings offer, and what is said when it is too much.
// Pro is offered as soon as Ultra has an effect of its own, until then both look the same (#126).
export const PRO_SHOWN = false;
export const levelOf = ({ wish, webgl, touch }) => {
  if (webgl || wish === 'light') return 'light';
  if (touch) return 'full';
  return wish === 'pro' || wish === 'ultra' ? wish : 'full';
};
export const offered = (touch, shown = PRO_SHOWN) => {
  const list = [
    ['full', 'Full', touch ? 'Everything, for strong phones and tablets' : 'Everything, in every pixel of the screen'],
    ['light', 'Light', 'Fewer lights and thinner trees, for older phones and warm laptops'],
  ];
  if (!touch) {
    if (shown) list.unshift(['pro', 'Pro', 'Drawn larger than the screen, then scaled down. For strong computers']);
    list.unshift(['ultra', 'Ultra', 'Drawn larger than the screen, then scaled down. For gaming laptops']);
  }
  return list;
};
export const struggling = (level, shown = PRO_SHOWN) => {
  if (level === 'ultra')
    return `This computer is struggling with Ultra graphics. ${shown ? 'Pro' : 'Full'} will run smoother.`;
  if (level === 'pro') return 'This computer is struggling with Pro graphics. Full will run smoother.';
  if (level === 'full') return 'This device is struggling with Full graphics. Light will run smoother.';
  return null;
};
