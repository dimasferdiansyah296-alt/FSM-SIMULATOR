/*!
 * examples.js
 * Contoh mesin siap pakai (DFA, NFA, dan epsilon-NFA) untuk demonstrasi.
 */
(function (global) {
  'use strict';

  global.FSM_EXAMPLES = [
    {
      id: 'dfa-ends-ab',
      name: 'DFA — string berakhiran "ab"',
      testString: 'aab',
      definition: [
        '#states',
        'q0',
        'q1',
        'q2',
        '#initial',
        'q0',
        '#accepting',
        'q2',
        '#alphabet',
        'a',
        'b',
        '#transitions',
        'q0:a>q1',
        'q0:b>q0',
        'q1:a>q1',
        'q1:b>q2',
        'q2:a>q1',
        'q2:b>q0'
      ].join('\n')
    },
    {
      id: 'dfa-even-a',
      name: 'DFA — jumlah "a" genap',
      testString: 'aba',
      definition: [
        '#states',
        'genap',
        'ganjil',
        '#initial',
        'genap',
        '#accepting',
        'genap',
        '#alphabet',
        'a',
        'b',
        '#transitions',
        'genap:a>ganjil',
        'genap:b>genap',
        'ganjil:a>genap',
        'ganjil:b>ganjil'
      ].join('\n')
    },
    {
      id: 'dfa-mod3',
      name: 'DFA — bilangan biner habis dibagi 3',
      testString: '110',
      definition: [
        '#states',
        'r0',
        'r1',
        'r2',
        '#initial',
        'r0',
        '#accepting',
        'r0',
        '#alphabet',
        '0',
        '1',
        '#transitions',
        'r0:0>r0',
        'r0:1>r1',
        'r1:0>r2',
        'r1:1>r0',
        'r2:0>r1',
        'r2:1>r2'
      ].join('\n')
    },
    {
      id: 'nfa-ends-ab',
      name: 'NFA — string berakhiran "ab"',
      testString: 'ab',
      definition: [
        '#states',
        's0',
        's1',
        's2',
        '#initial',
        's0',
        '#accepting',
        's2',
        '#alphabet',
        'a',
        'b',
        '#transitions',
        's0:a>s0',
        's0:b>s0',
        's0:a>s1',
        's1:b>s2'
      ].join('\n')
    },
    {
      id: 'nfa-contains-aa',
      name: 'NFA — mengandung substring "aa"',
      testString: 'baab',
      definition: [
        '#states',
        'p0',
        'p1',
        'p2',
        '#initial',
        'p0',
        '#accepting',
        'p2',
        '#alphabet',
        'a',
        'b',
        '#transitions',
        'p0:a>p0',
        'p0:b>p0',
        'p0:a>p1',
        'p1:a>p2',
        'p2:a>p2',
        'p2:b>p2'
      ].join('\n')
    },
    {
      id: 'enfa-a-star-b-star',
      name: '\u03b5-NFA — pola a*b*',
      testString: 'aabb',
      definition: [
        '#states',
        's0',
        's1',
        's2',
        '#initial',
        's0',
        '#accepting',
        's2',
        '#epsilon',
        '\u03b5',
        '#alphabet',
        'a',
        'b',
        '#transitions',
        's0:a>s0',
        's0:>s1',
        's1:b>s1',
        's1:>s2'
      ].join('\n')
    }
  ];
})(window);
