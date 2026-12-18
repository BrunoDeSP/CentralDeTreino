import { html, cru } from '../ui/html.js';
import { anilha } from '../ui/componentes.js';
import { avisar, confirmar } from '../ui/avisos.js';
import { buscarExercicio, ehDePerna } from '../dados/exercicios.js';
import { regiaoDoExercicio } from '../dados/regioes.js';
import { doseSugerida } from '../treino/gerador.js';
import { lerEstado } from '../estado.js';
import { usaCarga, registroDe, descreverSeries } from '../treino/progressao.js';
import { buscarTreino } from '../treino/regras-do-ciclo.js';
import { buscarFase } from '../dados/modelos.js';
import {
  sessaoAtual,
  serieAtual,
  progresso,
  alternarSerie,
  definirValor,
  passoDoCampo,
  iniciarPausa,
  ajustarPausa,
  encerrarPausa,
  pausaAtiva,
  cancelarSessao,
  definirCardio,
  trocarExercicio,
  opcoesDeTroca,
  acrescentarExercicio,
  tirarExercicioAMais,
  encerrarPorJoelho,
  retomarExercicio,
  iniciarIntervalado,
  pararIntervalado,
  momentoDoIntervalado,
  intervaladoAtivo,
  rotuloDaSessao,
  listaDeSeries,
  pausaDepoisDaSerie,
  itemConcluido,
  proximaSerie,
  ordemDosCartoes,
  reordenarItens,
} from '../treino/sessao.js';
import { doseSemCarga } from '../treino/aquecimento.js';
import { regras } from '../planos/index.js';
import {
  prepararAudio,
  agendarBipe,
  cancelarBipe,
  vibrar,
  acompanharPausa,
  pararAcompanhamento,
  manterTelaLigada,
} from '../ui/cronometro.js';
import { kg, numero, tempo, duracao, plural } from '../util/texto.js';
import { finalizarComAviso } from './comum.js';
import { ligarReordenacao } from '../ui/reordenar.js';
import { tiposDeCardio, buscarCardio, MINUTOS_DE_CARDIO, NIVEL_DE_CARDIO, INTERVALADO, SINAIS_PARA_PARAR } from '../dados/regioes.js';

// Treino em andamento: uma série por vez, com a carga sugerida, o registro do
// que ela fez e o cronômetro de pausa. Tudo é salvo a cada toque.

export const titulo = 'Treino em andamento';

const ICONE_FEITO = cru('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg>');
const ICONE_SETA = cru('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6" /></svg>');
const ICONE_META = cru('<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /></svg>');
const ICONE_RELOGIO = cru('<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>');
const ICONE_PEGADOR = cru('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h14M5 15h14" /></svg>');

// Cartões e detalhes abertos. É estado de tela, não dos dados: o treino abre
// com tudo minimizado, como uma lista do que vem pela frente, e cada exercício
// se abre no toque. Zera quando começa outro treino.
let cartoesAbertos = new Set();
let detalhesAbertos = new Set();
let metaAberta = false;
let cardioAberto = false;
let comoFazerAberto = false;
// "Mudar a ordem": troca a lista de cartões por linhas compactas que arrastam.
let modoOrdem = false;
// Escolha de exercício aberta por cima do treino: { tipo: 'trocar', i } para
// pôr outro no lugar de um cartão, { tipo: 'acrescentar' } para somar um que
// não estava no treino. Null quando a lista normal está na tela.
let escolha = null;
// Último cartão tocado: é nele que a série da vez leva o id da rolagem,
// porque mais de um pode estar aberto ao mesmo tempo.
let cartaoEmFoco = null;
let sessaoDosCartoes = null;

function sincronizarCartoes(sessao) {
  const marca = sessao?.iniciadaEm ?? null;
  if (marca === sessaoDosCartoes) return;
  sessaoDosCartoes = marca;
  cartoesAbertos = new Set();
  detalhesAbertos = new Set();
  metaAberta = false;
  cardioAberto = false;
  comoFazerAberto = false;
  modoOrdem = false;
  escolha = null;
  cartaoEmFoco = null;
}

function alternarNoConjunto(conjunto, i) {
  if (conjunto.has(i)) conjunto.delete(i);
  else conjunto.add(i);
}

export function render(_params, { estado }) {
  const sessao = sessaoAtual(estado);
  if (!sessao) {
    return html`
      <section class="vazio">
        <h1>Nenhum treino em andamento</h1>
        <p>Comece um treino pela tela Hoje.</p>
        <a class="botao" href="#/hoje">Ir para Hoje</a>
      </section>`;
  }

  sincronizarCartoes(sessao);
  if (escolha) return telaDeEscolha(sessao);
  const { feitas, total } = progresso(sessao);
  const atual = serieAtual(sessao);
  const porcentagem = total ? Math.round((feitas / total) * 100) : 0;
  const ciclo = estado.ciclos.find((c) => c.id === sessao.cicloId) ?? null;
  const treino = ciclo ? buscarTreino(ciclo, sessao.treinoId) : null;
  const cardioPrimeiro = Boolean(treino?.cardio?.primeiro);
  const { letra, nome } = rotuloDaSessao(sessao);

  return html`
    <div class="sessao" data-anilha="${letra.toLowerCase()}">
      <a class="voltar" href="#/hoje" data-acao="voltar">Voltar</a>
      <header class="sessao-cabeca">
        ${anilha(letra, { tamanho: 'g' })}
        <div>
          <h1>${nome}</h1>
          ${treino?.foco ? html`<p class="treino-foco">${treino.foco}</p>` : ''}
          <p class="sessao-contagem">${total ? `${feitas} de ${total} ${total === 1 ? 'série feita' : 'séries feitas'}` : 'Só cardio hoje'}</p>
        </div>
      </header>
      <div class="sessao-progresso" role="progressbar" aria-label="Séries feitas" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${feitas}">
        <span style="width: ${porcentagem}%"></span>
      </div>

      ${cartaoDeMeta(sessao, treino, ciclo)}

      ${sessao.cardio && cardioPrimeiro ? cartaoDeCardio(sessao, atual, true) : ''}

      ${sessao.circuito
        ? porVolta(sessao, atual, estado)
        : html`${barraDaOrdem(sessao)}${modoOrdem ? listaDaOrdem(sessao, estado) : porExercicio(sessao, estado)}`}

      ${sessao.circuito || modoOrdem ? '' : html`
        <div class="ordem-barra">
          <button class="exercicio-acao" type="button" data-acao="acrescentar" data-foco="acrescentar">Fiz mais um exercício</button>
        </div>`}

      ${sessao.cardio && !cardioPrimeiro ? cartaoDeCardio(sessao, atual, false) : ''}

      <div class="sessao-fim" id="fim-do-treino">
        <button class="botao botao--anilha" type="button" data-acao="finalizar" data-foco="finalizar">Finalizar treino</button>
        <button class="botao botao--texto" type="button" data-acao="cancelar">Cancelar treino</button>
      </div>
    </div>
    ${barraDePausa(sessao, estado.configuracoes)}`;
}

