// Cyber City Suppliers — shared site script: header, footer, reveal-on-scroll, leads, offers.
(function () {
  const CCS = (window.CCS = window.CCS || {});
  CCS.cloud = { url: 'https://evpfuvkgekosimxlaxdj.supabase.co', key: 'sb_publishable_YELdNIDH-Reaisej3K42ng_qY2HvVyk' };
  CCS.phone = '0975 673 717';
  CCS.wa = (text) => `https://wa.me/260975673717${text ? `?text=${encodeURIComponent(text)}` : ''}`;
  CCS.email = 'cybercitysupplierszm@gmail.com';
  CCS.tiktok = 'https://www.tiktok.com/@mwabapaulbuleti';
  CCS.releases = 'https://github.com/paulmwababuleti-ux/ccs-pos-releases/releases/latest';
  CCS.K = (n) => 'K' + Math.round(Number(n) || 0).toLocaleString('en-US');
  CCS.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const WA_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2a8.2 8.2 0 01-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 01-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.2 5.2 5.2 0 001.1 2.7 11.8 11.8 0 004.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 001.8-1.3 2.2 2.2 0 00.1-1.3c0-.1-.2-.2-.4-.3z"/></svg>';
  CCS.WA_ICON = WA_ICON;

  async function rpc(fn, args) {
    // never hang on a slow connection: give up after 20 seconds with a clear message
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const tm = ctl ? setTimeout(() => ctl.abort(), 20000) : null;
    let r;
    try {
      r = await fetch(`${CCS.cloud.url}/rest/v1/rpc/${fn}`, {
        method: 'POST', headers: { apikey: CCS.cloud.key, Authorization: `Bearer ${CCS.cloud.key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}), signal: ctl?.signal,
      });
    } catch (e) { throw new Error('The internet is slow or off. Please check it and tap again.'); }
    finally { if (tm) clearTimeout(tm); }
    const t = await r.text(); let d = null; try { d = t ? JSON.parse(t) : null; } catch { d = t; }
    if (!r.ok) throw new Error(String(d?.message || d || r.status).replace(/^CCS_[A-Z]+:\s*/, ''));
    return d;
  }
  CCS.rpc = rpc;

  // Save a lead, then ask the cloud to email Mwaba (never blocks the visitor).
  // Never keeps the visitor waiting: after 6 seconds (or with no internet) the details are kept
  // on this device and sent in the background, now or on the next visit. Only a real "please fix
  // this" answer from the cloud (e.g. a wrong number) is shown as an error.
  const QKEY = 'ccs-lead-queue';
  const qGet = () => { try { return JSON.parse(localStorage.getItem(QKEY) || '[]'); } catch { return []; } };
  const qSet = (q) => { try { q.length ? localStorage.setItem(QKEY, JSON.stringify(q)) : localStorage.removeItem(QKEY); } catch { /* ignore */ } };
  const notify = () => { try { fetch(`${CCS.cloud.url}/functions/v1/ccs-lead-notify`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); } catch { /* ignore */ } };
  const remember = (lead, res) => { try { localStorage.setItem('ccs-lead', JSON.stringify({ name: lead.name, business: lead.business, whatsapp: lead.whatsapp, phone: lead.phone, email: lead.email, businessType: lead.businessType, outlets: lead.outlets, town: lead.town, years: lead.years, id: res?.id, token: res?.token, code: res?.code, at: Date.now() })); } catch { /* ignore */ } };
  const isNetwork = (e) => /internet is slow|Failed to fetch|NetworkError|Load failed|abort/i.test(String(e?.message || e));
  const send = (item) => rpc('ccs_lead_submit', { p: item.p }).then((res) => { qSet(qGet().filter((x) => x.k !== item.k)); notify(); return res; });
  async function flushQueue() { for (const item of qGet()) { try { const res = await send(item); const k = CCS.knownLead(); if (k && !k.id && k.whatsapp === item.p.whatsapp) remember(item.p, res); } catch (e) { if (!isNetwork(e)) qSet(qGet().filter((x) => x.k !== item.k)); break; } } }
  setTimeout(() => { if (qGet().length) flushQueue(); }, 1500);
  window.addEventListener('online', () => { if (qGet().length) flushQueue(); });
  CCS.saveLead = async (lead) => {
    const item = { k: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), p: { page: location.pathname, ...lead } };
    qSet([...qGet(), item]);   // kept until the cloud confirms it
    remember(lead, null);
    const sent = send(item);
    const slow = new Promise((resolve) => setTimeout(() => resolve({ queued: true }), 6000));
    let res;
    try { res = await Promise.race([sent, slow]); }
    catch (e) { if (isNetwork(e)) return { queued: true }; qSet(qGet().filter((x) => x.k !== item.k)); throw e; }
    if (res?.queued) { sent.then((r) => remember(lead, r)).catch(() => {}); return res; }
    remember(lead, res);
    return res;
  };
  // Add more answers to a lead saved earlier (same visitor). Falls back to a new lead if the link is lost.
  CCS.updateLead = async (patch, notify) => {
    const k = CCS.knownLead();
    let res;
    if (k && k.id && k.token) {
      try { res = await rpc('ccs_lead_update', { p_id: k.id, p_token: k.token, p: patch }); }
      catch (e) { res = null; }
    }
    if (!res) return CCS.saveLead({ name: k?.name, business: k?.business, whatsapp: k?.whatsapp, ...patch });
    try { localStorage.setItem('ccs-lead', JSON.stringify({ ...k, ...['name','business','whatsapp','phone','email','businessType','outlets','town','years'].reduce((o, f) => (patch[f] ? { ...o, [f]: patch[f] } : o), {}) })); } catch { /* ignore */ }
    if (notify) { try { fetch(`${CCS.cloud.url}/functions/v1/ccs-lead-notify`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); } catch { /* ignore */ } }
    return res;
  };
  CCS.knownLead = () => { try { return JSON.parse(localStorage.getItem('ccs-lead') || 'null'); } catch { return null; } };

  // This month's offer (from the cloud; changes every month without a new website).
  CCS.offers = async () => {
    if (CCS._offers) return CCS._offers;
    try { CCS._offers = await rpc('ccs_public_offers', {}); } catch { CCS._offers = null; }
    return CCS._offers;
  };
  CCS.currentPromo = (data) => {
    if (!data) return null;
    const t = data.today || new Date().toISOString().slice(0, 10);
    return (data.offers || []).find((o) => o.from && o.until && o.from <= t && t <= o.until && Number(o.setup) > 0) || null;
  };
  // The do-it-yourself plan is always the 'free' offer (the default for new sign-ups may be a promotion).
  CCS.freeOffer = (data) => (data?.offers || []).find((o) => o.id === 'free') || (data?.offers || []).find((o) => o.id === data.defaultOffer) || null;
  // All prices are PER OUTLET (a company pays price × its outlets).
  CCS.promoPlans = (p, b = true) => { const B = (x) => (b ? `<b>${x}</b>` : x);
    return [p.firstMonthFree ? `<span>${B('Month 1 free')}</span>` : '', `<span>then ${B(CCS.K(p.monthly))}/month per outlet</span>`,
      p.m3 != null ? `<span>${B(CCS.K(p.m3))} per outlet for 3 months</span>` : '', p.m6 != null ? `<span>${B(CCS.K(p.m6))} per outlet for 6 months</span>` : ''].join(''); };
  CCS.spotsText = (p) => { const n = Number(p?.spots) || 5; const left = p && p.spotsLeft != null ? Number(p.spotsLeft) : null;
    return left == null ? `Only ${n} new clients a month` : left > 0 ? `${left} of ${n} spots left this month` : `All ${n} spots taken this month`; };

  // Header + footer
  const here = location.pathname.replace(/\/index\.html$/, '/').replace(/\/$/, '') || '/';
  const link = (href, label) => `<a href="${href}" ${here === href.replace(/\/$/, '') || (href !== '/' && here.startsWith(href.replace(/\/$/, ''))) ? 'aria-current="page"' : ''}>${label}</a>`;
  const header = document.querySelector('[data-header]');
  if (header) {
    header.outerHTML = `<header class="nav" id="nav"><div class="wrap">
      <a class="logo" href="/" aria-label="Cyber City Suppliers home"><img src="/assets/img/cyber-city-logo.svg" alt="Cyber City Suppliers" width="130" height="35"></a>
      <button class="menu-btn" aria-label="Open menu" aria-expanded="false" aria-controls="navlinks"><span></span><span></span><span></span></button>
      <nav class="links" id="navlinks">${link('/ccs-pos', 'CCS POS')}${link('/downloads', 'Download')}${link('/tutorials', 'Tutorials')}${link('/about', 'About')}
        <a class="btn btn-primary" href="/#check">Free check</a></nav></div></header>`;
    const nav = document.getElementById('nav'); const btn = nav.querySelector('.menu-btn');
    btn.addEventListener('click', () => { const o = nav.classList.toggle('open'); btn.setAttribute('aria-expanded', String(o)); });
    nav.querySelectorAll('.links a').forEach((a) => a.addEventListener('click', () => nav.classList.remove('open')));
    addEventListener('scroll', () => nav.classList.toggle('scrolled', scrollY > 8), { passive: true });
  }
  const footer = document.querySelector('[data-footer]');
  if (footer) {
    footer.outerHTML = `<footer><div class="wrap"><div class="fgrid">
      <div><img src="/assets/img/cyber-city-logo-white.svg" alt="Cyber City Suppliers" style="height:40px;width:auto;margin-bottom:14px">
        <p style="max-width:300px;font-size:15px">Software, systems and supplies for Zambian businesses. Lusaka, Zambia.</p></div>
      <div><h4>CCS POS</h4><a href="/ccs-pos">Overview</a><a href="/offer">This month's offer</a><a href="/downloads">Download</a><a href="/tutorials">Tutorials</a></div>
      <div><h4>Free tools</h4><a href="/#check">Free leak check</a><a href="/start">Chat with Max</a><a href="/leak-calculator">Pharmacy leak calculator</a><a href="/ccs-pos#demo">Live demo</a><a href="/about">About us</a></div>
      <div><h4>Talk to us</h4><a href="${CCS.wa('Hi Cyber City, I would like a CCS POS demo')}">WhatsApp ${CCS.phone}</a><a href="tel:+260975673717">Call ${CCS.phone}</a><a href="mailto:${CCS.email}">${CCS.email}</a><a href="${CCS.tiktok}">TikTok @mwabapaulbuleti</a></div>
      </div><div class="small"><span>© ${new Date().getFullYear()} Cyber City Suppliers and General Dealers</span><span>Built in Zambia</span></div></div></footer>
      <a class="wa-float" href="${CCS.wa('Hi Cyber City, DEMO')}" aria-label="WhatsApp us">${WA_ICON}</a>`;
  }

  // Reveal on scroll
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }) : null;
  CCS.observe = (root = document) => root.querySelectorAll('.reveal:not(.in)').forEach((el) => (io ? io.observe(el) : el.classList.add('in')));
  CCS.observe();
})();
