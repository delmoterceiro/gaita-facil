# Estudo Musical

PWA de estudo para iniciantes: gaita diatônica em Dó, violão e teoria musical. Uso pessoal, sem login. Progresso, canções, cifras e gravações ficam só no aparelho.

## O que tem

- **Gaita:** detector de notas, oito módulos de lições, cada um com duas músicas de aprovação, mais dois extras (partitura e bend), músicas livres com busca por nome, dificuldade e furos já treinados, e espaço para escrever as suas ou importar em notação ABC. A origem de cada música está em `CREDITS.md`.
- **Violão:** afinador, módulos (notas, acordes, trocas, batidas, dedilhado, uma música inteira e pestana), músicas de domínio público com letra e acorde andando no tempo, e cifras coladas por você ou abertas de uma lista, agrupadas por módulo, com acordes, grau e rolagem.
- **Teoria musical:** capítulos comuns aos dois instrumentos e os que são só de um.
- **Músicas de gaita** de um arquivo do próprio usuário: ficam só no aparelho.
- **Hoje:** continuar de onde parou, sem meta nem cobrança. **Resumo de estudo** (prática e teoria), em Ajustes. **Metrônomo** avulso. **Testes do app**, em Ajustes.
- **Gravador** e **cópia do progresso** em arquivo.

## Estrutura

```
index.html     telas e janelas
src/
  detection/   altura da nota (YIN), espectro, queda de volume e análise de gravações
  audio/       microfone, tocadores e medida do atraso
  harmonica/   furos da gaita em Dó, bends e nomes das notas
  guitar/      cordas, afinador, acordes, batidas, módulos, músicas e cifras
  lessons/     módulos da gaita, músicas, treino, correção e conferência no tempo
  theory/      capítulos da aba Teoria
  singing/     melodia cantada → furos; modo canto (guardado)
  recording/   nomes e armazenamento das gravações
  ui/          liga tudo à página
  storage.ts   progresso no aparelho; backup.ts: cópia em arquivo
tests/         testes com áudio sintético (Vitest)
```

## Comandos

```
npm install
npm run dev      # servidor local
npm test         # testes automáticos
npm run build    # gera dist/
npm run icons    # refaz os ícones a partir de public/favicon.svg
```

Cada push em `main` roda os testes no GitHub e publica na Vercel: https://estudo-musical.vercel.app. O endereço base vem de `BASE_PATH`, em `vite.config.ts`. O microfone só funciona em HTTPS ou em localhost.

O endereço antigo (GitHub Pages) foi desligado em 14/12/2026. A tela "O app mudou de endereço" continua em `src/ui/moved.ts`, para o caso de religar; para vê-la no computador: `VITE_OLD=1 npm run build`.

## Conta e sincronização

"Entrar com Google", em Ajustes, guarda o progresso no Firestore (projeto `meu-estudo-musical`) e junta o de todos os aparelhos. A regra de junção está em `src/sync/merge.ts`; o acesso, em `firestore.rules` (`firebase deploy --only firestore:rules`). Para testar sem a nuvem: `firebase emulators:start --only auth,firestore` e `VITE_EMULATOR=1 npm run build`.
