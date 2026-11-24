// Baixa a cópia completa que está numa planilha e salva num arquivo.
//
//   node ferramentas/baixar-planilha.mjs <endereco> <chave> <saida.json>
//
// O endereço e a chave são os mesmos que o app usa em Configurações → Cópia na
// planilha (o endereço termina em /exec). Cada plano tem a planilha dele, então
// rode uma vez para cada:
//
//   node ferramentas/baixar-planilha.mjs https://…/exec CHAVE1 backup-emagrecimento.json
//   node ferramentas/baixar-planilha.mjs https://…/exec CHAVE2 backup-hipertrofia.json
//
// O arquivo gerado é o estado do app em JSON — o mesmo formato do botão
// "Baixar backup" em Configurações, e o mesmo que "Restaurar de um arquivo"
// aceita. Guarde-o antes de mexer na unificação: é a rede de segurança caso
// algo dê errado na virada.
//
// Só lê: nada é gravado na planilha, e o aparelho que salva nela não muda.

import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { chamarPlanilha, limparEndereco, mensagemDoErro } from '../js/armazenamento/planilha.js';

const [endereco, chave, saida] = process.argv.slice(2);
if (!endereco || !chave || !saida) {
  console.error('Uso: node ferramentas/baixar-planilha.mjs <endereco> <chave> <saida.json>');
  process.exit(1);
}

const url = limparEndereco(endereco);
if (!url) {
  console.error('O endereço não parece ser o de um app da Web do Apps Script. Ele termina em /exec.');
  process.exit(1);
}

let resposta;
try {
  resposta = await chamarPlanilha({ url, chave }, 'baixar');
} catch (erro) {
  console.error(mensagemDoErro(erro.codigo));
  // Sem detalhe, a mensagem do erro é só o código, que a linha acima já explica.
  if (erro.message && erro.message !== erro.codigo) console.error(`Detalhe: ${erro.message}`);
  process.exit(1);
}

if (!resposta.dados) {
  console.error('A planilha ainda não tem dados para baixar.');
  process.exit(1);
}

let estado;
try {
  estado = JSON.parse(resposta.dados);
} catch {
  console.error('A planilha respondeu, mas a cópia não é um JSON válido. Nada foi salvo.');
  process.exit(1);
}

const caminho = resolve(saida);
writeFileSync(caminho, `${JSON.stringify(estado, null, 2)}\n`);

const treinos = (estado.ciclos ?? []).reduce((total, ciclo) => total + (ciclo.sessoes ?? []).length, 0);
const ultimo = (estado.ciclos ?? []).flatMap((ciclo) => (ciclo.sessoes ?? []).map((sessao) => sessao.data)).sort().at(-1);

console.log(`Salvo em ${caminho}`);
console.log(`  ${(estado.ciclos ?? []).length} ciclo(s), ${treinos} treino(s) feitos, ${Object.keys(estado.progressao ?? {}).length} exercício(s) com carga, ${(estado.habitos ?? []).length} hábito(s).`);
if (ultimo) console.log(`  Último treino: ${ultimo}.`);
console.log(`  A planilha recebeu esta cópia em ${resposta.enviadoEm ?? 'data desconhecida'}.`);
