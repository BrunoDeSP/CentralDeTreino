// Confere o treino registrado fora do app, a troca, o acréscimo e a ordem dos
// exercícios no dia, e a lista cheia da aba Exercícios.
//
//   node testes/conferir-registro.mjs <emagrecimento|hipertrofia> [pasta-do-repo]
//
// O perfil é obrigatório: as doses, os exercícios e as alternativas são de
// cada plano. Sai com código 1 se algo falhar.

import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [perfil, pasta = '.'] = process.argv.slice(2);
if (perfil !== 'emagrecimento' && perfil !== 'hipertrofia') {
  console.error('Uso: node testes/conferir-registro.mjs <emagrecimento|hipertrofia> [pasta-do-repo]');
  process.exit(1);
}

// js/perfil.js lê o perfil do localStorage quando carrega.
const guardado = new Map([['central-de-treino-perfil', perfil]]);
globalThis.localStorage = {
  getItem: (chave) => guardado.get(chave) ?? null,
  setItem: (chave, valor) => guardado.set(chave, String(valor)),
  removeItem: (chave) => guardado.delete(chave),
};

const modulo = (caminho) => import(pathToFileURL(resolve(pasta, caminho)).href);

const { montarTreinos, doseSugerida } = await modulo('js/treino/gerador.js');
const {
  criarTreinoLivre, copiarTreinoDoCiclo, registrarDiaTreinado, limparTreinosLivresSoltos,
  resumoDaSemana, constancia, concluirTreino,
} = await modulo('js/treino/regras-do-ciclo.js');
const {
  iniciarSessao, trocarExercicio, acrescentarExercicio, tirarExercicioAMais,
  reordenarItens, finalizarSessao, cancelarSessao, sessaoAtual,
} = await modulo('js/treino/sessao.js');
const { regras } = await modulo('js/planos/index.js');
const { exerciciosPorRegiao } = await modulo('js/treino/historico.js');
const { EXERCICIOS, buscarExercicio } = await modulo('js/dados/exercicios.js');
const { somarDias, hojeISO } = await modulo('js/util/datas.js');

const HOJE = hojeISO();
let falhas = 0;
let cenarios = 0;

function conferir(titulo, obtido, esperado) {
  cenarios += 1;
  if (obtido === esperado) return;
  falhas += 1;
  console.log(`  FALHA ${titulo}\n    esperado: ${esperado}\n    obtido:   ${obtido}`);
}

// --- Estado de teste -----------------------------------------------------------

function estadoNovo({ dias = 3, fase = 'construcao', semanas = 1 } = {}) {
  const inicio = somarDias(HOJE, -(semanas * 7 - 1));
  const treinos = montarTreinos({ diasPorSemana: dias, fase });
  return {
    versao: 6,
    revisao: 1,
    cicloAtivoId: 'ciclo_1',
    ciclos: [{
      id: 'ciclo_1', status: 'ativo', inicio, fim: null, diasPorSemana: dias, fase,
      inicioDaFase: inicio, local: 'academia', treinos, proximo: 0, sessoes: [], extras: [],
    }],
    progressao: {},
    progressaoCardio: {},
    habitos: [],
    habitoTreinos: { meta: { vezes: 3, periodo: 'semana' } },
    configuracoes: {},
    sessaoEmAndamento: null,
  };
}

const ciclo = (estado) => estado.ciclos[0];

// Fecha a semana do plano, para o botão "Adicionar treino" ficar liberado.
function fazerOsTreinosDaSemana(estado) {
  for (const treino of ciclo(estado).treinos) concluirTreino(ciclo(estado), treino.id, HOJE);
}

console.log(`\nregistrar e trocar · ${perfil} · hoje ${HOJE}`);

// --- Dose sugerida -------------------------------------------------------------

