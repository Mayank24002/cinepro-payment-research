/* Static content for the CinePro payment prototype.
   Copy, prices and plan structure are taken from the Figma file "Payment Prototype". */
window.CP = window.CP || {};

(function (CP) {
  'use strict';

  // Yearly price = 12 months at 20% off (matches the $163.10 / year shown for Standard in Figma).
  CP.yearly = (monthly) => Math.round(monthly * 12 * 0.8 * 100) / 100;

  CP.ADDON = { id: 'extra-member', name: 'Extra Member', monthly: 5.99 };

  CP.PLANS = {
    bundles: [
      {
        id: 'bundle-ads',
        kind: 'bundle',
        name: 'Reel+, Cinepro Bundle (With Ads)',
        short: 'Reel+, Cinepro Bundle (With Ads)',
        monthly: 20.99,
        badge: 'Save $14.98/month',
        bullets: [
          ['check', 'Cinepro With Ads, Reel+ (Basic With Ads)'],
          ['screen', 'Full HD video resolution on Cinepro'],
          ['check', 'Stream Cinepro on 2 devices at once'],
        ],
      },
      {
        id: 'bundle-noads',
        kind: 'bundle',
        name: 'Reel+, Cinepro Bundle (No Ads)',
        short: 'Reel+, Cinepro Bundle (No Ads)',
        monthly: 30.99,
        badge: 'Save $23.48/month',
        bullets: [
          ['check', 'Cinepro Standard, Reel+ (No Ads)'],
          ['screen', 'Full HD video resolution on Cinepro'],
          ['check', 'Stream Cinepro on 2 devices at once'],
          ['download', '30 downloads on Cinepro to watch on the go'],
        ],
      },
    ],
    plans: [
      {
        id: 'basic',
        name: 'Basic With Ads',
        short: 'Basic With Ads',
        monthly: 9.99,
        bullets: [
          ['check', 'Stream on 2 devices at once'],
          ['screen', 'Full HD video quality'],
        ],
      },
      {
        id: 'standard',
        name: 'Standard',
        short: 'Standard',
        monthly: 16.99,
        thumbs: true,
        bullets: [
          ['check', 'Stream on 2 devices at once'],
          ['screen', 'Full HD video quality'],
          ['download', '30 downloads to watch on the go'],
          ['bolt', 'Live sports and news'],
        ],
      },
      {
        id: 'premium',
        name: 'Premium',
        short: 'Premium',
        monthly: 23.99,
        badge: 'Recommended',
        thumbs: true,
        bullets: [
          ['check', 'Stream on 4 devices at once'],
          ['screen', '4K UHD & Dolby Atmos as available'],
          ['download', '100 downloads to watch on the go'],
          ['bolt', 'Live sports and news'],
        ],
      },
    ],
  };

  CP.STATES = [
    ['AL', 'Alabama'], ['AK', 'Alaska'], ['AZ', 'Arizona'], ['AR', 'Arkansas'], ['CA', 'California'],
    ['CO', 'Colorado'], ['CT', 'Connecticut'], ['DE', 'Delaware'], ['DC', 'District of Columbia'],
    ['FL', 'Florida'], ['GA', 'Georgia'], ['HI', 'Hawaii'], ['ID', 'Idaho'], ['IL', 'Illinois'],
    ['IN', 'Indiana'], ['IA', 'Iowa'], ['KS', 'Kansas'], ['KY', 'Kentucky'], ['LA', 'Louisiana'],
    ['ME', 'Maine'], ['MD', 'Maryland'], ['MA', 'Massachusetts'], ['MI', 'Michigan'], ['MN', 'Minnesota'],
    ['MS', 'Mississippi'], ['MO', 'Missouri'], ['MT', 'Montana'], ['NE', 'Nebraska'], ['NV', 'Nevada'],
    ['NH', 'New Hampshire'], ['NJ', 'New Jersey'], ['NM', 'New Mexico'], ['NY', 'New York'],
    ['NC', 'North Carolina'], ['ND', 'North Dakota'], ['OH', 'Ohio'], ['OK', 'Oklahoma'], ['OR', 'Oregon'],
    ['PA', 'Pennsylvania'], ['RI', 'Rhode Island'], ['SC', 'South Carolina'], ['SD', 'South Dakota'],
    ['TN', 'Tennessee'], ['TX', 'Texas'], ['UT', 'Utah'], ['VT', 'Vermont'], ['VA', 'Virginia'],
    ['WA', 'Washington'], ['WV', 'West Virginia'], ['WI', 'Wisconsin'], ['WY', 'Wyoming'],
  ];

  CP.FLOWS = {
    a: {
      id: 'a',
      label: 'Flow A',
      summary: 'Accordion checkout: billing cycle + order summary on top, payment methods expand in place.',
      screens: ['home', 'plans', 'addons', 'start', 'create', 'pay', 'confirm'],
    },
    b: {
      id: 'b',
      label: 'Flow B',
      summary: 'Review step first, then Apple Pay / PayPal buttons up front with card as an accordion.',
      screens: ['home', 'plans', 'addons', 'start', 'create', 'review', 'pay', 'confirm'],
    },
    c: {
      id: 'c',
      label: 'Flow C',
      summary: 'Method picker, then a dedicated page per payment method (card, Apple Pay, PayPal).',
      screens: ['home', 'plans', 'addons', 'start', 'create', 'method', 'pay-card', 'pay-apple', 'pay-paypal', 'confirm'],
    },
  };

  CP.SCREEN_LABELS = {
    menu: 'Prototype menu',
    home: 'Home',
    plans: 'Choose your plan',
    addons: 'Add to your plan',
    start: 'Get started (email)',
    create: 'Create account',
    review: 'Confirm your purchase',
    pay: 'Choose how to pay',
    method: 'Choose how to pay (method picker)',
    'pay-card': 'Credit or debit card',
    'pay-apple': 'Apple Pay',
    'pay-paypal': 'PayPal',
    'pay-credit': 'Credit card',
    'pay-debit': 'Debit card',
    'pay-nupay': 'NuPay',
    'pay-gcash': 'GCash',
    confirm: 'Confirmation',
    done: 'End of prototype',
  };

  /* ------------------------------------------------------------------ regions
     Each region changes currency, prices, payment methods and (for Brazil) the screens in each flow.
     Add a region here and it shows up in the country picker. `available: false` greys the button out. */
  // comma = true -> 1.234,56 (Brazil); false -> 1,234.56
  const fmt = (symbol, comma) => (n) => {
    const [i, f] = n.toFixed(2).split('.');
    const int = i.replace(/\B(?=(\d{3})+(?!\d))/g, comma ? '.' : ',');
    return symbol + int + (comma ? ',' : '.') + f;
  };

  CP.REGIONS = {
    us: {
      id: 'us',
      name: 'US',
      available: true,
      money: fmt('$', false),
      tabs: [
        { id: 'bundles', label: 'Bundles' },
        { id: 'monthly', label: 'Monthly' },
        { id: 'yearly', label: 'Yearly', badge: 'Save 20%' },
      ],
      plansSubtitle: 'Start by selecting the plan that’s right for you.',
      bundles: CP.PLANS.bundles,
      plans: CP.PLANS.plans,
      defaultPlanIndex: 1,
      defaultTab: 'monthly',
      addon: CP.ADDON,
      installments: 0, // 0 = yearly is paid up front
      homeOffers: true,
      studentLink: true,
      plansNote: 'Ads served on select live &amp; linear content in Standard plans. Sports on Cinepro included for limited time with select games &amp; blackouts. On Ultimate, download limits apply. See',
      taxNote: ', plus applicable tax',
      payTitle: 'You can change your payment method any time.',
      idField: 'zipstate',
      flowScreens: {
        a: ['home', 'plans', 'addons', 'start', 'create', 'pay', 'confirm'],
        b: ['home', 'plans', 'addons', 'start', 'create', 'review', 'pay', 'confirm'],
        c: ['home', 'plans', 'addons', 'start', 'create', 'method', 'pay-card', 'pay-apple', 'pay-paypal', 'confirm'],
      },
      payTip: 'Enter any numbers, like <b>4242 4242 4242 4242</b>.',
    },

    br: {
      id: 'br',
      name: 'Brazil',
      available: true,
      upsellMonthlyOnly: true, // annual upsell (toggle / radios) only for monthly-plan buyers, not for those who already picked Annual installments
      money: fmt('R$', true),
      tabs: [
        { id: 'yearly', label: 'Yearly Installments', badge: 'Save 20%' },
        { id: 'monthly', label: 'Monthly' },
      ],
      plansSubtitle: 'Stream hit movies, fresh originals, and family favorites.',
      bundles: [],
      // monthly = price per month on the monthly plan; installment = each of the 12 monthly installments on the yearly plan
      plans: [
        {
          id: 'basic', name: 'Basic With Ads', short: 'Basic With Ads',
          monthly: 29.9, installment: 22.9, yearlyTotal: 274.8,
          bullets: [
            ['check', 'Stream on 2 devices at once'],
            ['screen', 'Full HD Resolution'],
          ],
        },
        {
          id: 'standard', name: 'Standard', short: 'Standard',
          monthly: 44.9, installment: 34.9, yearlyTotal: 418.8,
          bullets: [
            ['check', 'Stream on 2 devices at once'],
            ['screen', 'Full HD Resolution'],
            ['download', '30 downloads to watch on the go'],
          ],
        },
        {
          id: 'platinum', name: 'Platinum', short: 'Platinum',
          monthly: 55.9, installment: 44.9, yearlyTotal: 538.8,
          bullets: [
            ['check', 'Stream on 4 devices at once'],
            ['screen', 'Best video quality with Full HD & 4K *'],
            ['audio', 'Immersive audio with Dolby Atmos *'],
            ['download', '100 downloads to watch on the go'],
          ],
        },
      ],
      defaultPlanIndex: 1,
      defaultTab: 'yearly', // the yearly-installments tab is selected by default
      addon: {
        id: 'tnt-sports', name: 'TNT Sports', monthly: 59.9, monthlyOnly: true, // always billed monthly, even on the yearly plan
        bullets: ['Stream Eurosport 1 and Eurosport 2', 'Includes live cycling, tennis & more', 'Limited to 2 of your available streams'],
        logos: ['NBA · TNT', 'NHL · TNT', 'Roland-Garros', 'MLB · TBS', 'NASCAR', 'March Madness', 'US Soccer', 'Cycling', 'College Football'],
        note: 'Sports has select games. Subject to blackout and U.S. territory restrictions. Visit',
        noteLink: 'help.cinepro.com/blackouts',
      },
      installments: 12, // yearly = 12 interest-free monthly installments
      homeOffers: false,
      plansNote: '*Full HD, 4K Ultra HD, and Dolby Atmos not available on all content within each plan. Live content in Standard and Platinum plans may contain ads. Downloads may include restrictions in some content categories. Learn more at',
      taxNote: '',
      payTitle: 'You can change your payment method any time.',
      idField: 'cpf',
      flowScreens: {
        a: ['home', 'plans', 'addons', 'start', 'create', 'pay', 'confirm'],
        b: ['home', 'plans', 'addons', 'start', 'create', 'review', 'pay', 'confirm'],
        c: ['home', 'plans', 'addons', 'start', 'create', 'method', 'pay-credit', 'pay-debit', 'pay-nupay', 'confirm'],
      },
      payTip: 'Enter any numbers, like <b>4242 4242 4242 4242</b> for the card and <b>123.456.789-09</b> for the CPF.',
      methods: ['nupay', 'credit', 'debit'],
      brands: { credit: ['discover', 'elo', 'jcb', 'maestro', 'mastercard', 'visa'], debit: ['discover', 'elo', 'jcb', 'maestro', 'mastercard', 'visa'] },
    },

    mx: {
      id: 'mx',
      name: 'Mexico',
      hidden: true, // flow is kept but not offered: removed from the picker and ?region=mx links. Remove this line (and set available: true) to bring it back.
      available: false,
      money: fmt('$', false),
      tabs: [
        { id: 'yearly', label: 'Yearly Installments', badge: 'Save 20%' },
        { id: 'monthly', label: 'Monthly' },
      ],
      plansSubtitle: 'Stream hit movies, fresh originals, and family favorites.',
      bundles: [],
      // installment = each of the 12 monthly installments on the yearly plan.
      // NOTE: the monthly-plan prices were not in the design; they are placeholders (installment / 0.8, rounded).
      plans: [
        {
          id: 'basic', name: 'Basic With Ads', short: 'Basic With Ads',
          monthly: 149, installment: 119, yearlyTotal: 1428,
          bullets: [
            ['check', 'Stream on 2 devices at once'],
            ['screen', 'Full HD Resolution'],
          ],
        },
        {
          id: 'standard', name: 'Standard', short: 'Standard',
          monthly: 224, installment: 179, yearlyTotal: 2148,
          bullets: [
            ['check', 'Stream on 2 devices at once'],
            ['screen', 'Full HD Resolution'],
            ['download', '30 downloads to watch on the go'],
          ],
        },
        {
          id: 'platinum', name: 'Platinum', short: 'Platinum',
          monthly: 299, installment: 239, yearlyTotal: 2868,
          bullets: [
            ['check', 'Stream on 4 devices at once'],
            ['screen', 'Best video quality with Full HD & 4K *'],
            ['audio', 'Immersive audio with Dolby Atmos *'],
            ['download', '100 downloads to watch on the go'],
          ],
        },
      ],
      defaultPlanIndex: 1,
      defaultTab: 'yearly',
      // NOTE: the add-on price for Mexico is a placeholder
      addon: {
        id: 'tnt-sports', name: 'TNT Sports', monthly: 199, monthlyOnly: true,
        bullets: ['Stream Eurosport 1 and Eurosport 2', 'Includes live cycling, tennis & more', 'Limited to 2 of your available streams'],
        logos: ['NBA · TNT', 'NHL · TNT', 'Roland-Garros', 'MLB · TBS', 'NASCAR', 'March Madness', 'US Soccer', 'Cycling', 'College Football'],
        note: 'Sports has select games. Subject to blackout and U.S. territory restrictions. Visit',
        noteLink: 'help.cinepro.com/blackouts',
      },
      installments: 12,
      homeOffers: false,
      plansNote: '*Full HD, 4K Ultra HD, and Dolby Atmos not available on all content within each plan. Live content in Standard and Platinum plans may contain ads. Downloads may include restrictions in some content categories. Learn more at',
      taxNote: ', applicable taxes included',
      payTitle: 'You can change your payment method any time.',
      idField: 'none', // no CPF / ZIP fields
      commitLegal: true,
      flowScreens: {
        a: ['home', 'plans', 'addons', 'start', 'create', 'pay', 'confirm'],
        b: ['home', 'plans', 'addons', 'start', 'create', 'review', 'pay', 'confirm'],
        c: ['home', 'plans', 'addons', 'start', 'create', 'method', 'pay-credit', 'pay-debit', 'confirm'],
      },
      payTip: 'Enter any numbers, like <b>4242 4242 4242 4242</b>.',
      methods: ['credit', 'debit'],
      brands: { credit: ['amex', 'carnet', 'mastercard', 'visa'], debit: ['carnet', 'maestro', 'mastercard', 'visa'] },
    },
    ph: {
      id: 'ph',
      name: 'Philippines',
      available: true,
      money: fmt('₱', false),
      tabs: [
        { id: 'bundles', label: 'Bundle' },
        { id: 'monthly', label: 'Monthly' },
        { id: 'yearly', label: 'Yearly', badge: 'Save 30%' },
      ],
      plansSubtitle: 'Start by selecting the plan that’s right for you.',
      bundles: [
        {
          id: 'bundle-viu', kind: 'bundle', partner: 'viu',
          name: 'Cinepro & Viu Bundle', short: 'Cinepro & Viu Bundle',
          monthly: 349, badge: 'Save ₱89/month',
          bullets: [
            ['check', 'Cinepro Standard Plan and Viu Premium Plan'],
            ['screen', 'Full HD video resolution on Cinepro'],
            ['check', 'Stream Cinepro on 2 devices at once'],
          ],
        },
      ],
      plans: [
        {
          id: 'mobile', name: 'Mobile', short: 'Mobile', monthly: 149, yearlyPrice: 1040,
          bullets: [
            ['check', 'Stream on 1 mobile device at once'],
            ['screen', 'Standard HD video resolution'],
            ['check', 'Watch only on mobile phone and tablet'],
            ['download', '15 downloads to watch on the go'],
          ],
        },
        {
          id: 'standard', name: 'Standard', short: 'Standard', monthly: 269, yearlyPrice: 1890,
          bullets: [
            ['check', 'Stream on 2 devices at once'],
            ['screen', 'Full HD video resolution'],
            ['check', 'Watch on more devices, including TVs'],
            ['download', '30 downloads to watch on the go'],
          ],
        },
        {
          id: 'premium', name: 'Premium', short: 'Premium', monthly: 399, yearlyPrice: 2790,
          badge: 'Recommended', badgeTab: 'yearly',
          bullets: [
            ['check', 'Stream on 4 devices at once'],
            ['screen', '4K UHD and Dolby Atmos as available'],
            ['check', 'Watch on more devices, including TVs'],
            ['download', '100 downloads to watch on the go'],
          ],
        },
      ],
      defaultPlanIndex: 1,
      defaultTab: 'monthly',
      // NOTE: the Philippines add-on price was not in the design; this is a placeholder
      addon: { id: 'extra-member', name: 'Extra Member', monthly: 199 },
      installments: 0, // yearly is paid up front
      homeOffers: false,
      studentLink: false,
      plansNote: 'Live content may contain ads. Download limits apply in certain content categories. See',
      plansNotes: {
        bundles: 'Savings based on regular monthly price of each service. Access content from each service separately. Content, features and device compatibility varies by service. Live content may contain ads. Download limits apply in certain content categories. See',
        yearly: 'Savings based on yearly price paid upfront v. monthly price paid over 1 year. Live content may contain ads. Download limits apply in certain content categories. See',
      },
      taxNote: ', applicable taxes included',
      savePct: 30, // label shown for the yearly saving (tab badge and "Save N%" on the payment screens)
      cancelBefore: true, // legal text: "...unless you cancel before your next billing period"
      payTitle: 'You can change your payment method any time.',
      idField: 'none', // no ZIP / state
      wallets: ['gcash'],
      brands: { card: ['amex', 'jcb', 'mastercard', 'unionpay', 'visa'] },
      flowScreens: {
        a: ['home', 'plans', 'addons', 'start', 'create', 'pay', 'confirm'],
        b: ['home', 'plans', 'addons', 'start', 'create', 'review', 'pay', 'confirm'],
        c: ['home', 'plans', 'addons', 'start', 'create', 'method', 'pay-card', 'pay-gcash', 'confirm'],
      },
      payTip: 'Enter any numbers, like <b>4242 4242 4242 4242</b>. GCash is simulated: no login needed.',
    },
    uk: {
      id: 'uk',
      name: 'UK',
      fullName: 'the United Kingdom',
      available: true,
      money: fmt('£', false),
      tabs: [
        { id: 'monthly', label: 'Monthly' },
        { id: 'yearly', label: 'Saver Plans', badge: 'Save up to 24%' },
      ],
      plansSubtitle: 'Stream must-see series, iconic movies, and unmissable live sports with select plans.',
      bundles: [],
      // monthly = regular monthly price; installment = Saver Plan price per month (12-month minimum term); `more` = only shown after "See More Monthly Plans"
      plans: [
        { id: 'basic', name: 'Basic With Ads', short: 'Basic With Ads', monthly: 4.99, more: true,
          bullets: [['check', 'Stream on 2 devices at once'], ['screen', 'Full HD resolution'], ['check', 'Not all movies included']] },
        { id: 'standard-ads', name: 'Standard With Ads', short: 'Standard With Ads', monthly: 5.99,
          bullets: [['check', 'Stream on 2 devices at once'], ['screen', 'Full HD resolution'], ['download', '30 downloads (limits apply)']] },
        { id: 'standard', name: 'Standard', short: 'Standard', monthly: 9.99,
          bullets: [['check', 'Stream on 2 devices at once'], ['screen', 'Full HD resolution'], ['download', '30 downloads (limits apply)']] },
        { id: 'premium', name: 'Premium', short: 'Premium', monthly: 14.99,
          bullets: [['check', 'Stream on 4 devices at once'], ['screen', '4K UHD & Dolby Atmos as available'], ['download', '100 downloads (limits apply)']] },
        { id: 'tnt', name: 'TNT Sports', short: 'TNT Sports', monthly: 30.99, installment: 25.99, yearlyTotal: 311.88,
          bullets: [['check', 'Stream on 2 devices at once'], ['screen', 'Full HD resolution'], ['check', 'Sports only, live and on demand'], ['check', 'Football, rugby, tennis, and more']] },
        { id: 'standard-ads-tnt', name: 'Standard With Ads & TNT Sports', short: 'Standard With Ads & TNT Sports', monthly: 36.98, installment: 27.99, yearlyTotal: 335.88,
          bullets: [['check', 'Stream on 2 devices at once'], ['screen', 'Full HD resolution'], ['download', '30 downloads (limits apply)'], ['check', 'Football, rugby, tennis, and more']] },
        { id: 'standard-tnt', name: 'Standard & TNT Sports', short: 'Standard & TNT Sports', monthly: 40.98, installment: 30.99, yearlyTotal: 371.88, more: true,
          bullets: [['check', 'Stream on 2 devices at once'], ['screen', 'Full HD resolution'], ['download', '30 downloads (limits apply)'], ['check', 'Football, rugby, tennis, and more']] },
        { id: 'premium-tnt', name: 'Premium & TNT Sports', short: 'Premium & TNT Sports', monthly: 45.98, installment: 34.99, yearlyTotal: 419.88, more: true,
          bullets: [['check', 'Stream on 4 devices (only 2 for sports)'], ['screen', '4K UHD & Dolby Atmos as available'], ['download', '100 downloads (limits apply)'], ['check', 'Football, rugby, tennis, and more']] },
      ],
      defaultPlanIndex: 2,
      defaultTab: 'monthly',
      addon: null, // TNT Sports is sold as part of the plans, so there is no add-on step
      installments: 12, // Saver Plans: 12-month minimum term, paid monthly
      saverBadge: true, // "Save £5/month for 1 year" on each Saver plan
      commitText: '12-month minimum term. After the minimum term ends, moves to the Monthly plan. *',
      hscroll: true, // plan cards sit in one row that scrolls sideways (like the HBO Max site)
      noInstPrefix: true, // show "£25.99 /month", not "12x £25.99 /month"
      noBillingSwitch: true, // monthly vs Saver is chosen on the plan picker, not on the payment screens
      infoBlock: true, // "Important information about your subscription" replaces the short legal text
      homeOffers: false,
      studentLink: false,
      noNoteLink: true,
      plansNote: 'Auto-renews monthly unless cancelled. 2026/27 sports season (where included). Cooling-off & refund rights lost if you request immediate access. Cancel in account settings; access retained until end of billing period. Channels, live content, replays and sports (where included) contain ads. All plans may contain sponsorship & Promotional Content (as described in our Terms of Use). Tech requirements.',
      plansNotes: {
        yearly: '12-month minimum term, then auto-renews as a rolling Monthly plan at the then-current price (*see details here, prices subject to change). 2026/27 sports season. Cancel at any time via account settings, effective at the end of the respective minimum term (if cancelled during the initial minimum term, all monthly instalments will remain payable). You lose your cooling-off right when you access content, if you ask for your subscription to start immediately. Channels, live content, replays and sports (where included in your plan) contain ads. All plans may contain sponsorship and Promotional Content (as described in our Terms of Use). For tech requirements, visit our Help Centre. Savings based on the 12-month saver plan price vs. the regular monthly or bundle plan price paid over 12 months.',
      },
      taxNote: '',
      payTitle: 'You can change your payment method any time.',
      idField: 'none', // no ZIP / state
      flowScreens: {
        a: ['home', 'plans', 'start', 'create', 'pay', 'confirm'],
        b: ['home', 'plans', 'start', 'create', 'review', 'pay', 'confirm'],
        c: ['home', 'plans', 'start', 'create', 'method', 'pay-card', 'pay-apple', 'pay-paypal', 'confirm'],
      },
      payTip: 'Enter any numbers, like <b>4242 4242 4242 4242</b>.',
    },
  };
  CP.REGION_ORDER = ['us', 'br', 'mx', 'ph', 'uk'];

  CP.RAILS = [
    { label: 'Live sports and news', items: ['Live Sports', 'Live News'] },
    { label: 'Comedy', items: ['Comedy Favorites', 'Stand-up Specials'] },
    { label: 'Reality', items: ['Selena + Chef', 'Diners, Drive-Ins and Dives'] },
    { label: 'Family', items: ['Wizarding World', 'Bargain Block'] },
    { label: 'Drama', items: ['The Last Of Us', 'Game Of Thrones'] },
  ];
})(window.CP);
