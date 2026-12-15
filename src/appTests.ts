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

/**
 * Onde fazer o teste: aba (det, lic, mus, afi, cif), g: lição da gaita, t: capítulo de teoria,
 * v: lição do violão, s: música do violão, d: janela (today, metro, cfg, find, abc). Sem lugar: teste de aparelho.
 */
export type Place = string;
export const TEST_PLACE: Record<string, Place> = {A18: 'det', A28: 'd:today', A30: 't:G.1', A31: 'g:n1', G23: 'g:r1', G24: 'g:r1', G7: 'g:r1', A23: 'd:metro', A24: 'd:metro', G41: 'd:find', G5: 't:1.1', G29: 'lic', A7: 'det', A8: 'd:cfg', G2: 'det', G3: 'det', G32: 'g:n1', G33: 'g:n2', G4: 'g:l1', G12: 'g:r1', G11: 'g:r4', G44: 'g:tm', G45: 'g:tm', G30: 't:3.1', G13: 'g:r5', G17: 'g:e4', G16: 'g:e3', G37: 'g:r9', G21: 'g:o1', G22: 'g:o5', A11: 't:1.1', A25: 'd:cfg', G40: 't:2.6', G14: 'mus', G34: 'g:e4', G31: 'lic', G35: 'g:ap:rhody', G36: 'g:ap:brilha', G28: 'mus', G8: 'mus', G9: 'mus', G10: 'mus', G42: 'd:find', G25: 'mus', G27: 'mus', G26: 'mus', G43: 'd:abc', A26: 'd:cfg', G15: 'g:g1', G38: 'g:ap:jingle', G39: 'g:o7', G18: 'g:e7', G19: 'g:e9', G20: 'g:e10', V11: 'afi', V8: 'v:v:songs-v3', V16: 'v:v:songs-v5', V6: 'v:v:songs-v3', V7: 'v:v:songs-v3', V9: 'cif', V1: 'v:v:e2', V12: 'v:v:4', V13: 'v:v:em', V14: 'v:v:p1', V15: 'afi', A20: 'v:v:1', A21: 'v:v:c0', A19: 'v:v:songs-v3', V2: 'v:v:pe', V4: 'v:v:bal', V3: 's:marcha', V17: 'v:v:b5', V5: 's:bahia', V18: 's:clementine', V10: 'v:v:songs-v3', V19: 'v:v:fc', G1: 'det', G6: 'g:tm'};

const T = (id: string, d: string, see: string): AppTest => ({ id, do: d, see });

