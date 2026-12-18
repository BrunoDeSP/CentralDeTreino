// Confere as regras do banco de exercícios dos dois planos.
//
//   node testes/conferir-maquinas.mjs [pasta-do-repo]
//
// Parte B de docs/fases-e-maquinas.md, com o teste 3 substituído pelo teste 5
// de docs/treino-5-dias.md (os superiores do treino de 5 dias usam halter e
// barra, então a proibição vale por treino, e não por banco):
//
//   1. toda linha e todo "semana5" dos modelos apontam para um 'liberado';
//   2. toda "alternativa" aponta para um 'liberado' ou 'alternativa';
//   4. nenhuma linha usa os exercícios que saíram do plano;
//   5. todo "contaComo" aponta para um exercício que existe e não está 'fora';
//   6. o gerador monta as tabelas do documento (testes/referencia-*.json);
//   7. a migração do ciclo ativo (testado em conferir-prontidao.mjs).
//
// E os testes 5, 7, 10 e 11 de docs/treino-5-dias.md:
//
//   5. nas linhas dos treinos da Talita e das opções de 1 a 4 e de 6 dias do
//      Bruno, nenhum exercício tem halter ou barra em "requer";
//   7. os exercícios que voltaram estão 'liberado' e sem "contaComo";
//   10. no banco do Bruno, só o supino inclinado na máquina está 'fora' (o
//       aparelho não existe na academia); os dez que saíram na troca para
//       máquinas estão como 'alternativa', com o "contaComo" de sempre;
//   11. nenhum banco tem dois exercícios com o mesmo nome, e os nomes de polia
//       seguem a Parte C.
//
// Sai com código 1 se algo falhar.

import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const pasta = process.argv[2] ?? '.';
const modulo = (caminho) => import(pathToFileURL(resolve(pasta, caminho)).href);

const PLANOS = ['emagrecimento', 'hipertrofia'];
const SAIRAM = ['pallof', 'prancha-lateral', 'triceps-frances', 'triceps-testa', 'supino-inclinado-maquina'];

// Opções de dias por semana que podem usar halter e barra, por plano. Só os
// treinos de 5 dias do Bruno; e só valem as chaves que não aparecem em
// nenhuma outra opção, para um treino compartilhado nunca escapar do teste.
const COM_PESO_LIVRE = { emagrecimento: [], hipertrofia: [5] };

// Os que voltaram ao plano na troca para o treino de 5 dias: 'liberado' e sem
// "contaComo", para a carga e o histórico voltarem com eles.
const VOLTARAM = [
  'supino-barra', 'supino-inclinado-halteres', 'crucifixo-halteres', 'remada-unilateral',
  'desenvolvimento-halteres', 'elevacao-lateral', 'rosca-direta', 'rosca-martelo',
];

// Os que saíram dos treinos na troca para máquinas e ficam como 'alternativa',
// para aparecerem em "Fiz outro no lugar".
const COMO_ALTERNATIVA = [
  'agachamento-goblet', 'agachamento-livre', 'stiff', 'agachamento-bulgaro', 'afundo-smith',
  'supino-halteres', 'triceps-frances', 'triceps-testa', 'pallof', 'prancha-lateral',
];

