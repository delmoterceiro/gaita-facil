import { describe, expect, it } from 'vitest';
import { NoteLog, autoName, clock, fileName, uniqueName } from '../src/recording/name';

const when = new Date(2026, 11, 13, 15, 5);
function heard(...parts: [number | null, number][]): number[] {
  const log = new NoteLog();
  for (const [m, ms] of parts) for (let t = 0; t < ms; t += 16) log.push(m, 16);
  return log.heard();
}

describe('nome automático', () => {
  it('uma nota: violão sem corda, gaita com o furo', () => {
    expect(autoName('violao', heard([40, 1500]), when)).toBe('Violão · Mi');
    expect(autoName('gaita', heard([72, 800]), when)).toBe('Gaita · Dó · furo 4');
    expect(autoName('gaita', [67], when)).toBe('Gaita · Sol · furo -2 ou 3');
  });
  it('várias notas: as primeiras, sem repetir as seguidas', () => {
    expect(autoName('gaita', heard([72, 500], [null, 100], [72, 500], [74, 500], [76, 500]), when)).toBe('Gaita · Dó Ré Mi');
    expect(autoName('violao', [48, 50, 52, 53, 55, 57, 59], when)).toBe('Violão · Dó Ré Mi Fá Sol Lá…');
  });
  it('estalo e oitava do fim da corda não entram', () => {
    expect(heard([64, 1200], [71, 150], [76, 600])).toEqual([64]);
  });
  it('nada claro: data e hora', () => {
    expect(autoName('violao', heard([null, 500]), when)).toBe('Violão · 13/12 às 15h05');
  });
});

it('nome repetido ganha número', () => {
  expect(uniqueName('Violão · Em', ['Violão · Em', 'Violão · Em (2)'])).toBe('Violão · Em (3)');
  expect(uniqueName('Violão · Em', [])).toBe('Violão · Em');
});
it('arquivo e relógio', () => {
  expect(fileName('Violão · Em', 'audio/mp4;codecs=mp4a.40.2')).toBe('Violão - Em.m4a');
  expect(fileName('a/b: 13/12', 'audio/webm')).toBe('a-b- 13-12.webm');
  expect(clock(65.9)).toBe('1:05');
});
