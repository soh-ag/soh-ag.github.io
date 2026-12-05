/*
 * grid.js: এক্সেলের মতো সম্পাদনাযোগ্য টেবিল। এডমিন পাতা ও শিক্ষার্থীর পার্সোনাল ডিকশনারি একই কম্পোনেন্ট ব্যবহার করে।
 * Grid.mount(container, { columns:[{key,label,ar?}], rows:[{...}], onChange(rows), arKeys:[...] })
 *  - Excel/Google Sheets থেকে কপি করে যেকোনো ঘরে পেস্ট করলে সারি-কলাম ধরে বসে যায়
 *  - Enter/↑/↓ দিয়ে ওপর-নিচ, Tab দিয়ে ডানে
 */
(function (root) {
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function mount(el, opts) {
    var cols = opts.columns, rows = opts.rows.map(function (r) { return Object.assign({}, r); });
    var arKeys = opts.arKeys || [], filter = '';
    

    function changed() { if (opts.onChange) opts.onChange(rows); }

    function visible() {
      var f = filter.trim();
      return rows.map(function (r, i) { return { r: r, i: i }; }).filter(function (x) {
        if (!f) return true;
        return cols.some(function (c) { return String(x.r[c.key] || '').indexOf(f) >= 0; });
      });
    }

    function draw() {
      var vis = visible();
      var head = '<tr><th class="g-n">#</th>' + cols.map(function (c) { return '<th title="' + esc(c.hint || '') + '">' + esc(c.label) + '</th>'; }).join('') + '<th class="g-x"></th></tr>';
      var body = vis.map(function (x, n) {
        var bad = opts.rowError && opts.rowError(x.r);
        return '<tr data-i="' + x.i + '"' + (bad ? ' class="g-bad" title="' + esc(bad) + '"' : '') + '><td class="g-n">' + (x.i + 1) + '</td>' +
          cols.map(function (c, ci) {
            var ar = arKeys.indexOf(c.key) >= 0;
            return '<td><input data-k="' + c.key + '" data-c="' + ci + '" value="' + esc(x.r[c.key]) + '"' + (ar ? ' dir="rtl" class="ar"' : '') + ' autocomplete="off"></td>';
          }).join('') + '<td class="g-x"><button type="button" class="g-del" aria-label="সারি মুছুন" title="সারি মুছুন">×</button></td></tr>';
      }).join('');
      el.querySelector('.g-wrap').innerHTML = '<table class="g-table"><thead>' + head + '</thead><tbody>' + body + '</tbody></table>';
      el.querySelector('.g-count').textContent = rows.length + ' সারি' + (filter ? ' · দেখানো ' + vis.length : '');
    }

    el.classList.add('g-root');
    el.innerHTML = '<div class="g-bar"><input type="search" class="g-search" placeholder="খুঁজুন..."><button type="button" class="g-add">+ সারি</button><span class="g-count"></span></div><div class="g-wrap"></div>';
    draw();

    el.addEventListener('input', function (e) {
      var t = e.target; if (t.tagName !== 'INPUT' || !t.dataset.k) return;
      var i = +t.closest('tr').dataset.i; rows[i][t.dataset.k] = t.value; changed();
    });
    el.addEventListener('change', function (e) { if (e.target.dataset && e.target.dataset.k && opts.rowError) draw(); });
    el.querySelector('.g-search').addEventListener('input', function (e) { filter = e.target.value; draw(); });
    el.querySelector('.g-add').addEventListener('click', function () { rows.push({}); changed(); draw(); var l = el.querySelectorAll('tbody tr'); var inp = l[l.length - 1] && l[l.length - 1].querySelector('input'); if (inp) inp.focus(); });
    el.addEventListener('click', function (e) {
      if (!e.target.classList.contains('g-del')) return;
      var i = +e.target.closest('tr').dataset.i; rows.splice(i, 1); changed(); draw();
    });
    el.addEventListener('keydown', function (e) {
      var t = e.target; if (t.tagName !== 'INPUT' || !t.dataset.c) return;
      var dir = e.key === 'Enter' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if (!dir) return;
      var tr = t.closest('tr'), nx = dir > 0 ? tr.nextElementSibling : tr.previousElementSibling;
      if (nx) { e.preventDefault(); var inp = nx.querySelector('input[data-c="' + t.dataset.c + '"]'); if (inp) { inp.focus(); inp.select(); } }
    });
    el.addEventListener('paste', function (e) {
      var t = e.target; if (t.tagName !== 'INPUT' || !t.dataset.c) return;
      var text = (e.clipboardData || root.clipboardData).getData('text');
      if (text.indexOf('\t') < 0 && text.indexOf('\n') < 0) return; // সাধারণ পেস্ট
      e.preventDefault();
      var tbl = text.replace(/\r/g, '').replace(/\n+$/, '').split('\n').map(function (l) { return l.split('\t'); });
      if (opts.isHeaderRow && tbl.length && opts.isHeaderRow(tbl[0])) tbl.shift(); // শিরোনাম-সারি বাদ
      var r0 = +t.closest('tr').dataset.i, c0 = +t.dataset.c;
      tbl.forEach(function (line, dr) {
        while (rows.length <= r0 + dr) rows.push({});
        line.forEach(function (v, dc) { var c = cols[c0 + dc]; if (c) rows[r0 + dr][c.key] = v; });
      });
      changed(); draw();
    });

    return {
      getRows: function () { return rows; },
      setRows: function (r) { rows = r.map(function (x) { return Object.assign({}, x); }); draw(); },
      addRows: function (r) { rows = rows.concat(r); changed(); draw(); },
      redraw: draw
    };
  }
  root.Grid = { mount: mount };
})(typeof globalThis !== 'undefined' ? globalThis : this);