// Treino comum: um cartão por exercício, séries em sequência.
//
// O cartão começa fechado, mostrando só o essencial: número, nome, a região
// que está sendo treinada e como está o exercício. Abre no toque, e abrir já
// é começar: a próxima série daquele exercício fica pronta para marcar, sem
// precisar seguir a ordem da lista. O que explica o exercício (meta, carga
// sugerida, dica e aquecimento) fica atrás do botão "Detalhes", para o cartão
// aberto mostrar o que é para fazer agora.
//
// A ordem dos cartões não é a do plano: quem fecha sobe para o alto da lista
// (ordemDosCartoes). O número no cartão continua sendo o lugar do exercício
// no plano, para ele não trocar de nome ao mudar de lugar.
function porExercicio(sessao, estado) {
  const ordem = ordemDosCartoes(sessao);
  const sugerido = ordem.find((i) => !itemConcluido(sessao.itens[i])) ?? null;
  const emAndamento = ordem.some((i) => cartoesAbertos.has(i) && !itemConcluido(sessao.itens[i]));
  const foco = cartaoDoFoco(sessao, ordem);
  return ordem.map((i) => {
    const item = sessao.itens[i];
    const exercicio = buscarExercicio(item.exercicioId);
    const terminado = item.series.every((serie) => serie.feita);
    const fechado = itemConcluido(item);
    const aberto = cartoesAbertos.has(i);
    const proxima = aberto ? proximaSerie(item) : null;
    // O cartão da vez é o que está aberto: abrir é começar. Com tudo fechado,
    // a marca fica no próximo da fila, para mostrar por onde seguir.
    const ehAtual = aberto ? !fechado : !emAndamento && i === sugerido;
    const aquecimento = listaDeSeries(item, true);
    const classes = [
      'exercicio',
      ehAtual ? 'exercicio--atual' : '',
      terminado ? 'exercicio--feito' : '',
      item.joelho ? 'exercicio--encerrado' : '',
      aberto ? 'exercicio--aberto' : '',
    ].join(' ');
    return html`
      <section class="${classes}" ${i === sugerido ? cru('id="proximo-exercicio"') : ''}>
        <h2 class="exercicio-titulo">
          <button
            class="exercicio-cabeca"
            type="button"
            data-acao="abrir"
            data-item="${i}"
            data-foco="abrir-${i}"
            aria-expanded="${aberto ? 'true' : 'false'}"
            aria-controls="exercicio-${i}">
            <span class="exercicio-numero">${terminado ? ICONE_FEITO : i + 1}</span>
            <span class="exercicio-identidade">
              <span class="exercicio-chamada">
                <span class="exercicio-nome">${exercicio?.nome ?? 'Exercício removido do banco'}</span>
                ${fechado ? seloDoExercicio(item, terminado) : etiquetaDaRegiao(exercicio)}
              </span>
              <span class="exercicio-sub">
                <span class="exercicio-resumo">${resumoDoExercicio(item, exercicio, estado)}</span>
              </span>
            </span>
            <span class="exercicio-seta">${ICONE_SETA}</span>
          </button>
        </h2>
        <div class="exercicio-corpo" id="exercicio-${i}" ${aberto ? '' : cru('hidden')}>
          ${apoioDoExercicio(item, exercicio, i, terminado, estado)}
          <ol class="series">
            ${aquecimento.map((_, a) =>
              proxima?.[1] && proxima[0] === a
                ? serieAtiva(item, exercicio, i, a, rotuloDoAquecimento(item, a), { aquecimento: true, foco: i === foco })
                : serieCompacta(item, exercicio, i, a, rotuloDoAquecimento(item, a, true), false, true),
            )}
            ${item.series.map((_, s) =>
              proxima && !proxima[1] && proxima[0] === s
                ? serieAtiva(item, exercicio, i, s, `Série ${s + 1} de ${item.series.length}`, { foco: i === foco })
                : serieCompacta(item, exercicio, i, s, `Série ${s + 1}`, false),
            )}
          </ol>
        </div>
      </section>`;
  });
}

// --- Escolher outro exercício ----------------------------------------------

// Lista de escolha por cima do treino, para trocar o exercício de um cartão
// ou acrescentar um que não estava no treino. Entra o banco inteiro, menos os
// 'fora': dá para fazer um exercício que não está mais no plano.
//
// A troca vale só para esta sessão: na próxima vez, o treino volta com o
// exercício do plano, com as séries e a faixa da linha dele.
//
// Fica na mesma tela, e não numa rota nova, para o treino em andamento não
// perder os cartões abertos nem a rolagem.
function telaDeEscolha(sessao) {
  const trocando = escolha.tipo === 'trocar';
  const { saindo, alternativa: sugerido, secoes } = opcoesDeTroca(sessao, trocando ? escolha.i : null);

  return html`
    <div class="sessao">
      <button class="voltar voltar--botao" type="button" data-acao="fechar-escolha">Voltar ao treino</button>
      <h1>${trocando ? 'Fiz outro no lugar' : 'Fiz mais um exercício'}</h1>
      <p class="texto-apoio pagina-intro">
        ${trocando
          ? html`No lugar de <strong>${saindo?.nome ?? 'este exercício'}</strong>, só por hoje. A carga é a que você já registrou para o que entrar; as séries e a faixa continuam as do plano, e na próxima vez o treino volta com o exercício de sempre.`
          : html`Ele entra no fim da lista, com a dose do plano, e a carga conta na progressão como qualquer outro.`}
      </p>

      <div class="busca">
        <label class="visualmente-oculto" for="busca-exercicio">Procurar exercício</label>
        <input class="campo-texto" id="busca-exercicio" type="search" placeholder="Procurar exercício" autocomplete="off">
      </div>

      ${sugerido ? html`
        <section class="secao busca-secao" aria-labelledby="escolha-alternativa">
          <h2 id="escolha-alternativa">Alternativa do plano</h2>
          <ul class="lista">${linhaDaEscolha(sugerido)}</ul>
        </section>` : ''}

      ${secoes.map((secao) => html`
        <section class="secao busca-secao" aria-labelledby="${secao.id}">
          <h2 id="${secao.id}">${secao.nome}</h2>
          <ul class="lista">${secao.itens.map(linhaDaEscolha)}</ul>
        </section>`)}

      <p class="busca-vazia texto-apoio" hidden>Nenhum exercício com esse nome.</p>
    </div>`;
}

function linhaDaEscolha(exercicio) {
  const { series, alvo } = doseSugerida(exercicio.id);
  const faixa = alvo.min === alvo.max ? `${alvo.min}` : `${alvo.min}–${alvo.max}`;
  const dose = `${series} × ${faixa}${alvo.medida === 'segundos' ? ' s' : ''}`;
  return html`
    <li data-nome="${exercicio.nome.toLowerCase()}">
      <button class="lista-item lista-item--botao" type="button" data-acao="usar" data-exercicio="${exercicio.id}">
        <span class="lista-texto">
          <span class="lista-titulo">${exercicio.nome}${exercicio.status === 'alternativa' ? html`<span class="selo-alternativa">alternativa</span>` : ''}</span>
          <span class="lista-sub">${exercicio.grupo} · ${dose}</span>
        </span>
        <svg class="lista-seta" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
      </button>
    </li>`;
}

// --- Mudar a ordem dos exercícios ------------------------------------------

// O botão que entra e sai do modo de ordenar. Só aparece quando há mais de um
// exercício para fazer: com um só, não há ordem para mudar.
function barraDaOrdem(sessao) {
  const faltam = sessao.itens.filter((item) => !itemConcluido(item)).length;
  if (!modoOrdem && faltam < 2) return '';
  if (!modoOrdem) {
    return html`
      <div class="ordem-barra">
        <button class="exercicio-acao" type="button" data-acao="ordem" data-foco="ordem">Mudar a ordem</button>
      </div>`;
  }
  return html`
    <div class="ordem-barra ordem-barra--ativa">
      <p class="ordem-dica">Arraste pelo ${'\u2261'} para mudar a ordem do que ainda falta. O que já saiu fica em cima, na ordem em que você fez.</p>
      <button class="botao botao--secundario" type="button" data-acao="ordem" data-foco="ordem">Pronto</button>
    </div>`;
}

// No modo de ordenar, os cartões viram linhas compactas: sem séries, sem
// detalhes e sem abrir no toque, só o essencial para enxergar a fila inteira
// de uma vez. Quem já fechou vai numa lista à parte, sem pegador.
function listaDaOrdem(sessao, estado) {
  const ordem = ordemDosCartoes(sessao);
  const fechados = ordem.filter((i) => itemConcluido(sessao.itens[i]));
  const pendentes = ordem.filter((i) => !itemConcluido(sessao.itens[i]));
  return html`
    ${fechados.length
      ? html`<ul class="ordem-exercicios">${fechados.map((i) => linhaDaOrdem(sessao, estado, i, false))}</ul>`
      : ''}
    ${pendentes.length
      ? html`<ul class="ordem-exercicios lista--arrastavel" id="ordem-dos-exercicios">${pendentes.map((i) => linhaDaOrdem(sessao, estado, i, true))}</ul>`
      : html`<p class="texto-apoio ordem-fim">Todos os exercícios já saíram.</p>`}`;
}

