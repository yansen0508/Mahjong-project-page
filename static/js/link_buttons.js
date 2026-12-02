(function () {
  'use strict';

  var modal = document.getElementById('soon-modal');
  var nameEl = document.getElementById('soon-name');
  var okButton = document.getElementById('soon-ok');
  var lastFocus = null;

  function open(name, from) {
    lastFocus = from;
    nameEl.textContent = name;
    modal.classList.add('is-active');
    okButton.focus();
  }

  function close() {
    modal.classList.remove('is-active');
    if (lastFocus) { lastFocus.focus(); }
    lastFocus = null;
  }

  Array.prototype.forEach.call(document.querySelectorAll('.publication-links a.external-link'), function (a) {
    a.addEventListener('click', function (ev) {
      if (a.getAttribute('href')) { return; }
      ev.preventDefault();
      open(a.getAttribute('data-name'), a);
    });
  });

  okButton.addEventListener('click', close);
  modal.querySelector('.modal-background').addEventListener('click', close);
  modal.querySelector('.modal-close').addEventListener('click', close);
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && modal.classList.contains('is-active')) { close(); }
  });
})();
