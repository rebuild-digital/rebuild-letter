(function () {
  var canvases = document.querySelectorAll('[data-signal-field]');
  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  canvases.forEach(function (canvas) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var cols = parseInt(canvas.dataset.cols, 10) || 13;
    var rows = parseInt(canvas.dataset.rows, 10) || 13;
    var dotGap = parseFloat(canvas.dataset.dotGap) || 0.35;
    var speed = parseFloat(canvas.dataset.speed) || 0.6;
    var frequency = parseFloat(canvas.dataset.frequency) || 0.8;
    var seed = parseInt(canvas.dataset.seed, 10) || 2025;

    var dpr = window.devicePixelRatio || 1;
    var raf;

    function resize() {
      var rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seededRandom(i) {
      var x = Math.sin(seed + i * 127.1) * 43758.5453;
      return x - Math.floor(x);
    }

    function draw(t) {
      var w = canvas.width / dpr;
      var h = canvas.height / dpr;
      ctx.clearRect(0, 0, w, h);

      var cellW = w / cols;
      var cellH = h / rows;
      var maxRadius = Math.min(cellW, cellH) * (1 - dotGap) * 0.5;
      var minRadius = maxRadius * 0.15;

      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var cx = (c + 0.5) * cellW;
          var cy = (r + 0.5) * cellH;
          var idx = r * cols + c;
          var phase = seededRandom(idx) * Math.PI * 2;

          var wave;
          if (prefersReducedMotion) {
            wave = 0.6;
          } else {
            wave = 0.5 + 0.5 * Math.sin(t * speed + (c + r) * frequency + phase);
          }

          var radius = minRadius + (maxRadius - minRadius) * wave;
          var opacity = 0.15 + 0.85 * wave;

          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(34, 34, 62, ' + opacity + ')';
          ctx.fill();
        }
      }

      if (!prefersReducedMotion) {
        raf = requestAnimationFrame(function () { draw(t + 0.016); });
      }
    }

    resize();
    draw(0);

    var resizeTimeout;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(function () {
        resize();
        if (prefersReducedMotion) draw(0);
      }, 150);
    });
  });
})();
