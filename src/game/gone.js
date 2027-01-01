// Notices when the 3D picture has stopped while sound and driving go on, and says so with a way to go on.
export function watchDrawing(gone, { of = 60, limit = 30 } = {}) {
  const recent = [],
    text = (e) => String(e?.message ?? e);
  let pending,
    logged = false;
  const end = (why) => {
    if (watcher.over) return;
    watcher.over = true;
    gone(text(why));
  };
  const watcher = {
    draw(paint) {
      if (watcher.over) return;
      let failed = pending !== undefined,
        why = pending;
      pending = undefined;
      try {
        paint();
      } catch (e) {
        failed = true;
        why = e;
      }
      if (failed && !logged) {
        logged = true;
        console.error(why);
      }
      recent.push(failed);
      if (recent.length > of) recent.shift();
      if (recent.filter(Boolean).length >= limit) end(why);
    },
    // what comes before the picture: when it fails, the picture would stand still without a word (#112)
    work(step) {
      try {
        step();
      } catch (e) {
        watcher.fault(e);
      }
    },
    fault(why) {
      if (!watcher.over) pending = why;
    },
    lost: end,
    over: false,
  };
  return watcher;
}
export function showGone(doc, { why, simpler, again }) {
  const two = (tag, [mr, en]) => {
      const el = doc.createElement(tag),
        a = doc.createElement('b'),
        b = doc.createElement('span');
      a.lang = 'mr';
      a.textContent = mr;
      b.textContent = en;
      el.append(a, b);
      return el;
    },
    button = (pair, fn) => {
      const el = two('button', pair);
      el.className = 'go';
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        fn();
      });
      return el;
    },
    box = doc.createElement('div'),
    small = doc.createElement('small');
  small.textContent = why;
  box.className = 'halt gone';
  box.setAttribute('role', 'alert');
  box.append(
    two('p', [
      'चित्र थांबलं. गाडी नाही, ग्राफिक्स दमले.',
      'The picture has stopped. Not the car, the graphics are worn out.',
    ]),
  );
  const buttons = [];
  if (simpler) buttons.push(button(['साध्या ग्राफिक्सवर चालू ठेवा', 'Go on with simpler graphics'], simpler));
  buttons.push(button(['पुन्हा सुरू करा', 'Start again'], again));
  box.append(...buttons, small);
  doc.body.append(box);
  buttons[0].focus();
  return box;
}
