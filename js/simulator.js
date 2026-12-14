/*!
 * simulator.js
 * Mesin simulasi langkah demi langkah untuk DFA, NFA, dan epsilon-NFA.
 *
 * Setiap langkah menyimpan snapshot:
 *   { consumed, active: [nama state], used: [indeks transisi], symbol }
 */
(function (global) {
  'use strict';

  function Simulator(machine) {
    this.machine = machine;
    this.input = [];
    this.history = [];
    this.step = 0;
  }

  /** Menghitung epsilon-closure dari sekumpulan state. */
  Simulator.prototype.epsilonClosure = function (states) {
    var machine = this.machine;
    var result = [];
    var visited = {};
    var stack = [];
    var i;

    for (i = 0; i < states.length; i++) {
      if (states[i] === undefined || states[i] === null) continue;
      if (!visited[states[i]]) {
        visited[states[i]] = true;
        result.push(states[i]);
        stack.push(states[i]);
      }
    }

    while (stack.length) {
      var current = stack.pop();
      for (i = 0; i < machine.transitions.length; i++) {
        var t = machine.transitions[i];
        if (t.epsilon && t.from === current && !visited[t.to]) {
          visited[t.to] = true;
          result.push(t.to);
          stack.push(t.to);
        }
      }
    }
    return result;
  };

  /** Mengulang simulasi dari awal untuk string tertentu. */
  Simulator.prototype.reset = function (inputString) {
    this.input = Array.from(String(inputString === null || inputString === undefined ? '' : inputString));
    this.history = [];
    this.step = 0;

    var startStates = this.machine.initial ? this.epsilonClosure([this.machine.initial]) : [];
    this.history.push({
      consumed: 0,
      active: startStates,
      used: [],
      symbol: null
    });
    return this;
  };

  Simulator.prototype.current = function () {
    return this.history[this.step] || { consumed: 0, active: [], used: [], symbol: null };
  };

  Simulator.prototype.length = function () {
    return this.input.length;
  };

  Simulator.prototype.canForward = function () {
    return this.step < this.input.length;
  };

  Simulator.prototype.canBackward = function () {
    return this.step > 0;
  };

  /** Memajukan simulasi satu simbol. @returns {boolean} berhasil/tidak */
  Simulator.prototype.forward = function () {
    if (!this.canForward()) return false;

    var symbol = this.input[this.step];
    var activeStates = this.current().active;
    var machine = this.machine;
    var destinations = [];
    var used = [];
    var i;
    var j;

    for (i = 0; i < activeStates.length; i++) {
      for (j = 0; j < machine.transitions.length; j++) {
        var t = machine.transitions[j];
        if (t.epsilon) continue;
        if (t.from === activeStates[i] && t.symbol === symbol) {
          if (destinations.indexOf(t.to) === -1) destinations.push(t.to);
          if (used.indexOf(j) === -1) used.push(j);
        }
      }
    }

    var closed = this.epsilonClosure(destinations);

    // Buang riwayat lama bila pengguna pernah mundur.
    this.history.length = this.step + 1;
    this.history.push({
      consumed: this.step + 1,
      active: closed,
      used: used,
      symbol: symbol
    });
    this.step++;
    return true;
  };

  /** Memundurkan simulasi satu simbol. @returns {boolean} berhasil/tidak */
  Simulator.prototype.backward = function () {
    if (!this.canBackward()) return false;
    this.step--;
    return true;
  };

  Simulator.prototype.goToStep = function (index) {
    if (index < 0 || index >= this.history.length) return false;
    this.step = index;
    return true;
  };

  /** Menjalankan simulasi sampai seluruh string habis. */
  Simulator.prototype.runAll = function () {
    while (this.canForward()) this.forward();
    return this;
  };

  Simulator.prototype.finished = function () {
    return this.step >= this.input.length;
  };

  Simulator.prototype.isDead = function () {
    return this.current().active.length === 0;
  };

  Simulator.prototype.accepts = function () {
    var active = this.current().active;
    for (var i = 0; i < active.length; i++) {
      if (this.machine.acceptingSet[active[i]]) return true;
    }
    return false;
  };

  /** Status akhir simulasi: 'accepted' | 'rejected' | 'dead' | 'running' */
  Simulator.prototype.verdict = function () {
    if (!this.finished()) return 'running';
    if (this.isDead()) return 'dead';
    return this.accepts() ? 'accepted' : 'rejected';
  };

  global.FSMSimulator = Simulator;
})(window);
