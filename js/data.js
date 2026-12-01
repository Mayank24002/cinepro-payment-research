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
    confirm: 'Confirmation',
    done: 'End of prototype',
  };

  CP.RAILS = [
    { label: 'Live sports and news', items: ['Live Sports', 'Live News'] },
    { label: 'Comedy', items: ['Comedy Favorites', 'Stand-up Specials'] },
    { label: 'Reality', items: ['Selena + Chef', 'Diners, Drive-Ins and Dives'] },
    { label: 'Family', items: ['Wizarding World', 'Bargain Block'] },
    { label: 'Drama', items: ['The Last Of Us', 'Game Of Thrones'] },
  ];
})(window.CP);
