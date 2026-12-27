export type Draft = {
  title: string;
  note: string;
  priority: number;
  minutes: number;
};
export type Task = Draft & { id: number; done: boolean; pin: boolean };
export type History = { rows: Task[]; past: Task[][]; future: Task[][] };
export const labels: string[];
export function prepare(
  title: string,
  note: string,
  priority: number,
  minutes: string,
): Draft;
export function pasted(text: string): Draft[];
export function view(
  tasks: Task[],
  query: string,
  status: string,
  order: string,
): Task[];
export function summary(tasks: Task[]): {
  done: number;
  percent: number;
  minutes: number;
  unknown: number;
};
export function change(state: History, rows: Task[]): History;
export function move(state: History, dir: 'undo' | 'redo'): History;
export function exported(rows: Task[]): string;
