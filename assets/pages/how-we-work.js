/* How we work page: signal selector, tabs. Progressive enhancement; the page reads fully without JS. */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('hww-js');

  // Signal selector
  var chips = document.getElementById('signalChips');
  var insight = document.getElementById('signalInsight');
  var list = document.getElementById('signalList');
  if (chips && insight && list) {
    var info = {};
    list.querySelectorAll('li[data-signal]').forEach(function (li) { info[li.getAttribute('data-signal')] = li.textContent.trim(); });
    chips.hidden = false;
    var select = function (key) {
      chips.querySelectorAll('button').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-signal') === key));
      });
      document.querySelectorAll('.hww-node').forEach(function (n) {
        n.classList.toggle('is-active', n.getAttribute('data-signal') === key);
      });
      insight.textContent = info[key];
    };
    chips.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-signal]');
      if (b) select(b.getAttribute('data-signal'));
    });
  }

  // Tabs (arrow keys, Home, End)
  document.querySelectorAll('[data-tabs]').forEach(function (tablist) {
    var id = tablist.getAttribute('data-tabs');
    var wrap = document.querySelector('[data-tabpanels="' + id + '"]');
    if (!wrap) return;
    var panels = Array.prototype.slice.call(wrap.children);
    var tabs = panels.map(function (panel, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.id = 'hww-tab-' + id + '-' + i;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-controls', 'hww-panel-' + id + '-' + i);
      b.innerHTML = panel.getAttribute('data-label');
      panel.id = 'hww-panel-' + id + '-' + i;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', b.id);
      tablist.appendChild(b);
      return b;
    });
    var layers = id === 'arch' ? document.querySelectorAll('#archLayers li') : [];
    var activate = function (n, focus) {
      tabs.forEach(function (b, i) {
        var on = i === n;
        b.setAttribute('aria-selected', String(on));
        b.tabIndex = on ? 0 : -1;
        panels[i].hidden = !on;
      });
      if (layers.length) {
        var used = (panels[n].getAttribute('data-layers') || '').split(',');
        layers.forEach(function (li) { li.classList.toggle('is-active', used.indexOf(li.getAttribute('data-layer')) !== -1); });
      }
      if (focus) tabs[n].focus();
    };
    tablist.addEventListener('click', function (e) {
      var i = tabs.indexOf(e.target.closest('button'));
      if (i > -1) activate(i, false);
    });
    tablist.addEventListener('keydown', function (e) {
      var i = tabs.indexOf(document.activeElement), n = -1;
      if (i < 0) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = tabs.length - 1;
      if (n > -1) { e.preventDefault(); activate(n, true); }
    });
    tablist.hidden = false;
    activate(0, false);
  });
})();
