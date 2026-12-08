// Fruit & Passion: quote builder, lead forms and language-aware messages
(function () {
  var ENDPOINT = 'https://formsubmit.co/ajax/sales@fruitandpassionsweet.com';
  var es = document.documentElement.lang === 'es';
  var T = es ? {
    sending: 'Enviando...', ok: '¡Gracias! Yohanna te escribirá pronto con tu cotización, normalmente en 48 horas.',
    err: 'No pudimos enviar tu solicitud. Escríbenos por Instagram @fruit.andpassion o llama al (813) 516-6605.',
    need: 'Por favor escribe tu nombre y un celular o correo para poder responderte.',
    sum: function (o, s) { return 'Pastel para ' + o.toLowerCase() + ', ' + s.toLowerCase() + ' invitados'; }
  } : {
    sending: 'Sending...', ok: 'Thank you! Yohanna will message you soon with your quote, usually within 48 hours.',
    err: 'We could not send your request. Message us on Instagram @fruit.andpassion or call (813) 516-6605.',
    need: 'Please add your name and a mobile number or email so we can reply.',
    sum: function (o, s) { return o + ' cake for ' + s.toLowerCase() + ' guests'; }
  };

  function picked(root, group) {
    var b = root.querySelector('.pill.on[data-group="' + group + '"]');
    return b ? b.textContent.trim() : '';
  }
  function refresh(root) {
    var out = root.querySelector('[data-summary]');
    if (out) out.textContent = T.sum(picked(root, 'occ'), picked(root, 'size'));
  }
  document.querySelectorAll('.pill').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var root = btn.closest('#builder') || document;
      root.querySelectorAll('.pill[data-group="' + btn.dataset.group + '"]').forEach(function (b) {
        b.classList.toggle('on', b === btn); b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      refresh(root);
    });
  });
  var builder = document.getElementById('builder');
  if (builder) refresh(builder);

  function note(root, cls, text) {
    var n = root.querySelector('.form-note');
    if (!n) { n = document.createElement('p'); n.className = 'form-note'; n.setAttribute('role', 'status'); root.appendChild(n); }
    n.className = 'form-note ' + cls; n.textContent = text;
  }
  function wire(root, formName) {
    var btn = root.querySelector('button.btn');
    if (!btn) return;
    var hp = document.createElement('input');
    hp.type = 'text'; hp.name = '_honey'; hp.className = 'hp'; hp.tabIndex = -1; hp.autocomplete = 'off'; hp.setAttribute('aria-hidden', 'true');
    root.appendChild(hp);
    btn.addEventListener('click', function () {
      if (hp.value) return;
      var data = { _subject: 'New website lead: ' + formName, _template: 'table', Form: formName, Language: es ? 'Español' : 'English', Page: location.href };
      var occ = picked(root, 'occ'), size = picked(root, 'size');
      if (occ) data.Occasion = occ;
      if (size) data.Guests = size;
      var filled = 0;
      root.querySelectorAll('label').forEach(function (l) {
        var i = l.querySelector('input'); if (!i) return;
        var k = l.childNodes[0].textContent.trim(); data[k] = i.value.trim(); if (i.value.trim()) filled++;
      });
      if (filled < 2) { note(root, 'err', T.need); return; }
      var label = btn.textContent; btn.disabled = true; btn.textContent = T.sending;
      fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function () { note(root, 'ok', T.ok); btn.textContent = label; root.querySelectorAll('input:not(.hp)').forEach(function (i) { i.value = ''; }); })
        .catch(function () { note(root, 'err', T.err); btn.textContent = label; })
        .finally(function () { btn.disabled = false; });
    });
  }
  if (builder) wire(builder, 'Quote request');
  document.querySelectorAll('form').forEach(function (f) {
    if (f === builder) return;
    f.addEventListener('submit', function (e) { e.preventDefault(); });
    wire(f, 'Family Celebration Club');
  });
})();
