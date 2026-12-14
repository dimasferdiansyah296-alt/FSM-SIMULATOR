/*!
 * app.js
 * Menghubungkan panel input, diagram, dan simulator menjadi satu aplikasi.
 */
(function (global) {
  'use strict';

  var els = {};
  var state = {
    machine: null,
    sim: null,
    diagram: null
  };

  /* ------------------------------------------------------------ utilitas */

  function $(id) { return document.getElementById(id); }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function makeChip(text, className) {
    var span = document.createElement('span');
    span.className = 'chip' + (className ? ' ' + className : '');
    span.textContent = text;
    return span;
  }

  function clearElement(element) {
    while (element.firstChild) element.removeChild(element.firstChild);
  }

  /* --------------------------------------------------------------- setup */

  function init() {
    els.input = $('fsm-input');
    els.parseBtn = $('btn-parse');
    els.clearBtn = $('btn-clear');
    els.message = $('parse-message');
    els.exampleSelect = $('example-select');
    els.loadExampleBtn = $('btn-load-example');
    els.machineType = $('machine-type');
    els.machineStateCount = $('machine-state-count');
    els.alphabetChips = $('alphabet-chips');
    els.diagram = $('diagram');
    els.diagramOverlay = $('diagram-overlay');
    els.relayoutBtn = $('btn-relayout');
    els.testString = $('test-string');
    els.startBtn = $('btn-start');
    els.prevBtn = $('btn-prev');
    els.nextBtn = $('btn-next');
    els.runBtn = $('btn-run');
    els.tape = $('tape');
    els.status = $('status');
    els.activeStates = $('active-states');
    els.usedTransitions = $('used-transitions');
    els.stepHistory = $('step-history');

    state.diagram = new global.FSMDiagram(els.diagram, { width: 900, height: 560 });

    populateExamples();
    bindEvents();

    // Muat contoh pertama agar aplikasi langsung siap dipakai.
    loadExample(0);
  }

  function populateExamples() {
    var examples = global.FSM_EXAMPLES || [];
    examples.forEach(function (example, index) {
      var option = document.createElement('option');
      option.value = String(index);
      option.textContent = example.name;
      els.exampleSelect.appendChild(option);
    });
  }

  function bindEvents() {
    els.parseBtn.addEventListener('click', applyDefinition);
    els.clearBtn.addEventListener('click', function () {
      els.input.value = '';
      els.input.focus();
    });
    els.loadExampleBtn.addEventListener('click', function () {
      loadExample(parseInt(els.exampleSelect.value, 10) || 0);
    });
    els.relayoutBtn.addEventListener('click', function () {
      if (!state.machine) return;
      state.diagram.relayout();
    });
    els.startBtn.addEventListener('click', function () { resetSimulation(); });
    els.nextBtn.addEventListener('click', function () { stepForward(); });
    els.prevBtn.addEventListener('click', function () { stepBackward(); });
    els.runBtn.addEventListener('click', function () { runAll(); });
    els.testString.addEventListener('input', function () { resetSimulation(); });
    els.testString.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        resetSimulation();
      }
    });

    document.addEventListener('keydown', function (event) {
      var tag = (event.target && event.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (event.key === 'ArrowRight') { event.preventDefault(); stepForward(); }
      else if (event.key === 'ArrowLeft') { event.preventDefault(); stepBackward(); }
    });
  }

  function loadExample(index) {
    var examples = global.FSM_EXAMPLES || [];
    var example = examples[index] || examples[0];
    if (!example) return;
    els.exampleSelect.value = String(index);
    els.input.value = example.definition;
    els.testString.value = example.testString || '';
    applyDefinition();
  }

  /* ----------------------------------------------------- muat definisi */

  function applyDefinition() {
    var result = global.FSMParser.parse(els.input.value);
    showMessages(result.errors, result.warnings);

    if (!result.machine) {
      state.machine = null;
      state.sim = null;
      state.diagram.setMachine(null);
      state.diagram.setHighlight(null);
      els.diagramOverlay.classList.add('show');
      updateMachineInfo(null);
      updateSimulationUI();
      return;
    }

    state.machine = result.machine;
    els.diagramOverlay.classList.remove('show');
    state.diagram.setMachine(result.machine);
    updateMachineInfo(result.machine);
    resetSimulation();
  }

  function showMessages(errors, warnings) {
    els.message.className = 'message';
    clearElement(els.message);

    if (errors && errors.length) {
      els.message.className = 'message error show';
      var title = document.createElement('strong');
      title.textContent = 'Definisi tidak valid:';
      els.message.appendChild(title);
      var list = document.createElement('ul');
      errors.forEach(function (text) {
        var li = document.createElement('li');
        li.textContent = text;
        list.appendChild(li);
      });
      els.message.appendChild(list);
      return;
    }

    if (warnings && warnings.length) {
      els.message.className = 'message warn show';
      var warnTitle = document.createElement('strong');
      warnTitle.textContent = 'Definisi diterapkan dengan catatan:';
      els.message.appendChild(warnTitle);
      var warnList = document.createElement('ul');
      warnings.forEach(function (text) {
        var li = document.createElement('li');
        li.textContent = text;
        warnList.appendChild(li);
      });
      els.message.appendChild(warnList);
      return;
    }

    els.message.className = 'message ok show';
    els.message.textContent = 'Definisi berhasil diterapkan.';
  }

  function updateMachineInfo(machine) {
    clearElement(els.alphabetChips);

    if (!machine) {
      els.machineType.textContent = '\u2014';
      els.machineType.className = 'badge badge-muted';
      els.machineStateCount.textContent = '0';
      return;
    }

    els.machineType.textContent = machine.type;
    els.machineType.className = 'badge ' +
      (machine.type === 'DFA' ? 'badge-dfa' : (machine.type === 'NFA' ? 'badge-nfa' : 'badge-enfa'));
    els.machineStateCount.textContent = String(machine.states.length);

    if (!machine.alphabet.length) {
      var empty = document.createElement('span');
      empty.className = 'muted';
      empty.textContent = '(kosong)';
      els.alphabetChips.appendChild(empty);
      return;
    }
    machine.alphabet.forEach(function (symbol) {
      els.alphabetChips.appendChild(makeChip(symbol));
    });
  }

  /* --------------------------------------------------------- simulasi */

  function resetSimulation() {
    if (!state.machine) return;
    state.sim = new global.FSMSimulator(state.machine).reset(els.testString.value);
    updateSimulationUI();
  }

  function stepForward() {
    if (!state.sim || !state.sim.forward()) return;
    updateSimulationUI();
  }

  function stepBackward() {
    if (!state.sim || !state.sim.backward()) return;
    updateSimulationUI();
  }

  function runAll() {
    if (!state.sim || !state.sim.canForward()) return;
    state.sim.runAll();
    updateSimulationUI();
  }

  function updateSimulationUI() {
    var sim = state.sim;

    if (!sim) {
      state.diagram.setHighlight(null);
      els.diagram.classList.remove('dead');
      renderTape(null);
      clearElement(els.activeStates);
      clearElement(els.usedTransitions);
      clearElement(els.stepHistory);
      appendMuted(els.activeStates);
      appendMuted(els.usedTransitions);
      appendMuted(els.stepHistory);
      setStatus('idle', 'Tekan <strong>Start / Reset</strong> untuk memulai simulasi.');
      updateButtons();
      return;
    }

    var snapshot = sim.current();
    var isDead = sim.isDead();
    var activeSet = {};
    snapshot.active.forEach(function (name) { activeSet[name] = true; });
    var usedSet = {};
    snapshot.used.forEach(function (index) { usedSet[index] = true; });

    state.diagram.setHighlight({ active: snapshot.active, used: snapshot.used });
    els.diagram.classList.toggle('dead', isDead);

    renderTape(sim);
    renderActiveStates(sim, snapshot);
    renderUsedTransitions(snapshot);
    renderStepHistory(sim);
    renderStatus(sim);
    updateButtons();
  }

  function appendMuted(container) {
    var span = document.createElement('span');
    span.className = 'muted';
    span.textContent = '\u2014';
    container.appendChild(span);
  }

  function renderTape(sim) {
    clearElement(els.tape);

    if (!sim) {
      var empty = document.createElement('span');
      empty.className = 'tape-empty';
      empty.textContent = '(belum dimulai)';
      els.tape.appendChild(empty);
      return;
    }

    if (!sim.input.length) {
      var eps = document.createElement('span');
      eps.className = 'tape-empty';
      eps.textContent = '\u03b5 (string kosong)';
      els.tape.appendChild(eps);
      return;
    }

    var alphabet = {};
    (state.machine.alphabet || []).forEach(function (s) { alphabet[s] = true; });
    var consumed = sim.current().consumed;

    sim.input.forEach(function (symbol, index) {
      var cell = document.createElement('span');
      var classes = 'cell';
      if (index < consumed) classes += ' done';
      if (index === consumed && !sim.finished()) classes += ' current';
      if (state.machine.alphabet.length && !alphabet[symbol]) classes += ' invalid';
      cell.className = classes;
      cell.textContent = symbol;
      els.tape.appendChild(cell);
    });
  }

  function renderActiveStates(sim, snapshot) {
    clearElement(els.activeStates);
    if (!snapshot.active.length) {
      var dead = document.createElement('span');
      dead.className = 'chip chip-trans-used';
      dead.textContent = 'tidak ada state aktif (jalan buntu)';
      els.activeStates.appendChild(dead);
      return;
    }
    snapshot.active.forEach(function (name) {
      var isAccepting = !!state.machine.acceptingSet[name];
      els.activeStates.appendChild(
        makeChip(name, isAccepting ? 'chip-active-accepting' : 'chip-active')
      );
    });
  }

  function renderUsedTransitions(snapshot) {
    clearElement(els.usedTransitions);
    if (!snapshot.used.length) {
      appendMuted(els.usedTransitions);
      return;
    }
    snapshot.used.forEach(function (index) {
      var t = state.machine.transitions[index];
      if (!t) return;
      var symbol = t.epsilon ? state.machine.epsilonSymbol : t.symbol;
      els.usedTransitions.appendChild(
        makeChip(t.from + ' \u2192 ' + t.to + '  [' + symbol + ']', 'chip-trans-used')
      );
    });
  }

  function renderStepHistory(sim) {
    clearElement(els.stepHistory);
    var verdict = sim.verdict();
    var lastIndex = sim.history.length - 1;

    sim.history.forEach(function (snapshot, index) {
      var row = document.createElement('button');
      row.type = 'button';
      row.className = 'history-row';
      if (index === sim.step) {
        row.classList.add('current');
        if (index === lastIndex && verdict === 'accepted') row.classList.add('final-accepted');
        if (index === lastIndex && (verdict === 'rejected' || verdict === 'dead')) {
          row.classList.add('final-rejected');
        }
      }

      var idx = document.createElement('span');
      idx.className = 'history-idx';
      idx.textContent = 'langkah ' + snapshot.consumed;
      row.appendChild(idx);

      var sym = document.createElement('span');
      sym.className = 'history-sym' + (snapshot.symbol === null ? ' none' : '');
      sym.textContent = snapshot.symbol === null ? '\u2014' : '"' + snapshot.symbol + '"';
      row.appendChild(sym);

      var states = document.createElement('span');
      states.className = 'history-states';
      states.textContent = snapshot.active.length
        ? '{ ' + snapshot.active.join(', ') + ' }'
        : '\u2205';
      row.appendChild(states);

      row.addEventListener('click', function () {
        sim.goToStep(index);
        updateSimulationUI();
      });

      els.stepHistory.appendChild(row);
    });

    // Gulir otomatis ke langkah aktif.
    var current = els.stepHistory.querySelector('.history-row.current');
    if (current && current.scrollIntoView) {
      current.scrollIntoView({ block: 'nearest' });
    }
  }

  function renderStatus(sim) {
    var alphabet = {};
    (state.machine.alphabet || []).forEach(function (s) { alphabet[s] = true; });
    var invalidSymbols = [];
    if (state.machine.alphabet.length) {
      sim.input.forEach(function (symbol) {
        if (!alphabet[symbol] && invalidSymbols.indexOf(symbol) === -1) {
          invalidSymbols.push(symbol);
        }
      });
    }

    var verdict = sim.verdict();
    var total = sim.length();
    var consumed = sim.current().consumed;

    if (invalidSymbols.length) {
      setStatus('rejected', '\u26a0 Simbol ' + invalidSymbols.map(function (s) {
        return '"' + s + '"';
      }).join(', ') + ' tidak ada pada alfabet mesin. Periksa kembali string uji Anda.');
      return;
    }

    if (verdict === 'accepted') {
      setStatus('accepted', '\u2713 ACCEPTED \u2014 string diterima oleh mesin.');
      return;
    }
    if (verdict === 'rejected') {
      setStatus('rejected', '\u2717 REJECTED \u2014 string ditolak oleh mesin.');
      return;
    }
    if (verdict === 'dead') {
      setStatus('rejected', '\u2717 REJECTED \u2014 jalan buntu: tidak ada state aktif yang tersisa.');
      return;
    }

    var nextSymbol = sim.input[consumed];
    var message = 'Langkah ' + consumed + ' / ' + total +
      ' \u2014 simbol berikutnya: <strong>' + escapeHtml(nextSymbol) + '</strong>. ' +
      'Gunakan Step Forward, Step Backward, atau Run All.';
    if (consumed === 0) message = 'Siap dimulai. ' + message;
    setStatus('running', message);
  }

  function setStatus(kind, html) {
    els.status.className = 'status status-' + kind;
    els.status.innerHTML = html;
  }

  function updateButtons() {
    var sim = state.sim;
    els.startBtn.disabled = !state.machine;
    els.nextBtn.disabled = !sim || !sim.canForward();
    els.runBtn.disabled = !sim || !sim.canForward();
    els.prevBtn.disabled = !sim || !sim.canBackward();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