{
  // Um isolado que é alternativa de um composto não pode herdar a faixa do
  // composto: ele entra com a faixa dos isolados do plano.
  const alternativaIsolada = EXERCICIOS.find((item) => item.status === 'alternativa' && item.tipo === 'isolado'
    && EXERCICIOS.some((outro) => outro.alternativa === item.id && outro.tipo === 'composto'));
  if (!alternativaIsolada) {
    console.log('  (dose: nenhum isolado é alternativa de composto neste plano)');
  } else {
    const principal = EXERCICIOS.find((outro) => outro.alternativa === alternativaIsolada.id);
    const doIsolado = doseSugerida(alternativaIsolada.id);
    const doComposto = doseSugerida(principal.id);
    conferir(`dose: ${alternativaIsolada.id} não herda a faixa de ${principal.id}`,
      doIsolado.alvo.min !== doComposto.alvo.min || doIsolado.alvo.max !== doComposto.alvo.max, true);
  }
  // Quem está numa linha do plano usa a linha dele.
  const estado = estadoNovo();
  const linha = ciclo(estado).treinos[0].exercicios[1];
  const dose = doseSugerida(linha.exercicioId);
  conferir('dose: quem está no treino usa a faixa da linha dele', `${dose.alvo.min}-${dose.alvo.max}`, `${linha.alvo.min}-${linha.alvo.max}`);
  // Todo exercício do plano tem uma dose com séries e faixa válidas.
  const ruins = EXERCICIOS
    .filter((item) => ['liberado', 'alternativa'].includes(item.status))
    .filter((item) => {
      const { series, alvo } = doseSugerida(item.id);
      return !(series >= 1 && alvo.min >= 1 && alvo.max >= alvo.min);
    });
  conferir(`dose: todos os ${EXERCICIOS.filter((i) => ['liberado', 'alternativa'].includes(i.status)).length} exercícios do plano têm dose válida`, ruins.map((i) => i.id).join(', '), '');
}

// --- Treino feito fora do app --------------------------------------------------

{
  const estado = estadoNovo();
  fazerOsTreinosDaSemana(estado);
  const antes = {
    proximo: ciclo(estado).proximo,
    podeAdicionar: resumoDaSemana(ciclo(estado), HOJE).podeAdicionar,
    constancia: constancia(ciclo(estado), HOJE),
  };
  // O mesmo ciclo, sem o treino registrado: serve de referência para a ordem
  // dos dias a mais.
  const semRegistro = estadoNovo();
  fazerOsTreinosDaSemana(semRegistro);
  const ordemSemRegistro = resumoDaSemana(ciclo(semRegistro), HOJE).proximoAdicional?.modelo ?? null;

  const exercicios = ciclo(estado).treinos[0].exercicios.slice(0, 3).map((item) => doseSugerida(item.exercicioId));
  const treino = criarTreinoLivre(ciclo(estado), { nome: 'Treino fora do app', foco: 'Com outra pessoa', exercicios }, HOJE);
  concluirTreino(ciclo(estado), treino.id, HOJE);
  const depois = resumoDaSemana(ciclo(estado), HOJE);

  conferir('livre: não mexe em qual treino vem agora', ciclo(estado).proximo, antes.proximo);
  conferir('livre: a sessão entra como dia a mais', ciclo(estado).sessoes.at(-1).extra, true);
  conferir('livre: conta como treino feito na semana', depois.feitos, antes.constancia.feitos + 1);
  conferir('livre: conta nos dois lados da constância', constancia(ciclo(estado), HOJE).porcentagem, 100);
  conferir('livre: não consome a ordem dos dias a mais', depois.podeAdicionar, antes.podeAdicionar);
  conferir('livre: não fica pendente', depois.pendente, null);
  conferir('livre: o próximo da ordem continua o mesmo', depois.proximoAdicional?.modelo ?? null, ordemSemRegistro);
}

{
  // "Só marcar que treinei": registra o dia, sem exercício nenhum.
  const estado = estadoNovo();
  const { sessao } = registrarDiaTreinado(ciclo(estado), {}, HOJE);
  conferir('só o dia: entra 1 treino feito', ciclo(estado).sessoes.length, 1);
  conferir('só o dia: sem séries', sessao.series ?? null, null);
  conferir('só o dia: como dia a mais', sessao.extra, true);
  conferir('só o dia: a fila não anda', ciclo(estado).proximo, 0);
}

{
  // Cópia de um treino do ciclo: mesmos exercícios e mesma letra.
  const estado = estadoNovo();
  const base = ciclo(estado).treinos[1];
  const copia = copiarTreinoDoCiclo(ciclo(estado), base.id, HOJE);
  conferir('cópia: mantém a letra do treino', copia.letra, base.letra);
  conferir('cópia: mantém os exercícios', copia.exercicios.map((i) => i.exercicioId).join(','), base.exercicios.map((i) => i.exercicioId).join(','));
  conferir('cópia: marcada como registro livre', copia.extra.livre, true);
  conferir('cópia: o id é outro', copia.id === base.id, false);
}