function linhaDaOrdem(sessao, estado, i, comPegador) {
  const item = sessao.itens[i];
  const exercicio = buscarExercicio(item.exercicioId);
  const nome = exercicio?.nome ?? 'Exercício removido do banco';
  const terminado = item.series.every((serie) => serie.feita);
  return html`
    <li data-id="${i}">
      <div class="ordem-cartao ${itemConcluido(item) ? 'ordem-cartao--feito' : ''}">
        <span class="exercicio-numero">${terminado ? ICONE_FEITO : i + 1}</span>
        <span class="ordem-identidade">
          <span class="ordem-nome">${nome}</span>
          <span class="ordem-sub">${resumoDoExercicio(item, exercicio, estado)}</span>
        </span>
        ${comPegador
          ? html`<button class="arrastavel-pegador" type="button" data-arrastar data-foco="arrastar-${i}" aria-label="Mover ${nome} na ordem. Use as setas para cima e para baixo.">${ICONE_PEGADOR}</button>`
          : html`<span class="ordem-vazio" aria-hidden="true"></span>`}
      </div>
    </li>`;
}

// Qual cartão leva o id da série da vez, que é o alvo da rolagem: o último
// que foi tocado, enquanto estiver aberto e com série pendente; senão, o
// primeiro aberto que ainda tem o que fazer. Mais de um pode estar aberto, e
// o id precisa ser de um só.
function cartaoDoFoco(sessao, ordem) {
  const vale = (i) => cartoesAbertos.has(i) && Boolean(proximaSerie(sessao.itens[i]));
  if (cartaoEmFoco !== null && vale(cartaoEmFoco)) return cartaoEmFoco;
  return ordem.find(vale) ?? null;
}

// No lugar da região, o cartão fechado mostra como ele saiu.
function seloDoExercicio(item, terminado) {
  if (item.joelho) return html`<span class="exercicio-selo exercicio-selo--parado">Encerrado hoje</span>`;
  return terminado ? html`<span class="exercicio-selo">Feito</span>` : '';
}

// A linha de baixo do cartão: quantas séries já saíram, a meta de cada uma e
// a carga. O resto (dica, última vez, avisos da progressão) fica nos
// detalhes, para esta linha caber numa só.
function resumoDoExercicio(item, exercicio, estado) {
  const feitas = item.series.filter((serie) => serie.feita).length;
  const total = item.series.length;
  const partes = [`${feitas}/${plural(total, 'série', 'séries')}`, metaCurta(item)];
  const carga = registroDe(estado, item.exercicioId)?.carga;
  if (usaCarga(exercicio) && Number.isFinite(carga)) partes.push(kg(carga));
  return partes.join(' · ');
}

// A meta em versão curta ("8 a 12 reps"), para caber ao lado da contagem.
function metaCurta(item) {
  const { min, max, medida } = item.alvo;
  const faixa = min === max ? `${min}` : `${min} a ${max}`;
  return `${faixa} ${medida === 'segundos' ? 's' : 'reps'}`;
}

// A região que está sendo treinada, em linguagem simples ("Pernas e glúteo").
// A cor vem da região do corpo: as mesmas dos dias a mais Inferior e Superior.
function etiquetaDaRegiao(exercicio) {
  if (!exercicio?.grupo) return '';
  return html`<span class="regiao" data-regiao="${regiaoDoExercicio(exercicio) ?? ''}">${exercicio.grupo}</span>`;
}

// Circuito: um cartão por volta, com todos os exercícios em sequência.
function porVolta(sessao, atual, estado) {
  const voltas = Math.max(...sessao.itens.map((item) => item.series.length));
  return Array.from({ length: voltas }, (_, v) => {
    const terminada = sessao.itens.every((item) => v >= item.series.length || item.series[v].feita);
    return html`
      <section class="exercicio ${atual?.[1] === v ? 'exercicio--atual' : ''} ${terminada ? 'exercicio--feito' : ''}">
        <header class="exercicio-cabeca">
          <span class="exercicio-numero">${terminada ? ICONE_FEITO : v + 1}</span>
          <div>
            <h2 class="exercicio-nome">Volta ${v + 1} de ${voltas}</h2>
            <p class="exercicio-alvo">Um exercício atrás do outro. A pausa vem no fim da volta.</p>
          </div>
        </header>
        <ol class="series">
          ${sessao.itens.map((item, i) => {
            if (v >= item.series.length) return '';
            const exercicio = buscarExercicio(item.exercicioId);
            const nome = exercicio?.nome ?? 'Exercício removido do banco';
            return atual?.[0] === i && atual?.[1] === v && !atual?.[2]
              ? serieAtiva(item, exercicio, i, v, nome, { registroDaVolta: registroDe(estado, item.exercicioId) })
              : serieCompacta(item, exercicio, i, v, nome, true);
          })}
        </ol>
      </section>`;
  });
}

function serieCompacta(item, exercicio, i, s, rotulo, nomeada, aquecimento = false) {
  const serie = listaDeSeries(item, aquecimento)[s];
  const classes = ['serie', serie.feita ? 'serie--feita' : 'serie--pendente', nomeada ? 'serie--nomeada' : '', aquecimento ? 'serie--aquecimento' : ''].join(' ');
  const aq = aquecimento ? '1' : '';
  return html`
    <li class="${classes}">
      <span class="serie-rotulo">${rotulo}</span>
      <span class="serie-valores">${valores(serie, exercicio, item.alvo)}</span>
      ${serie.feita
        ? html`<button class="serie-marca" type="button" data-acao="serie" data-item="${i}" data-serie="${s}" data-aq="${aq}" data-foco="marca-${aq}${i}-${s}" aria-pressed="true" aria-label="${rotulo} feita. Toque para desmarcar.">${ICONE_FEITO}</button>`
        : html`<span class="serie-marca" aria-hidden="true"></span>`}
    </li>`;
}

// A série da vez: carga e repetições ajustáveis e o botão de concluir.
function serieAtiva(item, exercicio, i, s, rotulo, { registroDaVolta, aquecimento = false, foco = true } = {}) {
  const serie = listaDeSeries(item, aquecimento)[s];
  const comCarga = usaCarga(exercicio);
  const segundos = item.alvo.medida === 'segundos';
  const naVolta = registroDaVolta !== undefined;
  const aq = aquecimento ? '1' : '';
  return html`
    <li class="serie serie--atual ${aquecimento ? 'serie--aquecimento' : ''}" ${foco ? cru('id="serie-atual"') : ''}>
      <span class="serie-rotulo">${rotulo}</span>
      ${aquecimento ? html`<p class="serie-meta">${metaDoAquecimento(item, exercicio, s)}</p>` : ''}
      ${naVolta ? html`<p class="serie-meta">${meta(item, exercicio)}</p>${infoDeCarga(exercicio, registroDaVolta, true)}` : ''}
      <div class="serie-campos ${comCarga ? '' : 'serie-campos--um'}">
        ${comCarga
          ? campo({ nome: 'carga', rotulo: 'Carga (kg)', valor: serie.carga, i, s, aq, menos: 'Diminuir a carga', mais: 'Aumentar a carga' })
          : ''}
        ${campo({
          nome: 'reps',
          rotulo: segundos ? 'Segundos' : 'Repetições',
          valor: serie.reps,
          i,
          s,
          aq,
          menos: segundos ? 'Menos segundos' : 'Menos repetições',
          mais: segundos ? 'Mais segundos' : 'Mais repetições',
        })}
      </div>
      <button class="botao botao--anilha" type="button" data-acao="serie" data-item="${i}" data-serie="${s}" data-aq="${aq}" data-foco="concluir-serie">${aquecimento ? 'Concluir aquecimento' : 'Concluir série'}</button>
    </li>`;
}