// Nomes da Parte C: a posição da polia, o acessório quando há mais de uma
// opção e "um braço" quando é unilateral. Valem nos dois bancos, onde o
// exercício existir; o "Glúteo na polia ou na máquina" da Talita fica como
// está, porque cobre dois aparelhos.
const NOMES_DA_POLIA = {
  'triceps-polia': 'Tríceps na polia alta, barra',
  'triceps-corda': 'Tríceps na polia alta, corda',
  'triceps-acima-cabeca-polia': 'Tríceps acima da cabeça na polia, corda',
  'rosca-polia': 'Rosca na polia baixa, barra',
  'rosca-corda': 'Rosca martelo na polia baixa, corda',
  'elevacao-lateral-polia': 'Elevação lateral na polia baixa, um braço',
  'crucifixo-polia': 'Crucifixo na polia média',
  'crossover-baixo': 'Crucifixo na polia baixa, de baixo para cima',
  'remada-unilateral-polia': 'Remada na polia média, um braço',
  'pull-through': 'Pull-through na polia baixa, corda',
  'face-pull': 'Face pull na polia alta, corda',
  'abdominal-polia': 'Abdominal ajoelhado na polia alta, corda',
  'gluteo-polia': 'Coice de glúteo na polia baixa, tornozeleira',
};
const SEM_NOME_NOVO = { emagrecimento: ['gluteo-polia'] };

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

  // Chaves que podem usar halter e barra: as exclusivas das opções marcadas.
  const dePesoLivre = new Set((COM_PESO_LIVRE[nome] ?? []).flatMap((dias) => modelos.OPCOES[dias]?.sequencia ?? []));
  const deOutrasOpcoes = new Set(chaves.filter((chave) => !dePesoLivre.has(chave))
    .concat(Object.entries(modelos.OPCOES)
      .filter(([dias]) => !(COM_PESO_LIVRE[nome] ?? []).includes(Number(dias)))
      .flatMap(([, opcao]) => opcao.sequencia)));

  for (const chave of chaves) {
    for (const linha of modelos.linhasDoTreino(chave)) {
      for (const id of [linha.id, linha.semana5].filter(Boolean)) {
        if (status(id) !== 'liberado') falhar(`1. ${chave}: ${id} está ${status(id)}, e não liberado`);
        if (SAIRAM.includes(id)) falhar(`4. ${chave} ainda usa ${id}`);
        if (deOutrasOpcoes.has(chave)) {
          const proibidos = (porId.get(id)?.requer ?? []).filter((e) => e === 'halter' || e === 'barra');
          if (proibidos.length) falhar(`5. ${chave}: ${id} requer ${proibidos.join(' e ')}`);
        }
      }
    }
  }

  for (const item of exercicios.EXERCICIOS) {
    if (item.alternativa && !['liberado', 'alternativa'].includes(status(item.alternativa))) {
      falhar(`2. ${item.id} → alternativa ${item.alternativa} está ${status(item.alternativa)}`);
    }
    if (item.contaComo && (!porId.has(item.contaComo) || status(item.contaComo) === 'fora')) {
      falhar(`5. ${item.id} conta como ${item.contaComo}, que está ${status(item.contaComo)}`);
    }
  }

  // 11. Nomes: nenhum repetido no banco, e os de polia seguem a Parte C.
  const porNome = new Map();
  for (const item of exercicios.EXERCICIOS) porNome.set(item.nome, [...(porNome.get(item.nome) ?? []), item.id]);
  for (const [texto, ids] of porNome) {
    if (ids.length > 1) falhar(`11. dois exercícios chamados "${texto}": ${ids.join(', ')}`);
  }
  for (const [id, esperado] of Object.entries(NOMES_DA_POLIA)) {
    if (!porId.has(id) || (SEM_NOME_NOVO[nome] ?? []).includes(id)) continue;
    if (porId.get(id).nome !== esperado) falhar(`11. ${id} se chama "${porId.get(id).nome}", e não "${esperado}"`);
  }

  // 7 e 10: só o banco do Bruno.
  if (nome === 'hipertrofia') {
    for (const id of VOLTARAM) {
      if (status(id) !== 'liberado') falhar(`7. ${id} está ${status(id)}, e não liberado`);
      if (porId.get(id)?.contaComo) falhar(`7. ${id} ainda tem contaComo`);
    }
    for (const id of COMO_ALTERNATIVA) {
      if (status(id) !== 'alternativa') falhar(`10. ${id} está ${status(id)}, e não alternativa`);
      if (!porId.get(id)?.contaComo) falhar(`10. ${id} perdeu o contaComo`);
    }
    // Fora do bloco antigo "Fora do plano atual", que é só histórico, nenhum
    // exercício fica 'fora' além do aparelho que a academia não tem.
    const fora = exercicios.EXERCICIOS
      .filter((item) => item.status === 'fora' && item.grupo !== 'Fora do plano atual')
      .map((item) => item.id);
    if (fora.join(',') !== 'supino-inclinado-maquina') {
      falhar(`10. os 'fora' do plano são ${fora.join(', ') || 'nenhum'}, e deveria ser só supino-inclinado-maquina`);
    }
  }

  const quantos = (valor) => exercicios.EXERCICIOS.filter((item) => item.status === valor).length;
  const comContaComo = exercicios.EXERCICIOS.filter((item) => item.contaComo).length;
  console.log(`  ${chaves.length} treinos (${dePesoLivre.size} com peso livre), ${quantos('liberado')} liberados, ${quantos('alternativa')} alternativas, ${comContaComo} com contaComo`);
}

console.log(erros === 0 ? '\nBanco de exercícios: tudo certo.' : `\n${erros} falha(s).`);
process.exit(erros === 0 ? 0 : 1);
