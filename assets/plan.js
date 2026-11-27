// CCS POS — the visitor's personal 30-day plan (used by the home funnel and /plan).
(function () {
  const CCS = (window.CCS = window.CCS || {});
  const K = (n) => 'K' + Math.round(Number(n) || 0).toLocaleString('en-US');

  CCS.RATES = [
    ['Expired stock thrown away', 0.01],
    ['Cash and stock going missing', 0.014],
    ['Empty shelves — customers walk out', 0.04],
    ["Sales your staff didn't make", 0.02],
  ];
  // How much of each leak CCS POS can realistically win back (conservative estimates).
  CCS.RECOVER = [0.8, 0.7, 0.5, 0.5];
  CCS.keepFor = (sales, branches) => Math.round((Number(sales) || 0) * (Number(branches) || 1) * CCS.RATES.reduce((a, r, i) => a + r[1] * CCS.RECOVER[i], 0));
  CCS.lossFor = (sales, branches) => Math.round((Number(sales) || 0) * (Number(branches) || 1) * CCS.RATES.reduce((a, r) => a + r[1], 0));

  // Every problem we solve: what it is, the real screen, the fix, and when it shows up in the 30 days.
  CCS.PAINS = {
    expiry: { label: 'Stock expiring before it sells', short: 'stock expiring on your shelves', img: 'expiry', tag: 'Expiry alerts',
      h: 'Never throw away expired stock again.', p: 'CCS warns you 90, 60 and 30 days before anything expires. One tap to discount it, or send it to a branch where it sells.',
      when: 1, at: 'Week 1', mt: 'No more surprise expiries', mx: 'Every batch has its expiry date. CCS warns you 90, 60 and 30 days ahead, so you sell, discount or move it in time.' },
    cash: { label: 'Cash or stock going missing', short: 'cash and stock going missing', img: 'cash', tag: 'Cash-up check',
      h: 'Know the same day when money is short — and who was on shift.', p: 'Every cash-up is checked against sales and the bank deposit. Shortages are flagged with the cashier\'s name.',
      when: 1, at: 'Week 1', mt: 'Every cash-up checked', mx: 'Each shift\'s cash is checked against sales and the bank deposit. If K50 is short, you know the same day — and who was on shift.' },
    slow: { label: 'Slow products sitting on the shelf unnoticed', short: 'slow stock sitting unnoticed', img: 'slow', tag: 'Slow & short-dated stock',
      h: 'Spot slow stock before it dies on the shelf.', p: 'See what isn\'t moving while there\'s still time to discount it or push it to another branch.',
      when: 3, at: 'Day 30', mt: 'You know what moves and what doesn\'t', mx: 'After a month of sales, CCS tags every product FAST or SLOW, so you stop over-buying and push slow stock early.' },
    staff: { label: "Staff who can't sell, upsell or recommend", short: 'staff who struggle to sell', img: 'quick', tag: 'Quick Prescribe',
      h: 'Imagine your newest cashier selling like your best one.', p: 'They tap "Flu" and see only what you have in stock: what to offer, what to ask first, when to send someone to the clinic, and what goes well with it.',
      when: 2, at: 'Week 2', mt: 'Your staff sell with confidence', mx: 'Quick Prescribe cards show your team what to offer from your own stock, what to ask first, and what to add on.' },
    branches: { label: "Not knowing what's happening at my other branches", short: 'not seeing your other branches', img: 'branches', tag: 'All branches, one screen',
      h: 'See every branch from your phone.', p: 'Sales, profit, stock value and expiring stock for all your shops — wherever you are.',
      when: 2, at: 'Week 2', mt: 'Every branch on your phone', mx: 'Sales, profit, stock and expiring stock for every branch on one screen, wherever you are.' },
    order: { label: 'Making order lists by hand', short: 'writing order lists by hand', img: 'order', tag: 'Smart order list',
      h: 'Your order list writes itself.', p: 'CCS knows what\'s running low, how fast it sells and how much to order. No more counting shelves with a notebook.',
      when: 2, at: 'Week 2', mt: 'Your first order list writes itself', mx: 'When it\'s time to order, CCS lists what\'s low, how fast it sells and how much to buy — with the last supplier\'s name.' },
  };

  CCS.joinWords = (arr) => arr.length < 2 ? (arr[0] || '') : arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];

  // d = { name, business, sales, branches, pains:[keys], dream }
  CCS.planItems = (d) => {
    const pains = (d.pains || []).filter((k) => CCS.PAINS[k]);
    const keep = CCS.keepFor(d.sales, d.branches);
    const items = [{ at: 'Day 1–7', t: 'CCS POS is running in your shop', x: 'Installed, your stock loaded and your team shown how to use it. Live in 7 days — or your first 2 months are free.' }];
    pains.map((k) => CCS.PAINS[k]).sort((a, b) => a.when - b.when).forEach((p) => items.push({ at: p.at, t: p.mt, x: p.mx }));
    items.push({ at: 'Day 30', t: 'Your first month in numbers', x: keep ? `Instead of leaking out, we estimate about ${K(keep)} a month stays in your business — ${K(keep * 12)} a year.` : 'You see exactly where your money goes, every day.' });
    return items;
  };

  CCS.planHTML = (d) => {
    const esc = CCS.esc || ((s) => String(s ?? ''));
    const loss = CCS.lossFor(d.sales, d.branches);
    const first = String(d.name || '').trim().split(/\s+/)[0];
    const items = CCS.planItems(d);
    return `<div class="planx">
      <div class="planx-head"><img src="/assets/img/cyber-city-logo-white.svg" alt="Cyber City Suppliers" width="120" height="32">
        <span>30-day plan${d.business ? ' · ' + esc(d.business) : ''}</span></div>
      <h2>${first ? esc(first) + ', here' : 'Here'}'s your road to a calmer business.</h2>
      ${loss ? `<div class="planx-vs"><div><span>Losing now</span><b class="bad">${K(loss)}<small>/month</small></b></div><i>→</i><div><span>With CCS POS, we estimate you keep</span><b class="good">${K(CCS.keepFor(d.sales, d.branches))}<small>/month</small></b></div></div>` : ''}
      <ol class="planx-steps">${items.map((i) => `<li><em>${i.at}</em><b>${esc(i.t)}</b><p>${esc(i.x)}</p></li>`).join('')}</ol>
      ${d.dream ? `<div class="planx-dream">And you're closer to: <b>"${esc(d.dream)}"</b></div>` : ''}
    </div>`;
  };
})();