function campo({ nome, rotulo, valor, i, s, aq = '', menos, mais }) {
  const id = `${nome}-${aq}${i}-${s}`;
  return html`
    <div class="passo">
      <label class="passo-rotulo" for="${id}">${rotulo}</label>
      <div class="passo-controle">
        <button class="passo-botao" type="button" data-acao="ajustar" data-campo="${nome}" data-item="${i}" data-serie="${s}" data-aq="${aq}" data-delta="-1" data-foco="${id}-menos" aria-label="${menos}">−</button>
        <input class="passo-valor" id="${id}" name="${nome}" type="number" inputmode="decimal" min="0" step="any" data-item="${i}" data-serie="${s}" data-aq="${aq}" value="${Number.isFinite(valor) ? valor : ''}" placeholder="0">
        <button class="passo-botao" type="button" data-acao="ajustar" data-campo="${nome}" data-item="${i}" data-serie="${s}" data-aq="${aq}" data-delta="1" data-foco="${id}-mais" aria-label="${mais}">+</button>
      </div>
    </div>`;
}

// --- Aquecimento ---------------------------------------------------------------

// "Aquecimento 1 de 2 · 50% da carga". Na linha compacta, só "Aquecimento 1".
function rotuloDoAquecimento(item, a, curto = false) {
  const series = listaDeSeries(item, true);
  const ordem = series.length > 1 ? `Aquecimento ${a + 1}` : 'Aquecimento';
  if (curto || !series[a].percentual) return ordem;
  return `${ordem} de ${series.length} · ${series[a].percentual}% da carga`;
}

function metaDoAquecimento(item, exercicio, a) {
  const { percentual, reps } = listaDeSeries(item, true)[a];
  const facil = doseSemCarga(exercicio);
  const unidade = exercicio?.medida === 'segundos' ? 'segundos' : 'repetições';
  if (percentual) return `Série extra, antes das válidas: ${percentual}% da carga × ${numero(reps)} ${unidade}.`;
  if (exercicio?.medida === 'segundos') return `Série extra, fácil: ${facil.min} a ${facil.max} segundos, bem abaixo do tempo das válidas.`;
  if (!usaCarga(exercicio)) return `Série extra, fácil: ${facil.min} a ${facil.max} ${unidade} com mais assistência que nas válidas.`;
  return `Série extra, fácil: ${facil.min} a ${facil.max} ${unidade} com uma carga leve.`;
}

// Explicação do aquecimento no cartão do exercício.
function notaDoAquecimento(item, exercicio) {
  const series = listaDeSeries(item, true);
  if (series.length === 0) return '';
  const percentuais = series.map((serie) => serie.percentual).filter(Boolean);
  const texto = percentuais.length
    ? `${plural(percentuais.length, 'série extra', 'séries extras')} antes das válidas, a ${percentuais.map((p) => `${p}%`).join(' e ')} da carga de trabalho. As válidas continuam com 100%, e o aquecimento não conta para volume nem muda a carga registrada.`
    : exercicio?.medida === 'segundos'
      ? `1 série fácil de ${doseSemCarga(exercicio).min} a ${doseSemCarga(exercicio).max} segundos, bem abaixo do tempo das séries válidas.`
      : usaCarga(exercicio)
        ? `sem carga registrada ainda, então aqueça subindo a carga aos poucos, em 1 ou 2 séries leves, até achar a carga em que a série fica no esforço da fase.`
        : `1 série fácil de ${doseSemCarga(exercicio).min} a ${doseSemCarga(exercicio).max} repetições com mais assistência que nas séries válidas (mais contrapeso ou elástico mais forte).`;
  return html`<p class="aquecimento-nota"><strong>Aquecimento:</strong> ${texto}</p>`;
}

function valores(serie, exercicio, alvo) {
  const quantidade = `${numero(serie.reps ?? 0)} ${alvo.medida === 'segundos' ? 's' : 'reps'}`;
  if (!usaCarga(exercicio)) return quantidade;
  return `${Number.isFinite(serie.carga) ? kg(serie.carga) : '— kg'} × ${quantidade}`;
}

function meta(item, exercicio) {
  const { min, max, medida } = item.alvo;
  const faixa = min === max ? `${min}` : `${min} a ${max}`;
  const unidade = medida === 'segundos' ? 'segundos' : 'repetições';
  return `Meta: ${faixa} ${unidade}${exercicio?.porLado ? ' de cada lado' : ''}`;
}

// Carga sugerida, última vez e avisos da progressão.
function infoDeCarga(exercicio, registro, naSerie = false) {
  const linhas = [];
  if (usaCarga(exercicio)) {
    if (Number.isFinite(registro?.carga)) {
      const antes = registro.ultima ? Math.max(0, ...registro.ultima.cargas.map((c) => c ?? 0)) : null;
      const subiu = antes !== null && registro.carga > antes;
      linhas.push(html`<p>Carga sugerida: <strong>${kg(registro.carga)}</strong>${subiu ? `, ${kg(registro.carga - antes)} a mais que na última vez` : ''}</p>`);
    } else {
      linhas.push(html`<p>${registro
        ? 'Ainda sem carga registrada. Informe a carga para o app acompanhar a evolução.'
        : 'Primeira vez: escolha uma carga que dê para cumprir a meta com boa execução.'}</p>`);
    }
  } else {
    linhas.push(html`<p>${exercicio?.requer?.includes('elastico') ? 'Com elástico' : 'Peso do corpo'}</p>`);
  }
  if (registro?.ultima) {
    linhas.push(html`<p class="exercicio-ultima">Última vez: ${descreverSeries(registro.ultima)}</p>`);
  }
  if (registro?.decisao === 'dificultar') {
    linhas.push(html`<p class="nota nota--compacta">Na última vez você bateu o topo da meta. Dá para tentar uma variação mais difícil.</p>`);
  }
  const aviso = avisoDaProgressao(registro);
  if (aviso) linhas.push(aviso);
  return html`<div class="exercicio-info ${naSerie ? 'exercicio-info--na-serie' : ''}">${linhas}</div>`;
}

// Meta do dia: o aquecimento geral e o esforço da fase, os lembretes do plano
// para o treino inteiro.
//
// É um cartão como os dos exercícios, e começa fechado como eles: a lista
// abre pelo que é para fazer, e o resumo na própria cabeça já diz o essencial
// (quantos minutos aquecer e qual o esforço da fase). O texto completo fica a
// um toque.
function cartaoDeMeta(sessao, treino, ciclo) {
  if (!treino) return '';
  const fase = ciclo?.fase ? buscarFase(ciclo.fase) : null;
  const linhas = [];
  const resumo = [];
  if (treino.aquecimento) {
    linhas.push(html`<p><strong>Aquecimento (${treino.aquecimento} min):</strong> ${regras.textoDoAquecimento}</p>`);
    resumo.push(`Aquecer ${treino.aquecimento} min`);
  }
  if (fase && sessao.itens.length) {
    linhas.push(html`<p><strong>${fase.nome}:</strong> a última repetição sai com ${fase.sobrando} sobrando (esforço ${10 - fase.sobrando} de 10).${fase.id === 'leve' ? ' Mesmas cargas, metade das séries.' : ''}</p>`);
    resumo.push(`${fase.nome}, esforço ${10 - fase.sobrando} de 10`);
  }
  if (!linhas.length) return '';
  return html`
    <section class="exercicio exercicio--meta ${metaAberta ? 'exercicio--aberto' : ''}">
      <h2 class="exercicio-titulo">
        <button
          class="exercicio-cabeca"
          type="button"
          data-acao="meta"
          data-foco="meta"
          aria-expanded="${metaAberta ? 'true' : 'false'}"
          aria-controls="meta-do-dia">
          <span class="exercicio-numero exercicio-numero--meta">${ICONE_META}</span>
          <span class="exercicio-identidade">
            <span class="exercicio-nome">Meta do dia</span>
            <span class="exercicio-sub">
              <span class="exercicio-resumo">${resumo.join(' · ')}</span>
            </span>
          </span>
          <span class="exercicio-seta">${ICONE_SETA}</span>
        </button>
      </h2>
      <div class="exercicio-corpo" id="meta-do-dia" ${metaAberta ? '' : cru('hidden')}>
        <div class="orientacoes">${linhas}</div>
      </div>
    </section>`;
}

