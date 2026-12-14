// Tela "Testes do app": o que só dá para conferir com o instrumento e o aparelho na mão. Sem DOM.

export interface Check {
  ok: boolean;
  note?: string;
  /** Hora da resposta, em ms. */
  at: number;
}
export interface AppTest {
  /** Mesmo código da lista do projeto; nunca muda. */
  id: string;
  /** O que fazer. */
  do: string;
  /** O que deve acontecer. */
  see: string;
}

const T = (id: string, d: string, see: string): AppTest => ({ id, do: d, see });

export const TEST_GROUPS: { title: string; tests: AppTest[] }[] = [
  { title: 'Gaita: som e microfone', tests: [
    T('G1', 'Detector: sopre o furo 6 várias vezes.', 'O app mostra Sol, furo 6.'),
    T('G2', 'Detector: furos 1 a 10, soprando e aspirando.', 'Furo e nota certos em cada um.'),
    T('G3', 'Pare de tocar, converse e bata palmas.', 'Nenhum furo acende sem parar.'),
    T('G4', 'Numa lição de furos, erre um de propósito.', 'O certo fica verde; no erro, o app mostra o que ouviu e espera.'),
    T('G16', 'Módulo 7: nota longa, e fraco e forte.', 'A barra enche com o som firme, e o app percebe a diferença de volume.'),
    T('G17', 'Separar com a língua (módulo 1) e ligar as notas (módulo 7).', 'A primeira exige separação; a segunda não aceita silêncio.'),
    T('G18', 'Módulo 7: acorde de Dó.', 'Confirma os três furos ou diz qual falta.'),
    T('G19', 'Módulo 7: vibrato.', 'Conta as ondas por segundo.'),
    T('G20', 'Extra, Bend: -4. Só se você já conseguir.', 'Mostra quanto a nota desceu.'),
  ] },
  { title: 'Gaita: ritmo e aprovação', tests: [
    T('G6', 'Aula do metrônomo: acerte algumas, erre uma e pule outra.', '✓ nas certas, ✗ na errada e "sem som" na pulada.'),
    T('G7', '"No tempo" sem tocar nada.', 'Nenhuma nota aparece como acertada.'),
    T('G12', '"No tempo": toque uma nota antes e outra depois da hora.', 'Aparece "cedo" ou "tarde".'),
    T('G34', 'Módulo 1: separar com a língua e depois a Maria.', 'O aviso de nota emendada diminui.'),
    T('G35', 'Módulo 1: Aunt Rhody e Lightly Row, do começo ao fim.', 'Aparece "Aprovado!".'),
    T('G36', 'Módulo 2: Brilha e Marcha Soldado, "No tempo", a 60.', 'Com 80%, "Aprovado!"; abaixo, diz quantas notas faltaram.'),
    T('G37', 'Módulo 4: contar a entrada e valsa.', 'A contagem deixa claro quando entrar, inclusive no compasso de três.'),
    T('G38', 'Aprovação dos módulos 3 a 6, uma por módulo.', 'A dificuldade parece justa para o que o módulo ensinou.'),
    T('G39', 'Módulo 8: "Qual foi o salto?".', 'A primeira nota é sempre o 4, e você consegue achar a segunda de ouvido.'),
  ] },
  { title: 'Aparelhos', tests: [
    T('A4', 'Feche e reabra o app.', 'Acertos e "onde parou" continuam.'),
    T('A5', 'Abra com internet, desligue a internet e abra de novo.', 'O app continua funcionando.'),
    T('A6', 'Instale no celular e no tablet pelo endereço novo.', 'O ícone abre em tela própria.'),
    T('A7', 'Com o microfone ligado, bloqueie e desbloqueie a tela.', 'O microfone volta, ou o app pede para ligar.'),
    T('A8', 'Ajustes: medir atraso do microfone, sem fone.', 'Você ouve os bipes e aparece um valor.'),
    T('A10', 'Use por 15 minutos seguidos.', 'Não trava nem esquenta demais.'),
    T('A11', 'Deixe uma teoria aberta, sem tocar em nada, por mais tempo que o limite da tela do celular.', 'A tela não apaga antes de 15 minutos.'),
    T('A18', 'Toque duas vezes rápido em Ligar e depois em Desligar.', 'O sinal de microfone do celular some.'),
  ] },
  { title: 'Novidades', tests: [
    T('A23', 'Metrônomo: mude a velocidade e o compasso com ele tocando.', 'O som é regular, muda na hora e o número 1 é mais agudo.'),
    T('A24', 'Metrônomo: "Marcar com o dedo", tocando no ritmo de uma música.', 'A velocidade fica perto da música.'),
    T('A25', 'Toque um pouco, leia uma teoria e gere o resumo de estudo em Ajustes.', 'O tempo de prática e o de teoria fazem sentido.'),
    T('A26', 'Com a conta ligada, estude no celular e no tablet no mesmo dia.', 'O resumo de estudo soma os dois.'),
    T('A28', 'Na tela Hoje, toque em cada um dos três botões.', 'Cada um leva ao seu lugar, e aquecer não muda onde você parou.'),
    T('A27', 'Responda alguns testes aqui e toque em "Enviar".', 'O texto sai com os códigos certos.'),
    T('G41', 'Músicas, "Buscar música": procure "brasileira" e depois marque "Só com furos que já sei".', 'A lista faz sentido para o que você já estudou.'),
    T('G42', 'Compare três músicas de dificuldade 1, 3 e 5.', 'A ordem bate com o que você sente ao tocar.'),
    T('G43', 'Músicas, "Importar ABC": cole uma música que você conhece, toque em "Conferir" e em "Ouvir".', 'A melodia soa certa, e ela aparece em "Minhas canções".'),
    T('G44', 'Aula do metrônomo inteira, sem tocar na tela durante um passo.', 'Repete e avança sozinha: 2 acertos passam o passo, e 3 erros seguidos param.'),
    T('G45', 'No passo 3 do metrônomo, segure uma nota até o fim e solte outra no meio.', 'A faixa enche junto com o seu sopro e para onde você soltou.'),
    T('G40', 'Teoria: 2.6, 4.6, 4.7 e, em Só gaita, segunda posição.', 'Dá para entender, e os exemplos ajudam.'),
  ] },
  { title: 'Violão', tests: [
    T('V11', 'Afinador, com as seis cordas.', 'Mostra a corda certa e se está grave ou aguda.'),
    T('V12', 'Módulo 2: notas soltas.', 'Reconhece cada nota no seu violão.'),
    T('V13', 'Módulo 3: Em, E, Am e os outros acordes.', 'Aceita o certo e recusa o errado.'),
    T('V4', 'Módulo 4: balada.', 'Fica claro qual dedo e qual direção em cada tempo.'),
    T('V8', 'Ouça as 8 músicas dos módulos 3 e 4.', 'Nenhum acorde soa estranho com a melodia.'),
    T('V14', 'Módulo 6: dedilhado.', 'Reconhece as cordas na ordem tocada.'),
    T('V16', 'Ouça On Top of Old Smoky, Amazing Grace, Clementine, The Saints em Dó e Oh! Susanna.', 'Nenhum acorde soa estranho com a melodia.'),
    T('V17', 'Módulo 5: valsa.', 'O "tum, tá, tá" fica claro, e dá tempo de trocar a 60.'),
    T('V18', 'Módulo 6: Clementine dedilhada, a 40.', 'Dá para acompanhar a letra e as cordas.'),
    T('V19', 'Módulo 8: do C ao Fá pequeno.', 'A explicação dos dedos bate com o que a mão faz.'),
  ] },
];

export const TESTS: AppTest[] = TEST_GROUPS.flatMap((g) => g.tests);

/** Respostas em texto, para mandar. */
export function resultText(checks: Record<string, Check>, version: string): string {
  const lines = TESTS.flatMap((t) => {
    const c = checks[t.id];
    if (!c) return [];
    const day = new Date(c.at).toLocaleDateString('pt-BR');
    return [`${t.id} (${t.do.replace(/\.$/, '')}): ${c.ok ? 'passou' : 'falhou'}, em ${day}${c.note ? `. ${c.note}` : ''}`];
  });
  return `Testes do Estudo Musical (${version})\n${lines.join('\n')}`;
}
