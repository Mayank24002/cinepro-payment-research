/* CinePro payment prototype: three checkout flows (A, B, C) for user research.
   Plain JS, hash routing (#/a/pay), no build step. */
(function (CP) {
  'use strict';

  const R = CP.research;
  const params = new URLSearchParams(location.search);
  const appEl = document.getElementById('app');
  const overlayEl = document.getElementById('overlay');
  const PARTICIPANT_MODE = params.has('flow'); // direct link for participants: no flow menu

  /* ------------------------------------------------------------------ helpers */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Region (country) drives currency, prices, payment methods and which screens each flow has
  const regionOf = (id) => (CP.REGIONS[id] && CP.REGIONS[id].available ? CP.REGIONS[id] : CP.REGIONS.us);
  const REG = () => regionOf(S.region);
  const money = (n) => REG().money(n);
  const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  const setPath = (o, p, v) => {
    const ks = p.split('.');
    const last = ks.pop();
    ks.reduce((a, k) => a[k], o)[last] = v;
  };
  const fieldId = (bind) => 'f-' + bind.replace(/\./g, '-');

  /* ------------------------------------------------------------------ icons */
  const ICONS = {
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    chevron: '<path d="M6 9l6 6 6-6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11.2v5"/><circle cx="12" cy="7.9" r=".5" fill="currentColor"/>',
    screen: '<rect x="3" y="4.5" width="18" height="12" rx="1.8"/><path d="M8.5 20h7M12 16.5V20"/>',
    download: '<path d="M12 4v11M7.5 10.8L12 15.3l4.5-4.5M5 19.5h14"/>',
    bolt: '<path d="M13.2 3L5.5 13.6h5.8L10.4 21l8.1-11h-5.9z"/>',
    lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.2 10.5V8a3.8 3.8 0 017.6 0v2.5"/>',
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v4.5a1.5 1.5 0 01-1.5 1.5h-11A1.5 1.5 0 014 18.5v-11A1.5 1.5 0 015.5 6H10"/>',
    audio: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/>',
    tap: '<rect x="3" y="3" width="18" height="18" rx="1.5"/><circle cx="12" cy="11" r="3.2"/><circle cx="12" cy="11" r="6"/>',
  };
  const icon = (name, cls) => `<svg class="ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name]}</svg>`;

  const SOCIAL = {
    youtube: '<path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.5 15.6V8.4l6.3 3.6-6.3 3.6z"/>',
    x: '<path d="M18.2 2.25h3.3l-7.2 8.26 8.5 11.24h-6.65l-5.2-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.4-6.23zm-1.16 17.52h1.83L7.08 4.13H5.12l11.92 15.64z"/>',
    facebook: '<path d="M24 12.07C24 5.45 18.63.07 12 .07S0 5.45 0 12.07c0 5.99 4.39 10.95 10.13 11.85v-8.38H7.08v-3.47h3.05V9.43c0-3.01 1.79-4.67 4.53-4.67 1.31 0 2.69.23 2.69.23v2.95h-1.52c-1.49 0-1.96.93-1.96 1.87v2.25h3.33l-.53 3.47h-2.8v8.38C19.61 23.03 24 18.06 24 12.07z"/>',
    instagram: '<path d="M12 2.2c3.2 0 3.6 0 4.8.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 3.9 4 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zM12 0C8.7 0 8.3 0 7.1.1 2.7.3.3 2.7.1 7.1 0 8.3 0 8.7 0 12s0 3.7.1 4.9c.2 4.4 2.6 6.8 7 7C8.3 24 8.7 24 12 24s3.7 0 4.9-.1c4.4-.2 6.8-2.6 7-7 .1-1.2.1-1.6.1-4.9s0-3.7-.1-4.9c-.2-4.4-2.6-6.8-7-7C15.7 0 15.3 0 12 0zm0 5.8a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.8a1.4 1.4 0 1 0 0 2.9 1.4 1.4 0 0 0 0-2.9z"/>',
    tiktok: '<path d="M12.53.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>',
  };
  const social = (n) => `<svg class="ic ic--fill" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${SOCIAL[n]}</svg>`;

  const IMG = {
    logo: '<img class="logo-img" src="assets/brand/cinepro-logo.png" alt="CinePro">',
    shield: '<img src="assets/brand/secure-checkout.svg" alt="" width="20" height="20">',
    apple: '<img class="pay-logo pay-logo--apple" src="assets/brand/applepay-logo.svg" alt="Apple Pay">',
    paypal: '<img class="pay-logo pay-logo--paypal" src="assets/brand/paypal-logo.svg" alt="PayPal">',
    gcash: '<img class="pay-logo pay-logo--gcash" src="assets/brand/gcash-logo.svg" alt="GCash" height="18">',
  };
  const BRANDS4 = ['amex', 'mastercard', 'maestro', 'banco'];
  const BRANDS5 = BRANDS4.concat('cb');
  const brandsFor = (m) => (REG().brands || {})[m] || [];
  const cardBrands = () => (brandsFor('card').length ? brandsFor('card') : BRANDS5);  // single "credit or debit" form
  const hasGcash = () => (REG().wallets || []).includes('gcash');
  const splitPay = () => !!REG().methods;   // Brazil / Mexico: separate credit / debit (and NuPay) instead of wallets
  const brandRow = (list) =>
    `<div class="brands" aria-hidden="true">${list.map((b) => `<img src="assets/brand/card-${b}.svg" alt="">`).join('')}</div>`;

  /* ------------------------------------------------------------------ state */
  const KEY = 'cp_state_v1';
  const TEST = { email: 'andrewcustomer@email.com', password: 'Passw0rd-demo1', first: 'Andrew', last: 'Customer' };
  const TEST_CARD = { name: 'Alex', number: '4012 0010 3714 1112', exp: '02/29', cvv: '244', zip: '32003', state: 'FL', cpf: '123.456.789-09' };
  const blankCard = () => ({ name: '', number: '', exp: '', cvv: '', zip: '', state: '', cpf: '' });

  function freshState(flow, region) {
    const s = {
      flow: flow || null,
      region: regionOf(region).id,
      countryChosen: !!flow, // the menu shows the country picker until a country has been chosen
      planTab: regionOf(region).defaultTab || 'monthly',
      planId: null,
      addon: false,
      billing: 'monthly',
      email: '', email2: '', password: '', first: '', last: '',
      card: blankCard(),
      wallet: { zip: '', state: '' },
      nupay: { kind: 'credit', cpf: '' },
      openMethod: null,
      dueOpen: false,
      tip: null,
      errors: {},
      moreMonthly: false, // UK: "See More Monthly Plans" expanded
      sheet: null, // null | 'apple' | 'paypal' | 'processing' | 'nupay'
      paypalEmail: '',
      pendingMethod: null,
      returnTo: null,
    };
    if (params.get('prefill') === '1') {
      s.email = s.email2 = TEST.email; s.first = TEST.first; s.last = TEST.last; s.password = TEST.password;
    }
    return s;
  }
  let S = (function () {
    // A ?region= link always wins; otherwise carry on with the region saved for this tab.
    // Merge over defaults so a session saved by an older version never leaves a field undefined.
    const wanted = params.get('region') ? params.get('region').toLowerCase() : null;
    const wantedOk = wanted && CP.REGIONS[wanted] && CP.REGIONS[wanted].available ? wanted : null;
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY));
      if (saved && (!wantedOk || wantedOk === saved.region)) return Object.assign(freshState(null, saved.region), saved);
    } catch (e) { /* fall through */ }
    const s = freshState(null, wantedOk || 'us');
    if (wantedOk) s.countryChosen = true;
    return s;
  })();
  // Never persist passwords or card details, even in sessionStorage.
  const save = () => {
    try {
      const copy = JSON.parse(JSON.stringify(S));
      copy.password = '';
      copy.card = blankCard();
      copy.nupay = { kind: (S.nupay && S.nupay.kind) || 'credit', cpf: '' };
      copy.paypalEmail = '';
      copy.errors = {};
      copy.sheet = null;
      sessionStorage.setItem(KEY, JSON.stringify(copy));
    } catch (e) { /* ignore */ }
  };

  /* ------------------------------------------------------------------ pricing */
  const round2 = (n) => Math.round(n * 100) / 100;
  function allPlans() { return REG().bundles.concat(REG().plans); }
  function currentPlan() { return allPlans().find((p) => p.id === S.planId) || REG().plans[REG().defaultPlanIndex]; }
  // Annual upsell (toggle on review/payment cards, Monthly/Yearly radios on the pay page).
  // Brazil: only for people who picked a monthly plan; someone who already chose Annual installments is not upsold.
  const upsellOn = () => !REG().noBillingSwitch && !(REG().upsellMonthlyOnly && S.planTab === 'yearly');
  const isYearly = () => S.billing === 'yearly';
  const instN = () => REG().installments;               // 12 in Brazil (yearly = monthly installments), 0 = yearly paid up front
  const isInst = () => isYearly() && instN() > 0;
  const cyc = () => (isYearly() && !instN() ? 'year' : 'month');
  const pre = () => (isInst() && !REG().noInstPrefix ? instN() + 'x ' : '');   // "12x " in front of an installment price
  // Price shown for one plan in a billing cycle: monthly price, yearly price, or one installment
  const planCyclePrice = (plan, yearly) => (!yearly ? plan.monthly : instN() ? plan.installment : plan.yearlyPrice != null ? plan.yearlyPrice : CP.yearly(plan.monthly));
    function calc() {
    const plan = currentPlan();
    const addon = REG().addon && S.addon ? REG().addon : null;
    const planPrice = planCyclePrice(plan, isYearly());
    const addonPrice = addon ? (isYearly() && !addon.monthlyOnly ? CP.yearly(addon.monthly) : addon.monthly) : 0;
    const due = round2(planPrice + addonPrice); // with installments this is the first installment
    // a monthly-only add-on is billed separately, so it is not part of the annual commitment
    const yearlyTotal = isYearly() ? (instN() ? plan.yearlyTotal : due) : null;
    // Yearly saving = 12 months at the monthly price minus what the year actually costs
    const monthlyTotal = plan.monthly + (addon && !addon.monthlyOnly ? addon.monthly : 0);
    const saved = isYearly() ? Math.max(0, round2(monthlyTotal * 12 - yearlyTotal)) : 0;
    return { plan, addon, planPrice, addonPrice, due, yearlyTotal, saved };
  }
  // "12x R$34,90/month" or, with a monthly-only add-on, "12x R$34,90/month + TNT Sports R$59,90/month"
  const instLine = (c) => `${REG().noInstPrefix ? '' : instN() + 'x '}${money(c.planPrice)}/month${c.addon ? ` + ${c.addon.name} ${money(c.addonPrice)}/month` : ''}`;
  // Full price for a year on the current plan (what the "pay yearly" switch offers): total annual price, or the up-front yearly price, plus a yearly add-on
  const yearlyAmount = () => {
    const c = calc();
    const plan = c.plan;
    const addon = REG().addon && S.addon ? REG().addon : null;
    const base = instN() ? plan.yearlyTotal : planCyclePrice(plan, true);
    return round2(base + (addon && !addon.monthlyOnly ? CP.yearly(addon.monthly) : 0));
  };
  // "Save N%" on the yearly option: computed when the plan has its own yearly price, otherwise the standard 20%
  const savePct = () => { const p = currentPlan(); if (REG().savePct) return REG().savePct; return p.yearlyPrice != null ? Math.round((1 - p.yearlyPrice / (p.monthly * 12)) * 100) : 20; };
  const savedTag = () => {
    const c = calc();
    return isYearly() && c.saved > 0 ? `<span class="saved-tag">Saved ${money(c.saved)}</span>` : '';
  };
  const dueLabel = () => { const c = calc(); return c.plan.short + (c.addon ? ' + ' + c.addon.name : ''); };
  // "12-month commitment. Interest-free. Total annual price: R$418,80."
  const commitNote = () => (isInst() && REG().commitText ? REG().commitText : isInst() ? `${instN()}-month commitment. Interest-free. Total annual price: ${money(calc().yearlyTotal)}.` : '');
  const renewal = () => {
    const c = calc();
    const tax = REG().taxNote;
    if (instN()) {
      return isYearly()
        ? `each year at the then-current yearly price (now ${instN()}x ${money(c.planPrice)}/month, total annual price ${money(c.yearlyTotal)}${tax}${c.addon ? `, plus ${c.addon.name} at ${money(c.addonPrice)}/month` : ''})`
        : `each month at the then-current monthly price (now ${money(c.due)}/month${tax})`;
    }
    return isYearly()
      ? `each year at the then-current yearly price (now ${money(c.due)}/year${tax})`
      : `each month at the then-current monthly price (now ${money(c.due)}/month${tax})`;
  };
  // lead: 'Pay' for payment screens, 'Continue' for the review screen
  const legalCore = (lead) => {
    const l = lead === 'Continue' ? 'By continuing,' : lead === 'GCash' ? 'By selecting “Pay Now (GCash),”' : 'By selecting “Pay Now,”';
    const tail = instN() || REG().cancelBefore ? ' on a recurring basis unless you cancel before your next billing period.' : ' on a recurring basis until you cancel.';
    return `${l} you agree that your subscription will automatically renew ${renewal()}${tail}`;
  };
  const legalShort = () => legalCore('Pay');
  const legalLong = () => `${legalShort()} To cancel, go to Settings &gt; Subscription. If you cancel before a renewal, you’ll have access until the next billing period.`;
  // Brazil: card screens show the long wording, as in the design
  const commitLegal = () => {
    const c = calc();
    return `By selecting “Pay Now,” you agree that you are subscribing to a ${instN()}-month commitment. This plan will automatically renew every ${instN()} months at the then-current price (now ${money(c.yearlyTotal)}${REG().taxNote} payable in ${instN()} consecutive monthly payments, each ${money(c.planPrice)}/month${REG().taxNote}${c.addon ? `, plus ${c.addon.name} at ${money(c.addonPrice)}/month` : ''}) on a recurring basis until you cancel. To cancel, go to Settings &gt; Subscription. If you cancel before this plan renews, you’ll continue to be charged on a monthly basis and have access until your subscription expires at the end of your ${instN()}-month commitment. No refunds or credit for partial billing periods.`;
  };
  const legalCard = () => (REG().commitLegal && isInst() ? commitLegal() : instN() || REG().cancelBefore ? legalLong() : legalShort());
  const legalGcash = () => `${legalCore('GCash')} To cancel, go to Settings &gt; Subscription. If you cancel before a renewal, you’ll have access until the next billing period.`;
  const nupayLegal = (variant) => variant === 'page'
    ? `<span class="legal__small">If your NuPay credit or debit account is unavailable for this or any future subscription payments, CinePro may switch to the available account on file to process payment.</span> By selecting “Pay Now” you agree that your subscription will automatically renew ${renewal()} on a recurring basis until you cancel. To cancel, go to Settings &gt; Subscription.`
    : `<span class="legal__small">If you do not have sufficient funds in your selected account for this or future payments, NuPay will switch to your credit or debit account on file.</span><br><b>By selecting “Pay Now”, you accept our Terms of Use. You agree to immediate performance of the agreement and you hereby agree that there is no right of withdrawal once the agreement has been performed.</b>`;

  /* ------------------------------------------------------------------ shared building blocks */
  function header(right) {
    let r = '';
    if (right === 'home') {
      r = `<button type="button" class="link-btn link-btn--plain" data-action="noop" data-label="Sign In">Sign In</button>
           <button type="button" class="btn btn--sm" data-action="home-cta" data-tab="default" data-label="Sign Up (header)">Sign Up</button>`;
    } else if (right === 'signin') {
      r = `<button type="button" class="link-btn link-btn--plain" data-action="noop" data-label="Sign In">Sign In</button>`;
    }
    return `<header class="site-header">
      <button type="button" class="logo-btn" data-action="logo" data-label="CinePro logo" aria-label="CinePro">${IMG.logo}</button>
      <div class="site-header__right">${r}</div>
    </header>`;
  }

  function footer() {
    const links = ['Audio Description', 'Accessibility', 'Privacy Policy', 'Terms of Use', 'Ad Choices', 'Do Not Sell or Share My Personal Information', 'Info', 'Help'];
    return `<footer class="footer">
      <div class="social">${['youtube', 'x', 'facebook', 'instagram', 'tiktok'].map((n) =>
        `<button type="button" class="social__btn" data-action="noop" data-label="social ${n}" aria-label="${n === 'x' ? 'X (Twitter)' : n[0].toUpperCase() + n.slice(1)}">${social(n)}</button>`).join('')}</div>
      <nav class="footer__links" aria-label="Footer">${links.map((l) => `<button type="button" class="footer__link" data-action="noop" data-label="${esc(l)}">${esc(l)}</button>`).join('')}</nav>
      <p class="footer__copy">© 2026 Cinepro, LLC. All rights reserved.</p>
    </footer>`;
  }

  const titleBlock = (t, s) => `<div class="title-block"><h1 class="title" tabindex="-1">${t}</h1>${s ? `<p class="subtitle">${s}</p>` : ''}</div>`;

  function field(o) {
    const id = fieldId(o.bind);
    const err = S.errors[o.bind];
    const val = getPath(S, o.bind) || '';
    const tipOpen = o.info && S.tip === o.info;
    const describedBy = [err ? id + '-err' : '', o.hint ? id + '-hint' : '', tipOpen ? id + '-tip' : ''].filter(Boolean).join(' ');
    return `<div class="field${err ? ' field--error' : ''}">
      <div class="field__label">
        <label for="${id}">${o.label}</label>
        ${o.info ? `<button type="button" class="info-btn" data-action="tip" data-tip="${o.info}" data-label="info: ${esc(o.label)}" aria-label="More info: ${esc(o.label)}" aria-expanded="${tipOpen}">${icon('info')}</button>` : ''}
      </div>
      ${tipOpen ? `<p class="field__tip" id="${id}-tip">${TIPS[o.info]}</p>` : ''}
      <input class="input" id="${id}" name="${o.bind}" type="${o.type || 'text'}" value="${esc(val)}"
        ${o.placeholder ? `placeholder="${esc(o.placeholder)}"` : ''} ${o.autocomplete ? `autocomplete="${o.autocomplete}"` : 'autocomplete="off"'}
        ${o.inputmode ? `inputmode="${o.inputmode}"` : ''} ${o.maxlength ? `maxlength="${o.maxlength}"` : ''}
        ${o.fmt ? `data-fmt="${o.fmt}"` : ''} data-bind="${o.bind}" ${err ? 'aria-invalid="true"' : ''} ${describedBy ? `aria-describedby="${describedBy}"` : ''}>
      ${o.hint ? `<p class="field__hint" id="${id}-hint">${o.hint}</p>` : ''}
      ${err ? `<p class="field__error" id="${id}-err" role="alert">${esc(err)}</p>` : ''}
    </div>`;
  }
  const TIPS = {
    cvv: 'The 3-digit code on the back of your card (4 digits on the front for American Express).',
    zip: 'The ZIP code of the billing address for this payment method.',
  };

  function stateSelect(bind, label) {
    const id = fieldId(bind);
    const err = S.errors[bind];
    const val = getPath(S, bind) || '';
    return `<div class="field${err ? ' field--error' : ''}">
      <div class="field__label"><label for="${id}">${label || 'State'}</label></div>
      <div class="select">
        <select class="input" id="${id}" name="${bind}" data-bind="${bind}" autocomplete="address-level1" ${err ? 'aria-invalid="true"' : ''}>
          <option value="" ${val ? '' : 'selected'} disabled>Select your state</option>
          ${CP.STATES.map(([c, n]) => `<option value="${c}" ${val === c ? 'selected' : ''}>${n}</option>`).join('')}
        </select>
        ${icon('chevron', 'select__chev')}
      </div>
      ${err ? `<p class="field__error" id="${id}-err" role="alert">${esc(err)}</p>` : ''}
    </div>`;
  }

  const cpfField = (bind) => field({ bind, label: 'CPF', inputmode: 'numeric', fmt: 'cpf', maxlength: 14 });

  const cardFields = (cvvLabel) => `
    ${field({ bind: 'card.name', label: 'Name on Card', autocomplete: 'cc-name' })}
    ${field({ bind: 'card.number', label: 'Card Number', autocomplete: 'cc-number', inputmode: 'numeric', fmt: 'card', maxlength: 23 })}
    <div class="field-pair">
      ${field({ bind: 'card.exp', label: 'Expiration Date', placeholder: 'MM/YY', autocomplete: 'cc-exp', inputmode: 'numeric', fmt: 'exp', maxlength: 5 })}
      ${field({ bind: 'card.cvv', label: cvvLabel || (splitPay() ? 'Security Code (CVV)' : 'CVV'), autocomplete: 'cc-csc', inputmode: 'numeric', fmt: 'cvv', maxlength: 4, info: 'cvv' })}
    </div>
    ${REG().idField === 'cpf' ? cpfField('card.cpf') : REG().idField === 'none' ? '' : `<div class="field-pair">
      ${field({ bind: 'card.zip', label: 'Billing ZIP code', autocomplete: 'postal-code', inputmode: 'numeric', fmt: 'zip', maxlength: 5, info: 'zip' })}
      ${stateSelect('card.state', 'State')}
    </div>`}`;

  const walletFields = () => REG().idField === 'none' ? '' : `
    <div class="field-pair">
      ${field({ bind: 'wallet.zip', label: 'Billing ZIP code', autocomplete: 'postal-code', inputmode: 'numeric', fmt: 'zip', maxlength: 5, info: 'zip' })}
      ${stateSelect('wallet.state', 'State')}
    </div>`;

  const switchEl = (id, label, checked, action) =>
    `<button type="button" class="switch" role="switch" id="${id}" aria-checked="${checked}" data-action="${action}" data-label="${label}" data-key="${action}"><span class="switch__knob"></span></button>`;

  /* order summary rows */
  function planRows(editable) {
    const c = calc();
    const edit = (action, key) => (editable ? `<button type="button" class="link-btn" data-action="${action}" data-label="Edit ${key}">Edit</button>` : '');
    return `<div class="sum-block">
        <div class="sum-head"><h2>Your Plan</h2>${edit('edit-plan', 'plan')}</div>
        <div class="sum-row"><span>${esc(c.plan.name)}</span><span>${pre()}<b>${money(c.planPrice)}</b> /${cyc()}</span></div>
        ${isInst() ? `<p class="fine fine--commit">${commitNote()}</p>` : ''}
      </div>
      ${c.addon ? `<div class="sum-block">
        <div class="sum-head"><h2>Your Add-Ons</h2>${edit('edit-addon', 'add-ons')}</div>
        <div class="sum-row"><span>${c.addon.name}</span><span><b>${money(c.addonPrice)}</b> /${cyc()}</span></div>
      </div>` : ''}`;
  }

  /* ------------------------------------------------------------------ screens */
  const SCREENS = {};

  /* ---- menu (the research entry point from Figma "01MAIN"): country first, then the flows ---- */
  const researchLogo = '<span class="research-logo" role="img" aria-label="CinePro"><img src="assets/menu/research-logo.png" alt=""></span>';

  const flag = (id) => `<img class="flag" src="assets/flags/${id}.svg" alt="" width="24" height="16">`;
  function countryPicker() {
    return `<div class="page page--menu">
      <main class="main main--menu main--country">
        ${researchLogo}
        <div class="country">
          <h1 class="country__title" tabindex="-1">Select Country</h1>
          <div class="menu-buttons">
            ${CP.REGION_ORDER.filter((id) => !CP.REGIONS[id].hidden).map((id) => {
              const r = CP.REGIONS[id];
              return r.available
                ? `<button type="button" class="menu-btn" data-action="select-country" data-region="${id}" data-label="country: ${esc(r.name)}">${flag(id)}${esc(r.name)}</button>`
                : `<button type="button" class="menu-btn menu-btn--off" aria-disabled="true" data-action="country-unavailable" data-label="country: ${esc(r.name)} (not available)"><span class="menu-btn__row">${flag(id)}${esc(r.name)}</span><small>Coming soon</small></button>`;
            }).join('')}
          </div>
        </div>
      </main>
    </div>`;
  }

  SCREENS.menu = () => {
    if (!S.countryChosen) return countryPicker();
    const r = REG();
    return `
    <div class="page page--menu">
      <main class="main main--menu">
        ${researchLogo}
        <div class="menu-intro">
          <img class="tap-icon" src="assets/menu/tap.svg" alt="" width="40" height="48">
          <h1 class="menu-title" tabindex="-1">How to use this prototype</h1>
          <div class="menu-copy">
            <ul class="menu-list">
              <li><b>Lost or stuck?</b> Tap the CinePro logo at any point to come back to this menu.</li>
              <li>Creating an account: You don’t need a real email. Any made-up address works, like <b>test@example.com.</b></li>
              <li><b>Payment:</b> You don’t need a real card. ${r.payTip}</li>
            </ul>
            <p class="menu-note"><span aria-hidden="true">🔒</span> This is a prototype, so nothing you enter is saved. We record which screens you visit and what you tap, to improve the design.</p>
          </div>
        </div>
        <div class="menu-buttons">
          ${Object.values(CP.FLOWS).map((f) => `<button type="button" class="menu-btn" data-action="start-flow" data-flow="${f.id}" data-label="${f.label}">${f.label}</button>`).join('')}
        </div>
        <p class="menu-country">Country: ${flag(r.id)}<b>${esc(r.name)}</b> · <button type="button" class="link-btn link-btn--inline" data-action="change-country" data-label="Change country">Change</button></p>
      </main>
    </div>`;
  };

  /* ---- home ---- */
  SCREENS.home = () => `
    <div class="page page--home">
      <div class="hero" aria-hidden="true"></div>
      ${header('home')}
      <main class="main main--home">
        <div class="home-copy">
          <h1 class="home-title" tabindex="-1">Must-see series, movies &amp; more.</h1>
          <p class="home-lead">Choose an Cinepro plan or bundle to start streaming.</p>
        </div>
        <div class="offers">
          <section class="offer" aria-label="Cinepro plans">
            <div class="offer__logo">${IMG.logo}</div>
            <p class="offer__from">Plans start at<br><span class="offer__price">${money(Math.min(...REG().plans.map((p) => p.monthly)))}</span> <span class="offer__per">/month</span></p>
            <button type="button" class="btn btn--sm" data-action="home-cta" data-tab="default" data-label="Sign Up Now">Sign Up Now</button>
          </section>
          ${REG().homeOffers ? `<section class="offer" aria-label="Bundle">
            <div class="offer__logo offer__logo--bundle"><img src="assets/brand/reel-plus.svg" alt="Reel+"> ${IMG.logo}</div>
            <p class="offer__from">Plans start at<br><span class="offer__price">$20.99</span> <span class="offer__per">/month</span></p>
            <button type="button" class="btn btn--sm btn--quiet" data-action="home-cta" data-tab="bundles" data-label="Get the Bundle">Get the Bundle</button>
          </section>` : ''}
        </div>
        ${REG().homeOffers ? `<p class="legal legal--home">U.S. only. Must be 18+. Available only for direct-billed purchases via Reel+, and Cinepro. Access content from each service separately. Content, feature and device compatibility vary by service. For details, including info on billing and cancellation, visit the <button type="button" class="link-btn link-btn--inline" data-action="noop" data-label="Help Center">Cinepro Help Center</button>. Use of Reel+, and Cinepro subject to their respective terms and conditions, see each of <button type="button" class="link-btn link-btn--inline" data-action="noop" data-label="Reel+ Subscriber Agreement">Reel+ Subscriber Agreement</button>, and <button type="button" class="link-btn link-btn--inline" data-action="noop" data-label="Cinepro Terms of Use">Cinepro Terms of Use</button>. ©2026 Reel+ and its related entities. Cinepro ©2026 Home Box Office, Inc.</p>` : `<p class="legal legal--home">Available in ${esc(REG().fullName || REG().name)}. Must be 18+. For details, including info on billing and cancellation, visit the <button type="button" class="link-btn link-btn--inline" data-action="noop" data-label="Help Center">Cinepro Help Center</button>. Use of Cinepro is subject to the <button type="button" class="link-btn link-btn--inline" data-action="noop" data-label="Cinepro Terms of Use">Cinepro Terms of Use</button>. Cinepro ©2026 Home Box Office, Inc.</p>`}
        ${REG().homeOffers ? `<p class="legal legal--home">By signing up for this bundle, Cinepro will share your email address &amp; subscription details with Reel+ for eligibility, marketing, and other purposes. For more info about your choices, see the <button type="button" class="link-btn link-btn--inline" data-action="noop" data-label="Privacy Center">Privacy Center</button></p>` : ''}
        <section class="rails" aria-label="Featured">
          <h2 class="rails__lead">Iconic series, hit movies, fresh originals, family favorites, breaking news, and live sports and news.</h2>
          <div class="rails__rows">${CP.RAILS.map((r) => `<div class="rail"><h3>${esc(r.label)}</h3><div class="rail__row">${r.items.map((i) => `<div class="tile"><div class="tile__img"></div><span>${esc(i)}</span></div>`).join('')}</div></div>`).join('')}</div>
        </section>
      </main>
      ${footer()}
    </div>`;

  /* ---- plans ---- */
  function planCard(p, tab) {
    const selected = S.planId === p.id;
    const yearly = tab === 'yearly';
    const inst = yearly && instN() > 0;
    const price = planCyclePrice(p, yearly);
    const saver = REG().saverBadge && inst && p.installment != null ? 'Save ' + money(round2(p.monthly - p.installment)).replace('.00', '') + '/month for 1 year' : null;
    const badge = saver || (p.badge && (!p.badgeTab || p.badgeTab === tab) ? p.badge : null);
    const per = yearly && !instN() ? 'year' : 'month';
    return `<button type="button" class="plan-card${selected ? ' is-selected' : ''}" role="radio" aria-checked="${selected}" data-action="select-plan" data-id="${p.id}" data-label="plan: ${esc(p.name)}">
      ${badge ? `<span class="badge-commerce">${esc(badge)}</span>` : ''}
      <span class="plan-card__info" aria-hidden="true">${icon('info')}</span>
      <span class="plan-card__body">
        ${p.kind === 'bundle' ? `<span class="bundle-logo"><img src="assets/brand/${p.partner || 'reel-plus'}.svg" alt="${p.partner === 'viu' ? 'Viu' : 'Reel+'}"> ${IMG.logo}</span>` : ''}
        <span class="plan-card__name">${esc(p.name)}</span>
        <span class="plan-card__price">${inst && !REG().noInstPrefix ? instN() + 'x ' : ''}<b>${money(price)}</b> <span>/${per}</span></span>
        ${inst ? `<span class="plan-card__note">${REG().commitText || `${instN()}-month commitment. Interest-free. Total annual price: ${money(p.yearlyTotal)}.`}</span>` : ''}
        <span class="plan-card__bullets">${p.bullets.map(([ic, t]) => `<span class="bullet">${icon(ic)}<span>${esc(t)}</span></span>`).join('')}</span>
        ${p.thumbs ? `<span class="thumbs" aria-hidden="true"><i></i><i></i><i></i><i></i></span>` : ''}
      </span>
    </button>`;
  }

  SCREENS.plans = () => {
    const r = REG();
    const tab = r.tabs.some((t) => t.id === S.planTab) ? S.planTab : r.defaultTab;
    let list = tab === 'bundles' ? r.bundles : r.plans;
    // UK: the Saver tab only lists plans that have a Saver price; the Monthly tab hides some plans until "See More"
    if (tab === 'yearly' && instN() > 0) list = list.filter((p) => p.installment != null);
    const hasMore = tab === 'monthly' && list.some((p) => p.more);
    if (hasMore && !S.moreMonthly) list = list.filter((p) => !p.more);
    const tabBtn = (t) => `<button type="button" role="tab" class="tab${tab === t.id ? ' is-active' : ''}" aria-selected="${tab === t.id}" data-action="plan-tab" data-tab="${t.id}" data-label="tab: ${esc(t.label)}">${esc(t.label)}${t.badge ? `<span class="badge-mini">${esc(t.badge)}</span>` : ''}</button>`;
    return `<div class="page page--plans">
      ${header()}
      <main class="main main--wide">
        ${titleBlock('Choose Your Plan', r.plansSubtitle)}
        <div class="tabs" role="tablist" aria-label="Billing options">
          ${r.tabs.map(tabBtn).join('')}
        </div>
        <div class="plan-grid plan-grid--${list.length > 2 ? 3 : list.length}${r.hscroll ? ' plan-grid--scroll' : ''}" role="radiogroup" aria-label="Plans">${list.map((p) => planCard(p, tab)).join('')}</div>
        ${hasMore ? `<p class="more-plans"><button type="button" class="link-btn" data-action="toggle-more" data-label="${S.moreMonthly ? 'See Fewer Plans' : 'See More Monthly Plans'}">${S.moreMonthly ? 'See Fewer Plans' : 'See More Monthly Plans'}</button></p>` : ''}
        ${tab === 'yearly' && r.noNoteLink ? `<p class="more-plans"><button type="button" class="link-btn" data-action="see-monthly" data-label="See More Monthly Plans">See More Monthly Plans</button></p>` : ''}
        ${r.studentLink ? `<p class="student">Student? <button type="button" class="link-btn link-btn--inline" data-action="noop" data-label="Student discount">Get the Cinepro Student Discount</button></p>` : ''}
      </main>
      ${S.planId ? `<div class="sticky-bar">
        <div class="sticky-bar__inner">
          <p class="fine">${(r.plansNotes && r.plansNotes[tab]) || r.plansNote}${r.noNoteLink ? '' : ` <button type="button" class="link-btn link-btn--inline" data-action="noop" data-label="cinepro.com/information">cinepro.com/information</button>`}</p>
          <button type="button" class="btn" data-action="plans-continue" data-label="Continue">Continue</button>
        </div></div>` : ''}
      ${footer()}
    </div>`;
  };

  /* ---- add-ons ---- */
  SCREENS.addons = () => {
    const c = calc();
    const on = S.addon;
    const ad = REG().addon;
    if (ad.monthlyOnly) { // Brazil: TNT Sports
      return `<div class="page page--addons">
      ${header()}
      <main class="main">
        ${titleBlock('Add to Your Plan', 'Get the most out of your Cinepro plan with add-ons.')}
        <section class="card card--summary" aria-label="Your base plan">
          <div class="sum-head"><h2>Your Base Plan</h2><button type="button" class="link-btn" data-action="edit-plan" data-label="Edit plan">Edit</button></div>
          <div class="sum-row sum-row--muted"><span>${esc(c.plan.name)}</span><span>${pre()}<b>${money(c.planPrice)}</b> /month</span></div>
        </section>
        <h2 class="section-label">Add-Ons Available</h2>
        <button type="button" class="addon-card${on ? ' is-selected' : ''}" role="checkbox" aria-checked="${on}" data-action="toggle-addon" data-label="add-on: ${esc(ad.name)}" data-key="addon">
          <span class="addon-card__head">
            <span class="addon-card__name">${esc(ad.name)}</span>
            <span class="addon-card__price"><b>${money(ad.monthly)}</b> /month</span>
            <span class="checkbox${on ? ' is-on' : ''}" aria-hidden="true">${icon('check')}</span>
          </span>
          <span class="addon-card__list">${ad.bullets.map((t) => `<span>${esc(t)}</span>`).join('')}</span>
          <span class="addon-card__logos" aria-hidden="true">${ad.logos.map((t) => `<i>${esc(t)}</i>`).join('')}</span>
        </button>
        <p class="fine fine--block">${ad.note} <button type="button" class="link-btn link-btn--inline" data-action="noop" data-label="${esc(ad.noteLink)}">${esc(ad.noteLink)}</button>.</p>
        <button type="button" class="btn btn--block" data-action="addons-continue" data-label="Continue">Continue</button>
      </main>
      ${footer()}
    </div>`;
    }
    const bullets = [
      'Share with someone who doesn’t live with you',
      'Extra Members have their own accounts and passwords',
      'Stream from 1 profile on 1 device at a time',
      'Enjoy all other benefits of your base plan, including video quality and downloads, as applicable',
    ];
    return `<div class="page page--addons">
      ${header()}
      <main class="main">
        ${titleBlock('Add to Your Plan', 'Get the most out of your subscription with add-ons.')}
        <section class="card card--summary" aria-label="Your plan">
          <div class="sum-head"><h2>Your Plan</h2><button type="button" class="link-btn" data-action="edit-plan" data-label="Edit plan">Edit</button></div>
          <div class="sum-row sum-row--muted"><span>${esc(c.plan.name)}</span><span><b>${money(c.planPrice)}</b> /${cyc()}</span></div>
        </section>
        <h2 class="section-label">Available Add-Ons</h2>
        <button type="button" class="addon-card${on ? ' is-selected' : ''}" role="checkbox" aria-checked="${on}" data-action="toggle-addon" data-label="add-on: Extra Member" data-key="addon">
          <span class="plan-card__info" aria-hidden="true">${icon('info')}</span>
          <span class="addon-card__head">
            <span class="checkbox${on ? ' is-on' : ''}" aria-hidden="true">${icon('check')}</span>
            <span class="addon-card__name">${CP.ADDON.name}</span>
            <span class="addon-card__price"><b>${money(isYearly() ? CP.yearly(CP.ADDON.monthly) : CP.ADDON.monthly)}</b> /${cyc()}</span>
          </span>
          <span class="plan-card__bullets">${bullets.map((t) => `<span class="bullet">${icon('check')}<span>${esc(t)}</span></span>`).join('')}</span>
          <span class="fine">Add up to 1 Extra Member to your base plan. Extra Members must be 18+ and reside in the same country as the base plan subscriber. Only adult profiles can be transferred to Extra Members.</span>
        </button>
        <p class="fine fine--block">Plans and add-ons may be billed separately and have different billing dates. See <button type="button" class="link-btn link-btn--inline" data-action="noop" data-label="cinepro.com/information">cinepro.com/information</button></p>
        <button type="button" class="btn btn--block" data-action="addons-continue" data-label="Continue">Continue</button>
      </main>
      ${footer()}
    </div>`;
  };

  /* ---- start (email) ---- */
  SCREENS.start = () => `
    <div class="page page--form">
      ${header()}
      <main class="main">
        ${titleBlock('Get Started', 'Enter your email address to get started. If you’re already a Cinepro subscriber, enter the email associated with that account.')}
        <form class="form" data-form="start" novalidate>
          ${field({ bind: 'email', label: 'Email Address', type: 'email', autocomplete: 'email', inputmode: 'email' })}
          <button type="submit" class="btn btn--block" data-label="Continue">Continue</button>
        </form>
        <p class="help">Need help? <button type="button" class="link-btn link-btn--inline" data-action="noop" data-label="Visit the help center">Visit the help center ${icon('external', 'ic--inline')}</button></p>
      </main>
      ${footer()}
    </div>`;

  /* ---- create account ---- */
  SCREENS.create = () => `
    <div class="page page--form page--create">
      ${header('signin')}
      <main class="main">
        ${titleBlock('Create Account', 'You’ll use your email to sign in to Cinepro.')}
        <form class="form" data-form="create" novalidate>
          ${field({ bind: 'email', label: 'Email Address', type: 'email', autocomplete: 'email', inputmode: 'email' })}
          ${field({ bind: 'email2', label: 'Confirm Email Address', type: 'email', autocomplete: 'off', inputmode: 'email' })}
          ${field({ bind: 'password', label: 'Password', type: 'password', autocomplete: 'new-password' })}
          ${field({ bind: 'first', label: 'First Name', autocomplete: 'given-name' })}
          ${field({ bind: 'last', label: 'Last Name', autocomplete: 'family-name' })}
          <p class="legal">By selecting Create Account, you agree to our <button type="button" class="link-btn link-btn--inline" data-action="noop" data-label="Terms of Use">Terms of Use</button> and acknowledge you have read our <button type="button" class="link-btn link-btn--inline" data-action="noop" data-label="Privacy Policy">Privacy Policy</button>. You also agree to receive ads and offers from Cinepro and our <button type="button" class="link-btn link-btn--inline" data-action="noop" data-label="Affiliates">Affiliates</button>. To opt out or learn more about your rights and choices, see the Privacy Policy.</p>
          <button type="submit" class="btn btn--block" data-label="Create Account">Create Account</button>
        </form>
      </main>
      ${footer()}
    </div>`;

  /* ---- UK: "Important information about your subscription" (replaces the short legal text) ---- */
  const legalP = (html) => (REG().infoBlock ? '' : `<p class="legal legal--pay">${html}</p>`);
  function infoBlock(o) {
    const c = calc();
    const saver = isInst();
    const base = money(c.due);
    const minAmt = saver ? `${money(round2(c.due * instN()))} (${instN()} monthly payments of ${base})` : base;
    const renew = saver
      ? `<b>${instN()}-month minimum term:</b> Your subscription has a ${instN()}-month minimum term, paid in monthly instalments. After the minimum term ends it moves to the rolling Monthly plan at the then-current price and auto-renews monthly unless you cancel. If you cancel during the minimum term, all monthly instalments remain payable. The minimum amount you will pay is ${minAmt}.`
      : `<b>Auto-renews monthly:</b> Your subscription automatically renews each month unless you cancel before renewal. You will continue to be charged until cancellation. Cancel at any time before your next billing date via your account settings to avoid further charges. The minimum amount you will pay is ${minAmt}.`;
    return `<div class="info-block">
      ${o.heading ? '<h2 class="info-block__title">Important information about your subscription</h2>' : ''}
      ${o.billed ? `<p>You will be billed ${base}/month${saver ? ` for a ${instN()}-month minimum term` : ''}.</p>` : ''}
      <p>${renew}</p>
      <p><b>How to cancel:</b> Go to Settings &gt; Subscription. The minimum amount you will pay is ${minAmt}.</p>
      <p><b>Prices subject to change:</b> We may change the price in accordance with our Terms of Use (due to costs relating to improving our platform; significant changes relating to production, licensing or acquisition costs; costs resulting from events outside of our control; costs associated with legal or regulatory compliance or compliance with a court order; and costs relating to changing market conditions). We will give at least 30 days’ notice before any price change.</p>
      <p><b>You will receive a reminder:</b> 25-30 days before the relevant subscription renewal. If you subscribe through an app store, the timing of your reminder may vary depending on your app store provider.</p>
      <p>By selecting the payment button below and completing your transaction, you (i) request immediate access to your subscription; and acknowledge that you will lose your initial cooling-off right; and (ii) agree to the Terms of Use. Further details on your cooling-off rights and subscription can be found in your full pre-contract information at <button type="button" class="link-btn link-btn--inline" data-action="noop" data-label="Pre-contract information">cinepro.com/pre-contract-information</button>.</p>
    </div>`;
  }

  /* ---- Flow B: review ---- */
  function yearlyCard(opts) {
    // "Save 20% / Pay yearly" toggle + Due Today. opts.collapsible shows the chevron + plan label.
    const c = calc();
    const open = S.dueOpen;
    return `<section class="card card--due" aria-label="Billing">
      ${!upsellOn() ? '' : `<div class="due-save"><h2>Save ${savePct()}%</h2><span class="due-save__toggle"><label for="sw-yearly">${money(yearlyAmount())}/year</label>${switchEl('sw-yearly', 'Pay yearly', isYearly(), 'toggle-yearly')}</span></div>
      <p class="due-save__note">${isInst() || instN() ? `Pay in ${instN()} interest-free monthly installments.` : 'By paying for 12 months upfront today.'}</p>
      <hr class="rule">`}
      ${opts.collapsible
        ? `<button type="button" class="due-row due-row--btn" data-action="toggle-due" aria-expanded="${open}" data-label="Due Today details" data-key="due"><span>Due Today</span><span class="due-row__amt">${savedTag()}${money(c.due)} ${icon('chevron', 'ic--chev' + (open ? ' is-open' : ''))}</span></button>
           <p class="due-sub">${esc(dueLabel())}</p>
           ${isInst() ? `<p class="due-sub">${instLine(c)} · Total annual price: ${money(c.yearlyTotal)}</p>` : ''}
           ${open ? `<div class="due-detail">${planRows(true)}<hr class="rule"><div class="sum-row sum-row--total"><span>Total</span><b>${money(c.due)}</b></div></div>` : ''}`
        : `<div class="due-row"><span>Due Today</span><span class="due-row__amt">${savedTag()}${money(c.due)}</span></div>
           ${isInst() ? `<p class="fine">${instLine(c)} · ${commitNote()}</p>` : ''}
           ${REG().addon ? '<p class="fine">Plans and add-ons may be billed separately and have different billing dates.</p>' : ''}`}
    </section>`;
  }

  SCREENS.review = () => `
    <div class="page page--form page--review">
      ${header()}
      <main class="main">
        ${titleBlock('Confirm Your Purchase', 'Review your subscription and billing details.')}
        <section class="card card--summary" aria-label="Order summary">
          ${planRows(true)}
          ${REG().infoBlock ? infoBlock({}) : `<p class="fine fine--strong"><b>Cancel any time before a renewal.</b><br>You will have access until your next billing period.</p>`}
        </section>
        ${yearlyCard({ collapsible: false })}
      </main>
      <div class="sticky-bar sticky-bar--solid">
        <div class="sticky-bar__inner">
          ${REG().infoBlock ? '' : `<p class="fine">${legalCore('Continue')}</p>`}
          <button type="button" class="btn" data-action="review-continue" data-label="Continue to Payment">Continue to Payment</button>
        </div>
      </div>
      ${footer()}
    </div>`;

  /* ---- Flow A: accordion checkout ---- */
  function accordion(id, title, badgeImg, body) {
    const open = S.openMethod === id;
    return `<section class="acc${open ? ' is-open' : ''}">
      <button type="button" class="acc__head" aria-expanded="${open}" aria-controls="acc-${id}" data-action="accordion" data-method="${id}" data-label="method: ${esc(title)}" data-key="acc-${id}">
        <span class="acc__title">${title}</span>
        <span class="acc__trail"><img src="assets/brand/${badgeImg}.svg" alt="" width="35" height="20">${icon('chevron', 'ic--chev' + (open ? ' is-open' : ''))}</span>
      </button>
      ${open ? `<div class="acc__panel" id="acc-${id}">${body}</div>` : ''}
    </section>`;
  }

  SCREENS.pay = () => (S.flow === 'a' ? payA() : payB());

  /* ---- Brazil payment methods (NuPay, credit card, debit card), shared by Flow A, B and C ---- */
  const nupayKinds = () => ['credit', 'debit'].map((k) => {
    const on = (S.nupay && S.nupay.kind) === k;
    return `<button type="button" class="radio" role="radio" aria-checked="${on}" data-action="nupay-kind" data-value="${k}" data-label="NuPay: ${k}" data-key="nupay-${k}">
      <img src="assets/brand/radio-${on ? 'on' : 'off'}.svg" alt="" width="20" height="20"><span>${k === 'credit' ? 'Credit' : 'Debit'}</span></button>`;
  }).join('');
  const nupayBtnLogo = '<img class="nupay-logo" src="assets/brand/nupay-btn-logo.svg" alt="NuPay" height="20">';
  const nupayIntro = () => `<p class="acc__lead">Use your Nubank account to set up recurring, automatic payments with NuPay.</p>
    <ol class="acc__steps"><li>Enter your CPF to get started</li><li>View payment options (vary by plan)</li><li>Authorize and pay with NuPay</li></ol>
    <div class="radio-row" role="radiogroup" aria-label="NuPay account type">${nupayKinds()}</div>`;
  const payNupayBtn = '<button type="button" class="btn btn--block btn--nupay" data-action="pay-nupay" data-label="Pay Now (NuPay)"><span>Pay Now</span>' + nupayBtnLogo + '</button>';
  const payCardBtn = (m) => `<button type="button" class="btn btn--block" data-action="pay-card" data-method="${m}" data-label="Pay Now (${m} card)">Pay Now</button>`;

  /* ---- Philippines: GCash wallet ---- */
  const payGcashBtn = `<button type="button" class="btn btn--block btn--nupay" data-action="pay-gcash" data-label="Pay Now (GCash)"><span>Pay Now</span>${IMG.gcash}</button>`;
  const gcashLead = 'Continue to GCash to setup your payment method. You will then be redirected back to Cinepro.';
  const gcashBody = () => `<p class="acc__lead">${gcashLead}</p>
    <p class="legal legal--pay">${legalGcash()}</p>${payGcashBtn}
    <p class="encrypted">${icon('lock')} Your payment is encrypted.</p>`;
  const gcashWalletBtn = `<button type="button" class="btn btn--gcash" data-action="wallet-express" data-method="gcash" data-label="GCash button">${IMG.gcash}</button>`;

  function brBody(id) {
    if (id === 'nupay') {
      return `${nupayIntro()}<div class="acc__form">${cpfField('nupay.cpf')}</div>
        <p class="legal legal--pay">${nupayLegal('acc')}</p>${payNupayBtn}`;
    }
    return `${brandRow(brandsFor(id))}<div class="acc__form">${cardFields()}</div>
      <p class="legal legal--pay">${legalCard()}</p>${payCardBtn(id)}
      <p class="encrypted">${icon('lock')} Your payment is encrypted.</p>`;
  }
  const brAccordions = () => `<div class="acc-list">
      ${REG().methods.includes('nupay') ? accordion('nupay', 'NuPay', 'badge-nupay', brBody('nupay')) : ''}
      ${accordion('credit', 'Credit Card', 'badge-card', brBody('credit'))}
      ${accordion('debit', 'Debit Card', 'badge-card', brBody('debit'))}
    </div>`;

  function payA() {
    const c = calc();
    const br = splitPay();
    const bill = (id, label, price, per, badge) => {
      const sel = S.billing === id;
      return `<button type="button" class="bill-card${sel ? ' is-selected' : ''}" role="radio" aria-checked="${sel}" data-action="billing" data-value="${id}" data-label="billing: ${label}">
        ${badge ? `<span class="badge-commerce badge-commerce--right">${badge}</span>` : ''}
        <img src="assets/brand/radio-${sel ? 'on' : 'off'}.svg" alt="" width="26" height="26">
        <span><b>${label}</b><br><span class="bill-card__price">${id === 'yearly' && instN() ? instN() + 'x ' : ''}${money(price)} /${per}</span></span>
      </button>`;
    };
    const card = `${brandRow(cardBrands())}<div class="acc__form">${cardFields()}</div>
      ${legalP(legalCard())}
      <button type="button" class="btn btn--block" data-action="pay-card" data-label="Pay Now (card)">Pay Now</button>
      <p class="encrypted">${icon('lock')} Your payment is encrypted.</p>`;
    const plan = c.plan;
    return `<div class="page page--pay">
      ${header()}
      <main class="main">
        ${titleBlock('Choose How to Pay', REG().payTitle)}
        ${!upsellOn() ? '' : `<div class="bill-grid" role="radiogroup" aria-label="Billing cycle">
          ${bill('monthly', 'Monthly', plan.monthly, 'month')}
          ${bill('yearly', 'Yearly', planCyclePrice(plan, true), instN() ? 'month' : 'year', 'SAVE ' + savePct() + '%')}
        </div>`}
        <section class="card card--summary" aria-label="Order summary">
          ${planRows(true)}
          <hr class="rule">
          <div class="due-row"><span>Due Today</span><span class="due-row__amt">${savedTag()}${money(c.due)}</span></div>
          ${REG().addon ? '<p class="fine">Plans and add-ons may be billed separately and have different billing dates.</p>' : ''}
          <p class="fine fine--strong"><b>Cancel any time before a renewal.</b> You will have access until your next billing period.</p>
        </section>
        ${REG().infoBlock ? `<section class="card card--info" aria-label="Important information">${infoBlock({ heading: true, billed: true })}</section>` : ''}
        <p class="secure secure--left">Secure Checkout ${IMG.shield}</p>
        ${br ? brAccordions() : hasGcash() ? `<div class="acc-list">
          ${accordion('gcash', 'GCash', 'badge-gcash', gcashBody())}
          ${accordion('card', 'Credit or Debit Card', 'badge-card', card)}
        </div>` : `<section class="card card--wallets" aria-label="Quick pay">
          <button type="button" class="btn btn--apple" data-action="wallet-express" data-method="apple" data-label="Apple Pay button">${IMG.apple}</button>
          <button type="button" class="btn btn--paypal" data-action="wallet-express" data-method="paypal" data-label="PayPal button">${IMG.paypal}</button>
        </section>
        <div class="acc-list">
          ${accordion('card', 'Credit or Debit Card', 'badge-card', card)}
        </div>`}
      </main>
      ${footer()}
    </div>`;
  }

  /* ---- Flow B: wallets first, card accordion ---- */
  function payB() {
    const c = calc();
    const br = splitPay();
    const open = S.openMethod === 'card';
    const dueOpen = S.dueOpen;
    return `<div class="page page--pay">
      ${header()}
      <main class="main">
        ${titleBlock('Choose How to Pay', REG().payTitle)}
        <p class="secure secure--left">Secure Checkout ${IMG.shield}</p>
        <section class="card card--due card--due-compact" aria-label="Order summary">
          <button type="button" class="due-row due-row--btn" data-action="toggle-due" aria-expanded="${dueOpen}" data-label="Due Today details" data-key="due"><span>Due Today</span><span class="due-row__amt">${savedTag()}${money(c.due)} ${icon('chevron', 'ic--chev' + (dueOpen ? ' is-open' : ''))}</span></button>
          <p class="due-sub">${esc(dueLabel())}</p>
          ${isInst() && !dueOpen ? `<p class="due-sub">${instLine(c)} · Total annual price: ${money(c.yearlyTotal)}</p>` : ''}
          ${dueOpen ? `<div class="due-detail">${planRows(true)}</div>` : ''}
        </section>
        ${br ? brAccordions() : `<section class="card card--wallets" aria-label="Express checkout">
          ${hasGcash() ? gcashWalletBtn : `<button type="button" class="btn btn--apple" data-action="wallet-express" data-method="apple" data-label="Apple Pay button">${IMG.apple}</button>
          <button type="button" class="btn btn--paypal" data-action="wallet-express" data-method="paypal" data-label="PayPal button">${IMG.paypal}</button>`}
        </section>
        <div class="acc-list">
          <section class="acc${open ? ' is-open' : ''}">
            <button type="button" class="acc__head" aria-expanded="${open}" aria-controls="acc-card" data-action="accordion" data-method="card" data-label="method: Credit or Debit Card" data-key="acc-card">
              <span class="acc__title">Credit or Debit Card</span>
              <span class="acc__trail"><img src="assets/brand/badge-card.svg" alt="" width="35" height="20">${icon('chevron', 'ic--chev' + (open ? ' is-open' : ''))}</span>
            </button>
            ${open ? `<div class="acc__panel" id="acc-card">${brandRow(cardBrands())}<div class="acc__form">${cardFields()}</div>
              ${legalP(legalCard())}
              <button type="button" class="btn btn--block" data-action="pay-card" data-label="Pay Now (card)">Pay Now</button>
              <p class="encrypted">${icon('lock')} Your payment is encrypted.</p></div>` : ''}
          </section>
        </div>`}
      </main>
      ${footer()}
    </div>`;
  }

  /* ---- Flow C: method picker + dedicated pages ---- */
  SCREENS.method = () => {
    const br = splitPay();
    return `
    <div class="page page--pay">
      ${header()}
      <main class="main">
        ${titleBlock('Choose How to Pay', REG().payTitle)}
        <p class="secure">Secure Checkout ${IMG.shield}</p>
        ${br ? `<section class="card card--wallets card--methods" aria-label="Payment methods">
          ${REG().methods.includes('nupay') ? `<button type="button" class="btn btn--nupay-pick" data-action="choose-method" data-method="nupay" data-label="NuPay"><span>NuPay</span>${nupayBtnLogo}</button>` : ''}
          <button type="button" class="btn btn--quiet btn--card" data-action="choose-method" data-method="credit" data-label="Credit Card"><img src="assets/brand/badge-card.svg" alt="" width="28" height="16"> Credit Card</button>
          <button type="button" class="btn btn--quiet btn--card" data-action="choose-method" data-method="debit" data-label="Debit Card"><img src="assets/brand/badge-card.svg" alt="" width="28" height="16"> Debit Card</button>
        </section>` : `<section class="card card--wallets" aria-label="Payment methods">
          ${hasGcash() ? `<button type="button" class="btn btn--gcash" data-action="choose-method" data-method="gcash" data-label="GCash">${IMG.gcash}</button>` : `<button type="button" class="btn btn--apple" data-action="choose-method" data-method="apple" data-label="Apple Pay">${IMG.apple}</button>
          <button type="button" class="btn btn--paypal" data-action="choose-method" data-method="paypal" data-label="PayPal">${IMG.paypal}</button>`}
          <button type="button" class="btn btn--quiet btn--card" data-action="choose-method" data-method="card" data-label="Credit or Debit Card"><img src="assets/brand/badge-card.svg" alt="" width="28" height="16"> Credit or Debit Card</button>
        </section>`}
      </main>
      ${footer()}
    </div>`;
  };

  function payPage(title, inner, opts) {
    return `<div class="page page--pay">
      ${header()}
      <main class="main">
        <h1 class="title title--solo" tabindex="-1">${title}</h1>
        <section class="card card--panel">
          ${REG().infoBlock ? infoBlock({ heading: true, billed: true }) : ''}
          ${inner}
          ${yearlyCard({ collapsible: true })}
          ${legalP(opts.legal)}
          <div class="btn-row">
            ${opts.button}
            <button type="button" class="btn btn--quiet btn--block" data-action="go-back" data-label="Go Back">Go Back</button>
          </div>
          ${opts.encrypted ? `<p class="encrypted">${icon('lock')} Your payment is encrypted.</p>` : ''}
        </section>
      </main>
      ${footer()}
    </div>`;
  }

  SCREENS['pay-card'] = () => payPage('Credit or Debit Card',
    `${brandRow(cardBrands())}<div class="acc__form">${cardFields()}</div>`,
    { legal: legalCard(), encrypted: true, button: '<button type="button" class="btn btn--block" data-action="pay-card" data-label="Pay Now (card)">Pay Now</button>' });

  SCREENS['pay-credit'] = () => payPage('Credit Card',
    `${brandRow(brandsFor('credit'))}<div class="acc__form">${cardFields()}</div>`,
    { legal: legalCard(), encrypted: true, button: payCardBtn('credit') });

  SCREENS['pay-debit'] = () => payPage('Debit Card',
    `${brandRow(brandsFor('debit'))}<div class="acc__form">${cardFields('CVV')}</div>`,
    { legal: legalCard(), encrypted: true, button: payCardBtn('debit') });

  SCREENS['pay-nupay'] = () => payPage('NuPay',
    `${nupayIntro()}<div class="acc__form">${cpfField('nupay.cpf')}</div>`,
    { legal: nupayLegal('page'), button: payNupayBtn });

  SCREENS['pay-gcash'] = () => payPage('GCash',
    `<p class="acc__lead">${gcashLead}</p>`,
    { legal: legalGcash(), button: payGcashBtn });

  SCREENS['pay-apple'] = () => payPage('Apple Pay',
    `<p class="acc__lead">After your purchase is confirmed, you will be redirected back to Cinepro.</p><div class="acc__form">${walletFields()}</div>`,
    { legal: legalLong(), button: '<button type="button" class="btn btn--block" data-action="pay-wallet" data-method="apple" data-label="Pay Now (Apple Pay)">Pay Now</button>' });

  SCREENS['pay-paypal'] = () => payPage('PayPal',
    `<p class="acc__lead">After your purchase is confirmed, you will be redirected back to Cinepro.</p><div class="acc__form">${walletFields()}</div>`,
    { legal: legalLong(), button: '<button type="button" class="btn btn--block" data-action="pay-wallet" data-method="paypal" data-label="Pay Now (PayPal)">Pay Now</button>' });

  /* ---- confirmation ---- */
  SCREENS.confirm = () => {
    const c = calc();
    const per = isYearly() ? 'Yearly' : 'Monthly';
    return `<div class="page page--confirm">
      <div class="hero" aria-hidden="true"></div>
      ${header()}
      <main class="main main--confirm">
        <h1 class="title title--left" tabindex="-1">Thanks, ${esc(S.first || 'there')}!</h1>
        <dl class="confirm-list">
          <dt>Sign in with:</dt><dd>${esc(S.email || TEST.email)}</dd>
          <dt>Your base plan:</dt><dd><span class="pill">${esc(c.plan.short)} (${per})</span></dd>
          ${c.addon ? `<dt>Your add-ons:</dt><dd><span class="pill">${c.addon.name} (${per})</span></dd>` : ''}
          <dd class="confirm-by"><b>Subscribed through Cinepro, LLC</b></dd>
        </dl>
        <button type="button" class="btn btn--confirm" data-action="finish" data-label="Start Streaming">Start Streaming</button>
      </main>
      ${footer()}
    </div>`;
  };

  /* ---- end of prototype (participant links only) ---- */
  SCREENS.done = () => `
    <div class="page page--menu">
      <header class="site-header"><span class="logo-btn logo-btn--small">${IMG.logo}</span></header>
      <main class="main main--menu main--done">
        <h1 class="menu-title" tabindex="-1">That’s the end of this prototype</h1>
        <p class="menu-lead">Thank you. You can let the facilitator know you’re finished.</p>
      </main>
    </div>`;

  /* ------------------------------------------------------------------ overlays */
  function overlayHTML() {
    if (!S.sheet) return '';
    if (S.sheet === 'processing') {
      return `<div class="scrim scrim--processing" role="alertdialog" aria-live="assertive" aria-label="Processing payment">
        <div class="processing"><span class="spinner" aria-hidden="true"></span><p>Processing payment…</p></div></div>`;
    }
    if (S.sheet === 'nupay') {
      return `<div class="scrim scrim--nupay" role="alertdialog" aria-live="assertive" aria-label="Authorize payments with NuPay">
        <div class="nupay-auth">
          <div class="nupay-auth__art" aria-hidden="true">
            <img class="nupay-auth__laptop" src="assets/nupay/laptop.svg" alt="">
            <img class="nupay-auth__token" src="assets/nupay/token.svg" alt="">
            <img class="nupay-auth__phone" src="assets/nupay/phone.svg" alt="">
          </div>
          <h1 class="nupay-auth__title">Authorize Payments with NuPay</h1>
          <p class="nupay-auth__text">Open your Nubank app to set up payments for CinePro</p>
        </div></div>`;
    }
    if (S.sheet === 'apple') {
      const c = calc();
      return `<div class="scrim scrim--apple" data-action="sheet-backdrop">
        <div class="apple-sheet" role="dialog" aria-modal="true" aria-label="Apple Pay">
          <div class="apple-sheet__nav">${IMG.apple.replace('pay-logo pay-logo--apple', 'apple-sheet__logo')}
            <button type="button" class="apple-sheet__close" data-action="close-sheet" data-label="Apple Pay: close" aria-label="Close">${icon('close')}</button></div>
          <div class="apple-sheet__section">
            <button type="button" class="apple-row apple-row--card" data-action="noop" data-label="Apple Pay: Apple Card">
              <img src="assets/img/apple-card.png" alt="" width="40" height="25">
              <span class="apple-row__text"><span class="apple-row__title">Apple Card</span><span class="apple-row__sub">•••• 1234<br>27 Fredrick Butte Rd, Brothers OR…</span></span>
              <span class="apple-row__chev">${icon('chevron', 'ic--right')}</span>
            </button>
            <button type="button" class="apple-row" data-action="noop" data-label="Apple Pay: Change Payment Method">
              <span class="apple-row__text"><span class="apple-row__title">Change Payment Method</span><span class="apple-row__sub">•••• 1234</span></span>
              <span class="apple-row__chev">${icon('chevron', 'ic--right')}</span>
            </button>
          </div>
          <div class="apple-total"><span><small>Pay CinePro</small><strong>${money(c.due)}</strong></span><span class="apple-row__chev">${icon('chevron', 'ic--right')}</span></div>
          <button type="button" class="apple-confirm" data-action="apple-confirm" data-label="Apple Pay: Confirm Purchase">
            <img src="assets/img/confirm-glyph.svg" alt="" width="35" height="35"><span>Confirm Purchase</span></button>
          <span class="apple-home" aria-hidden="true"></span>
        </div></div>`;
    }
    if (S.sheet === 'paypal') {
      return `<div class="paypal" role="dialog" aria-modal="true" aria-label="PayPal log in">
        <button type="button" class="paypal__close" data-action="close-sheet" data-label="PayPal: close" aria-label="Close">${icon('close')}</button>
        <div class="paypal__body">
          <img class="paypal__logo" src="assets/brand/paypal-wordmark.png" alt="PayPal">
          <form class="paypal__form" data-form="paypal" novalidate>
            <label class="pp-field${S.errors.paypalEmail ? ' pp-field--error' : ''}"><span>Email address or mobile number</span>
              <input type="email" id="pp-email" data-bind="paypalEmail" value="${esc(S.paypalEmail)}" autocomplete="off" inputmode="email"></label>
            ${S.errors.paypalEmail ? `<p class="pp-error" role="alert">${esc(S.errors.paypalEmail)}</p>` : ''}
            <button type="button" class="pp-link" data-action="noop" data-label="PayPal: Forgotten your email address?">Forgotten your email address?</button>
            <button type="submit" class="pp-btn pp-btn--primary" data-label="PayPal: Next">Next</button>
            <div class="pp-or"><span>or</span></div>
            <button type="button" class="pp-btn pp-btn--outline" data-action="noop" data-label="PayPal: Sign Up">Sign Up</button>
          </form>
          <p class="pp-lang">🇬🇧 ${icon('chevron')}</p>
        </div>
        <footer class="paypal__foot"><span>Contact us</span><span>Privacy</span><span>Legal</span><span>Worldwide</span></footer>
      </div>`;
    }
    return '';
  }

  function renderOverlay() {
    overlayEl.innerHTML = overlayHTML();
    document.documentElement.classList.toggle('has-overlay', !!S.sheet);
    if (S.sheet === 'paypal') {
      const f = document.getElementById('pp-email');
      if (f && !S.errors.paypalEmail) f.focus({ preventScroll: true });
    } else if (S.sheet === 'apple') {
      const b = overlayEl.querySelector('.apple-confirm');
      if (b) b.focus({ preventScroll: true });
    }
  }

  /* ------------------------------------------------------------------ routing & render */
  let current = { flow: null, screen: 'menu' };

  function parseHash() {
    const m = location.hash.match(/^#\/(a|b|c)\/([\w-]+)$/);
    if (m) return { flow: m[1], screen: m[2] };
    return null;
  }

  function route() {
    const h = parseHash();
    if (!h) {
      const pf = params.get('flow');
      if (location.hash === '#/menu' || !/^[abc]$/i.test(pf || '')) {
        current = { flow: null, screen: 'menu' };
        return draw(true);
      }
      startFlow(pf.toLowerCase(), true);
      return;
    }
    const screens = REG().flowScreens[h.flow];
    if (!screens.includes(h.screen) && h.screen !== 'done') {
      location.replace(`#/${h.flow}/home`);
      return;
    }
    if (S.flow !== h.flow) { S = freshState(h.flow, S.region); R.setFlow(h.flow); }
    current = h;
    S.sheet = null;
    draw(true);
  }

  function go(screen) { location.hash = `#/${S.flow}/${screen}`; }

  function startFlow(flow, replace) {
    S = freshState(flow, S.region);
    R.region = S.region;
    R.setFlow(flow);
    R.restart();
    R.screen = 'menu';
    R.log('flow_start', { label: 'Flow ' + flow.toUpperCase(), detail: `${S.region} · ${window.innerWidth < 640 ? 'mobile' : window.innerWidth < 900 ? 'tablet' : 'desktop'} ${window.innerWidth}x${window.innerHeight}` });
    save();
    // Changing the hash fires `hashchange`, which renders the first screen.
    const target = `#/${flow}/home`;
    if (replace) location.replace(target); else location.hash = target;
  }

  // The action bar is fixed to the bottom of the viewport for the whole scroll.
  // Reserve its height at the end of the page so the footer is never hidden behind it.
  let barObserver = null;
  function syncStickyBar() {
    if (barObserver) { barObserver.disconnect(); barObserver = null; }
    const bar = appEl.querySelector('.sticky-bar');
    const page = appEl.querySelector('.page');
    if (!page) return;
    page.classList.toggle('has-bar', !!bar);
    if (!bar) return;
    const set = () => page.style.setProperty('--bar-h', bar.offsetHeight + 'px');
    set();
    if (window.ResizeObserver) { barObserver = new ResizeObserver(set); barObserver.observe(bar); }
  }

  function draw(routeChange) {
    const render = SCREENS[current.screen];
    if (!render) return;
    const y = window.scrollY;
    const activeKey = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.key : null;
    R.region = S.region;
    appEl.innerHTML = render();
    syncStickyBar();
    document.body.dataset.screen = current.screen;
    document.body.dataset.flow = current.flow || '';
    document.title = `${CP.SCREEN_LABELS[current.screen] || 'CinePro'} · CinePro`;
    renderOverlay();
    if (routeChange) {
      window.scrollTo(0, 0);
      const page = appEl.querySelector('.page');
      if (page) page.classList.add('page--enter');
      const h1 = appEl.querySelector('h1');
      if (h1) h1.focus({ preventScroll: true });
      R.screen = current.screen;
      R.log('screen_view', { detail: CP.SCREEN_LABELS[current.screen] });
    } else {
      window.scrollTo(0, y);
      if (activeKey) {
        const el = appEl.querySelector(`[data-key="${activeKey}"]`);
        if (el) el.focus({ preventScroll: true });
      }
    }
    save();
  }

  /* ------------------------------------------------------------------ validation */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const digits = (v) => String(v || '').replace(/\D/g, '');
  const RULES = {
    email: (v) => (EMAIL_RE.test(v.trim()) ? null : 'Enter a valid email address.'),
    email2: (v) => (v.trim().toLowerCase() === S.email.trim().toLowerCase() && EMAIL_RE.test(v.trim()) ? null : 'The email addresses don’t match.'),
    password: (v) => (v ? null : 'Enter a password.'), // prototype: any password is accepted
    first: (v) => (v.trim() ? null : 'Enter your first name.'),
    last: (v) => (v.trim() ? null : 'Enter your last name.'),
    'card.name': (v) => (v.trim() ? null : 'Enter the name on your card.'),
    'card.number': (v) => (digits(v).length >= 13 && digits(v).length <= 19 ? null : 'Enter a valid card number.'),
    'card.exp': (v) => {
      const m = /^(\d{2})\/(\d{2})$/.exec(v);
      return m && +m[1] >= 1 && +m[1] <= 12 ? null : 'Enter a valid expiration date (MM/YY).';
    },
    'card.cvv': (v) => (digits(v).length >= 3 ? null : 'Enter your security code.'),
    'card.cpf': (v) => (digits(v).length === 11 ? null : 'Enter your 11-digit CPF.'),
    'nupay.cpf': (v) => (digits(v).length === 11 ? null : 'Enter your 11-digit CPF.'),
    'card.zip': (v) => (digits(v).length === 5 ? null : 'Enter a 5-digit ZIP code.'),
    'card.state': (v) => (v ? null : 'Select your state.'),
    'wallet.zip': (v) => (digits(v).length === 5 ? null : 'Enter a 5-digit ZIP code.'),
    'wallet.state': (v) => (v ? null : 'Select your state.'),
    paypalEmail: (v) => (v.trim() ? null : 'Enter your email address or mobile number.'),
  };

  function validate(binds) {
    const errors = {};
    binds.forEach((b) => {
      const msg = RULES[b](String(getPath(S, b) || ''));
      if (msg) errors[b] = msg;
    });
    S.errors = errors;
    const bad = Object.keys(errors);
    if (bad.length) {
      R.log('validation_error', { field: bad.join(','), detail: bad.map((b) => errors[b]).join(' | ') });
      draw(false);
      const first = document.getElementById(fieldId(bad[0])) || document.getElementById('pp-email');
      if (first) first.focus();
      return false;
    }
    return true;
  }

  /* ------------------------------------------------------------------ actions */
  function processThen(next) {
    S.sheet = 'processing';
    renderOverlay();
    setTimeout(() => { S.sheet = null; next(); }, 1100);
  }

  function pay(method) {
    R.log('payment_submitted', { detail: method });
    processThen(() => go('confirm'));
  }

  const PAY_SCREENS = ['review', 'pay', 'method', 'pay-card', 'pay-apple', 'pay-paypal', 'pay-credit', 'pay-debit', 'pay-nupay', 'pay-gcash'];
  function afterAddons() {
    if (S.returnTo) { const r = S.returnTo; S.returnTo = null; go(r); } else go('start');
  }

  const ACTIONS = {
    noop() { /* placeholder links: logged only */ },

    /* country picker (first screen of the menu) */
    'select-country'(el) {
      const id = el.dataset.region;
      R.log('country_select', { detail: id });
      S = freshState(null, id);
      S.countryChosen = true;
      R.region = S.region;
      draw(true);
    },
    'country-unavailable'() { /* greyed out: logged only */ },
    'change-country'() { S.countryChosen = false; draw(true); },

    logo() {
      if (PARTICIPANT_MODE) { go('home'); return; }
      location.hash = '#/menu';
    },
    'start-flow'(el) { startFlow(el.dataset.flow); },

    'home-cta'(el) {
      S.planTab = el.dataset.tab === 'default' ? REG().defaultTab : el.dataset.tab;
      S.planId = null;
      go('plans');
    },
    'toggle-more'() { S.moreMonthly = !S.moreMonthly; R.log('plans_more', { detail: S.moreMonthly ? 'expanded' : 'collapsed' }); draw(false); },
    'see-monthly'() { S.planTab = 'monthly'; S.planId = null; S.moreMonthly = true; draw(false); },
    'plan-tab'(el) { S.planTab = el.dataset.tab; S.planId = null; draw(false); },
    'select-plan'(el) {
      S.planId = el.dataset.id;
      S.billing = S.planTab === 'yearly' ? 'yearly' : 'monthly';
      draw(false);
    },
    // Brazil has no add-ons, so the plan step goes straight on to the next screen
    'plans-continue'() { if (REG().addon) go('addons'); else afterAddons(); },
    // Edit links on later steps send people back and then return them to where they came from.
    'edit-plan'() { if (PAY_SCREENS.includes(current.screen)) S.returnTo = current.screen; go('plans'); },
    'edit-addon'() { if (PAY_SCREENS.includes(current.screen)) S.returnTo = current.screen; go('addons'); },
    'toggle-addon'() { S.addon = !S.addon; draw(false); },
    'addons-continue'() {
      R.log('addon_choice', { detail: S.addon ? REG().addon.name + ' added' : 'no add-on' });
      afterAddons();
    },

    tip(el) { S.tip = S.tip === el.dataset.tip ? null : el.dataset.tip; draw(false); },

    billing(el) { S.billing = el.dataset.value; draw(false); },
    'toggle-yearly'() { S.billing = isYearly() ? 'monthly' : 'yearly'; R.log('billing_toggle', { detail: S.billing }); draw(false); },
    'toggle-due'() { S.dueOpen = !S.dueOpen; draw(false); },
    'review-continue'() { go('pay'); },

    accordion(el) {
      const m = el.dataset.method;
      S.openMethod = S.openMethod === m ? null : m;
      S.errors = {};
      S.tip = null;
      if (S.openMethod) R.log('method_open', { detail: m });
      draw(false);
    },

    /* Flow B express buttons */
    'wallet-express'(el) {
      const m = el.dataset.method;
      R.log('method_choose', { detail: m });
      if (m === 'gcash') { pay('gcash'); return; }
      S.sheet = m;
      S.pendingMethod = m;
      renderOverlay();
    },

    /* Flow C method picker */
    'choose-method'(el) {
      const m = el.dataset.method;
      R.log('method_choose', { detail: m });
      S.errors = {};
      go({ card: 'pay-card', apple: 'pay-apple', paypal: 'pay-paypal', nupay: 'pay-nupay', credit: 'pay-credit', debit: 'pay-debit', gcash: 'pay-gcash' }[m]);
    },
    'go-back'() { S.errors = {}; go('method'); },

    'pay-card'(el) {
      const extra = { cpf: ['card.cpf'], none: [] }[REG().idField] || ['card.zip', 'card.state'];
      if (!validate(['card.name', 'card.number', 'card.exp', 'card.cvv'].concat(extra))) return;
      pay(splitPay() && el && el.dataset.method ? el.dataset.method : 'card');
    },

    'pay-gcash'() { pay('gcash'); },
    'nupay-kind'(el) { S.nupay.kind = el.dataset.value; draw(false); },
    'pay-nupay'() {
      if (!validate(['nupay.cpf'])) return;
      R.log('payment_submitted', { detail: 'nupay ' + S.nupay.kind });
      S.sheet = 'nupay';
      renderOverlay();
      // The "Authorize Payments with NuPay" hand-off to the Nubank app, then on to confirmation
      setTimeout(() => { if (S.sheet === 'nupay') { S.sheet = null; renderOverlay(); go('confirm'); } }, 3500);
    },
    'pay-wallet'(el) {
      if (!validate(REG().idField === 'none' ? [] : ['wallet.zip', 'wallet.state'])) return;
      const m = el.dataset.method;
      S.sheet = m;
      S.pendingMethod = m;
      R.log('method_handoff', { detail: m });
      renderOverlay();
    },

    'close-sheet'() { closeSheet(); },
    'sheet-backdrop'(el, ev) { if (ev.target === el) closeSheet(); },
    'apple-confirm'() { pay('apple'); },

    finish() {
      R.log('task_complete', { label: 'Start Streaming' });
      if (PARTICIPANT_MODE) go('done'); else location.hash = '#/menu';
    },
  };

  function closeSheet() {
    R.log('sheet_closed', { detail: S.sheet });
    S.sheet = null;
    S.errors = {};
    renderOverlay();
    draw(false);
  }

  /* ------------------------------------------------------------------ events */
  const labelOf = (el) => el.dataset.label || el.getAttribute('aria-label') || (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 48);

  document.addEventListener('click', (e) => {
    const t = e.target.closest('button, a, [data-action]');
    if (!t || !(appEl.contains(t) || overlayEl.contains(t))) return;
    if (t.type === 'submit') { R.log('tap', { label: labelOf(t) }); return; }
    const action = t.dataset.action;
    if (action !== 'sheet-backdrop') R.log('tap', { label: labelOf(t), detail: action || '' });
    if (action && ACTIONS[action]) ACTIONS[action](t, e);
  });

  document.addEventListener('submit', (e) => {
    const f = e.target.closest('form[data-form]');
    if (!f) return;
    e.preventDefault();
    const kind = f.dataset.form;
    if (kind === 'start') {
      if (!validate(['email'])) return;
      if (!S.email2) S.email2 = S.email;
      go('create');
    } else if (kind === 'create') {
      if (!validate(['email', 'email2', 'password', 'first', 'last'])) return;
      R.log('account_created');
      go(S.flow === 'a' ? 'pay' : S.flow === 'b' ? 'review' : 'method');
    } else if (kind === 'paypal') {
      if (!validate(['paypalEmail'])) return;
      pay('paypal');
    }
  });

  const FMT = {
    card: (v) => digits(v).slice(0, 19).replace(/(.{4})/g, '$1 ').trim(),
    exp: (v) => { const d = digits(v).slice(0, 4); return d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; },
    cvv: (v) => digits(v).slice(0, 4),
    zip: (v) => digits(v).slice(0, 5),
    // 123.456.789-09
    cpf: (v) => { const d = digits(v).slice(0, 11); return d.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/^(\d{3})\.(\d{3})\.(\d{3})(\d)/, '$1.$2.$3-$4'); },
  };

  function onInput(e) {
    const el = e.target;
    const bind = el.dataset && el.dataset.bind;
    if (!bind) return;
    let v = el.value;
    if (el.dataset.fmt) {
      const nv = FMT[el.dataset.fmt](v);
      if (nv !== v) { el.value = nv; v = nv; }
    }
    setPath(S, bind, v);
    if (S.errors[bind]) {
      delete S.errors[bind];
      const wrap = el.closest('.field, .pp-field');
      if (wrap) wrap.classList.remove('field--error', 'pp-field--error');
      const msg = document.getElementById(fieldId(bind) + '-err');
      if (msg) msg.remove();
      el.removeAttribute('aria-invalid');
    }
    save();
  }
  document.addEventListener('input', onInput);
  document.addEventListener('change', (e) => { if (e.target.tagName === 'SELECT') { onInput(e); R.log('field_change', { field: e.target.dataset.bind }); } });

  document.addEventListener('focusin', (e) => {
    const el = e.target;
    if (el.dataset && el.dataset.bind && (el.tagName === 'INPUT' || el.tagName === 'SELECT')) {
      R.log('field_focus', { field: el.dataset.bind });
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && (S.sheet === 'apple' || S.sheet === 'paypal')) closeSheet();
  });

  window.addEventListener('hashchange', route);

  /* facilitator helper: fill every field with test data */
  CP.app = {
    autofill() {
      S.email = S.email2 = TEST.email; S.password = TEST.password; S.first = TEST.first; S.last = TEST.last;
      Object.assign(S.card, TEST_CARD);
      S.wallet = { zip: '32003', state: 'FL' };
      S.nupay = { kind: (S.nupay && S.nupay.kind) || 'credit', cpf: TEST_CARD.cpf };
      S.paypalEmail = 'Andrew@gmail.com';
      S.errors = {};
      draw(false);
      renderOverlay();
    },
  };

  route();
})(window.CP);