// Dica de execução, troca pela alternativa e o botão do joelho.
// Botões do exercício aberto e o painel de detalhes.
//
// Fora dos detalhes ficam só ações e avisos: trocar de aparelho, encerrar pelo
// joelho e o aviso de quando ele já foi encerrado.
function apoioDoExercicio(item, exercicio, i, terminado, estado) {
  const base = buscarExercicio(item.base ?? item.exercicioId);
  const trocado = Boolean(item.base) && item.exercicioId !== item.base;
  const alternativa = trocado ? base : buscarExercicio(exercicio?.alternativa);
  const comecou = item.series.some((serie) => serie.feita);
  const comDetalhes = detalhesAbertos.has(i);

  const botoes = [html`
    <button
      class="exercicio-acao"
      type="button"
      data-acao="detalhes"
      data-item="${i}"
      data-foco="detalhes-${i}"
      aria-expanded="${comDetalhes ? 'true' : 'false'}"
      aria-controls="detalhes-${i}">${comDetalhes ? 'Esconder detalhes' : 'Detalhes'}</button>`];
  if (!comecou && !item.joelho) {
    botoes.push(html`<button class="exercicio-acao" type="button" data-acao="escolher-troca" data-item="${i}" data-foco="escolher-troca-${i}">${trocado ? 'Trocar de novo' : 'Fiz outro no lugar'}</button>`);
    if (trocado) {
      botoes.push(html`<button class="exercicio-acao" type="button" data-acao="trocar" data-item="${i}">Voltar para ${base?.nome}</button>`);
    } else if (alternativa) {
      botoes.push(html`<button class="exercicio-acao" type="button" data-acao="trocar" data-item="${i}">Aparelho ocupado? Trocar por ${alternativa.nome}</button>`);
    }
    if (item.aMais) {
      botoes.push(html`<button class="exercicio-acao" type="button" data-acao="tirar" data-item="${i}">Tirar do treino</button>`);
    }
  }
  if (ehDePerna(exercicio) && !item.joelho && !terminado) {
    botoes.push(html`<button class="exercicio-acao exercicio-acao--joelho" type="button" data-acao="joelho" data-item="${i}">Joelho incomodou</button>`);
  }

  return html`
    <div class="exercicio-acoes">${botoes}</div>
    <div class="exercicio-detalhes" id="detalhes-${i}" ${comDetalhes ? '' : cru('hidden')}>
      <p class="exercicio-alvo">${meta(item, exercicio)}</p>
      ${infoDeCarga(exercicio, registroDe(estado, item.exercicioId))}
      ${trocado ? html`<p class="exercicio-troca">No lugar de ${base?.nome}.</p>` : ''}
      ${item.aMais ? html`<p class="exercicio-troca">Acrescentado hoje, fora do treino do plano.</p>` : ''}
      ${exercicio?.dica ? html`<p class="exercicio-dica">${exercicio.dica}</p>` : ''}
      ${notaDoAquecimento(item, exercicio)}
    </div>
    ${item.joelho
      ? html`
        <div class="joelho-aviso" role="status">
          <p><strong>Encerrado hoje: o joelho incomodou.</strong> No próximo treino este exercício volta com uns 15% menos carga; se precisar, diminua a amplitude. Se a dor passar de 5 de 10 ou piorar de uma semana para outra, pare os exercícios de perna e procure um fisioterapeuta ou ortopedista.</p>
          <button class="botao botao--texto" type="button" data-acao="retomar" data-item="${i}">Desfazer</button>
        </div>`
      : ''}`;
}

function avisoDaProgressao(registro) {
  if (registro?.decisao === 'baixar') {
    return html`<p class="nota nota--atencao nota--compacta">A carga baixou uns 10%: foram 3 treinos seguidos abaixo da meta.</p>`;
  }
  if (registro?.decisao === 'joelho') {
    return html`<p class="nota nota--atencao nota--compacta">Voltou com uns 15% menos carga porque o joelho incomodou. Se precisar, diminua a amplitude.</p>`;
  }
  if (registro?.decisao === 'segurar' && registro.abaixoSeguidas > 0) {
    return html`<p class="nota nota--compacta">Carga mantida: ${plural(registro.abaixoSeguidas, 'treino')} abaixo da meta. Na 3ª vez seguida, ela baixa uns 10%.</p>`;
  }
  return null;
}

// Cardio: aparelho, como fazer nele, minutos sugeridos, nível (opcional) e,
// nos dias de intervalado, o cronômetro dos tiros.
//
// Abre e fecha como os cartões de exercício, e pela mesma razão: fechado ele
// é uma linha na lista do que falta, com a meta do dia no resumo.
function cartaoDeCardio(sessao, atual, primeiro) {
  const cardio = sessao.cardio;
  const { minutos, sugerido, meta, feito } = cardio;
  const tipoAtual = buscarCardio(cardio.tipo);
  const opcoes = tiposDeCardio(cardio.chave ?? 'fim');
  const [minimo, maximo] = meta.minutos;
  const daVez = !feito && (primeiro || !atual);
  const titulo = cardio.chave === 'longo' ? 'Cardio longo' : primeiro ? 'Cardio' : 'Cardio no final';
  const resumo = feito
    ? [resumoDoCardio(cardio), tipoAtual?.nome].filter(Boolean).join(' · ')
    : `${sugerido ?? minimo} min · ritmo ${meta.ritmo}`;
  const classes = [
    'exercicio',
    'exercicio--cardio',
    daVez ? 'exercicio--atual' : '',
    feito ? 'exercicio--feito' : '',
    cardioAberto ? 'exercicio--aberto' : '',
  ].join(' ');
  return html`
    <section class="${classes}" ${feito ? '' : cru('id="cardio-atual"')}>
      <h2 class="exercicio-titulo">
        <button
          class="exercicio-cabeca"
          type="button"
          data-acao="cardio-abrir"
          data-foco="cardio-abrir"
          aria-expanded="${cardioAberto ? 'true' : 'false'}"
          aria-controls="cardio-corpo">
          <span class="exercicio-numero">${feito ? ICONE_FEITO : primeiro ? 1 : sessao.itens.length + 1}</span>
          <span class="exercicio-identidade">
            <span class="exercicio-chamada">
              <span class="exercicio-nome">${titulo}</span>
              ${feito ? html`<span class="exercicio-selo">Feito</span>` : ''}
            </span>
            <span class="exercicio-sub">
              <span class="exercicio-resumo">${resumo}</span>
            </span>
          </span>
          <span class="exercicio-seta">${ICONE_SETA}</span>
        </button>
      </h2>
      <div class="exercicio-corpo" id="cardio-corpo" ${cardioAberto ? '' : cru('hidden')}>
      ${feito
        ? html`
          <ol class="series">
            <li class="serie serie--feita serie--nomeada">
              <span class="serie-rotulo">${tipoAtual?.nome ?? 'Cardio'}</span>
              <span class="serie-valores">${resumoDoCardio(cardio)}</span>
              <button class="serie-marca" type="button" data-acao="cardio-concluir" data-foco="cardio-marca" aria-pressed="true" aria-label="Cardio feito. Toque para desmarcar.">${ICONE_FEITO}</button>
            </li>
          </ol>`
        : html`
          <div class="cardio">
            <p class="cardio-meta">Meta de hoje: <strong>${sugerido ?? minimo} min</strong> em ritmo ${meta.ritmo} (faixa de ${minimo} a ${maximo})</p>
            ${meta.como ? html`<p class="cardio-nota">${meta.como}</p>` : ''}
            <fieldset class="cardio-tipos">
              <legend class="passo-rotulo">Aparelho</legend>
              <div class="opcoes">
                ${opcoes.map((opcao) => html`
                  <label class="opcao">
                    <input type="radio" name="cardio-tipo" value="${opcao.id}" ${opcao.id === cardio.tipo ? cru('checked') : ''}>
                    <span class="opcao-marca" aria-hidden="true"></span>
                    <span class="opcao-nome">${opcao.nome}</span>
                  </label>`)}
              </div>
            </fieldset>
            ${comoFazer(tipoAtual)}
            ${intervaladoAtivo(cardio) ? blocoIntervalado(cardio) : ''}
            ${cardio.semCheckup
              ? html`<p class="nota nota--compacta">Hoje seria dia de intervalado. Ele entra depois do check-up médico: marque em <a href="#/configuracoes">Configurações</a> quando fizer.</p>`
              : ''}
            <div class="cardio-campos">
              ${campoDoCardio('minutos', 'Minutos', minutos, MINUTOS_DE_CARDIO, 'Menos minutos', 'Mais minutos')}
              ${campoDoCardio('nivel', 'Nível (opcional)', cardio.nivel ?? '', NIVEL_DE_CARDIO, 'Nível menor', 'Nível maior')}
            </div>
            <p class="cardio-sinais">${SINAIS_PARA_PARAR}</p>
            <button class="botao botao--anilha" type="button" data-acao="cardio-concluir" data-foco="cardio-concluir">Concluir cardio</button>
          </div>`}
      </div>
    </section>`;
}

