/*!
 * parser.js
 * Mengubah definisi FSM berbentuk teks menjadi objek mesin.
 *
 * Format yang didukung (mengikuti gaya FSM Simulator ivanzuzak):
 *
 *   #states
 *   q0
 *   q1
 *   #initial
 *   q0
 *   #accepting
 *   q1
 *   #alphabet
 *   a
 *   b
 *   #transitions
 *   q0:a>q1
 *   q0:b>q0
 *
 * Transisi epsilon ditulis dengan simbol kosong, misalnya "q0:>q1".
 */
(function (global) {
  'use strict';

  var SECTION_MAP = {
    states: 'states',
    state: 'states',
    q: 'states',
    stateset: 'states',

    initial: 'initial',
    initialstate: 'initial',
    start: 'initial',
    startstate: 'initial',

    accepting: 'accepting',
    accept: 'accepting',
    acceptingstate: 'accepting',
    acceptingstates: 'accepting',
    final: 'accepting',
    finals: 'accepting',
    finalstate: 'accepting',
    finalstates: 'accepting',

    alphabet: 'alphabet',
    alphabets: 'alphabet',
    symbols: 'alphabet',
    symbol: 'alphabet',
    inputalphabet: 'alphabet',
    inputs: 'alphabet',
    input: 'alphabet',

    transitions: 'transitions',
    transition: 'transitions',
    delta: 'transitions',
    transitionrules: 'transitions',

    epsilon: 'epsilon',
    eps: 'epsilon',
    epsilonsymbol: 'epsilon',
    epsilonstate: 'epsilon'
  };

  var DEFAULT_EPSILON_SYMBOL = '\u03b5'; // ε
  var EPSILON_TOKENS = ['', 'eps', 'epsilon', '\u03b5', '\u03bb', 'lambda', '&', '_'];

  function normalizeKey(value) {
    return String(value).toLowerCase().replace(/[\s_\-]/g, '');
  }

  function tokenize(line) {
    return line.split(/[,\s]+/).filter(function (t) { return t.length > 0; });
  }

  function isEpsilonToken(symbol, epsilonSymbol) {
    if (symbol === null || symbol === undefined) return true;
    var s = String(symbol).trim().toLowerCase();
    if (s === String(epsilonSymbol).trim().toLowerCase()) return true;
    return EPSILON_TOKENS.indexOf(s) !== -1;
  }

  /**
   * Memecah satu baris transisi menjadi { from, symbol, to }.
   * Mendukung pemisah ":", panah ">", "->", atau "=>".
   */
  function parseTransitionLine(text) {
    var s = String(text).trim().replace(/;$/, '').trim();
    if (!s) return { error: 'baris transisi kosong' };

    var arrowIndex = s.indexOf('->');
    var arrowLength = 2;
    if (arrowIndex === -1) { arrowIndex = s.indexOf('=>'); arrowLength = 2; }
    if (arrowIndex === -1) { arrowIndex = s.indexOf('>'); arrowLength = 1; }
    if (arrowIndex === -1) {
      return { error: 'tanda panah tidak ditemukan (gunakan ">" atau "->")' };
    }

    var left = s.slice(0, arrowIndex).trim();
    var to = s.slice(arrowIndex + arrowLength).trim();
    if (!left) return { error: 'state asal kosong' };
    if (!to) return { error: 'state tujuan kosong' };

    var from;
    var symbol;
    var colonIndex = left.indexOf(':');
    if (colonIndex !== -1) {
      from = left.slice(0, colonIndex).trim();
      symbol = left.slice(colonIndex + 1).trim();
    } else {
      var parts = left.split(/\s+/);
      if (parts.length < 2) {
        return { error: 'format harus "state:symbol>state"' };
      }
      from = parts[0];
      symbol = parts.slice(1).join(' ').trim();
    }

    from = from.replace(/\s+/g, '');
    to = to.replace(/\s+/g, '');
    if (!from) return { error: 'state asal kosong' };
    if (!to) return { error: 'state tujuan kosong' };

    return { from: from, symbol: symbol, to: to };
  }

  /**
   * @param {string} text definisi mesin
   * @returns {{machine: object|null, errors: string[], warnings: string[]}}
   */
  function parseMachine(text) {
    var errors = [];
    var warnings = [];
    var sections = {
      states: [], initial: [], accepting: [], alphabet: [], transitions: [], epsilon: []
    };
    var current = null;

    var lines = String(text === null || text === undefined ? '' : text).split(/\r?\n/);

    lines.forEach(function (rawLine, index) {
      var lineNo = index + 1;
      var line = rawLine.trim();
      if (!line) return;

      if (line.charAt(0) === '#') {
        var key = normalizeKey(line.slice(1));
        if (SECTION_MAP[key]) {
          current = SECTION_MAP[key];
        } else {
          current = null;
          errors.push('Baris ' + lineNo + ': bagian "' + line + '" tidak dikenali.');
        }
        return;
      }

      if (line.indexOf('//') === 0 || line.charAt(0) === ';') return; // komentar

      if (!current) {
        errors.push('Baris ' + lineNo + ': "' + line + '" berada di luar bagian manapun (tambahkan header seperti #states).');
        return;
      }
      sections[current].push({ text: line, lineNo: lineNo });
    });

    if (!sections.states.length && !sections.transitions.length) {
      errors.push('Definisi kosong. Minimal sediakan bagian #states dan #transitions.');
      return { machine: null, errors: errors, warnings: warnings };
    }

    // ---- State ----
    var states = [];
    function addState(name) {
      if (name && states.indexOf(name) === -1) states.push(name);
    }
    sections.states.forEach(function (entry) {
      tokenize(entry.text).forEach(addState);
    });

    // ---- Simbol epsilon ----
    var epsilonSymbol = DEFAULT_EPSILON_SYMBOL;
    if (sections.epsilon.length) {
      var epsValue = tokenize(sections.epsilon[0].text)[0];
      if (epsValue) epsilonSymbol = epsValue;
    }

    // ---- State awal ----
    var initial = null;
    if (sections.initial.length) {
      initial = tokenize(sections.initial[0].text)[0] || null;
    }

    // ---- State akhir ----
    var acceptingList = [];
    sections.accepting.forEach(function (entry) {
      tokenize(entry.text).forEach(function (name) {
        if (acceptingList.indexOf(name) === -1) acceptingList.push(name);
      });
    });

    // ---- Alfabet ----
    var alphabet = [];
    sections.alphabet.forEach(function (entry) {
      tokenize(entry.text).forEach(function (symbol) {
        if (alphabet.indexOf(symbol) === -1) alphabet.push(symbol);
      });
    });

    // ---- Transisi ----
    var transitions = [];
    var seen = {};
    sections.transitions.forEach(function (entry) {
      var parsed = parseTransitionLine(entry.text);
      if (parsed.error) {
        errors.push('Baris ' + entry.lineNo + ': ' + parsed.error + ' \u2192 "' + entry.text + '"');
        return;
      }
      addState(parsed.from);
      addState(parsed.to);

      var epsilon = isEpsilonToken(parsed.symbol, epsilonSymbol);
      var symbol = epsilon ? '' : parsed.symbol;
      var key = parsed.from + '\u0000' + symbol + '\u0000' + parsed.to;
      if (seen[key]) return;
      seen[key] = true;

      transitions.push({
        from: parsed.from,
        to: parsed.to,
        symbol: symbol,
        epsilon: epsilon
      });
    });

    if (!states.length) {
      errors.push('Tidak ada state yang terdefinisi.');
      return { machine: null, errors: errors, warnings: warnings };
    }

    if (!initial) {
      initial = states[0];
      warnings.push('State awal tidak didefinisikan, digunakan state pertama: "' + initial + '".');
    } else if (states.indexOf(initial) === -1) {
      states.unshift(initial);
      warnings.push('State awal "' + initial + '" tidak ada di #states, ditambahkan otomatis.');
    }

    acceptingList.forEach(function (name) {
      if (states.indexOf(name) === -1) {
        states.push(name);
        warnings.push('State akhir "' + name + '" tidak ada di #states, ditambahkan otomatis.');
      }
    });

    // Alfabet: turunkan dari transisi bila tidak didefinisikan.
    if (!alphabet.length) {
      transitions.forEach(function (t) {
        if (!t.epsilon && alphabet.indexOf(t.symbol) === -1) alphabet.push(t.symbol);
      });
      if (alphabet.length) {
        warnings.push('Alfabet tidak didefinisikan, diturunkan dari transisi: {' + alphabet.join(', ') + '}.');
      }
    }

    // Peringatan simbol transisi di luar alfabet.
    var alphabetSet = {};
    alphabet.forEach(function (s) { alphabetSet[s] = true; });
    transitions.forEach(function (t) {
      if (!t.epsilon && !alphabetSet[t.symbol]) {
        var msg = 'Simbol "' + t.symbol + '" pada transisi ' + t.from + ' \u2192 ' + t.to +
          ' tidak ada di alfabet.';
        if (warnings.indexOf(msg) === -1) warnings.push(msg);
      }
    });

    // Deteksi NFA: ada epsilon atau ada transisi ganda (from, symbol) yang sama.
    var hasEpsilon = transitions.some(function (t) { return t.epsilon; });
    var pairCount = {};
    transitions.forEach(function (t) {
      if (t.epsilon) return;
      var k = t.from + '\u0000' + t.symbol;
      pairCount[k] = (pairCount[k] || 0) + 1;
    });
    var hasDuplicates = Object.keys(pairCount).some(function (k) { return pairCount[k] > 1; });
    var isNFA = hasEpsilon || hasDuplicates;

    if (errors.length) {
      return { machine: null, errors: errors, warnings: warnings };
    }

    var acceptingSet = {};
    acceptingList.forEach(function (name) { acceptingSet[name] = true; });

    var machine = {
      states: states,
      initial: initial,
      accepting: acceptingList,
      acceptingSet: acceptingSet,
      alphabet: alphabet,
      transitions: transitions,
      epsilonSymbol: epsilonSymbol,
      hasEpsilon: hasEpsilon,
      isNFA: isNFA,
      type: hasEpsilon ? 'E-NFA' : (isNFA ? 'NFA' : 'DFA')
    };

    return { machine: machine, errors: errors, warnings: warnings };
  }

  global.FSMParser = {
    parse: parseMachine,
    isEpsilonToken: isEpsilonToken,
    defaultEpsilonSymbol: DEFAULT_EPSILON_SYMBOL
  };
})(window);