{
  // Registro cancelado no meio não deixa treino solto na lista.
  const estado = estadoNovo();
  const treino = criarTreinoLivre(ciclo(estado), { nome: 'Treino fora do app', foco: '', exercicios: [doseSugerida(ciclo(estado).treinos[0].exercicios[0].exercicioId)] }, HOJE);
  iniciarSessao(estado, treino.id);
  conferir('cancelar: o treino livre existe enquanto a sessão está aberta', ciclo(estado).extras.length, 1);
  cancelarSessao(estado);
  conferir('cancelar: o treino livre sem sessão sai da lista', ciclo(estado).extras.length, 0);
  conferir('cancelar: a sessão foi embora', sessaoAtual(estado), null);

  // Um dia a mais do plano, que não é livre, continua onde está.
  const outro = estadoNovo();
  fazerOsTreinosDaSemana(outro);
  const { proximoAdicional } = resumoDaSemana(ciclo(outro), HOJE);
  if (proximoAdicional) {
    ciclo(outro).extras.push(proximoAdicional);
    limparTreinosLivresSoltos(ciclo(outro));
    conferir('cancelar: o dia a mais do plano não é apagado', ciclo(outro).extras.length, 1);
  }
}

// --- Trocar e acrescentar no treino em andamento -------------------------------

{
  const estado = estadoNovo();
  iniciarSessao(estado, ciclo(estado).treinos[0].id);
  const sessao = sessaoAtual(estado);
  const base = sessao.itens[0].exercicioId;
  const doBanco = buscarExercicio(base);

  // Troca pelo atalho da alternativa, como antes.
  conferir('troca: o atalho leva à alternativa do plano', trocarExercicio(estado, sessao, 0) && sessao.itens[0].exercicioId, doBanco.alternativa);
  conferir('troca: o atalho volta ao exercício do plano', trocarExercicio(estado, sessao, 0) && sessao.itens[0].exercicioId, base);

  // Troca por um exercício qualquer do plano.
  const qualquer = EXERCICIOS.find((item) => ['liberado', 'alternativa'].includes(item.status)
    && item.id !== base && item.id !== doBanco.alternativa && item.tipo !== doBanco.tipo);
  const seriesAntes = sessao.itens[0].series.length;
  conferir('troca: aceita qualquer exercício do plano', trocarExercicio(estado, sessao, 0, qualquer.id), true);
  conferir('troca: o cartão passa a ser o escolhido', sessao.itens[0].exercicioId, qualquer.id);
  conferir('troca: o número de séries do dia não muda', sessao.itens[0].series.length, seriesAntes);
  conferir('troca: a faixa é a do exercício que entrou', `${sessao.itens[0].alvo.min}-${sessao.itens[0].alvo.max}`,
    `${doseSugerida(qualquer.id).alvo.min}-${doseSugerida(qualquer.id).alvo.max}`);
  conferir('troca: voltar ao do plano devolve a faixa original', trocarExercicio(estado, sessao, 0) && `${sessao.itens[0].alvo.min}-${sessao.itens[0].alvo.max}`,
    `${sessao.itens[0].alvoBase.min}-${sessao.itens[0].alvoBase.max}`);

  // Com série marcada, a troca não vale mais.
  sessao.itens[0].series[0].feita = true;
  conferir('troca: barrada depois da 1ª série', trocarExercicio(estado, sessao, 0, qualquer.id), false);
}

{
  const estado = estadoNovo();
  iniciarSessao(estado, ciclo(estado).treinos[0].id);
  const sessao = sessaoAtual(estado);
  const quantos = sessao.itens.length;
  const deFora = EXERCICIOS.find((item) => ['liberado', 'alternativa'].includes(item.status)
    && !sessao.itens.some((outro) => outro.exercicioId === item.id));

  conferir('acrescentar: entra no fim da lista', acrescentarExercicio(estado, sessao, deFora.id) && sessao.itens.length, quantos + 1);
  conferir('acrescentar: marcado como a mais', sessao.itens.at(-1).aMais, true);
  conferir('acrescentar: com a dose do plano', sessao.itens.at(-1).series.length, doseSugerida(deFora.id).series);
  conferir('acrescentar: não repete quem já está no treino', acrescentarExercicio(estado, sessao, deFora.id), false);

  // Tirar só vale para o que foi acrescentado e ainda está em branco.
  conferir('tirar: não tira exercício do plano', tirarExercicioAMais(estado, sessao, 0), false);
  conferir('tirar: tira o acrescentado', tirarExercicioAMais(estado, sessao, sessao.itens.length - 1), true);
  conferir('tirar: a lista volta ao tamanho de antes', sessao.itens.length, quantos);

  acrescentarExercicio(estado, sessao, deFora.id);
  sessao.itens.at(-1).series[0].feita = true;
  conferir('tirar: barrado depois de marcar uma série', tirarExercicioAMais(estado, sessao, sessao.itens.length - 1), false);

  // O que foi trocado e acrescentado entra no histórico e na progressão.
  for (const item of sessao.itens) for (const serie of item.series) serie.feita = true;
  finalizarSessao(estado);
  const registrados = ciclo(estado).sessoes.at(-1).series.map((item) => item.exercicioId);
  conferir('acrescentar: o exercício a mais entra no histórico', registrados.includes(deFora.id), true);
  conferir('acrescentar: e na progressão', Boolean(estado.progressao[deFora.id]), true);
}

