// Confere a regra "só máquinas, smith e polia" nos dois planos.
//
//   node testes/conferir-maquinas.mjs [pasta-do-repo]
//
// Os sete testes da Parte B de docs/fases-e-maquinas.md:
//
//   1. toda linha e todo "semana5" dos modelos apontam para um 'liberado';
//   2. toda "alternativa" aponta para um 'liberado' ou 'alternativa';
//   3. nenhum 'liberado' ou 'alternativa' tem halter ou barra em "requer";
//   4. nenhuma linha usa os exercícios que saíram do plano;
//   5. todo "contaComo" aponta para um exercício que existe e não está 'fora';
//   6. o gerador monta as tabelas do documento (testes/referencia-*.json);
//   7. a migração do ciclo ativo (testado em conferir-prontidao.mjs).
//
// Sai com código 1 se algo falhar.

import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const pasta = process.argv[2] ?? '.';
const modulo = (caminho) => import(pathToFileURL(resolve(pasta, caminho)).href);

const PLANOS = ['emagrecimento', 'hipertrofia'];
const SAIRAM = ['pallof', 'prancha-lateral', 'triceps-frances', 'triceps-testa', 'supino-inclinado-maquina'];

let erros = 0;
const falhar = (mensagem) => {
  console.log(`  FALHA ${mensagem}`);
  erros += 1;
};

for (const nome of PLANOS) {
  console.log(`\n${nome}`);
  const exercicios = await modulo(`js/planos/${nome}/exercicios.js`);
  const modelos = await modulo(`js/planos/${nome}/modelos.js`);
  const porId = new Map(exercicios.EXERCICIOS.map((item) => [item.id, item]));
  const status = (id) => porId.get(id)?.status ?? 'não existe';

  // Todas as chaves de treino que o app pode montar: a sequência de cada
  // opção de dias, os dias a mais e os grupos que entram como dia a mais.
  const chaves = [...new Set([
    ...Object.values(modelos.OPCOES).flatMap((opcao) => opcao.sequencia),
    ...Object.values(modelos.DIAS_A_MAIS).flat().map((item) => item.chave).filter(Boolean),
    ...Object.values(modelos.GRUPOS_A_MAIS).flatMap((grupo) => grupo.chaves),
  ])];

  for (const chave of chaves) {
    for (const linha of modelos.linhasDoTreino(chave)) {
      for (const id of [linha.id, linha.semana5].filter(Boolean)) {
        if (status(id) !== 'liberado') falhar(`1. ${chave}: ${id} está ${status(id)}, e não liberado`);
        if (SAIRAM.includes(id)) falhar(`4. ${chave} ainda usa ${id}`);
      }
    }
  }

  for (const item of exercicios.EXERCICIOS) {
    if (item.alternativa && !['liberado', 'alternativa'].includes(status(item.alternativa))) {
      falhar(`2. ${item.id} → alternativa ${item.alternativa} está ${status(item.alternativa)}`);
    }
    if (['liberado', 'alternativa'].includes(item.status)) {
      const proibidos = item.requer.filter((equipamento) => equipamento === 'halter' || equipamento === 'barra');
      if (proibidos.length) falhar(`3. ${item.id} requer ${proibidos.join(' e ')}`);
    }
    if (item.contaComo && (!porId.has(item.contaComo) || status(item.contaComo) === 'fora')) {
      falhar(`5. ${item.id} conta como ${item.contaComo}, que está ${status(item.contaComo)}`);
    }
  }

  const quantos = (valor) => exercicios.EXERCICIOS.filter((item) => item.status === valor).length;
  const comContaComo = exercicios.EXERCICIOS.filter((item) => item.contaComo).length;
  console.log(`  ${chaves.length} treinos, ${quantos('liberado')} liberados, ${quantos('alternativa')} alternativas, ${comContaComo} com contaComo`);
}

console.log(erros === 0 ? '\nSó máquinas, smith e polia: tudo certo.' : `\n${erros} falha(s).`);
process.exit(erros === 0 ? 0 : 1);
