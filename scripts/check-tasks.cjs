const { test } = require('node:test'),
  assert = require('node:assert/strict');
const {
  prepare,
  pasted,
  view,
  summary,
  change,
  move,
  exported,
} = require('../src/taskTools');
const rows = [
  {
    ...prepare('Estudar', 'Português à tarde', 1, '45'),
    id: 1,
    pin: false,
    done: false,
  },
  { ...prepare('Ler', '', 0, ''), id: 2, pin: false, done: false },
  { ...prepare('Aula', '', 2, '30'), id: 3, pin: true, done: true },
];
test('importação atômica com limites', () => {
  assert.deepEqual(
    pasted(' - Café\n\n• Ler  livro').map((t) => t.title),
    ['Café', 'Ler livro'],
  );
  assert.throws(() => pasted('Ok\n' + 'a'.repeat(141)));
  assert.throws(() => prepare('Teste', '', 0, '1441'));
});
test('consulta sem acentos, ordenação por minutos e prioridade das fixadas', () => {
  assert.equal(view(rows, 'portugues estudar', 'Em aberto', 'Manual')[0].id, 1);
  assert.deepEqual(
    view(rows, '', 'Tudo', 'Duração').map((t) => t.id),
    [3, 1, 2],
  );
  assert.deepEqual(
    view(rows, '', 'Prontas', 'Manual').map((t) => t.id),
    [3],
  );
  assert.deepEqual(summary(rows), {
    done: 1,
    percent: 33,
    minutes: 45,
    unknown: 1,
  });
  assert.ok(!exported(rows).includes('Português'));
});
test('desfazer, refazer e invalidar o futuro após edição', () => {
  const state = change({ rows, past: [], future: [] }, rows.slice(1));
  const restored = move(state, 'undo');
  assert.deepEqual(restored.rows, rows);
  assert.deepEqual(move(restored, 'redo'), state);
  assert.equal(change(restored, []).future.length, 0);
  let several = restored;
  for (let i = 0; i < 30; i++) several = change(several, []);
  assert.equal(several.past.length, 20);
});