// --- Aba Exercícios ------------------------------------------------------------

{
  const semHistorico = exerciciosPorRegiao({ ciclos: [], progressao: {} });
  const listados = new Set(semHistorico.flatMap((grupo) => grupo.itens.map((item) => item.id)));
  const doPlano = EXERCICIOS.filter((item) => ['liberado', 'alternativa'].includes(item.status));
  const faltando = doPlano.filter((item) => !listados.has(item.id));
  conferir('aba: lista o plano inteiro sem nenhum treino feito', faltando.map((i) => i.id).join(', '), '');
  conferir('aba: nada vem marcado como feito', semHistorico.flatMap((g) => g.itens).some((item) => item.feito), false);
  conferir('aba: os exercícios sem histórico trazem a dose', semHistorico.flatMap((g) => g.itens).filter((i) => i.id.startsWith('cardio-')).length > 0
    && semHistorico.flatMap((g) => g.itens).filter((i) => !i.id.startsWith('cardio-')).every((i) => Boolean(i.dose)), true);
  const fora = EXERCICIOS.find((item) => item.status === 'fora');
  conferir('aba: quem saiu do plano não entra sem histórico', listados.has(fora.id), false);

  // Com histórico, o que saiu do plano continua na lista.
  const estado = estadoNovo();
  iniciarSessao(estado, ciclo(estado).treinos[0].id);
  const sessao = sessaoAtual(estado);
  sessao.itens[0].exercicioId = fora.id;
  for (const serie of sessao.itens[0].series) serie.feita = true;
  finalizarSessao(estado);
  const comHistorico = exerciciosPorRegiao(estado).flatMap((grupo) => grupo.itens);
  conferir('aba: quem saiu do plano fica enquanto tiver histórico', comHistorico.some((item) => item.id === fora.id && item.feito), true);
}

// --- Quem aquece acompanha a ordem do dia ---------------------------------------

// O aquecimento é do 1º exercício de cada região **no dia**, e não de um
// exercício fixo do plano: se o aparelho estiver ocupado e você arrastar outro
// para cima, o aquecimento vai com ele, seja composto ou isolado.
{
  const estado = estadoNovo({ dias: 4 });
  iniciarSessao(estado, ciclo(estado).treinos[0].id);
  const sessao = sessaoAtual(estado);

  const temAquecimento = (i) => (sessao.itens[i].aquecimento ?? []).length > 0;
  const comAquecimento = () => sessao.itens.map((_, i) => i).filter(temAquecimento);
  const regiaoDe = (i) => buscarExercicio(sessao.itens[i].exercicioId)?.regiao;
  const todos = sessao.itens.map((_, i) => i);

  if (!regras.aquecimentoEmSeries) {
    conferir('aquecimento: este plano não usa séries de aquecimento', comAquecimento().length, 0);
    reordenarItens(estado, sessao, [1, 0, ...todos.slice(2)]);
    conferir('aquecimento: e a ordem não cria nenhuma', comAquecimento().length, 0);
  } else {
    // Uma região aquece uma vez, no exercício que a abre — de qualquer tipo.
    const regioes = comAquecimento().map(regiaoDe);
    conferir('aquecimento: uma região não aquece duas vezes', new Set(regioes).size, regioes.length);
    conferir('aquecimento: toda região do treino aquece uma vez',
      new Set(regioes).size, new Set(todos.map(regiaoDe)).size);

    // A região do 1º aquecimento, para reordenar dentro dela.
    const daRegiao = todos.filter((i) => regiaoDe(i) === regiaoDe(comAquecimento()[0]));
    const [primeiro, segundo] = daRegiao;
    conferir('aquecimento: o treino tem 2 exercícios na mesma região para o teste', segundo !== undefined, true);
    conferir('aquecimento: começa no 1º da região, na ordem do plano', temAquecimento(primeiro), true);
    conferir('aquecimento: o 2º da região começa sem', temAquecimento(segundo), false);

    // Arrasta o 2º para cima: o aquecimento vai junto.
    reordenarItens(estado, sessao, [segundo, ...todos.filter((i) => i !== segundo)]);
    conferir('aquecimento: arrastar outro para cima leva o aquecimento junto', temAquecimento(segundo), true);
    conferir('aquecimento: e quem perdeu o lugar fica sem', temAquecimento(primeiro), false);
    conferir('aquecimento: continua um por região', comAquecimento().length, regioes.length);

    // Desfaz o arrasto: volta para o 1º do plano.
    reordenarItens(estado, sessao, todos);
    conferir('aquecimento: desfazer o arrasto devolve o aquecimento', temAquecimento(primeiro), true);
    conferir('aquecimento: e tira de quem tinha subido', temAquecimento(segundo), false);

    // Aquecimento já marcado não some, e quem sobe depois não ganha outro: a
    // região já está aquecida.
    sessao.itens[primeiro].aquecimento[0].feita = true;
    reordenarItens(estado, sessao, [segundo, ...todos.filter((i) => i !== segundo)]);
    conferir('aquecimento: série já marcada não some com o arrasto', temAquecimento(primeiro), true);
    conferir('aquecimento: e quem subiu não ganha outro', temAquecimento(segundo), false);
  }
}

