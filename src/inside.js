// A link that is tapped in Instagram, Facebook or a chat opens in a small browser inside that app: no full screen, no lock sideways, nothing stored, and slower
// graphics. So the first screen offers the real browser before the game is fetched, or the player would fetch it twice.
// Gives { app, phone: 'android' | 'iphone' }, or null in a real browser
export function inside(agent = globalThis.navigator?.userAgent ?? '') {
  const app = [
      ['Instagram', /Instagram/],
      ['Facebook', /FBAN|FBAV|FB_IAB/],
      ['Threads', /Barcelona/],
      ['Snapchat', /Snapchat/],
      ['LinkedIn', /LinkedInApp/],
      ['X', /Twitter/],
      ['this app', /; wv\)/], // any other app on Android that shows a page in itself
    ].find(([, like]) => like.test(agent))?.[0],
    phone = /Android/.test(agent) ? 'android' : /iPhone|iPad|iPod/.test(agent) ? 'iphone' : '';
  return app && phone ? { app, phone } : null;
}
// The address that Android opens in Chrome, or in the player's own browser where there is no Chrome
export const chrome = (href) => {
  const u = new URL(href);
  return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=${u.protocol.slice(0, -1)};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`;
};
