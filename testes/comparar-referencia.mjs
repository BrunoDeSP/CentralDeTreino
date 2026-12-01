// Compara duas referências dos treinos e lista o que mudou.
//
//   node testes/comparar-referencia.mjs <antes.json> <depois.json> <plano>
//
// As referências de testes/ foram geradas depois da troca para máquinas,
// smith e polia (docs/fases-e-maquinas.md), então nenhuma diferença é
// esperada: qualquer uma é mudança no motor ou nos treinos de um plano.
// Sai com código 1 nesse caso.
//
// Mudou os treinos de propósito? Gere a referência de novo:
//
//   node testes/gerar-referencia.mjs . testes/referencia-<plano>.json <plano>
//
// O plano (emagrecimento ou hipertrofia) continua sendo pedido porque cada um
// tem a sua referência, e pode voltar a ter diferenças aceitas numa conversão.

import { readFileSync } from 'node:fs';

const [antes, depois, plano] = process.argv.slice(2);
if (!antes || !depois || !plano) {
  console.error('Uso: node testes/comparar-referencia.mjs <antes.json> <depois.json> <emagrecimento|hipertrofia>');
  process.exit(1);
}

const ESPERADAS = {
  emagrecimento: [],
  hipertrofia: [],
};

const esperadas = ESPERADAS[plano];
if (!esperadas) {
  console.error(`Plano desconhecido: ${plano}. Use emagrecimento ou hipertrofia.`);
  process.exit(1);
}

const ler = (caminho) => JSON.parse(readFileSync(caminho, 'utf8'));

// Lista as diferenças entre dois valores, cada uma com o caminho até ela.
function diferencas(a, b, caminho = '') {
  if (Object.is(a, b)) return [];
  const objeto = (valor) => valor !== null && typeof valor === 'object';
  if (!objeto(a) || !objeto(b) || Array.isArray(a) !== Array.isArray(b)) {
    return [{ caminho, antes: a, depois: b }];
  }
  const chaves = [...new Set([...Object.keys(a), ...Object.keys(b)])];
  return chaves.flatMap((chave) => {
    const onde = caminho ? `${caminho}.${chave}` : chave;
    if (!(chave in a)) return [{ caminho: onde, antes: undefined, depois: b[chave] }];
    if (!(chave in b)) return [{ caminho: onde, antes: a[chave], depois: undefined }];
    return diferencas(a[chave], b[chave], onde);
  });
}

const resumo = (valor) => (valor === undefined ? '(não existia)' : JSON.stringify(valor));

const todas = diferencas(ler(antes), ler(depois));
const aceitas = todas.filter((item) => esperadas.some((regra) => regra.test(item.caminho)));
const erros = todas.filter((item) => !aceitas.includes(item));

console.log(`${plano}: ${todas.length} diferença(s), ${aceitas.length} esperada(s), ${erros.length} inesperada(s).`);

if (aceitas.length) {
  const porCampo = new Map();
  for (const item of aceitas) {
    const campo = item.caminho.replace(/\.\d+\./g, '.*.').replace(/^(\w+)\.[^.]+\./, '$1.*.');
    porCampo.set(campo, (porCampo.get(campo) ?? 0) + 1);
  }
  console.log('\nEsperadas:');
  for (const [campo, quantas] of porCampo) console.log(`  ${campo} — ${quantas}`);
}

if (erros.length) {
  console.log('\nINESPERADAS:');
  for (const item of erros.slice(0, 40)) {
    console.log(`  ${item.caminho}\n    antes:  ${resumo(item.antes)}\n    depois: ${resumo(item.depois)}`);
  }
  if (erros.length > 40) console.log(`  … e mais ${erros.length - 40}.`);
  process.exit(1);
}

console.log('\nOs treinos continuam iguais.');