function resumoDoCardio(cardio) {
  const partes = [`${cardio.minutos} min`];
  if (Number.isFinite(cardio.nivel)) partes.push(`nível ${cardio.nivel}`);
  if (intervaladoAtivo(cardio)) partes.push(plural(cardio.tiros, 'tiro'));
  return partes.join(', ');
}

function comoFazer(tipo) {
  if (!tipo?.dicas?.length) return '';
  return html`
    <div class="cardio-como ${comoFazerAberto ? 'cardio-como--aberto' : ''}">
      <button
        class="cardio-como-cabeca"
        type="button"
        data-acao="cardio-como"
        data-foco="cardio-como"
        aria-expanded="${comoFazerAberto ? 'true' : 'false'}"
        aria-controls="cardio-dicas">
        <span>Como fazer: ${tipo.nome}</span>
        <span class="exercicio-seta">${ICONE_SETA}</span>
      </button>
      <dl id="cardio-dicas" ${comoFazerAberto ? '' : cru('hidden')}>
        ${tipo.dicas.map(([titulo, texto]) => html`<div><dt>${titulo}</dt><dd>${texto}</dd></div>`)}
      </dl>
    </div>`;
}

function campoDoCardio(nome, rotulo, valor, limites, menos, mais) {
  const id = `cardio-${nome}`;
  return html`
    <div class="passo passo--cardio">
      <label class="passo-rotulo" for="${id}">${rotulo}</label>
      <div class="passo-controle">
        <button class="passo-botao" type="button" data-acao="cardio-ajustar" data-campo="${nome}" data-delta="-1" data-foco="${id}-menos" aria-label="${menos}">−</button>
        <input class="passo-valor" id="${id}" name="${id}" type="number" inputmode="numeric" min="${limites.min}" max="${limites.max}" step="1" value="${valor}">
        <button class="passo-botao" type="button" data-acao="cardio-ajustar" data-campo="${nome}" data-delta="1" data-foco="${id}-mais" aria-label="${mais}">+</button>
      </div>
    </div>`;
}

function blocoIntervalado(cardio) {
  const { forte, leve } = INTERVALADO;
  if (!cardio.timer) {
    const minutos = Math.round((cardio.tiros * (forte + leve)) / 60);
    return html`
      <div class="intervalado">
        <p class="intervalado-titulo">Hoje tem intervalado: ${cardio.tiros} tiros</p>
        <p class="intervalado-texto">${duracao(forte)} forte, sem conseguir conversar, e ${duracao(leve)} leve, ${cardio.tiros} vezes (cerca de ${minutos} min). O resto do tempo é moderado. O app avisa com som e vibração a cada troca.</p>
        <button class="botao botao--secundario" type="button" data-acao="intervalado-iniciar" data-foco="intervalado-iniciar">Começar intervalado</button>
      </div>`;
  }
  const momento = momentoDoIntervalado(cardio);
  return html`
    <div class="intervalado intervalado--rodando" id="intervalado" data-fase="${momento.fase}">
      <p class="intervalado-fase" id="intervalado-fase">${rotuloDaFase(momento)}</p>
      <p class="intervalado-relogio" id="intervalado-relogio">${tempo(momento.restante)}</p>
      <p class="intervalado-tiro" id="intervalado-tiro">${textoDoTiro(momento)}</p>
      <button class="botao botao--texto" type="button" data-acao="intervalado-parar">Parar intervalado</button>
    </div>`;
}

function rotuloDaFase(momento) {
  return { forte: 'Forte', leve: 'Leve', fim: 'Intervalado concluído' }[momento.fase];
}

function textoDoTiro(momento) {
  return momento.fase === 'fim' ? 'Agora complete o tempo em ritmo moderado.' : `Tiro ${momento.tiro} de ${momento.tiros}`;
}

// Relógio do intervalado: atualiza a tela e avisa com som e vibração a cada troca.
let relogioDoIntervalado = null;
let ultimoMomento = null;

function acompanharIntervalado() {
  clearInterval(relogioDoIntervalado);
  relogioDoIntervalado = null;
  const cardio = sessaoAtual(lerEstado())?.cardio;
  if (!cardio?.timer || cardio.feito || !intervaladoAtivo(cardio)) {
    ultimoMomento = null;
    return;
  }
  const atualizar = () => {
    const atual = sessaoAtual(lerEstado())?.cardio;
    if (!atual?.timer) {
      clearInterval(relogioDoIntervalado);
      relogioDoIntervalado = null;
      return;
    }
    const momento = momentoDoIntervalado(atual);
    const caixa = document.getElementById('intervalado');
    if (caixa) {
      caixa.dataset.fase = momento.fase;
      document.getElementById('intervalado-fase').textContent = rotuloDaFase(momento);
      document.getElementById('intervalado-relogio').textContent = tempo(momento.restante);
      document.getElementById('intervalado-tiro').textContent = textoDoTiro(momento);
    }
    if (ultimoMomento !== null && momento.chave !== ultimoMomento && lerEstado().configuracoes.alertaFimDaPausa) {
      agendarBipe(Date.now());
      vibrar();
    }
    ultimoMomento = momento.chave;
    if (momento.fase === 'fim') {
      clearInterval(relogioDoIntervalado);
      relogioDoIntervalado = null;
    }
  };
  atualizar();
  relogioDoIntervalado = setInterval(atualizar, 250);
}