/** Em ordem de esforço, do mais rápido ao mais longo, como na lista do projeto. */
export const TEST_GROUPS: { title: string; tests: AppTest[] }[] = [
  { title: '1 · Rápidos (até 2 min)', tests: [
    T('A4', 'Feche e reabra o app.', 'Acertos e "onde parou" continuam.'),
    T('A18', 'Toque duas vezes rápido em Ligar e depois em Desligar.', 'O sinal de microfone do celular some.'),
    T('A28', 'Na tela Hoje, toque em cada um dos três botões.', 'Cada um leva ao seu lugar, e aquecer não muda onde você parou.'),
    T('G23', 'Toque em "No tempo" com o microfone desligado.', 'O microfone liga sozinho antes da contagem.'),
    T('G24', 'Toque em "Ouvir" numa lição de ritmo.', 'Aparece "Só ouça: ainda não estou conferindo", e as notas mantêm a cor.'),
    T('G7', '"No tempo" sem tocar nada.', 'Nenhuma nota aparece como acertada.'),
    T('A23', 'Metrônomo: mude a velocidade e o compasso com ele tocando.', 'O som é regular, muda na hora e o número 1 é mais agudo.'),
    T('A24', 'Metrônomo: "Marcar com o dedo", tocando no ritmo de uma música.', 'A velocidade fica perto da música.'),
    T('G41', 'Músicas, "Buscar música": procure "brasileira" e depois marque "Só com furos que já sei".', 'A lista faz sentido para o que você já estudou.'),
    T('G5', 'Teoria: toque o exemplo de uma leitura.', 'O exemplo toca e o texto cabe na tela.'),
    T('G29', 'Em Lições, com alguma lição pulada.', 'Aparece "Ficaram para trás", com "Fazer agora" e "Dispensar".'),
    T('A16', 'Se ainda houver o ícone antigo no celular ou no tablet, apague.', 'Fica só o ícone do endereço novo.'),
    T('A7', 'Com o microfone ligado, bloqueie e desbloqueie a tela.', 'O microfone volta, ou o app pede para ligar.'),
    T('A5', 'Abra com internet, desligue a internet e abra de novo.', 'O app continua funcionando.'),
    T('A15', 'Com a conta ligada, olhe o alto do app; ligue e desligue o modo avião.', 'Nuvem verde; no avião, "Sem internet"; ao voltar, a nuvem retorna.'),
    T('A8', 'Ajustes: medir atraso do microfone, sem fone.', 'Você ouve os bipes e aparece um valor.'),
    T('A31', 'Abra "Nota limpa", toque na etiqueta de teste e depois conclua a lição.', 'Etiqueta embaixo; ao concluir, a pergunta com Sim, Não e Depois; em Ajustes dá para desligar o aviso.'),
    T('A30', 'Teoria "Partes da gaita": toque nas partes do desenho. Abra também as lições "Conheça a gaita", "Nota limpa" e "Vibrato".', 'Cada parte acende com o texto dela; as três lições mostram a figura acima da pauta.'),
    T('A29', 'Toque em "Abrir o exercício" em alguns testes e depois em "Voltar aos testes".', 'Abre o lugar certo, e a volta reabre a lista no mesmo teste.'),
    T('A27', 'Responda alguns testes aqui e toque em "Enviar".', 'O texto sai com os códigos certos.'),
  ] },
  { title: '2 · Curtos (uns 5 min)', tests: [
    T('G2', 'Detector: furos 1 a 10, soprando e aspirando.', 'Furo e nota certos em cada um.'),
    T('G3', 'Pare de tocar, converse e bata palmas.', 'Nenhum furo acende sem parar.'),
    T('G32', 'Módulo 1, lição "Nota limpa".', 'Soa um furo só, e o aviso ajuda quando soam dois.'),
    T('G33', 'Módulo 1, lição "Nota longa".', '3 segundos são possíveis, sem ser fácil demais.'),
    T('G4', 'Numa lição de furos, erre um de propósito.', 'O certo fica verde; no erro, o app mostra o que ouviu e espera.'),
    T('G12', '"No tempo": toque uma nota antes e outra depois da hora.', 'Aparece "cedo" ou "tarde".'),
    T('G11', 'Módulo 2, lição 4: fique em silêncio numa pausa e toque em outra.', '✓ na pausa respeitada; ✗ e o furo tocado na outra.'),
    T('G44', 'Aula do metrônomo inteira, sem tocar na tela durante um passo.', 'Repete e avança sozinha: 2 acertos passam o passo, e 3 erros seguidos param.'),
    T('G45', 'No passo 3 do metrônomo, segure uma nota até o fim e solte outra no meio.', 'A faixa enche junto com o seu sopro e para onde você soltou.'),
    T('G30', 'Teoria 3.1: "Começar" em silêncio; depois repita tocando.', 'Em silêncio, "Não ouvi a gaita"; tocando, marca cada nota e só elogia com 80%.'),
    T('G13', 'Módulo 3, lições de ritmo, na velocidade mais baixa.', 'Dá para acompanhar as notas curtas.'),
    T('G17', 'Separar com a língua (módulo 1) e ligar as notas (módulo 7).', 'A primeira exige separação; a segunda não aceita silêncio.'),
    T('G16', 'Módulo 7: nota longa, e fraco e forte.', 'A barra enche com o som firme, e o app percebe a diferença de volume.'),
    T('G37', 'Módulo 4: contar a entrada e valsa.', 'A contagem deixa claro quando entrar, inclusive no compasso de três.'),
    T('G21', 'Ache a nota e eco de 3 notas.', 'A nota fica escondida até acertar; a repetição é conferida.'),
    T('G22', 'Criar sozinho e com acompanhamento.', 'Reconhece o final no 4; a base toca e dá para inventar por cima.'),
    T('A11', 'Deixe uma teoria aberta, sem tocar em nada, por mais tempo que o limite da tela do celular.', 'A tela não apaga antes de 15 minutos.'),
    T('A25', 'Toque um pouco, leia uma teoria e gere o resumo de estudo em Ajustes.', 'O tempo de prática e o de teoria fazem sentido.'),
    T('G40', 'Teoria: 2.6, 4.6, 4.7 e, em Só gaita, segunda posição.', 'Dá para entender, e os exemplos ajudam.'),
    T('G14', 'Ouça London Bridge, Jingle Bells, Frère Jacques, Parabéns, Noite Feliz, Amazing Grace e Canção de Ninar.', 'As melodias estão corretas.'),
  ] },
  { title: '3 · Longos (10 min ou mais)', tests: [
    T('G34', 'Módulo 1: separar com a língua e depois a Maria.', 'O aviso de nota emendada diminui.'),
    T('G31', 'Termine a última lição de um módulo.', 'Aparece "Próximo módulo"; com lição pulada, diz quantas faltam.'),
    T('G35', 'Módulo 1: Aunt Rhody e Lightly Row, do começo ao fim.', 'Aparece "Aprovado!".'),
    T('G36', 'Módulo 2: Brilha e Marcha Soldado, "No tempo", a 60.', 'Com 80%, "Aprovado!"; abaixo, diz quantas notas faltaram.'),
    T('G28', 'Aba Músicas: treine uma música.', 'Notas e passagens pedem 1 acerto; frases e emendas, 3; a música inteira ganha ✓.'),
    T('G8', 'Numa música, erre a mesma passagem em duas tentativas.', 'O app indica o treino da passagem e depois volta à música.'),
    T('G9', 'Acerte quase tudo duas vezes seguidas numa música.', 'O app sugere subir de nível, e só sobe se você tocar no botão.'),
    T('G10', 'Toque uma música no nível Avançado.', 'A conferência fica mais exigente, mas justa.'),
    T('G42', 'Compare três músicas de dificuldade 1, 3 e 5.', 'A ordem bate com o que você sente ao tocar.'),
    T('G25', 'Músicas: abra o arquivo das suas músicas de gaita.', 'Aparecem 19 músicas em "Minhas apostilas".'),
    T('G27', 'Veja a ordem das 19 músicas da apostila.', 'As primeiras são mais fáceis para você do que as últimas.'),
    T('G26', 'Asa Branca: ouça e toque as frases.', 'Você reconhece a melodia, e os furos batem com a apostila.'),
    T('G43', 'Músicas, "Importar ABC": cole uma música que você conhece, toque em "Conferir" e em "Ouvir".', 'A melodia soa certa, e ela aparece em "Minhas canções".'),
    T('A12', 'Deixe o app aberto 15 minutos sem toque, nota nem som.', 'Depois disso, a tela apaga no tempo normal do celular.'),
    T('A10', 'Use por 15 minutos seguidos.', 'Não trava nem esquenta demais.'),
    T('A6', 'Instale no celular e no tablet pelo endereço novo.', 'O ícone abre em tela própria.'),
    T('A9', 'Celular em pé; tablet em pé e deitado.', 'Nada cortado, e os botões são fáceis de tocar.'),
    T('A17', 'Vire o tablet de lado, com a rotação ligada.', 'O app gira e tudo cabe na tela.'),
    T('A14', 'No celular novo, abra de novo os arquivos das músicas de gaita e das cifras.', 'As músicas voltam, com os acertos.'),
    T('A26', 'Com a conta ligada, estude no celular e no tablet no mesmo dia.', 'O resumo de estudo soma os dois.'),
  ] },
  { title: '4 · Quando chegar lá no curso', tests: [
    T('G15', 'Módulos 5 e 6: furos 7 a 10 e depois 1 a 3.', 'Reconhece agudos e graves, inclusive o 2 aspirado.'),
    T('G38', 'Aprovação dos módulos 3 a 6, uma por módulo.', 'A dificuldade parece justa para o que o módulo ensinou.'),
    T('G39', 'Módulo 8: "Qual foi o salto?".', 'A primeira nota é sempre o 4, e você consegue achar a segunda de ouvido.'),
    T('G18', 'Módulo 7: acorde de Dó.', 'Confirma os três furos ou diz qual falta.'),
    T('G19', 'Módulo 7: vibrato.', 'Conta as ondas por segundo.'),
    T('G20', 'Extra, Bend: -4. Só se você já conseguir.', 'Mostra quanto a nota desceu.'),
  ] },
  { title: '5 · Violão (em pausa)', tests: [
    T('V11', 'Afinador, com as seis cordas.', 'Mostra a corda certa e se está grave ou aguda.'),
    T('V8', 'Ouça as 8 músicas dos módulos 3 e 4.', 'Nenhum acorde soa estranho com a melodia.'),
    T('V16', 'Ouça On Top of Old Smoky, Amazing Grace, Clementine, The Saints em Dó e Oh! Susanna.', 'Nenhum acorde soa estranho com a melodia.'),
    T('V6', 'Uma música com fone.', 'Melodia, violão e bateria com volume equilibrado.'),
    T('V7', 'Uma música inteira.', 'Letra, acorde da vez e próximo acorde andam junto com o som.'),
    T('V9', 'Músicas, "Minhas cifras".', 'As cifras estão em módulos que fazem sentido para você.'),
    T('V1', 'Módulo Entender, lição 2: toque a mesma nota nos dois lugares.', 'O microfone reconhece a nota nos dois.'),
    T('V12', 'Módulo 2: notas soltas.', 'Reconhece cada nota no seu violão.'),
    T('V13', 'Módulo 3: Em, E, Am e os outros acordes.', 'Aceita o certo e recusa o errado.'),
    T('V14', 'Módulo 6: dedilhado.', 'Reconhece as cordas na ordem tocada.'),
    T('V15', 'Grave o violão, ouça e salve.', 'A gravação toca, e você escolhe salvar ou descartar.'),
    T('A20', 'Violão, lição de notas: toque parte, vá à Teoria e volte.', 'A sequência continua de onde parou.'),
    T('A21', 'Violão, "No tempo": mude a velocidade no meio.', 'O exercício recomeça na velocidade nova.'),
    T('A19', 'Música do violão ou cifra andando: saia do app, volte e deixe tocar.', 'A tela não apaga enquanto a música anda.'),
    T('V2', 'Módulo 3, pêndulo, com as cordas abafadas.', 'Dá para entender quando a mão toca e quando passa no ar.'),
    T('V4', 'Módulo 4: balada.', 'Fica claro qual dedo e qual direção em cada tempo.'),
    T('V3', 'Marcha Soldado a 60.', 'Dá tempo de trocar entre A e E.'),
    T('V17', 'Módulo 5: valsa.', 'O "tum, tá, tá" fica claro, e dá tempo de trocar a 60.'),
    T('V5', 'Na Bahia Tem.', 'A balada e a troca no meio do compasso ficam claras.'),
    T('V18', 'Módulo 6: Clementine dedilhada, a 40.', 'Dá para acompanhar a letra e as cordas.'),
    T('V10', 'Termine uma música e toque em "Sim, consegui".', 'A música fica com ✓ e continua assim ao reabrir.'),
    T('V19', 'Módulo 8: do C ao Fá pequeno.', 'A explicação dos dedos bate com o que a mão faz.'),
  ] },
  { title: 'Já confirmados', tests: [
    T('G1', 'Detector: sopre o furo 6 várias vezes.', 'O app mostra Sol, furo 6.'),
    T('G6', 'Aula do metrônomo: acerte algumas, erre uma e pule outra.', '✓ nas certas, ✗ na errada e "sem som" na pulada.'),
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
