/* Simple password gate.
   NOTE: this runs in the browser, so it only keeps casual visitors out. Anyone who reads the page source
   can find the hash and try to guess the password. It is not real security.

   Change the password:  printf '%s' 'new-password' | shasum -a 256
   then paste the hash into HASH below.  Set HASH = '' to turn the gate off. */
(function () {
  'use strict';
  var HASH = '4d775882b5aca462719d113b2c8f1272966618d97c221db26551f0a3b24f78cb';
  var KEY = 'cp_gate_v1';
  var SCRIPTS = ['js/data.js', 'js/research.js', 'js/app.js'];

  function load(i) {
    if (i >= SCRIPTS.length) return;
    var s = document.createElement('script');
    s.src = SCRIPTS[i];
    s.onload = function () { load(i + 1); };
    document.body.appendChild(s);
  }
  function start() { load(0); }

  function sha256(text) {
    var data = new TextEncoder().encode(text);
    return crypto.subtle.digest('SHA-256', data).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) {
        return ('0' + b.toString(16)).slice(-2);
      }).join('');
    });
  }

  if (!HASH) return start();
  var ok = false;
  try { ok = localStorage.getItem(KEY) === HASH; } catch (e) {}
  if (ok) return start();
  if (!window.crypto || !crypto.subtle) {
    document.body.innerHTML = '<p style="padding:24px;color:#fff;font-family:sans-serif">Open this page over https to continue.</p>';
    return;
  }

  var wrap = document.createElement('div');
  wrap.className = 'gate';
  wrap.innerHTML =
    '<form class="gate__card" autocomplete="off">' +
    '<h1 class="gate__title">Enter password</h1>' +
    '<p class="gate__text">This prototype is private. Use the password from your invitation.</p>' +
    '<label class="sr-only" for="gate-pw">Password</label>' +
    '<input id="gate-pw" class="input" type="password" autocomplete="off" placeholder="Password" required>' +
    '<p class="field__error gate__error" role="alert" hidden>Incorrect password. Please try again.</p>' +
    '<button class="btn btn--block" type="submit">Continue</button>' +
    '</form>';
  document.body.appendChild(wrap);
  var input = wrap.querySelector('input');
  var err = wrap.querySelector('.gate__error');
  input.focus();

  wrap.querySelector('form').addEventListener('submit', function (e) {
    e.preventDefault();
    sha256(input.value).then(function (h) {
      if (h === HASH) {
        try { localStorage.setItem(KEY, HASH); } catch (x) {}
        wrap.remove();
        start();
      } else {
        err.hidden = false;
        input.value = '';
        input.focus();
      }
    });
  });
})();