// Barra fixa no rodapé: o botão que começa a pausa ou o cronômetro rodando.
//
// Rodando, uma barra atravessa o topo do rodapé e esvazia junto com o
// relógio: de longe, no meio do treino, dá para ver quanto falta sem ler o
// número. Quem atualiza as duas coisas é acompanharPausa().
function barraDePausa(sessao, configuracoes) {
  if (pausaAtiva(sessao)) {
    const { inicioEm, fimEm } = sessao.pausa;
    const restante = (fimEm - Date.now()) / 1000;
    const total = inicioEm ? (fimEm - inicioEm) / 1000 : 0;
    const parte = total > 0 ? Math.min(100, Math.max(0, (restante / total) * 100)) : 100;
    return html`
      <div class="pausa pausa--rodando" role="region" aria-label="Pausa">
        <div class="pausa-barra" aria-hidden="true"><span data-barra style="width: ${parte}%"></span></div>
        <div class="pausa-interno">
          <div class="pausa-tempo">
            <span class="pausa-rotulo">Pausa</span>
            <span class="pausa-relogio" data-cronometro>${tempo(restante)}</span>
          </div>
          <div class="pausa-botoes">
            <button type="button" data-acao="pausa-ajustar" data-delta="-15" data-foco="pausa-menos" aria-label="Tirar 15 segundos">−15</button>
            <button type="button" data-acao="pausa-ajustar" data-delta="15" data-foco="pausa-mais" aria-label="Somar 15 segundos">+15</button>
            <button class="pausa-pular" type="button" data-acao="pausa-parar" data-foco="pausa-parar">Pular</button>
          </div>
        </div>
      </div>`;
  }
  return html`
    <div class="pausa" role="region" aria-label="Pausa">
      <div class="pausa-interno">
        <button class="pausa-iniciar" type="button" data-acao="pausa-iniciar" data-foco="pausa-iniciar">
          <span class="pausa-icone">${ICONE_RELOGIO}</span>
          <span class="pausa-texto">Iniciar pausa</span>
          <span class="pausa-duracao">${tempo(configuracoes.pausaSegundos)}</span>
        </button>
      </div>
    </div>`;
}

// --- Ciclo de vida da tela -------------------------------------------------

export function aoEntrar(ctx) {
  if (lerEstado().configuracoes.telaLigada) manterTelaLigada(true);
  seguirPausa(ctx);
}

export function aoSair() {
  modoOrdem = false;
  manterTelaLigada(false);
  pararAcompanhamento();
  clearInterval(relogioDoIntervalado);
  relogioDoIntervalado = null;
}

export function depoisDeRenderizar(extras, ctx) {
  acompanharIntervalado();
  ligarBuscaDeExercicio();
  // A tela se redesenha a cada toque, então o arrasto é religado a cada vez.
  ligarReordenacao(document.getElementById('ordem-dos-exercicios'), async (ordem) => {
    await ctx.alterar((estado) => reordenarItens(estado, sessaoAtual(estado), ordem));
    ctx.render();
  });
  if (!extras.rolar) return;
  // Com os cartões fechados, a série da vez pode estar escondida: aí vale o
  // próximo alvo visível, para a tela não ficar parada sem explicação. Ao
  // fechar um exercício ele sobe para o alto da lista, então a tela precisa
  // levar até o próximo da fila para ninguém se perder.
  const visivel = (elemento) => Boolean(elemento) && elemento.offsetParent !== null;
  const alvo = [
    document.getElementById('serie-atual'),
    document.getElementById('proximo-exercicio'),
    document.getElementById('cardio-atual'),
    document.getElementById('fim-do-treino'),
  ].find(visivel);
  const semAnimacao = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  alvo?.scrollIntoView({ block: 'center', behavior: semAnimacao ? 'auto' : 'smooth' });
}

function seguirPausa(ctx) {
  if (!pausaAtiva(sessaoAtual(lerEstado()))) {
    pararAcompanhamento();
    return;
  }
  acompanharPausa(
    () => sessaoAtual(lerEstado())?.pausa ?? null,
    async () => {
      if (lerEstado().configuracoes.alertaFimDaPausa) vibrar();
      await ctx.alterar((estado) => {
        const sessao = sessaoAtual(estado);
        if (sessao) encerrarPausa(sessao);
      });
      if (location.hash === '#/sessao') ctx.render();
      avisar('Pausa encerrada. Próxima série!');
    },
  );
}

function comecarPausa(ctx) {
  const sessao = sessaoAtual(lerEstado());
  if (!pausaAtiva(sessao)) {
    cancelarBipe();
    pararAcompanhamento();
    return;
  }
  if (lerEstado().configuracoes.alertaFimDaPausa) agendarBipe(sessao.pausa.fimEm);
  seguirPausa(ctx);
}

// --- Ações -------------------------------------------------------------------

