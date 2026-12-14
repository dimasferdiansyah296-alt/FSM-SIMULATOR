/*!
 * layout.js
 * Perhitungan posisi node diagram dengan algoritma force-directed
 * (Fruchterman-Reingold sederhana) agar diagram terbaca rapi.
 */
(function (global) {
  'use strict';

  function compute(states, links, width, height, padding) {
    var positions = {};
    var n = states.length;
    if (n === 0) return positions;

    if (n === 1) {
      positions[states[0]] = { x: width / 2, y: height / 2 };
      return positions;
    }

    var i;
    var j;

    // Inisialisasi pada lingkaran + sedikit variasi acak.
    var ringRadius = Math.min(width, height) * 0.33;
    for (i = 0; i < n; i++) {
      var angle = (2 * Math.PI * i) / n;
      positions[states[i]] = {
        x: width / 2 + ringRadius * Math.cos(angle) + (Math.random() - 0.5) * 6,
        y: height / 2 + ringRadius * Math.sin(angle) + (Math.random() - 0.5) * 6
      };
    }

    var area = (width - 2 * padding) * (height - 2 * padding);
    var k = Math.sqrt(area / n) * 0.82;
    var temperature = Math.min(width, height) * 0.14;
    var centerX = width / 2;
    var centerY = height / 2;
    var iterations = 420;

    for (var step = 0; step < iterations; step++) {
      var disp = {};
      for (i = 0; i < n; i++) disp[states[i]] = { x: 0, y: 0 };

      // Gaya tolak antar semua pasangan node.
      for (i = 0; i < n; i++) {
        for (j = i + 1; j < n; j++) {
          var a = states[i];
          var b = states[j];
          var dx = positions[a].x - positions[b].x;
          var dy = positions[a].y - positions[b].y;
          var dist = Math.sqrt(dx * dx + dy * dy) || 0.01;
          var force = (k * k) / dist;
          var ux = dx / dist;
          var uy = dy / dist;
          disp[a].x += ux * force;
          disp[a].y += uy * force;
          disp[b].x -= ux * force;
          disp[b].y -= uy * force;
        }
      }

      // Gaya tarik sepanjang sisi (undirected, unik).
      for (i = 0; i < links.length; i++) {
        var s = links[i][0];
        var t = links[i][1];
        if (!positions[s] || !positions[t]) continue;
        var ldx = positions[s].x - positions[t].x;
        var ldy = positions[s].y - positions[t].y;
        var ldist = Math.sqrt(ldx * ldx + ldy * ldy) || 0.01;
        var attract = (ldist * ldist) / k;
        var lux = ldx / ldist;
        var luy = ldy / ldist;
        disp[s].x -= lux * attract;
        disp[s].y -= luy * attract;
        disp[t].x += lux * attract;
        disp[t].y += luy * attract;
      }

      // Gravitasi ringan ke tengah agar graf tidak "melebar" keluar kanvas.
      for (i = 0; i < n; i++) {
        var name = states[i];
        disp[name].x += (centerX - positions[name].x) * 0.035;
        disp[name].y += (centerY - positions[name].y) * 0.035;
      }

      // Batasi perpindahan sesuai temperatur lalu dinginkan.
      for (i = 0; i < n; i++) {
        var nm = states[i];
        var mag = Math.sqrt(disp[nm].x * disp[nm].x + disp[nm].y * disp[nm].y) || 0.01;
        var limited = Math.min(mag, temperature);
        positions[nm].x += (disp[nm].x / mag) * limited;
        positions[nm].y += (disp[nm].y / mag) * limited;
      }

      temperature *= 0.975;
      if (temperature < 0.6) break;
    }

    return normalize(positions, states, width, height, padding);
  }

  /**
   * Menggeser & menskalakan hasil layout agar seluruh node masuk ke dalam kanvas.
   */
  function normalize(positions, states, width, height, padding) {
    var minX = Infinity;
    var minY = Infinity;
    var maxX = -Infinity;
    var maxY = -Infinity;

    states.forEach(function (name) {
      var p = positions[name];
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    });

    var spanX = Math.max(maxX - minX, 1);
    var spanY = Math.max(maxY - minY, 1);
    var availableW = Math.max(width - 2 * padding, 1);
    var availableH = Math.max(height - 2 * padding, 1);
    var scale = Math.min(availableW / spanX, availableH / spanY);
    if (!isFinite(scale) || scale <= 0) scale = 1;
    // Jangan memperbesar berlebihan agar jarak antar node tetap natural.
    scale = Math.min(scale, 1.6);

    var offsetX = padding + (availableW - spanX * scale) / 2;
    var offsetY = padding + (availableH - spanY * scale) / 2;

    var result = {};
    states.forEach(function (name) {
      var p = positions[name];
      result[name] = {
        x: offsetX + (p.x - minX) * scale,
        y: offsetY + (p.y - minY) * scale
      };
    });
    return result;
  }

  global.FSMLayout = { compute: compute };
})(window);
