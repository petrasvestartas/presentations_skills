// Optional password gate, used when course/data.js sets gate: { hash: '<SHA-256 of the password>' }.
// It only keeps casual visitors out: the site is made of public files, so anyone who reads the page
// source or knows a file's address can still reach it. Do not rely on it for anything confidential.
// Make a hash with:  python tools/gate_hash.py "the password"
(function () {
  var course = window.COURSE || {}, cfg = course.gate || {};
  if (!cfg.hash) return;
  var KEY = cfg.key || 'course-unlocked-' + cfg.hash.slice(0, 8);
  var ok = false;
  try { ok = localStorage.getItem(KEY) === '1'; } catch (e) {}
  if (ok) return;

  document.documentElement.classList.add('gated');
  var style = document.createElement('style');
  style.textContent =
    'html.gated body > *:not(#gate){display:none!important}' +
    '#gate{position:fixed;inset:0;display:grid;place-items:center;background:var(--ink,#141b3d);color:#fff;font:400 16px/1.5 var(--sans,Helvetica,Arial,sans-serif);z-index:100;padding:16px}' +
    '#gate form{display:flex;flex-direction:column;gap:14px;width:min(340px,100%)}' +
    '#gate h1{margin:0;font-size:28px;font-weight:800;letter-spacing:-0.02em}' +
    '#gate p{margin:0;color:#c9c6dc;font-size:14px}' +
    '#gate label{font-size:14px}' +
    '#gate input{font:inherit;padding:10px 12px;border:1px solid #5a6080;background:rgba(0,0,0,.25);color:#fff}' +
    '#gate input:focus{outline:2px solid var(--accent,#dc4b8d);outline-offset:1px}' +
    '#gate button{font:inherit;font-weight:600;padding:10px 12px;border:0;background:var(--accent,#dc4b8d);color:#fff;cursor:pointer}' +
    '#gate .err{color:#ffb3d1;min-height:1.5em}';
  document.head.appendChild(style);

  function sha256(text) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (buf) {
      return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    });
  }
  function text(tag, value) { var el = document.createElement(tag); el.textContent = value; return el; }

  function mount() {
    var gate = document.createElement('div');
    gate.id = 'gate';
    var form = document.createElement('form');
    form.autocomplete = 'off';
    form.appendChild(text('h1', [course.short, course.title].filter(Boolean).join(' ')));
    form.appendChild(text('p', cfg.hint || [course.org, 'Enter the course password.'].filter(Boolean).join('. ')));
    var label = text('label', 'Password'); label.htmlFor = 'gate-pw';
    var input = document.createElement('input'); input.id = 'gate-pw'; input.type = 'password';
    var button = text('button', 'Enter'); button.type = 'submit';
    var err = text('p', ''); err.className = 'err'; err.setAttribute('role', 'alert');
    [label, input, button, err].forEach(function (el) { form.appendChild(el); });
    gate.appendChild(form);
    document.body.appendChild(gate);
    input.focus();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      sha256(input.value.trim().toLowerCase()).then(function (h) {
        if (h !== cfg.hash) { err.textContent = 'That password is not right.'; input.select(); return; }
        try { localStorage.setItem(KEY, '1'); } catch (e2) {}
        gate.remove();
        document.documentElement.classList.remove('gated');
        window.dispatchEvent(new Event('course-unlocked'));
      });
    });
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