export const acoes = {
  meta(_dados, ctx) {
    metaAberta = !metaAberta;
    ctx.render();
  },

  ordem(_dados, ctx) {
    modoOrdem = !modoOrdem;
    ctx.render();
  },

  'cardio-abrir'(_dados, ctx) {
    cardioAberto = !cardioAberto;
    ctx.render();
  },

  'cardio-como'(_dados, ctx) {
    comoFazerAberto = !comoFazerAberto;
    ctx.render();
  },

  // Abrir é começar: o exercício aberto mostra a próxima série dele pronta
  // para marcar, seja ele o primeiro da lista ou o último.
  abrir({ item }, ctx) {
    const i = Number(item);
    alternarNoConjunto(cartoesAbertos, i);
    cartaoEmFoco = cartoesAbertos.has(i) ? i : null;
    ctx.render();
  },

  detalhes({ item }, ctx) {
    alternarNoConjunto(detalhesAbertos, Number(item));
    ctx.render();
  },

  async serie({ item, serie, aq }, ctx) {
    const i = Number(item);
    const s = Number(serie);
    const aquecimento = aq === '1';
    const sessao = sessaoAtual(ctx.estado);
    const { feitas, total } = progresso(sessao);
    const marcando = !listaDeSeries(sessao.itens[i], aquecimento)[s].feita;
    const { pausaAutomatica, pausaSegundos, alertaFimDaPausa } = ctx.estado.configuracoes;
    const segundos = pausaDepoisDaSerie(sessao, i, s, aquecimento, pausaSegundos);
    const comPausa = marcando && pausaAutomatica && (aquecimento || feitas + 1 < total);
    if (comPausa && alertaFimDaPausa) prepararAudio(); // ainda dentro do toque

    cartaoEmFoco = i;
    await ctx.alterar((estado) => {
      const atual = sessaoAtual(estado);
      alternarSerie(atual, i, s, aquecimento);
      if (comPausa) iniciarPausa(atual, segundos);
    });
    // Fechou o exercício: o cartão se recolhe e sobe para o alto da lista,
    // com cara de feito, e a tela segue para o próximo da fila.
    if (itemConcluido(sessaoAtual(lerEstado())?.itens[i])) {
      cartoesAbertos.delete(i);
      detalhesAbertos.delete(i);
      cartaoEmFoco = null;
    }
    if (comPausa) comecarPausa(ctx);
    ctx.render({ rolar: marcando });
  },

  async ajustar({ item, serie, aq, campo: nomeDoCampo, delta }, ctx) {
    const i = Number(item);
    const s = Number(serie);
    const aquecimento = aq === '1';
    await ctx.alterar((estado) => {
      const sessao = sessaoAtual(estado);
      const alvoItem = sessao.itens[i];
      const passo = passoDoCampo(nomeDoCampo, buscarExercicio(alvoItem.exercicioId), alvoItem.alvo);
      const atual = listaDeSeries(alvoItem, aquecimento)[s][nomeDoCampo];
      const base = Number.isFinite(atual) ? atual : 0;
      definirValor(sessao, i, s, nomeDoCampo, base + Number(delta) * passo, aquecimento);
    });
    ctx.render();
  },

  async 'pausa-iniciar'(_dados, ctx) {
    const { pausaSegundos, alertaFimDaPausa } = ctx.estado.configuracoes;
    if (alertaFimDaPausa) prepararAudio(); // ainda dentro do toque
    await ctx.alterar((estado) => iniciarPausa(sessaoAtual(estado), pausaSegundos));
    comecarPausa(ctx);
    ctx.render();
  },

  async 'pausa-ajustar'({ delta }, ctx) {
    await ctx.alterar((estado) => ajustarPausa(sessaoAtual(estado), Number(delta)));
    comecarPausa(ctx);
    ctx.render();
  },

  async 'pausa-parar'(_dados, ctx) {
    cancelarBipe();
    pararAcompanhamento();
    await ctx.alterar((estado) => encerrarPausa(sessaoAtual(estado)));
    ctx.render();
  },

  async 'cardio-ajustar'({ campo: nome = 'minutos', delta }, ctx) {
    await ctx.alterar((estado) => {
      const sessao = sessaoAtual(estado);
      if (nome === 'nivel') {
        const atual = Number.isFinite(sessao.cardio.nivel) ? sessao.cardio.nivel : NIVEL_DE_CARDIO.min - 1;
        const novo = atual + Number(delta);
        definirCardio(sessao, { nivel: novo < NIVEL_DE_CARDIO.min ? null : novo });
      } else {
        definirCardio(sessao, { minutos: sessao.cardio.minutos + Number(delta) * MINUTOS_DE_CARDIO.passo });
      }
    });
    ctx.render();
  },

  async trocar({ item }, ctx) {
    const i = Number(item);
    const trocou = await ctx.alterar((estado) => trocarExercicio(estado, sessaoAtual(estado), i));
    ctx.render();
    if (trocou) avisar(`Agora: ${buscarExercicio(sessaoAtual(lerEstado())?.itens[i]?.exercicioId)?.nome ?? 'exercício trocado'}`);
  },

  'escolher-troca'({ item }, ctx) {
    escolha = { tipo: 'trocar', i: Number(item) };
    ctx.render();
    window.scrollTo(0, 0);
  },

  acrescentar(_dados, ctx) {
    escolha = { tipo: 'acrescentar' };
    ctx.render();
    window.scrollTo(0, 0);
  },

  'fechar-escolha'(_dados, ctx) {
    escolha = null;
    ctx.render();
  },

  // Põe o exercício escolhido no lugar do cartão, ou no fim da lista.
  async usar({ exercicio: exercicioId }, ctx) {
    const pedido = escolha;
    if (!pedido) return;
    const feito = await ctx.alterar((estado) => {
      const sessao = sessaoAtual(estado);
      if (!sessao) return false;
      if (pedido.tipo === 'trocar') return trocarExercicio(estado, sessao, pedido.i, exercicioId);
      return acrescentarExercicio(estado, sessao, exercicioId);
    });
    escolha = null;
    if (feito && pedido.tipo === 'acrescentar') {
      const ultimo = (sessaoAtual(lerEstado())?.itens.length ?? 1) - 1;
      cartoesAbertos.add(ultimo);
      cartaoEmFoco = ultimo;
    }
    ctx.render({ rolar: pedido.tipo === 'acrescentar' });
    const nome = buscarExercicio(exercicioId)?.nome ?? 'exercício';
    if (feito) avisar(pedido.tipo === 'trocar' ? `Agora: ${nome}` : `${nome} entrou no treino`);
    else avisar('Este exercício já está no treino');
  },

  async tirar({ item }, ctx) {
    const i = Number(item);
    const tirou = await ctx.alterar((estado) => tirarExercicioAMais(estado, sessaoAtual(estado), i));
    if (tirou) {
      cartoesAbertos.delete(i);
      detalhesAbertos.delete(i);
      if (cartaoEmFoco === i) cartaoEmFoco = null;
    }
    ctx.render();
    avisar(tirou ? 'Exercício tirado do treino' : 'Só dá para tirar um exercício acrescentado e ainda sem séries');
  },

  async joelho({ item }, ctx) {
    const ok = await confirmar({
      titulo: 'Encerrar este exercício hoje?',
      texto: 'Dor acima de 3 de 10 ou o joelho falhar encerram o exercício no dia. No próximo treino ele volta com uns 15% menos carga.',
      botao: 'Encerrar exercício',
    });
    if (!ok) return;
    const i = Number(item);
    await ctx.alterar((estado) => encerrarPorJoelho(sessaoAtual(estado), i));
    // O cartão sobe para o alto da lista, mas fica aberto: é nele que estão a
    // explicação e o "Desfazer".
    if (cartaoEmFoco === i) cartaoEmFoco = null;
    ctx.render({ rolar: true });
  },

  async retomar({ item }, ctx) {
    const i = Number(item);
    await ctx.alterar((estado) => retomarExercicio(sessaoAtual(estado), i));
    cartoesAbertos.add(i);
    cartaoEmFoco = i;
    ctx.render();
  },

  async 'intervalado-iniciar'(_dados, ctx) {
    if (ctx.estado.configuracoes.alertaFimDaPausa) prepararAudio(); // ainda dentro do toque
    await ctx.alterar((estado) => iniciarIntervalado(sessaoAtual(estado)));
    ctx.render();
  },

  async 'intervalado-parar'(_dados, ctx) {
    await ctx.alterar((estado) => pararIntervalado(sessaoAtual(estado)));
    ctx.render();
  },

  async 'cardio-concluir'(_dados, ctx) {
    const feito = await ctx.alterar((estado) => {
      const sessao = sessaoAtual(estado);
      sessao.cardio.feito = !sessao.cardio.feito;
      if (sessao.cardio.feito) sessao.cardio.timer = null;
      return sessao.cardio.feito;
    });
    ctx.render({ rolar: feito });
  },

  async finalizar(_dados, ctx) {
    const { feitas, total } = progresso(sessaoAtual(ctx.estado));
    if (feitas < total) {
      const faltam = total - feitas;
      const ok = await confirmar({
        titulo: 'Finalizar o treino?',
        texto: feitas === 0
          ? 'Nenhuma série foi marcada. O treino conta como feito, mas nenhuma carga é registrada.'
          : `${faltam === 1 ? 'Falta 1 série' : `Faltam ${faltam} séries`}. Só as séries marcadas entram na progressão de carga.`,
        botao: 'Finalizar treino',
      });
      if (!ok) return;
    }
    await finalizarComAviso(ctx);
  },

  async cancelar(_dados, ctx) {
    const ok = await confirmar({
      titulo: 'Cancelar o treino?',
      texto: 'As séries marcadas neste treino serão descartadas.',
      botao: 'Cancelar treino',
      perigo: true,
    });
    if (!ok) return;
    cancelarBipe();
    pararAcompanhamento();
    await ctx.alterar((estado) => cancelarSessao(estado));
    ctx.ir('#/hoje');
    avisar('Treino cancelado');
  },
};

// Carga ou repetições digitadas direto no campo.
export async function aoMudar(evento, ctx) {
  const campoAlterado = evento.target;
  if (['cardio-tipo', 'cardio-minutos', 'cardio-nivel'].includes(campoAlterado.name)) {
    const valor = campoAlterado.value;
    const campos = campoAlterado.name === 'cardio-tipo'
      ? { tipo: valor }
      : campoAlterado.name === 'cardio-minutos'
        ? { minutos: Number(valor) }
        : { nivel: valor === '' ? null : Number(valor) };
    await ctx.alterar((estado) => definirCardio(sessaoAtual(estado), campos, estado));
    ctx.render();
    return;
  }
  if (!['carga', 'reps'].includes(campoAlterado.name)) return;
  const texto = String(campoAlterado.value).replace(',', '.');
  const valor = texto === '' ? null : Number(texto);
  await ctx.alterar((estado) =>
    definirValor(
      sessaoAtual(estado),
      Number(campoAlterado.dataset.item),
      Number(campoAlterado.dataset.serie),
      campoAlterado.name,
      valor,
      campoAlterado.dataset.aq === '1',
    ),
  );
  ctx.render();
}

// Filtro da lista de escolha, aplicado no próprio DOM: redesenhar a tela a
// cada tecla perderia o foco do campo e a rolagem.
function ligarBuscaDeExercicio() {
  const busca = document.getElementById('busca-exercicio');
  if (!busca) return;
  busca.addEventListener('input', () => {
    const procurado = busca.value.trim().toLowerCase();
    let achou = 0;
    for (const secao of document.querySelectorAll('.busca-secao')) {
      let visiveis = 0;
      for (const linha of secao.querySelectorAll('li[data-nome]')) {
        const mostra = !procurado || linha.dataset.nome.includes(procurado);
        linha.hidden = !mostra;
        if (mostra) visiveis += 1;
      }
      secao.hidden = visiveis === 0;
      achou += visiveis;
    }
    const vazio = document.querySelector('.busca-vazia');
    if (vazio) vazio.hidden = achou > 0;
  });
}
