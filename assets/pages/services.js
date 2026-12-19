(function () {
  var form = document.getElementById('calc');
  if (!form) return;
  var ids = ['incidents', 'hours', 'people', 'rate', 'reduction'];
  var fmt = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
  var num = function (id) { return Number(document.getElementById(id).value); };
  function update() {
    ids.forEach(function (id) {
      var v = num(id);
      document.getElementById(id + '-value').textContent = (id === 'rate' ? '£' : '') + v + (id === 'reduction' ? '%' : '');
    });
    var i = num('incidents'), h = num('hours'), p = num('people'), r = num('rate'), red = num('reduction') / 100;
    var annual = i * h * p * r * 12;
    document.getElementById('out-cost').textContent = '£' + fmt.format(annual);
    document.getElementById('out-savings').textContent = '£' + fmt.format(annual * red);
    document.getElementById('out-hours').textContent = fmt.format(i * h * p * 12 * red) + ' hours per year';
    document.getElementById('out-suggest').textContent = i > 20
      ? 'Observability Assessment Sprint, then OTEL Foundation Build'
      : 'A free architecture review, then a targeted setup';
  }
  ids.forEach(function (id) { document.getElementById(id).addEventListener('input', update); });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  update();
})();
