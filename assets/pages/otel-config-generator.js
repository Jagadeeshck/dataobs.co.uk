/*! DataObs OTel config generator. Runs entirely in the browser: no network requests, no cookies, no storage. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.OtelConfigGenerator = api;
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

  var SOURCE_TYPES = [
    ['linux', 'Linux / host metrics and logs'],
    ['windows', 'Windows / host metrics and logs'],
    ['elasticsearch', 'Elasticsearch cluster (metrics + logs)'],
    ['opensearch', 'OpenSearch cluster (metrics + logs)'],
    ['k8s', 'Kubernetes cluster (pod metrics + logs)'],
    ['docker', 'Docker containers (metrics + logs)'],
    ['app', 'Application (OTLP SDK: traces, metrics, logs)'],
    ['postgres', 'PostgreSQL / MySQL (metrics)'],
    ['kafka', 'Kafka (metrics + consumer lag)'],
    ['cloudwatch', 'AWS CloudWatch (metrics + logs)'],
    ['custom', 'Custom / OTLP endpoint']
  ];
  var ENDPOINT_TYPES = ['elasticsearch', 'opensearch', 'postgres', 'kafka', 'custom'];
  // Source types that produce a receiver. The others are accepted but generate nothing, as in the original tool.
  var SUPPORTED_TYPES = ['linux', 'elasticsearch', 'app', 'custom'];

  // fields: [key, label, default]. Secrets are never typed in: the config reads them from an environment variable.
  var BACKENDS = {
    elastic: { label: 'Elasticsearch', secret: 'ELASTICSEARCH_PASSWORD', fields: [['endpoint', 'Endpoint', 'http://localhost:9200'], ['prefix', 'Index prefix', 'otel'], ['username', 'Username (optional)', '']] },
    gcloud: { label: 'Grafana Cloud', secret: 'GRAFANA_API_KEY', fields: [['endpoint', 'OTLP endpoint', '']] },
    glocal: { label: 'Grafana (self-hosted)', secret: '', fields: [['endpoint', 'OTLP endpoint', 'http://localhost:4317']] },
    opensearch: { label: 'OpenSearch', secret: 'OPENSEARCH_PASSWORD', fields: [['endpoint', 'Endpoint', 'http://localhost:9200'], ['prefix', 'Index prefix', 'otel'], ['username', 'Username (optional)', '']] },
    datadog: { label: 'Datadog', secret: 'DATADOG_API_KEY', fields: [['site', 'Datadog site', 'datadoghq.eu']] },
    debug: { label: 'Debug (stdout, for testing)', secret: '', fields: [] }
  };

  // ---- YAML serialisation ----
  // Quote a string only when a plain scalar would change meaning or break the document.
  function scalar(v) {
    if (typeof v !== 'string') return String(v);
    var needsQuote = v === '' ||
      /^[\s\-?:,\[\]{}#&*!|>'"%@`]/.test(v) ||
      /\s$/.test(v) ||
      /: |:$| #|[\r\n\t]/.test(v) ||
      /^(true|false|yes|no|on|off|null|~)$/i.test(v) ||
      /^[-+]?(\d[\d_]*)?\.?\d+([eE][-+]?\d+)?$/.test(v) ||
      /^0[xo][0-9a-f]+$/i.test(v);
    return needsQuote ? JSON.stringify(v) : v;
  }
  function isObj(v) { return v !== null && typeof v === 'object'; }
  function toYaml(obj, indent) {
    indent = indent || 0;
    var pad = new Array(indent + 1).join(' ');
    if (Array.isArray(obj)) {
      return obj.map(function (v) {
        if (!isObj(v)) return pad + '- ' + scalar(v);
        // Compact form: first key of a mapping sits on the dash line.
        var inner = toYaml(v, indent + 2);
        return pad + '- ' + inner.slice(indent + 2);
      }).join('\n');
    }
    return Object.keys(obj).map(function (k) {
      var v = obj[k];
      if (isObj(v)) {
        var body = toYaml(v, indent + 2);
        return pad + k + ':' + (body ? '\n' + body : '');
      }
      return pad + k + ': ' + scalar(v);
    }).join('\n');
  }

  function cleanLabel(s) {
    return (String(s || '').replace(/[^a-zA-Z0-9\-_]/g, '-')) || 'source';
  }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }

  // ---- Pure generator ----
  // options: { sources:[{type,label,count,endpoint}], deploy:'agent'|'gateway'|'hybrid', gateway:string,
  //            backends:{ elastic:{endpoint,prefix,username}, ... } (a key's presence means it is selected) }
  function buildConfig(options) {
    options = options || {};
    var deploy = ['agent', 'gateway', 'hybrid'].indexOf(options.deploy) >= 0 ? options.deploy : 'agent';
    var gateway = String(options.gateway || '').trim() || 'otelcol-gateway:4317';
    var selected = Object.keys(options.backends || {}).filter(function (k) { return BACKENDS[k]; });
    var out = { configs: {}, errors: [], warnings: [], summary: null, sources: [], backends: selected };
    if (!selected.length) {
      out.errors.push('No exporters: select at least one backend.');
      return out;
    }
    var rows = (options.sources || []).map(function (s) {
      return {
        type: String(s.type || ''),
        label: cleanLabel(s.label),
        count: Math.min(50, Math.max(1, parseInt(s.count, 10) || 1)),
        endpoint: String(s.endpoint || '').trim()
      };
    });
    out.sources = rows;

    var exp = {}, exNames = [];
    selected.forEach(function (k) {
      var f = options.backends[k] || {};
      var get = function (n) { return String(f[n] == null ? '' : f[n]).trim(); };
      var prefix = get('prefix') || 'otel';
      var name;
      if (k === 'elastic') {
        name = 'elasticsearch/output';
        exp[name] = {
          endpoint: get('endpoint') || 'http://localhost:9200',
          logs_index: prefix + '-logs', traces_index: prefix + '-traces', metrics_index: prefix + '-metrics',
          password: '${ELASTICSEARCH_PASSWORD}',
          sending_queue: { enabled: true, num_consumers: 10, queue_size: 1000 },
          retry_on_failure: { enabled: true, initial_interval: '5s', max_interval: '30s', max_elapsed_time: '300s' }
        };
        if (get('username')) exp[name].user = get('username');
      } else if (k === 'glocal') {
        name = 'otlp/grafana-local';
        exp[name] = { endpoint: get('endpoint') || 'http://localhost:4317', tls: { insecure: true } };
      } else if (k === 'debug') {
        name = 'debug/output';
        exp[name] = { verbosity: 'detailed' };
      } else if (k === 'gcloud') {
        name = 'otlphttp/grafana';
        exp[name] = { endpoint: get('endpoint'), headers: { authorization: 'Basic ${GRAFANA_API_KEY}' } };
        if (!get('endpoint')) out.warnings.push('Grafana Cloud endpoint is empty. Fill it in before using the config.');
      } else if (k === 'opensearch') {
        name = 'elasticsearch/opensearch-output';
        exp[name] = { endpoint: get('endpoint') || 'http://localhost:9200', logs_index: prefix + '-logs', password: '${OPENSEARCH_PASSWORD}' };
        if (get('username')) exp[name].user = get('username');
      } else if (k === 'datadog') {
        name = 'datadog/output';
        exp[name] = { api: { key: '${DATADOG_API_KEY}', site: get('site') || 'datadoghq.eu' } };
      }
      exNames.push(name);
    });

    var rec = {}, metrics = [], logs = [], traces = [];
    rows.forEach(function (s) {
      var l = s.label, id;
      if (s.type === 'linux') {
        id = 'hostmetrics/' + l;
        rec[id] = { collection_interval: '60s', scrapers: { cpu: {}, disk: {}, load: {}, filesystem: {}, memory: {}, network: {}, paging: {}, process: { mute_process_name_error: true } } };
        rec['filelog/' + l] = { include: ['/var/log/syslog', '/var/log/messages', '/var/log/auth.log'], start_at: 'end', include_file_path: true, include_file_name: false, operators: [{ type: 'move', from: 'attributes["log.file.path"]', to: 'resource["log.file.path"]' }] };
        metrics.push(id); logs.push('filelog/' + l);
      } else if (s.type === 'elasticsearch') {
        var ep = s.endpoint || 'localhost:9200';
        id = 'elasticsearch/' + l;
        var m = {};
        ['elasticsearch.cluster.health', 'elasticsearch.node.shards.size', 'elasticsearch.index.documents', 'elasticsearch.node.documents', 'jvm.memory.heap.used', 'jvm.gc.collections.count', 'elasticsearch.cluster.shards'].forEach(function (n) { m[n] = { enabled: true }; });
        rec[id] = { endpoint: ep, collection_interval: '60s', metrics: m };
        metrics.push(id);
        if (ep.indexOf('localhost') >= 0) {
          rec['filelog/' + l + '-es'] = { include: ['/var/log/elasticsearch/*.log'], start_at: 'end' };
          logs.push('filelog/' + l + '-es');
        }
      } else if (s.type === 'app') {
        id = 'otlp/' + l;
        rec[id] = { protocols: { grpc: { endpoint: '0.0.0.0:4317' }, http: { endpoint: '0.0.0.0:4318' } } };
        metrics.push(id); logs.push(id); traces.push(id);
      } else if (s.type === 'custom') {
        id = 'otlp/' + l;
        rec[id] = { protocols: { grpc: { endpoint: s.endpoint || '0.0.0.0:4317' } } };
        metrics.push(id); logs.push(id); traces.push(id);
      } else if (SUPPORTED_TYPES.indexOf(s.type) < 0) {
        out.warnings.push('Source type "' + s.type + '" has no receiver template yet, so it adds nothing to the config.');
      }
    });
    metrics = uniq(metrics); logs = uniq(logs); traces = uniq(traces);

    var procs = ['memory_limiter', 'resourcedetection', 'batch'];
    var pipelines = function (exporters) {
      var p = {};
      if (metrics.length) p.metrics = { receivers: metrics, processors: procs, exporters: exporters };
      if (logs.length) p.logs = { receivers: logs, processors: procs, exporters: exporters };
      if (traces.length) p.traces = { receivers: traces, processors: procs, exporters: exporters };
      return p;
    };
    var detect = { detectors: ['env', 'system', 'docker'], timeout: '5s' };

    if (deploy !== 'gateway') {
      var hybrid = deploy === 'hybrid';
      out.configs.agent = '# DataObs OTel Agent Config\n# Generated by the DataObs OTel config generator (dataobs.co.uk). Review before use.\n# Deploy: one instance per host/node\n\n' + toYaml({
        extensions: { health_check: {}, pprof: { endpoint: '0.0.0.0:1777' }, zpages: { endpoint: '0.0.0.0:55679' } },
        receivers: rec,
        processors: { batch: { send_batch_size: 1000, timeout: '10s' }, memory_limiter: { check_interval: '1s', limit_mib: 512, spike_limit_mib: 128 }, resourcedetection: detect },
        exporters: hybrid ? { otlp: { endpoint: gateway, tls: { insecure: true } } } : exp,
        service: { extensions: ['health_check', 'pprof', 'zpages'], pipelines: pipelines(hybrid ? ['otlp'] : exNames) }
      }) + '\n';
    }
    if (deploy !== 'agent') {
      var gwPipe = { receivers: ['otlp'], processors: procs, exporters: exNames };
      out.configs.gateway = '# DataObs OTel Gateway Config\n# Generated by the DataObs OTel config generator (dataobs.co.uk). Review before use.\n# Deploy: one central instance, all agents forward here\n\n' + toYaml({
        extensions: { health_check: {} },
        receivers: { otlp: { protocols: { grpc: { endpoint: '0.0.0.0:4317' }, http: { endpoint: '0.0.0.0:4318' } } } },
        processors: { batch: { send_batch_size: 5000, timeout: '15s' }, memory_limiter: { check_interval: '1s', limit_mib: 1024, spike_limit_mib: 256 }, resourcedetection: detect },
        exporters: exp,
        // The gateway only has the otlp receiver, so every signal flows from it (source receivers live in the agent config).
        service: { extensions: ['health_check'], pipelines: { metrics: gwPipe, logs: gwPipe, traces: gwPipe } }
      }) + '\n';
    }
    if (!metrics.length && !logs.length && !traces.length) {
      out.warnings.push('No pipelines were generated because no source produced a receiver.');
    }
    out.summary = { deploy: deploy, receivers: Object.keys(rec).length, exporters: exNames.length, metrics: metrics.length > 0, logs: logs.length > 0, traces: traces.length > 0 };
    return out;
  }

  // ---- DOM ----
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { n.appendChild(c); });
    return n;
  }
  function field(id, labelText, control, hint) {
    var kids = [el('label', { 'for': id, text: labelText }), control];
    if (hint) kids.push(el('p', { 'class': 'hint', text: hint }));
    return el('div', { 'class': 'field' }, kids);
  }

  function init() {
    var $ = function (id) { return document.getElementById(id); };
    var sourceRows = $('sourceRows');
    if (!sourceRows) return;
    var state = { result: null, active: '' };
    var seq = 0;

    function announce(msg) { $('copyStatus').textContent = ''; setTimeout(function () { $('copyStatus').textContent = msg; }, 30); }

    function addSource() {
      var n = ++seq;
      var sel = el('select', { id: 'src-type-' + n, 'class': 'src-type' }, SOURCE_TYPES.map(function (t) { return el('option', { value: t[0], text: t[1] }); }));
      var label = el('input', { id: 'src-label-' + n, 'class': 'src-label', type: 'text', maxlength: '60', placeholder: 'e.g. prod-es-node-1 or my-app' });
      var count = el('input', { id: 'src-count-' + n, 'class': 'src-count', type: 'number', min: '1', max: '50', value: '1' });
      var ep = el('input', { id: 'src-endpoint-' + n, 'class': 'src-endpoint', type: 'text', maxlength: '200', placeholder: 'e.g. localhost:9200 or 10.0.0.1' });
      var epField = field('src-endpoint-' + n, 'Endpoint', ep);
      epField.hidden = true;
      var rm = el('button', { type: 'button', 'class': 'btn btn-secondary', text: 'Remove' });
      var row = el('fieldset', { 'class': 'source-row' }, [
        el('legend', { text: 'Source' }),
        field('src-type-' + n, 'Type', sel),
        field('src-label-' + n, 'Label', label),
        field('src-count-' + n, 'Count', count, 'Reference only. It does not change the YAML.'),
        epField, rm
      ]);
      sel.addEventListener('change', function () { epField.hidden = ENDPOINT_TYPES.indexOf(sel.value) < 0; });
      rm.addEventListener('click', function () { row.remove(); renumber(); $('addSource').focus(); });
      sourceRows.appendChild(row);
      renumber();
    }
    function renumber() {
      Array.prototype.forEach.call(sourceRows.children, function (r, i) {
        r.querySelector('legend').textContent = 'Source ' + (i + 1);
        r.querySelector('button').setAttribute('aria-label', 'Remove source ' + (i + 1));
      });
    }

    function renderBackends() {
      var wrap = $('backends');
      Object.keys(BACKENDS).forEach(function (k) {
        var b = BACKENDS[k];
        var cb = el('input', { type: 'checkbox', id: 'be-' + k, 'data-back': k });
        var box = el('div', { 'class': 'backend-fields form', id: 'fields-' + k });
        box.hidden = true;
        b.fields.forEach(function (f) {
          box.appendChild(field('be-' + k + '-' + f[0], f[1], el('input', { id: 'be-' + k + '-' + f[0], type: 'text', maxlength: '200', value: f[2], 'data-field': f[0] })));
        });
        if (b.secret) box.appendChild(el('p', { 'class': 'hint', text: 'Secret: the config reads it from the ' + b.secret + ' environment variable. Do not type it here.' }));
        cb.addEventListener('change', function () { box.hidden = !cb.checked; });
        wrap.appendChild(el('div', { 'class': 'backend' }, [
          el('label', { 'class': 'check', 'for': 'be-' + k }, [cb, document.createTextNode(' ' + b.label)]), box
        ]));
      });
    }

    function readOptions() {
      var sources = Array.prototype.map.call(sourceRows.children, function (r) {
        return { type: r.querySelector('.src-type').value, label: r.querySelector('.src-label').value, count: r.querySelector('.src-count').value, endpoint: r.querySelector('.src-endpoint').value };
      });
      var backends = {};
      document.querySelectorAll('#backends input[type=checkbox]:checked').forEach(function (cb) {
        var k = cb.getAttribute('data-back'), f = {};
        document.querySelectorAll('#fields-' + k + ' [data-field]').forEach(function (i) { f[i.getAttribute('data-field')] = i.value; });
        backends[k] = f;
      });
      return { sources: sources, deploy: document.querySelector('input[name=deploy]:checked').value, gateway: $('gatewayEndpoint').value, backends: backends };
    }

    function renderTabs() {
      var wrap = $('configTabs');
      wrap.textContent = '';
      Object.keys(state.result.configs).forEach(function (t) {
        var b = el('button', { type: 'button', 'class': 'btn btn-secondary', 'data-tab': t, 'aria-pressed': 'false', text: t === 'agent' ? 'Agent config' : 'Gateway config' });
        b.addEventListener('click', function () { showTab(t); });
        wrap.appendChild(b);
      });
      showTab(Object.keys(state.result.configs)[0]);
    }
    function showTab(t) {
      state.active = t;
      $('yamlOut').value = state.result.configs[t];
      document.querySelectorAll('#configTabs button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-tab') === t)); });
    }

    function renderNotes(res) {
      var ul = $('validation');
      ul.textContent = '';
      var add = function (prefix, text) { ul.appendChild(el('li', { text: prefix + ' ' + text })); };
      res.errors.forEach(function (e) { add('Error:', e); });
      if (res.summary) {
        var s = res.summary;
        if (s.deploy !== 'gateway') add('OK:', 'Agent config generated.');
        if (s.deploy !== 'agent') add('OK:', 'Gateway config generated.');
        add('OK:', s.receivers + ' receivers configured.');
        add('OK:', s.exporters + ' exporters configured.');
        add(s.metrics ? 'OK:' : 'Note:', 'Metrics pipeline: ' + (s.metrics ? 'included' : 'not configured') + '.');
        add(s.logs ? 'OK:' : 'Note:', 'Logs pipeline: ' + (s.logs ? 'included' : 'not configured') + '.');
        add(s.traces ? 'OK:' : 'Note:', 'Traces pipeline: ' + (s.traces ? 'included' : 'not configured (no OTLP application or custom sources)') + '.');
      }
      res.warnings.forEach(function (w) { add('Warning:', w); });
    }

    // ---- Diagram: built with createElementNS and textContent only ----
    var NS = 'http://www.w3.org/2000/svg';
    function svgEl(tag, attrs) { var n = document.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); }); return n; }
    function renderDiagram(res) {
      var svg = $('archSvg');
      svg.textContent = '';
      var rows = res.sources, deploy = res.summary.deploy, backs = res.backends, H = 500;
      var sy = function (i, n) { return ((i + 1) * H / (n + 1)) - 28; };
      var node = function (x, y, cls, l1, l2) {
        var g = svgEl('g', { 'class': cls });
        g.appendChild(svgEl('rect', { x: x, y: y, width: 160, height: 56, rx: 10, fill: 'none', 'stroke-width': 2 }));
        var t1 = svgEl('text', { x: x + 10, y: y + 24, 'font-size': 14 }); t1.textContent = l1;
        var t2 = svgEl('text', { x: x + 10, y: y + 42, 'font-size': 11 }); t2.textContent = l2;
        g.appendChild(t1); g.appendChild(t2); svg.appendChild(g);
      };
      var line = function (x1, y1, x2, y2) {
        svg.appendChild(svgEl('path', { d: 'M ' + x1 + ' ' + y1 + ' C ' + (x1 + 80) + ' ' + y1 + ', ' + (x2 - 80) + ' ' + y2 + ', ' + x2 + ' ' + y2, 'class': 'flow-line', fill: 'none' }));
      };
      rows.forEach(function (r, i) { node(60, sy(i, rows.length), 'node-src', r.label, r.type); });
      if (deploy !== 'gateway') rows.forEach(function (r, i) { node(280, sy(i, rows.length), 'node-agent', 'OTel Agent', r.label); });
      if (deploy !== 'agent') node(500, 220, 'node-gw', 'OTel Gateway', 'central collector');
      backs.forEach(function (b, i) { node(720, sy(i, backs.length), 'node-back', BACKENDS[b].label, 'backend'); });
      rows.forEach(function (r, i) {
        var y = sy(i, rows.length) + 28;
        if (deploy === 'gateway') line(220, y, 500, 248);
        else if (deploy === 'agent') backs.forEach(function (b, j) { line(440, y, 720, sy(j, backs.length) + 28); });
        else { line(220, y, 280, y); line(440, y, 500, 248); }
      });
      if (deploy !== 'agent') backs.forEach(function (b, j) { line(660, 248, 720, sy(j, backs.length) + 28); });
      var title = svgEl('title', {}); title.textContent = 'Telemetry architecture diagram'; svg.insertBefore(title, svg.firstChild);
    }

    function generate() {
      var res = buildConfig(readOptions());
      state.result = res;
      renderNotes(res);
      var has = !!res.summary;
      $('outputArea').hidden = !has;
      if (!has) { $('validation').focus(); return; }
      renderTabs();
      renderDiagram(res);
    }

    function download(blob, name) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(a.href);
    }

    $('addSource').addEventListener('click', addSource);
    $('generate').addEventListener('click', generate);
    document.querySelectorAll('input[name=deploy]').forEach(function (r) {
      r.addEventListener('change', function () { $('gatewayWrap').hidden = document.querySelector('input[name=deploy]:checked').value === 'gateway'; });
    });
    $('copyBtn').addEventListener('click', function () {
      var text = $('yamlOut').value;
      var ok = function () { announce('Copied the ' + state.active + ' config to the clipboard.'); };
      var fail = function () { $('yamlOut').focus(); $('yamlOut').select(); announce('Copy failed. The text is selected: press Ctrl+C or Cmd+C to copy it.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fail); else fail();
    });
    $('downloadYamlBtn').addEventListener('click', function () {
      download(new Blob([$('yamlOut').value], { type: 'text/yaml' }), state.active === 'agent' ? 'otel-agent.yaml' : 'otel-gateway.yaml');
      announce('Downloaded ' + state.active + ' config.');
    });
    $('downloadSvg').addEventListener('click', function () {
      // Export a standalone copy: explicit colours and a white background, since page CSS variables are not available in the file.
      var c = $('archSvg').cloneNode(true);
      c.setAttribute('xmlns', NS);
      c.setAttribute('width', '900'); c.setAttribute('height', '500');
      c.insertBefore(svgEl('rect', { x: 0, y: 0, width: 900, height: 500, fill: '#ffffff' }), c.firstChild);
      c.querySelectorAll('text').forEach(function (t) { t.setAttribute('fill', '#101826'); });
      c.querySelectorAll('rect[stroke-width]').forEach(function (r) { r.setAttribute('stroke', '#0b89a5'); });
      c.querySelectorAll('.flow-line').forEach(function (p) { p.setAttribute('stroke', '#0b89a5'); });
      download(new Blob([new XMLSerializer().serializeToString(c)], { type: 'image/svg+xml' }), 'diagram.svg');
      announce('Downloaded diagram.');
    });

    addSource();
    renderBackends();
  }

  return { buildConfig: buildConfig, toYaml: toYaml, init: init };
});