// Trocar o exercício que aquece: o aquecimento sai com ele e é redecidido.
{
  const estado = estadoNovo({ dias: 4 });
  const doPlano = ciclo(estado).treinos[0].exercicios[0].exercicioId;
  const regiao = buscarExercicio(doPlano)?.regiao;
  // Um isolado da mesma região, fora do treino, para entrar pela troca.
  const isolado = EXERCICIOS.find((item) => ['liberado', 'alternativa'].includes(item.status)
    && item.tipo === 'isolado' && item.regiao === regiao && item.incremento > 0
    && !ciclo(estado).treinos[0].exercicios.some((outro) => outro.exercicioId === item.id));
  // Cargas diferentes nos dois, para a do aquecimento ser conferível.
  const registro = (carga) => ({ carga, decisao: 'manter', abaixoSeguidas: 0, ultima: null, recorde: null });
  estado.progressao[doPlano] = registro(60);
  if (isolado) estado.progressao[isolado.id] = registro(20);

  iniciarSessao(estado, ciclo(estado).treinos[0].id);
  const sessao = sessaoAtual(estado);
  const temAquecimento = (i) => (sessao.itens[i].aquecimento ?? []).length > 0;

  if (regras.aquecimentoEmSeries) {
    const queAquece = sessao.itens.findIndex((_, i) => temAquecimento(i));
    const cargaAntes = sessao.itens[queAquece].aquecimento[0].carga;

    // Troca por um isolado da mesma região: ele é o 1º do dia, então aquece
    // igual — com a carga registrada dele, e não com a de quem saiu.
    conferir('aquecimento: existe um isolado da região para o teste', Boolean(isolado), true);
    conferir('aquecimento: a carga sai da carga de trabalho registrada', cargaAntes, 30);
    trocarExercicio(estado, sessao, queAquece, isolado.id);
    conferir('aquecimento: o isolado que entrou no topo também aquece', temAquecimento(queAquece), true);
    conferir('aquecimento: continua só um na região',
      sessao.itens.filter((item, i) => (item.aquecimento ?? []).length > 0
        && buscarExercicio(item.exercicioId)?.regiao === regiao).length, 1);
    conferir('aquecimento: a carga é recalculada para quem entrou',
      sessao.itens[queAquece].aquecimento[0].carga, 10);

    // Voltando ao exercício do plano, o aquecimento volta com ele.
    trocarExercicio(estado, sessao, queAquece);
    conferir('aquecimento: voltar ao exercício do plano devolve o aquecimento', temAquecimento(queAquece), true);
    conferir('aquecimento: com a carga dele de novo', sessao.itens[queAquece].aquecimento[0].carga, cargaAntes);
  }
}

console.log(falhas === 0
  ? `\nRegistrar e trocar: ${cenarios} conferências, tudo certo.`
  : `\nRegistrar e trocar: ${falhas} de ${cenarios} conferências falharam.`);
process.exit(falhas === 0 ? 0 : 1);
