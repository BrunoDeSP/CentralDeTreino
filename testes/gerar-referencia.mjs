// Referência dos treinos de um plano: tudo o que o gerador monta, em JSON.
//
//   node testes/gerar-referencia.mjs <pasta-do-repo> <saida.json> [perfil]
//
// O perfil é opcional: só é usado depois da unificação, quando o gerador
// escolhe o plano pelo localStorage. Antes dela, cada repositório tem um
// plano só e o argumento não faz diferença.
//
// Serve para provar que a unificação não mudou nada: gere a referência de
// cada site antes de mexer, gere de novo depois com cada perfil ativo e
// compare com testes/comparar-referencia.mjs.

import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [pasta, saida, perfil] = process.argv.slice(2);
if (!pasta || !saida) {
  console.error('Uso: node testes/gerar-referencia.mjs <pasta-do-repo> <saida.json> [perfil]');
  process.exit(1);
}

// O módulo js/perfil.js lê o perfil do localStorage quando carrega. No Node
// não existe localStorage, então montamos um de mentira antes dos imports.
if (perfil) {
  const guardado = new Map([['central-de-treino-perfil', perfil]]);
  globalThis.localStorage = {
    getItem: (chave) => guardado.get(chave) ?? null,
    setItem: (chave, valor) => guardado.set(chave, String(valor)),
    removeItem: (chave) => guardado.delete(chave),
  };
}

const modulo = (caminho) => import(pathToFileURL(resolve(pasta, caminho)).href);

const gerador = await modulo('js/treino/gerador.js');
const modelos = await modulo('js/dados/modelos.js');

const FASES = ['adaptacao', 'construcao', 'consolidacao', 'leve'];
const DIAS = [1, 2, 3, 4, 5, 6];

const referencia = { treinos: {}, extras: {}, resumos: {}, ordens: {} };

for (const dias of DIAS) {
  referencia.resumos[dias] = gerador.resumoDoModelo(dias) ?? null;
  referencia.ordens[dias] = gerador.ordemDosDiasAMais(dias);
  for (const fase of FASES) {
    referencia.treinos[`${dias}|${fase}`] = gerador.montarTreinos({ diasPorSemana: dias, fase });
  }
  const quantosDiasAMais = (modelos.DIAS_A_MAIS[dias] ?? []).length;
  for (let posicao = 0; posicao < quantosDiasAMais; posicao++) {
    for (const vezesDoGrupo of [0, 1]) {
      for (const intervaladoLivre of [false, true]) {
        for (const fase of FASES) {
          const chave = `${dias}|${posicao}|${vezesDoGrupo}|${intervaladoLivre}|${fase}`;
          referencia.extras[chave] = gerador.montarExtra({
            id: 'extra_fixo', // id fixo: a referência precisa ser igual a cada rodada
            diasPorSemana: dias,
            fase,
            posicao,
            semana: 1,
            vezesDoGrupo,
            intervaladoLivre,
          });
        }
      }
    }
  }
}

writeFileSync(resolve(saida), `${JSON.stringify(referencia, null, 2)}\n`);
const totais = Object.entries(referencia).map(([nome, bloco]) => `${Object.keys(bloco).length} ${nome}`);
console.log(`${saida}: ${totais.join(', ')}`);
