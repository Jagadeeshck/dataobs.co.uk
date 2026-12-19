/*! DataObs shared script. No cookies, no third-party requests. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.DataObs = api;
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', api.init);
    } else {
      api.init();
    }
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var THEME_KEY = 'dataobs-theme';
  var CONTACT_EMAIL = 'hello@dataobs.co.uk';
  var TOPICS = ['product', 'elasticsearch', 'observability', 'other'];
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var FIELD_ORDER = ['name', 'email', 'organization', 'topic', 'message'];

  /* ---------- Pure functions ---------- */

  function str(v) {
    return typeof v === 'string' ? v : (v == null ? '' : String(v));
  }

  function validateEnquiry(values) {
    var v = values || {};
    var errors = {};
    var name = str(v.name).trim();
    var email = str(v.email).trim();
    var org = str(v.organization).trim();
    var message = str(v.message).trim();
    var topic = str(v.topic);

    if (!name) errors.name = 'Enter your name.';
    else if (name.length > 100) errors.name = 'Name must be 100 characters or fewer.';

    if (!email) errors.email = 'Enter your email address.';
    else if (email.length > 254 || !EMAIL_RE.test(email)) errors.email = 'Enter a valid email address, for example name@company.com.';

    if (!org) errors.organization = 'Enter your organization.';
    else if (org.length > 150) errors.organization = 'Organization must be 150 characters or fewer.';

    if (TOPICS.indexOf(topic) === -1) errors.topic = 'Choose a topic.';

    if (!message) errors.message = 'Enter a message.';
    else if (message.length < 10) errors.message = 'Message must be at least 10 characters.';
    else if (message.length > 3000) errors.message = 'Message must be 3000 characters or fewer.';

    if (str(v.company_website) !== '') errors.company_website = 'This field must be empty.';

    return { valid: Object.keys(errors).length === 0, errors: errors };
  }

  function topicFromQuery(search) {
    var value = '';
    try {
      value = new URLSearchParams(str(search)).get('topic') || '';
    } catch (e) {
      value = '';
    }
    value = value.trim().toLowerCase();
    return TOPICS.indexOf(value) === -1 ? 'other' : value;
  }

  /* ---------- Theme ---------- */

  function readStoredTheme() {
    try {
      var t = window.localStorage.getItem(THEME_KEY);
      return t === 'light' || t === 'dark' ? t : null;
    } catch (e) {
      return null;
    }
  }

  function storeTheme(t) {
    try {
      window.localStorage.setItem(THEME_KEY, t);
    } catch (e) { /* storage blocked: keep in-memory choice only */ }
  }

  function systemTheme() {
    try {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch (e) {
      return 'light';
    }
  }

  var SUN = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>';
  var MOON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3A7 7 0 0 0 21 12.79z"/></svg>';

  function initTheme() {
    var rootEl = document.documentElement;
    var theme = readStoredTheme() || systemTheme();
    rootEl.setAttribute('data-theme', theme);
    var toggles = document.querySelectorAll('[data-theme-toggle]');

    function paint() {
      for (var i = 0; i < toggles.length; i++) {
        toggles[i].innerHTML = theme === 'dark' ? SUN : MOON;
        toggles[i].setAttribute('aria-label', 'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' mode');
      }
    }
    paint();
    for (var i = 0; i < toggles.length; i++) {
      toggles[i].addEventListener('click', function () {
        theme = theme === 'dark' ? 'light' : 'dark';
        rootEl.setAttribute('data-theme', theme);
        storeTheme(theme);
        paint();
      });
    }
  }

  /* ---------- Mobile menu ---------- */

  function initMenu() {
    var btn = document.querySelector('.menu-btn');
    var nav = document.getElementById('mobile-nav');
    if (!btn || !nav) return;
    function set(open) {
      nav.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    btn.addEventListener('click', function () {
      set(!nav.classList.contains('open'));
    });
    var links = nav.querySelectorAll('a');
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener('click', function () { set(false); });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        set(false);
        btn.focus();
      }
    });
  }

  /* ---------- Scroll reveal ---------- */

  function initReveal() {
    var els = document.querySelectorAll('.reveal');
    if (!els.length) return;
    var reduce = false;
    try {
      reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) { /* ignore */ }
    var i;
    if (reduce || typeof IntersectionObserver === 'undefined') {
      for (i = 0; i < els.length; i++) els[i].classList.add('show');
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('show');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.16 });
    for (i = 0; i < els.length; i++) io.observe(els[i]);
  }

  /* ---------- Enquiry form ---------- */

  function formValues(form) {
    var values = {};
    var names = FIELD_ORDER.concat(['company_website']);
    names.forEach(function (n) {
      var el = form.elements[n];
      values[n] = el ? el.value : '';
    });
    return values;
  }

  function errorElement(form, name) {
    var field = form.elements[name];
    if (!field) return null;
    var ids = (field.getAttribute('aria-describedby') || '').split(/\s+/);
    for (var i = 0; i < ids.length; i++) {
      if (ids[i] && /error/i.test(ids[i])) {
        var el = document.getElementById(ids[i]);
        if (el) return el;
      }
    }
    return document.getElementById(name + '-error');
  }

  function showErrors(form, errors) {
    var firstInvalid = null;
    FIELD_ORDER.forEach(function (name) {
      var field = form.elements[name];
      var msg = errors[name];
      var out = errorElement(form, name);
      if (out) out.textContent = msg || '';
      if (field) {
        if (msg) {
          field.setAttribute('aria-invalid', 'true');
          if (!firstInvalid) firstInvalid = field;
        } else {
          field.removeAttribute('aria-invalid');
        }
      }
    });
    if (firstInvalid) firstInvalid.focus();
  }

  function statusRegion(form) {
    var region = document.getElementById('form-status');
    if (!region) {
      region = document.createElement('div');
      region.id = 'form-status';
      form.parentNode.insertBefore(region, form);
    }
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('role', 'status');
    return region;
  }

  function mailtoHref(values) {
    var body = 'Name: ' + str(values.name).trim() +
      '\nEmail: ' + str(values.email).trim() +
      '\nOrganization: ' + str(values.organization).trim() +
      '\nTopic: ' + str(values.topic) +
      '\n\n' + str(values.message).trim();
    return 'mailto:' + CONTACT_EMAIL +
      '?subject=' + encodeURIComponent('DataObs enquiry: ' + str(values.topic)) +
      '&body=' + encodeURIComponent(body);
  }

  function showConfirmation(form, region) {
    region.className = 'form-status form-status-ok';
    region.textContent = 'Thank you. Your enquiry has been sent and we will reply by email.';
    form.hidden = true;
    form.style.display = 'none';
  }

  function showFailure(region) {
    region.className = 'form-status form-status-error';
    region.textContent = '';
    region.appendChild(document.createTextNode('Your enquiry could not be sent. Your details are still in the form. Please try again or email '));
    var a = document.createElement('a');
    a.href = 'mailto:' + CONTACT_EMAIL;
    a.textContent = CONTACT_EMAIL;
    region.appendChild(a);
    region.appendChild(document.createTextNode('.'));
  }

  // Resolves 'ok' on success (or mailto fallback / bot-trap), 'error' on invalid input or failed send.
  function submitEnquiry(form) {
    var values = formValues(form);
    var region = statusRegion(form);
    var result = validateEnquiry(values);

    // Honeypot: report success silently, send nothing.
    if (values.company_website !== '') {
      showConfirmation(form, region);
      return Promise.resolve('ok');
    }

    delete result.errors.company_website;
    var hasErrors = Object.keys(result.errors).length > 0;
    showErrors(form, result.errors);
    if (hasErrors) {
      region.className = 'form-status';
      region.textContent = '';
      return Promise.resolve('error');
    }
    region.textContent = '';

    var endpoint = (form.getAttribute('data-endpoint') || '').trim();
    if (!endpoint) {
      window.location.href = mailtoHref(values);
      return Promise.resolve('ok');
    }

    var submitBtn = form.querySelector('[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    return fetch(endpoint, {
      method: 'POST',
      body: new FormData(form),
      headers: { Accept: 'application/json' }
    }).then(function (res) {
      if (submitBtn) submitBtn.disabled = false;
      if (res.ok) {
        showConfirmation(form, region);
        return 'ok';
      }
      showFailure(region);
      return 'error';
    }, function () {
      if (submitBtn) submitBtn.disabled = false;
      showFailure(region);
      return 'error';
    });
  }

  function initForm() {
    var form = document.querySelector('form[data-endpoint]') || document.getElementById('enquiry-form');
    if (!form) return;
    var topic = form.elements.topic;
    if (topic) topic.value = topicFromQuery(window.location.search);
    form.setAttribute('novalidate', '');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      submitEnquiry(form);
    });
  }

  function init() {
    initTheme();
    initMenu();
    initReveal();
    initForm();
  }

  return {
    validateEnquiry: validateEnquiry,
    topicFromQuery: topicFromQuery,
    submitEnquiry: submitEnquiry,
    init: init
  };
});
