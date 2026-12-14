// Progresso salvo no aparelho (localStorage), sem login.

import type { Run } from './lessons/advice';
import type { MySong } from './lessons/mySongs';
import type { TabSong } from './lessons/tabs';
import type { Sheet } from './guitar/sheets';
import type { Days } from './practice';
import type { Check } from './appTests';

const KEY = 'gaitavoz-v1';

export interface Progress {
  /** Melhor tempo (s) por id de lição. */
  best: Record<string, number>;
  /** Lições concluídas no total. */
  sessions?: number;
  /** Acertos (0 a 3) por id de lição. */
  hits: Record<string, number>;
  /** Item do curso em que o aluno parou. */
  last?: string;
  /** Música em treino; em `at`, onde parou em cada trilha. */
  song?: string;
  at: Record<string, string>;
  /** Lições já concluídas; refazer não apaga. */
  done?: Record<string, boolean>;
  /** Última lição com acerto, na gaita ("trilha|lição") e no violão. */
  stop?: Record<string, string>;
  /** Último capítulo de teoria aberto. */
  theory?: string;
  /** Instrumento aberto por último. */
  inst?: 'gaita' | 'violao';
  /** Já passou pelos primeiros passos. */
  guide?: boolean;
  /** Módulo aberto na aba Lições. */
  module?: string;
  /** Últimas execuções "No tempo" e nível escolhido, por música. */
  runs: Record<string, Run[]>;
  level: Record<string, number>;
  /** Atraso do microfone medido neste aparelho (s). */
  lag?: number;
  /** Canções escritas pelo usuário; só existem neste aparelho. */
  songs?: MySong[];
  /** Músicas das apostilas dele, abertas de um arquivo; não vão para a conta. */
  tabs?: TabSong[];
  /** Cifras coladas pelo usuário; só existem neste aparelho. */
  sheets?: Sheet[];
  /** Acordes que o usuário já sabe montar. */
  known?: Record<string, boolean>;
  /** Margem de afinação, em cents. */
  tol?: number;
  /** Segundos de estudo por dia e aparelho. */
  days?: Days;
  /** Meta diária, em minutos. */
  goal?: number;
  /** Respostas da tela "Testes do app". */
  checks?: Record<string, Check>;
}

/** Só quem nunca usou o app vê o tutorial sozinho; chamar antes de gravar qualquer coisa. */
export function needsGuide(p: Progress): boolean {
  p.guide ??= !!p.last || Object.keys(p.best).length > 0;
  return !p.guide;
}

export function loadProgress(storage: Storage | undefined = globalThis.localStorage): Progress {
  let p: Partial<Progress> = {};
  try {
    p = JSON.parse(storage?.getItem(KEY) || '{}');
  } catch {
    /* dados corrompidos: começa do zero */
  }
  return { ...p, best: p.best || {}, hits: p.hits || {}, at: p.at || {}, runs: p.runs || {}, level: p.level || {} };
}

let saved: (() => void) | undefined;
/** Avisa a sincronização a cada gravação. */
export const onSaved = (f: () => void): void => {
  saved = f;
};

let warn: ((failed: boolean) => void) | undefined;
/** Avisa quando o aparelho não guarda o progresso, e quando volta a guardar. */
export const onSaveFailed = (f: (failed: boolean) => void): void => {
  warn = f;
};

/** Para quem desfaz a mudança e dá o próprio aviso. false: armazenamento cheio ou bloqueado. */
export function trySave(p: Progress, storage: Storage | undefined = globalThis.localStorage): boolean {
  if (leaving) return true;
  try {
    storage?.setItem(KEY, JSON.stringify(p));
  } catch {
    return false;
  }
  if (storage) warn?.(false);
  saved?.();
  return !!storage;
}

let leaving = false;
/** Troca tudo pelo que veio da conta ou de uma cópia. Só antes de recarregar: daqui em diante, o que está na memória é velho e não grava mais. */
export function replaceProgress(p: Progress, storage: Storage | undefined = globalThis.localStorage): boolean {
  return (leaving = trySave(p, storage));
}

/** Guarda o progresso; se não couber, o aviso aparece no alto da tela. */
export function saveProgress(p: Progress, storage: Storage | undefined = globalThis.localStorage): boolean {
  const ok = trySave(p, storage);
  if (!ok) warn?.(true);
  return ok;
}

/** Registra uma lição concluída. Retorna o recorde anterior (se havia). */
export function recordLesson(p: Progress, id: string, seconds: number): number | undefined {
  const old = p.best[id];
  if (!old || seconds < old) p.best[id] = seconds;
  p.sessions = (p.sessions || 0) + 1;
  return old;
}

/** Pede ao navegador para não apagar os dados do app (PWA instalado). */
export async function requestPersistentStorage(): Promise<void> {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch {
    /* sem suporte */
  }
}
