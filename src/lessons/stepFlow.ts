// O que fazer ao fim de um passo das aulas guiadas: repetir, seguir ou parar. Sem DOM.

/** Parte das notas que precisa estar certa. */
export const STEP_PASS = 0.8;
/** Vezes que o passo precisa sair certo; não precisam ser seguidas. */
export const STEP_HITS = 2;
/** Erros seguidos até parar de repetir sozinho. */
export const STEP_MISSES = 3;

export type Outcome = 'next' | 'again' | 'retry' | 'tired' | 'deaf';

export class StepFlow {
  hits = 0;
  private misses = 0;

  /** `right` de `total` notas conferidas; `heard`: alguma nota soou. */
  finish(right: number, total: number, heard: boolean): Outcome {
    // sem som nenhum pode ser o microfone: repetir sozinho não resolveria
    if (!total || !heard) return 'deaf';
    if (right / total >= STEP_PASS) {
      this.misses = 0;
      return ++this.hits >= STEP_HITS ? 'next' : 'again';
    }
    if (++this.misses < STEP_MISSES) return 'retry';
    this.misses = 0;
    return 'tired';
  }
}
