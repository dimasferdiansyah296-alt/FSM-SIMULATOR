/*!
 * diagram.js
 * Menggambar diagram state machine (SVG) beserta sorotan simulasi:
 * node aktif, transisi terpakai, state awal, dan state akhir.
 */
(function (global) {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var RADIUS = 26;
  var PADDING = 88;
  var NODE_GAP = 6;      // jarak kecil antara ujung panah dan tepi lingkaran
  var CURVE = 0.22;      // besarnya lengkungan untuk transisi dua arah
  var START_LENGTH = 40; // panjang panah penanda state awal

  function svgEl(name, attrs) {
    var node = document.createElementNS(NS, name);
    if (attrs) {
      for (var key in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, key) &&
            attrs[key] !== null && attrs[key] !== undefined) {
          node.setAttribute(key, attrs[key]);
        }
      }
    }
    return node;
  }

  function clear(element) {
    while (element.firstChild) element.removeChild(element.firstChild);
  }

  function pointTowards(center, target, distance) {
    var dx = target.x - center.x;
    var dy = target.y - center.y;
    var d = Math.sqrt(dx * dx + dy * dy) || 0.001;
    return { x: center.x + (dx / d) * distance, y: center.y + (dy / d) * distance };
  }

  function addMarker(defs, id, color) {
    var marker = svgEl('marker', {
      id: id,
      viewBox: '0 0 10 10',
      refX: '10',
      refY: '5',
      markerWidth: '12',
      markerHeight: '12',
      markerUnits: 'userSpaceOnUse',
      orient: 'auto'
    });
    marker.appendChild(svgEl('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: color }));
    defs.appendChild(marker);
  }

  function Diagram(svg, options) {
    options = options || {};
    this.svg = svg;
    this.width = options.width || 900;
    this.height = options.height || 560;
    this.machine = null;
    this.positions = {};
    this.highlight = { active: {}, used: {} };
    this.onNodeMoved = options.onNodeMoved || function () {};

    clear(svg);
    this.defs = svgEl('defs');
    addMarker(this.defs, 'arrow-default', '#94a3b8');
    addMarker(this.defs, 'arrow-used', '#d97706');
    addMarker(this.defs, 'arrow-start', '#475569');
    svg.appendChild(this.defs);

    this.scene = svgEl('g', { 'class': 'scene' });
    svg.appendChild(this.scene);

    this._bindDragRoot();
  }

  Diagram.prototype.setMachine = function (machine) {
    var changed = !this.machine ||
      this.machine.states.join('\u0000') !== machine.states.join('\u0000');
    this.machine = machine;
    if (changed || this._positionsMissing(machine)) {
      this.relayout();
    } else {
      this.render();
    }
  };

  Diagram.prototype._positionsMissing = function (machine) {
    var self = this;
    return machine.states.some(function (name) { return !self.positions[name]; });
  };

  Diagram.prototype.relayout = function () {
    if (!this.machine) {
      this.positions = {};
      this.render();
      return;
    }
    var links = [];
    var seen = {};
    this.machine.transitions.forEach(function (t) {
      if (t.from === t.to) return;
      var key = [t.from, t.to].sort().join('\u0000');
      if (seen[key]) return;
      seen[key] = true;
      links.push([t.from, t.to]);
    });

    this.positions = global.FSMLayout.compute(
      this.machine.states, links, this.width, this.height, PADDING
    );
    this.render();
  };

  Diagram.prototype.setHighlight = function (highlight) {
    this.highlight = {
      active: toLookup(highlight && highlight.active),
      used: toLookup(highlight && highlight.used)
    };
    this.render();
  };

  function toLookup(list) {
    var map = {};
    if (!list) return map;
    if (typeof list.forEach === 'function') {
      list.forEach(function (item) { map[item] = true; });
    }
    return map;
  }

  /* ---------------------------------------------------------------- render */

  Diagram.prototype.render = function () {
    clear(this.scene);
    var machine = this.machine;
    if (!machine || !machine.states.length) return;

    var self = this;
    var pos = this.positions;

    this._renderStartMarker(machine, pos);
    this._renderEdges(machine, pos);

    machine.states.forEach(function (name) {
      if (pos[name]) self._renderNode(machine, name, pos[name]);
    });
  };

  Diagram.prototype._renderStartMarker = function (machine, pos) {
    var p = pos[machine.initial];
    if (!p) return;

    var useLeft = (p.x - RADIUS - START_LENGTH) > 12;
    var group = svgEl('g', { 'class': 'edge start-edge' });
    var from;
    var to;

    if (useLeft) {
      from = { x: p.x - RADIUS - START_LENGTH, y: p.y };
      to = { x: p.x - RADIUS - 2, y: p.y };
    } else {
      from = { x: p.x, y: p.y - RADIUS - START_LENGTH };
      to = { x: p.x, y: p.y - RADIUS - 2 };
    }

    group.appendChild(svgEl('path', {
      'class': 'line',
      d: 'M ' + from.x + ' ' + from.y + ' L ' + to.x + ' ' + to.y,
      'marker-end': 'url(#arrow-start)'
    }));

    var label;
    if (useLeft) {
      label = svgEl('text', {
        'class': 'label',
        'text-anchor': 'middle',
        x: (from.x + to.x) / 2,
        y: from.y + 16
      });
    } else {
      label = svgEl('text', {
        'class': 'label',
        'text-anchor': 'end',
        x: from.x - 10,
        y: (from.y + to.y) / 2
      });
    }
    label.textContent = 'start';
    group.appendChild(label);
    this.scene.appendChild(group);
  };

  Diagram.prototype._renderEdges = function (machine, pos) {
    var self = this;
    var groups = {};

    machine.transitions.forEach(function (t, index) {
      var pairKey = [t.from, t.to].sort().join('\u0000');
      if (!groups[pairKey]) groups[pairKey] = {};
      var dirKey = t.from + '\u0000' + t.to;
      if (!groups[pairKey][dirKey]) {
        groups[pairKey][dirKey] = { from: t.from, to: t.to, symbols: [], indices: [] };
      }
      var dir = groups[pairKey][dirKey];
      var display = t.epsilon ? machine.epsilonSymbol : t.symbol;
      if (dir.symbols.indexOf(display) === -1) dir.symbols.push(display);
      dir.indices.push(index);
    });

    Object.keys(groups).forEach(function (pairKey) {
      var dirMap = groups[pairKey];
      var dirKeys = Object.keys(dirMap);
      var isSelfLoop = dirMap[dirKeys[0]].from === dirMap[dirKeys[0]].to;
      var bidirectional = dirKeys.length > 1;

      dirKeys.forEach(function (dirKey) {
        var dir = dirMap[dirKey];
        var from = pos[dir.from];
        var to = pos[dir.to];
        if (!from || !to) return;

        var isUsed = dir.indices.some(function (i) { return self.highlight.used[i]; });
        self._renderEdgePath(dir, from, to, isSelfLoop, bidirectional, isUsed);
      });
    });
  };

  Diagram.prototype._renderEdgePath = function (dir, from, to, isSelfLoop, bidirectional, isUsed) {
    var pathData;
    var midPoint;

    if (isSelfLoop) {
      var loop = selfLoopGeometry(from);
      pathData = loop.d;
      midPoint = loop.label;
    } else if (bidirectional) {
      var curve = curvedGeometry(from, to, CURVE);
      pathData = curve.d;
      midPoint = curve.label;
    } else {
      var straight = straightGeometry(from, to);
      pathData = straight.d;
      midPoint = straight.label;
    }

    var className = 'edge' + (isUsed ? ' used' : '');
    var group = svgEl('g', { 'class': className });
    var marker = isUsed ? 'url(#arrow-used)' : 'url(#arrow-default)';

    var path = svgEl('path', { 'class': 'line', d: pathData, 'marker-end': marker });
    var title = svgEl('title');
    title.textContent = dir.from + ' --' + dir.symbols.join(', ') + '--> ' + dir.to;
    path.appendChild(title);
    group.appendChild(path);

    var label = svgEl('text', {
      'class': 'label',
      x: midPoint.x,
      y: midPoint.y,
      'text-anchor': 'middle',
      'dominant-baseline': 'middle'
    });
    label.textContent = dir.symbols.join(', ');
    group.appendChild(label);

    this.scene.appendChild(group);
  };

  Diagram.prototype._renderNode = function (machine, name, p) {
    var self = this;
    var isAccepting = !!machine.acceptingSet[name];
    var isActive = !!this.highlight.active[name];

    var classes = 'node';
    if (isAccepting) classes += ' accepting';
    if (isActive) classes += ' active';

    var group = svgEl('g', { 'class': classes, 'data-state': name });
    group.appendChild(svgEl('circle', {
      'class': 'body', cx: p.x, cy: p.y, r: RADIUS
    }));

    if (isAccepting) {
      group.appendChild(svgEl('circle', {
        'class': 'inner', cx: p.x, cy: p.y, r: RADIUS - 5
      }));
    }

    var text = svgEl('text', {
      'class': 'name',
      x: p.x,
      y: p.y,
      'font-size': name.length > 7 ? 11 : (name.length > 5 ? 12.5 : 14)
    });
    text.textContent = name;
    group.appendChild(text);

    group.addEventListener('mousedown', function (evt) { self._startDrag(evt, name, group); });
    group.addEventListener('touchstart', function (evt) { self._startDrag(evt, name, group); },
      { passive: false });

    this.scene.appendChild(group);
  };

  /* ----------------------------------------------------------------- drag */

  Diagram.prototype._bindDragRoot = function () {
    // Placeholder: event diikat per node agar sederhana.
  };

  Diagram.prototype.toSvgPoint = function (evt) {
    var source = evt.touches && evt.touches.length ? evt.touches[0] : evt;
    var point = this.svg.createSVGPoint();
    point.x = source.clientX;
    point.y = source.clientY;
    var ctm = this.svg.getScreenCTM();
    if (!ctm) return { x: source.clientX, y: source.clientY };
    var local = point.matrixTransform(ctm.inverse());
    return { x: local.x, y: local.y };
  };

  Diagram.prototype._startDrag = function (evt, name, group) {
    if (evt.button !== undefined && evt.button !== 0 && !evt.touches) return;
    if (evt.preventDefault) evt.preventDefault();

    var self = this;
    var origin = this.toSvgPoint(evt);
    var startPos = { x: this.positions[name].x, y: this.positions[name].y };
    var moved = false;

    function onMove(moveEvt) {
      if (moveEvt.cancelable) moveEvt.preventDefault();
      var current = self.toSvgPoint(moveEvt);
      var dx = current.x - origin.x;
      var dy = current.y - origin.y;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
      self.positions[name] = {
        x: clamp(startPos.x + dx, RADIUS + 8, self.width - RADIUS - 8),
        y: clamp(startPos.y + dy, RADIUS + 8, self.height - RADIUS - 8)
      };
      self.render();
    }

    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onUp);
      if (moved) self.onNodeMoved();
    }

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onUp);
  };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  /* ------------------------------------------------------------- geometry */

  function straightGeometry(from, to) {
    var start = pointTowards(from, to, RADIUS + NODE_GAP);
    var end = pointTowards(to, from, RADIUS + NODE_GAP);
    return {
      d: 'M ' + start.x + ' ' + start.y + ' L ' + end.x + ' ' + end.y,
      label: { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 - 9 }
    };
  }

  function curvedGeometry(from, to, amount) {
    var dx = to.x - from.x;
    var dy = to.y - from.y;
    var dist = Math.sqrt(dx * dx + dy * dy) || 0.001;
    var midX = (from.x + to.x) / 2;
    var midY = (from.y + to.y) / 2;
    var normalX = -dy / dist;
    var normalY = dx / dist;
    var control = {
      x: midX + normalX * amount * dist,
      y: midY + normalY * amount * dist
    };

    var start = pointTowards(from, control, RADIUS + NODE_GAP);
    var end = pointTowards(to, control, RADIUS + NODE_GAP);
    var label = {
      x: 0.25 * start.x + 0.5 * control.x + 0.25 * end.x,
      y: 0.25 * start.y + 0.5 * control.y + 0.25 * end.y
    };

    return {
      d: 'M ' + start.x + ' ' + start.y + ' Q ' + control.x + ' ' + control.y + ' ' + end.x + ' ' + end.y,
      label: label
    };
  }

  function selfLoopGeometry(center) {
    var angleA = -Math.PI / 3;       // -60°
    var angleB = (-2 * Math.PI) / 3; // -120°
    var start = {
      x: center.x + RADIUS * Math.cos(angleA),
      y: center.y + RADIUS * Math.sin(angleA)
    };
    var end = {
      x: center.x + RADIUS * Math.cos(angleB),
      y: center.y + RADIUS * Math.sin(angleB)
    };
    var c1 = {
      x: center.x + RADIUS * 2.5 * Math.cos(angleA),
      y: center.y + RADIUS * 2.5 * Math.sin(angleA)
    };
    var c2 = {
      x: center.x + RADIUS * 2.5 * Math.cos(angleB),
      y: center.y + RADIUS * 2.5 * Math.sin(angleB)
    };
    return {
      d: 'M ' + start.x + ' ' + start.y +
        ' C ' + c1.x + ' ' + c1.y + ' ' + c2.x + ' ' + c2.y + ' ' + end.x + ' ' + end.y,
      label: { x: center.x, y: center.y - RADIUS * 2.05 }
    };
  }

  Diagram.RADIUS = RADIUS;
  global.FSMDiagram = Diagram;
})(window);
