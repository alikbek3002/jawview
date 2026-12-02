// Shared helpers for rough mockups: FDI grid over the synthetic panoramic, dental chart rows.
const UP = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const LO = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
// Column widths measured from the app's calibration grid on the synthetic sample.
const COLS = [60, 59, 60, 43, 43, 43, 37, 39, 38, 38, 42, 44, 44, 59, 59, 60];
// Statuses that match what the synthetic sample actually shows.
const STATE = { 47: 'mis', 25: 'mis', 46: 'imp', 16: 'cro' };

/** Panoramic wrapper: <div class="panowrap" data-sel="46"><img class="pano" src="assets/panoramic-sample.png"></div> */
function panoGrid(wrap, opts = {}) {
  const g = document.createElement('div');
  g.className = 'tgrid';
  Object.assign(g.style, { left: '14.96%', width: '70.07%', top: '23.9%', height: '54%' });
  g.style.gridTemplateColumns = COLS.map((c) => c + 'fr').join(' ');
  const sel = Number(wrap.dataset.sel || 0);
  for (const [row, cls] of [[UP, 'u'], [LO, 'l']]) {
    for (const n of row) {
      const i = document.createElement('i');
      const st = STATE[n] || '';
      const show = opts.noState ? '' : opts.only && st !== opts.only ? '' : st;
      i.className = cls + ' ' + show + (n === sel ? ' sel' : '');
      i.textContent = opts.noNumbers ? '' : n;
      g.appendChild(i);
    }
  }
  wrap.style.position = 'relative';
  wrap.appendChild(g);
}

/** Dental chart: <div class="chart" data-sel="46"></div>, styled per direction via .chart .t */
function chart(el) {
  const sel = Number(el.dataset.sel || 0);
  const rows = el.dataset.layout === 'quad' ? [UP.slice(0, 8), UP.slice(8), LO.slice(0, 8), LO.slice(8)] : [UP, LO];
  for (const row of rows) {
    const r = document.createElement('div');
    r.className = 'crow';
    row.forEach((n, k) => {
      const t = document.createElement('span');
      t.className = 't ' + (STATE[n] || '') + (n === sel ? ' sel' : '') + (k === 8 ? ' mid' : '');
      t.textContent = n;
      r.appendChild(t);
    });
    el.appendChild(r);
  }
}

document.querySelectorAll('.panowrap').forEach((w) => panoGrid(w, { noState: w.hasAttribute('data-nostate'), noNumbers: w.hasAttribute('data-nonum'), only: w.dataset.only }));
document.querySelectorAll('.chart').forEach(chart);
