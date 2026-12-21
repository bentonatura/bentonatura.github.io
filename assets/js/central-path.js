// The central path in the Publications header, computed for real: maximise
// t·c·x + Σ log(bᵢ − aᵢ·x) for growing t, with Newton's method. Pointing at the
// drawing sets the objective c to the direction from the analytic centre to the
// pointer; the path and its optimal vertex follow. Without this script the
// drawing shows the same path for the objective it starts with.
(function () {
  var svg = document.querySelector("svg.central-path");
  if (!svg) return;
  var P = svg.querySelector(".cp-polytope").getAttribute("points").trim().split(/\s+/).map(function (p) { return p.split(",").map(Number); });
  var mid = P.reduce(function (s, p) { return [s[0] + p[0] / P.length, s[1] + p[1] / P.length]; }, [0, 0]);
  // the facets as a·x <= b, with unit normals pointing outwards
  var F = P.map(function (p, i) {
    var q = P[(i + 1) % P.length], a = [q[1] - p[1], p[0] - q[0]], l = Math.hypot(a[0], a[1]);
    if (a[0] * (mid[0] - p[0]) + a[1] * (mid[1] - p[1]) > 0) l = -l;
    a = [a[0] / l, a[1] / l];
    return [a[0], a[1], a[0] * p[0] + a[1] * p[1]];
  });

  function centre(c, t, x) {
    for (var k = 0; k < 30; k++) {
      var g0 = t * c[0], g1 = t * c[1], h00 = 0, h01 = 0, h11 = 0;
      F.forEach(function (f) {
        var r = 1 / (f[2] - f[0] * x[0] - f[1] * x[1]);
        g0 -= f[0] * r; g1 -= f[1] * r;
        r *= r; h00 += f[0] * f[0] * r; h01 += f[0] * f[1] * r; h11 += f[1] * f[1] * r;
      });
      var det = h00 * h11 - h01 * h01, d0 = (h11 * g0 - h01 * g1) / det, d1 = (h00 * g1 - h01 * g0) / det;
      var decrement = Math.sqrt(Math.max(0, d0 * g0 + d1 * g1)), step = decrement > 0.25 ? 1 / (1 + decrement) : 1;
      x = [x[0] + step * d0, x[1] + step * d1];
      if (decrement < 1e-6) break;
    }
    return x;
  }

  var start = centre([0, 0], 0, mid);
  var path = svg.querySelector(".cp-path"), iterates = svg.querySelectorAll(".cp-iterate"), ends = svg.querySelectorAll(".cp-optimum, .cp-glow");
  var T0 = 0.002, GROWTH = 1.22, N = 44, EVERY = 5; // 45 points on the path; every 5th is drawn as an iterate

  function draw(angle) {
    var c = [Math.cos(angle), Math.sin(angle)], x = start, d = "M" + x[0].toFixed(1) + "," + x[1].toFixed(1), shown = 0;
    place(iterates[shown++], x);
    for (var k = 0, t = T0; k <= N; k++, t *= GROWTH) {
      x = centre(c, t, x);
      d += "L" + x[0].toFixed(1) + "," + x[1].toFixed(1);
      if (k % EVERY === EVERY - 1 && shown < iterates.length) place(iterates[shown++], x);
    }
    path.setAttribute("d", d);
    ends.forEach(function (e) { place(e, x); });
  }
  function place(e, x) { e.setAttribute("cx", x[0].toFixed(1)); e.setAttribute("cy", x[1].toFixed(1)); }

  var home = Number(svg.dataset.objective) * Math.PI / 180, now = home, goal = home, frame = 0;
  function turn() {
    var d = Math.atan2(Math.sin(goal - now), Math.cos(goal - now)); // the short way round
    now += Math.abs(d) < 0.004 ? d : d * 0.16;
    draw(now);
    frame = Math.abs(d) < 0.004 ? 0 : requestAnimationFrame(turn);
  }
  function aim(angle) {
    goal = angle;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) now = goal; // no gliding
    if (!frame) frame = requestAnimationFrame(turn);
  }

  svg.addEventListener("pointermove", function (e) {
    var p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    svg.classList.add("live"); // stop the opening animation
    aim(Math.atan2(p.y - start[1], p.x - start[0]));
  });
  svg.addEventListener("pointerleave", function () { aim(home); });
})();
