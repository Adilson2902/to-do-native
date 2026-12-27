import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  labels,
  prepare,
  pasted,
  view,
  summary,
  change,
  move,
  exported,
} from './taskTools';
import type { Draft, History, Task } from './taskTools';

function Chip({
  title,
  onPress,
  selected,
  disabled = false,
  label,
}: {
  title: string;
  onPress: () => void;
  selected?: boolean;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label || title}
      disabled={disabled}
      accessibilityState={{ selected, disabled }}
      onPress={onPress}
      style={({ pressed }) => [
        s.chip,
        selected && s.active,
        (pressed || disabled) && s.dim,
      ]}
    >
      <Text style={[s.text, selected && s.dark]}>{title}</Text>
    </Pressable>
  );
}
function Choices({
  choices,
  value,
  onSelect,
}: {
  choices: string[];
  value: string;
  onSelect: (name: string) => void;
}) {
  return (
    <View style={s.row}>
      {choices.map((name) => (
        <Chip
          key={name}
          title={name}
          selected={value === name}
          onPress={() => onSelect(name)}
        />
      ))}
    </View>
  );
}

export default function TaskBoard() {
  const [state, setState] = useState<History>({
    rows: [],
    past: [],
    future: [],
  });
  const next = useRef(1),
    page = useRef<ScrollView>(null),
    input = useRef<TextInput>(null);
  const [title, setTitle] = useState(''),
    [note, setNote] = useState(''),
    [minutes, setMinutes] = useState('');
  const [priority, setPriority] = useState(0),
    [editing, setEditing] = useState<number | null>(null);
  const [query, setQuery] = useState(''),
    [status, setStatus] = useState('Tudo'),
    [order, setOrder] = useState('Manual');
  const [error, setError] = useState(''),
    [details, setDetails] = useState(false),
    [batch, setBatch] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const stats = summary(state.rows),
    rows = view(state.rows, query, status, order);
  const visible = new Set(rows.map((t) => t.id));
  const selected = state.rows.find((t) => t.id === editing);
  function apply(fn: (items: Task[]) => Task[]) {
    setState((prev) => change(prev, fn(prev.rows)));
    setConfirm(false);
  }
  function compose(item?: Task, copy = false) {
    setEditing(item && !copy ? item.id : null);
    setBatch(false);
    setTitle(item?.title ?? '');
    setNote(item?.note ?? '');
    setMinutes(item?.minutes ? String(item.minutes) : '');
    setPriority(item?.priority ?? 0);
    setError('');
    setDetails(!!item);
    if (item) {
      page.current?.scrollTo({ y: 0, animated: false });
      input.current?.focus();
    }
  }
  function add(d: Draft): Task {
    return { ...d, id: next.current++, done: false, pin: false };
  }
  function resetFilters() {
    setQuery('');
    setStatus('Tudo');
    setOrder('Manual');
  }
  function submit() {
    try {
      if (batch) {
        const added = pasted(title).map(add);
        apply((all) => [...all, ...added]);
      } else {
        const data = prepare(title, note, priority, minutes);
        if (selected)
          apply((all) =>
            all.map((t) => (t.id === selected.id ? { ...t, ...data } : t)),
          );
        else {
          const added = add(data);
          apply((all) => [...all, added]);
        }
      }
      resetFilters();
      compose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Confira a tarefa.');
    }
  }
  function patch(id: number, fn: (t: Task) => Task) {
    apply((all) => all.map((t) => (t.id === id ? fn(t) : t)));
  }
  function shift(item: Task, index: number) {
    const target = rows[index];
    if (!target || target.pin !== item.pin) return;
    apply((all) =>
      all.map((t) =>
        t.id === target.id ? item : t.id === item.id ? target : t,
      ),
    );
  }
  return (
    <KeyboardAvoidingView
      style={s.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        ref={page}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={s.page}
      >
        <Text accessibilityRole="header" style={s.h1}>
          Minhas tarefas
        </Text>
        <Text accessibilityLiveRegion="polite" style={s.text}>
          {stats.done} de {state.rows.length} concluídas · {stats.percent}%
        </Text>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Progresso da lista"
          accessibilityValue={{ min: 0, max: 100, now: stats.percent }}
          style={s.track}
        >
          <View
            style={[s.fill, { width: (stats.percent + '%') as `${number}%` }]}
          />
        </View>
        <Text style={s.muted}>
          {stats.minutes} min em aberto · {stats.unknown} sem estimativa
        </Text>
        <View style={s.card}>
          <Text style={s.h2}>
            {selected
              ? 'Editar tarefa'
              : batch
                ? 'Uma tarefa por linha'
                : 'Nova tarefa'}
          </Text>
          <TextInput
            ref={input}
            accessibilityLabel={
              batch ? 'Tarefas por linha' : 'Título da tarefa'
            }
            value={title}
            placeholder={
              batch ? 'Cole até 50 linhas' : 'O que precisa ser feito?'
            }
            placeholderTextColor="#AAB6C9"
            multiline={batch}
            maxLength={batch ? 7100 : 140}
            returnKeyType={batch ? 'default' : 'done'}
            onChangeText={(text) => {
              setTitle(text);
              setError('');
            }}
            onSubmitEditing={batch ? undefined : submit}
            style={[s.input, batch && s.multi]}
          />
          {!batch && details && (
            <>
              <Text style={s.muted}>Prioridade</Text>
              <Choices
                choices={labels}
                value={labels[priority]}
                onSelect={(v) => setPriority(labels.indexOf(v))}
              />
              <TextInput
                accessibilityLabel="Duração em minutos"
                keyboardType="number-pad"
                maxLength={4}
                value={minutes}
                placeholder="Minutos estimados"
                placeholderTextColor="#AAB6C9"
                onChangeText={setMinutes}
                style={s.input}
              />
              <TextInput
                accessibilityLabel="Notas privadas"
                multiline
                maxLength={400}
                value={note}
                placeholder="Notas privadas"
                placeholderTextColor="#AAB6C9"
                onChangeText={setNote}
                style={s.input}
              />
            </>
          )}
          {!!error && (
            <Text accessibilityRole="alert" style={s.warning}>
              {error}
            </Text>
          )}
          <View style={s.row}>
            <Chip
              title={
                selected
                  ? 'Salvar alterações'
                  : batch
                    ? 'Importar linhas'
                    : 'Adicionar'
              }
              selected
              onPress={submit}
            />
            {!batch && (
              <Chip
                title={details ? 'Ocultar detalhes' : 'Detalhes'}
                onPress={() => setDetails((v) => !v)}
              />
            )}
            {!selected && (
              <Chip
                title={batch ? 'Uma tarefa' : 'Colar lista'}
                onPress={() => {
                  setBatch(!batch);
                  setError('');
                }}
              />
            )}
            {!!selected && <Chip title="Cancelar" onPress={() => compose()} />}
          </View>
        </View>
        <View style={s.row}>
          <Chip
            title="Desfazer"
            disabled={!state.past.length}
            onPress={() => {
              setState((p) => move(p, 'undo'));
              setConfirm(false);
            }}
          />
          <Chip
            title="Refazer"
            disabled={!state.future.length}
            onPress={() => {
              setState((p) => move(p, 'redo'));
              setConfirm(false);
            }}
          />
        </View>
        <TextInput
          accessibilityLabel="Buscar por título ou nota"
          style={s.input}
          placeholder="Buscar no título e nas notas"
          placeholderTextColor="#AAB6C9"
          value={query}
          onChangeText={setQuery}
        />
        <Choices
          choices={['Tudo', 'Em aberto', 'Prontas', 'Fixadas']}
          value={status}
          onSelect={setStatus}
        />
        <Text style={s.muted}>Ordem · fixadas primeiro</Text>
        <Choices
          choices={['Manual', 'Prioridade', 'Duração', 'A a Z']}
          value={order}
          onSelect={setOrder}
        />
        {!rows.length && (
          <Text style={s.muted}>
            {state.rows.length
              ? 'Nenhuma tarefa coincide com os filtros.'
              : 'Adicione uma tarefa para começar.'}
          </Text>
        )}
        <View style={s.row}>
          <Chip title="Limpar filtros" onPress={resetFilters} />
          {rows.some((t) => !t.done) && (
            <Chip
              title="Concluir visíveis"
              onPress={() =>
                apply((all) =>
                  all.map((t) =>
                    visible.has(t.id) ? { ...t, done: true } : t,
                  ),
                )
              }
            />
          )}
          {rows.length > 0 && (
            <Chip
              title="Compartilhar visíveis"
              onPress={async () => {
                try {
                  await Share.share({ message: exported(rows) });
                } catch {
                  setError('Compartilhamento indisponível.');
                  page.current?.scrollTo({ y: 0 });
                }
              }}
            />
          )}
        </View>
        {rows.map((item, i) => (
          <View key={item.id} style={s.card}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: item.done }}
              accessibilityLabel={item.title}
              onPress={() => patch(item.id, (t) => ({ ...t, done: !t.done }))}
              style={s.check}
            >
              <Text style={[s.h2, item.done && s.done]}>
                {item.done ? '✓ ' : '○ '}
                {item.title}
              </Text>
            </Pressable>
            <Text style={s.muted}>
              {labels[item.priority]} ·{' '}
              {item.minutes ? item.minutes + ' min' : 'Sem estimativa'}
            </Text>
            {!!item.note && (
              <Text selectable style={s.text}>
                {item.note}
              </Text>
            )}
            <View style={s.row}>
              <Chip
                title="Editar"
                label={'Editar ' + item.title}
                onPress={() => compose(item)}
              />
              <Chip
                title="Duplicar"
                label={'Duplicar ' + item.title}
                onPress={() => compose(item, true)}
              />
              <Chip
                title={item.pin ? 'Desafixar' : 'Fixar'}
                label={(item.pin ? 'Desafixar ' : 'Fixar ') + item.title}
                onPress={() => patch(item.id, (t) => ({ ...t, pin: !t.pin }))}
              />
              {order === 'Manual' && (
                <>
                  <Chip
                    title="Subir"
                    label={'Subir ' + item.title}
                    disabled={rows[i - 1]?.pin !== item.pin}
                    onPress={() => shift(item, i - 1)}
                  />
                  <Chip
                    title="Descer"
                    label={'Descer ' + item.title}
                    disabled={rows[i + 1]?.pin !== item.pin}
                    onPress={() => shift(item, i + 1)}
                  />
                </>
              )}
              <Chip
                title="Excluir"
                label={'Excluir ' + item.title}
                onPress={() => {
                  apply((all) => all.filter((t) => t.id !== item.id));
                  if (selected?.id === item.id) compose();
                }}
              />
            </View>
          </View>
        ))}
        {stats.done > 0 &&
          (!confirm ? (
            <Chip title="Limpar concluídas" onPress={() => setConfirm(true)} />
          ) : (
            <View style={s.card}>
              <Text style={s.text}>
                Excluir todas as {stats.done} tarefas prontas, incluindo as
                ocultas?
              </Text>
              <Chip
                title="Confirmar exclusão"
                onPress={() => apply((all) => all.filter((t) => !t.done))}
              />
              <Chip
                title="Cancelar limpeza"
                onPress={() => setConfirm(false)}
              />
            </View>
          ))}
        <Text style={s.muted}>
          Esta lista fica na sessão. O compartilhamento inclui só as tarefas
          visíveis e omite as notas.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
const s = StyleSheet.create({
  flex: { flex: 1 },
  page: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    padding: 16,
    paddingBottom: 80,
  },
  h1: { fontSize: 29, fontWeight: '800', color: '#EEF5FF', marginVertical: 16 },
  h2: { fontSize: 18, fontWeight: '700', color: '#F3F7FE', marginVertical: 6 },
  card: {
    backgroundColor: '#20242B',
    padding: 15,
    borderRadius: 16,
    marginVertical: 8,
  },
  input: {
    color: '#FFFFFF',
    fontSize: 16,
    backgroundColor: '#14171D',
    borderWidth: 1,
    borderColor: '#6D7D95',
    borderRadius: 12,
    minHeight: 48,
    paddingHorizontal: 13,
    paddingVertical: 10,
    marginVertical: 7,
  },
  multi: { minHeight: 120, textAlignVertical: 'top' },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -3,
    marginVertical: 5,
  },
  text: { color: '#F4F7FF', fontWeight: '600', fontSize: 15 },
  muted: { color: '#B7C8DF', fontSize: 14, marginVertical: 6 },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    backgroundColor: '#314057',
    padding: 11,
    borderRadius: 11,
    margin: 3,
  },
  active: { backgroundColor: '#87D4FB' },
  dark: { color: '#0A2A42' },
  dim: { opacity: 0.5 },
  warning: { color: '#FFA996' },
  done: { textDecorationLine: 'line-through', color: '#ACC2D4' },
  check: { minHeight: 48, justifyContent: 'center' },
  track: {
    height: 8,
    marginVertical: 10,
    backgroundColor: '#344158',
    borderRadius: 4,
  },
  fill: { height: 8, borderRadius: 4, backgroundColor: '#87D4FB' },
});
