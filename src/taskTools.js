'use strict';
const labels = ['Normal', 'Importante', 'Urgente'];
function clean(text) {
  return text.trim().replace(/\s+/g, ' ');
}
function key(text) {
  return clean(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}
function prepare(title, note, priority, minutes) {
  const value = clean(title);
  if (!value || value.length > 140)
    throw Error('Preencha um título de até 140 caracteres.');
  if (!Number.isInteger(priority) || !labels[priority])
    throw Error('Prioridade inválida.');
  if (
    minutes !== '' &&
    (!/^\d{1,4}$/.test(minutes) ||
      Number(minutes) < 1 ||
      Number(minutes) > 1440)
  )
    throw Error('Informe de 1 a 1.440 minutos ou deixe em branco.');
  return {
    title: value,
    note: note.trim().slice(0, 400),
    priority,
    minutes: Number(minutes),
  };
}
function pasted(text) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[-*•]\s+/, ''))
    .map(clean)
    .filter(Boolean);
  if (!lines.length || lines.length > 50)
    throw Error('Cole de 1 a 50 linhas preenchidas.');
  return lines.map((line) => prepare(line, '', 0, ''));
}
function view(tasks, query, status, order) {
  const terms = key(query).split(' ');
  const result = tasks.filter(
    (t) =>
      (status === 'Tudo' ||
        (status === 'Em aberto' && !t.done) ||
        (status === 'Prontas' && t.done) ||
        (status === 'Fixadas' && t.pin)) &&
      terms.every((word) => key(t.title + ' ' + t.note).includes(word)),
  );
  return result.sort((a, b) => {
    const pinOrder = Number(b.pin) - Number(a.pin);
    if (pinOrder) return pinOrder;
    if (order === 'Prioridade') return b.priority - a.priority;
    if (order === 'Duração')
      return (a.minutes || Infinity) - (b.minutes || Infinity);
    if (order === 'A a Z') return key(a.title).localeCompare(key(b.title));
    return 0;
  });
}
function summary(tasks) {
  const open = tasks.filter((t) => !t.done);
  return {
    done: tasks.length - open.length,
    percent: tasks.length
      ? Math.round((100 * (tasks.length - open.length)) / tasks.length)
      : 0,
    minutes: open.reduce((n, t) => n + t.minutes, 0),
    unknown: open.filter((t) => !t.minutes).length,
  };
}
function change(state, rows) {
  if (rows === state.rows) return state;
  return { rows, past: [...state.past.slice(-19), state.rows], future: [] };
}
function move(state, dir) {
  const undo = dir === 'undo';
  const from = undo ? state.past : state.future;
  if (!from.length) return state;
  return {
    rows: from[from.length - 1],
    past: undo ? state.past.slice(0, -1) : [...state.past, state.rows],
    future: undo ? [...state.future, state.rows] : state.future.slice(0, -1),
  };
}
function exported(rows) {
  return rows
    .map(
      (row) =>
        (row.done ? '[x] ' : '[ ] ') +
        row.title +
        ' · ' +
        labels[row.priority] +
        (row.minutes ? ' · ' + row.minutes + ' min' : ''),
    )
    .join('\n');
}
module.exports = {
  labels,
  prepare,
  pasted,
  view,
  summary,
  change,
  move,
  exported,
};
