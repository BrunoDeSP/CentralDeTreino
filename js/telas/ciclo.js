import { buscarFase } from '../dados/modelos.js';
import { html, cru } from '../ui/html.js';
import { anilha, semanasDoCiclo } from '../ui/componentes.js';
import { avisar, confirmar } from '../ui/avisos.js';
import { buscarExercicio } from '../dados/exercicios.js';
import { buscarCardio } from '../dados/regioes.js';
import { usaCarga, descreverSeries } from '../treino/progressao.js';
import {
  cicloAtivo,
  ciclosEncerrados,
  encerrarCiclo,
  rotuloDoFeito,
  proximoTreino,
  reordenarTreinos,
} from '../treino/regras-do-ciclo.js';
import { ordemDosDiasAMais } from '../treino/gerador.js';
import { prontidao } from '../treino/prontidao.js';
import { ligarReordenacao } from '../ui/reordenar.js';
import { dataCurta, dataComDiaDaSemana } from '../util/datas.js';
import { plural, kg } from '../util/texto.js';
import { telaSemCiclo, faixaDoPlanoMudou, atualizarPlanoComAviso } from './comum.js';

// Visão do ciclo: treinos da divisão, semana da fase, histórico, cargas
// atuais e ações. O ciclo não tem mais um fim previsto: quem decide quando a
// fase acaba é a prontidão (js/treino/prontidao.js), mostrada no Início.
//
// Duas ações mudam o ciclo daqui: "Montar novo ciclo" abre o Novo ciclo, que é
// por onde se muda de fase (inclusive antes da hora) e de dias por semana; e,
// quando o plano muda no meio de um ciclo, a faixa do alto remonta os treinos
// do ciclo em andamento.

export const titulo = 'Ciclo';

const ICONE_SETA = cru('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6" /></svg>');
const ICONE_PEGADOR = cru('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h14M5 15h14" /></svg>');

// Quais treinos do histórico estão abertos. Estado de tela: zera ao sair.
const sessoesAbertas = new Set();

export function render(_params, { estado }) {
  const ciclo = cicloAtivo(estado);
  const anteriores = ciclosEncerrados(estado).reverse();

  if (!ciclo) {
    return html`${telaSemCiclo(estado)} ${cargasAtuais(estado)} ${listaDeAnteriores(anteriores)}`;
  }

  const fase = prontidao(estado);
  const semanaDaFase = fase.semanasNaFase + 1;

  return html`
    <h1>Seu ciclo</h1>
    ${faixaDoPlanoMudou(estado)}
    <p class="ciclo-resumo">${ciclo.fase ? `${buscarFase(ciclo.fase).nome} · ` : ''}${plural(ciclo.diasPorSemana, 'dia')} por semana</p>
    <p class="contexto">
      ${ciclo.fase
        ? `Semana ${semanaDaFase} da fase, desde ${dataCurta(fase.inicioDaFase)} (mínimo de ${fase.semanasMinimas})`
        : `Começou em ${dataCurta(ciclo.inicio)}`}
    </p>
    ${ciclo.fase ? semanasDoCiclo(Math.max(fase.semanasMinimas, semanaDaFase), semanaDaFase) : ''}

    <section class="secao">
      <h2>Treinos</h2>
      <p class="texto-apoio secao-ajuda">Esta é a ordem em que os treinos se repetem. Arraste pelo ${'\u2261'} para mudar: o rodízio passa a seguir a ordem nova, e o treino marcado como próximo continua sendo o mesmo, só muda de lugar.</p>
      ${ordemDosTreinos(ciclo)}
      ${diasAMais(ciclo)}
    </section>

    <section class="secao">
      <h2>Histórico</h2>
      ${historico(ciclo)}
    </section>

    ${cargasAtuais(estado)}

    <section class="secao acoes">
      <a class="botao botao--secundario" href="#/novo-ciclo">Montar novo ciclo: fase e dias</a>
      <p class="texto-apoio secao-ajuda">É por aqui que você muda de fase, inclusive antes de fechar os critérios, e troca os dias por semana. O ciclo de agora é encerrado, e o histórico e as cargas continuam salvos.</p>
      <button class="botao botao--texto" type="button" data-acao="encerrar">Encerrar ciclo</button>
    </section>

    ${listaDeAnteriores(anteriores)}`;
}

// Os treinos do ciclo, na ordem do rodízio, em cartões que arrastam.
function ordemDosTreinos(ciclo) {
  const proximo = proximoTreino(ciclo);
  return html`
    <ul class="lista lista--arrastavel" id="ordem-dos-treinos">
      ${ciclo.treinos.map((treino) => html`
        <li data-id="${treino.id}">
          <div class="arrastavel-cartao">
            <a class="lista-item" href="#/treino/${treino.id}">
              ${anilha(treino.id, { tamanho: 'p' })}
              <span class="lista-texto">
                <span class="lista-titulo">${treino.nome}${treino.id === proximo?.id ? html`<span class="selo-proximo">Próximo</span>` : ''}</span>
                <span class="lista-sub">${treino.foco}${treino.exercicios.length ? `, ${plural(treino.exercicios.length, 'exercício')}` : ''}</span>
              </span>
            </a>
            <button class="arrastavel-pegador" type="button" data-arrastar aria-label="Mover ${treino.nome} na ordem. Use as setas para cima e para baixo.">${ICONE_PEGADOR}</button>
          </div>
        </li>`)}
    </ul>`;
}

// A ordem que o botão "Adicionar treino" do Início segue nesta semana.
function diasAMais(ciclo) {
  const ordem = ordemDosDiasAMais(ciclo.diasPorSemana);
  if (ordem.length === 0) {
    return html`<p class="texto-apoio secao-ajuda">Com 6 dias por semana, o 7º é sempre descanso.</p>`;
  }
  const lista = ordem.length === 1 ? ordem[0] : `${ordem.slice(0, -1).join(', ')} e ${ordem.at(-1)}`;
  return html`<p class="texto-apoio secao-ajuda">Quando os treinos da semana estiverem feitos, o Início oferece dias a mais nesta ordem: ${lista}.</p>`;
}

// Histórico do ciclo: cada treino feito abre no toque e mostra os exercícios
// daquele dia, com a carga e as repetições de cada série.
function historico(ciclo) {
  if (ciclo.sessoes.length === 0) {
    return html`<p class="texto-apoio">Os treinos que você concluir aparecem aqui.</p>`;
  }
  const recentesPrimeiro = [...ciclo.sessoes].reverse();
  return html`
    <ul class="lista">
      ${recentesPrimeiro.map((sessao) => {
        const series = (sessao.series ?? []).reduce((total, item) => total + item.series.length, 0);
        const { letra, nome } = rotuloDoFeito(ciclo, sessao);
        const aberta = sessoesAbertas.has(sessao.id);
        return html`
          <li class="${aberta ? 'feito--aberto' : ''}">
            <button
              class="lista-item lista-item--botao"
              type="button"
              data-acao="abrir-feito"
              data-sessao="${sessao.id}"
              data-foco="feito-${sessao.id}"
              aria-expanded="${aberta ? 'true' : 'false'}"
              aria-controls="feito-${sessao.id}">
              ${anilha(letra, { tamanho: 'p' })}
              <span class="lista-texto">
                <span class="lista-titulo">${nome}</span>
                <span class="lista-sub">
                  ${dataComDiaDaSemana(sessao.data)}${series ? `, ${plural(series, 'série registrada', 'séries registradas')}` : ''}${sessao.extra ? ', dia a mais' : ''}
                </span>
              </span>
              <span class="lista-seta-abrir">${ICONE_SETA}</span>
            </button>
            <div class="feito-detalhe" id="feito-${sessao.id}" ${aberta ? '' : cru('hidden')}>
              ${oQueFoiFeito(sessao)}
            </div>
          </li>`;
      })}
    </ul>`;
}

// O que foi feito num treino concluído: exercício por exercício, com as
// séries como elas foram registradas, e o cardio no fim.
function oQueFoiFeito(sessao) {
  const itens = (sessao.series ?? []).filter((item) => item.series?.length || item.joelho);
  if (itens.length === 0 && !sessao.cardio) {
    return html`<p class="texto-apoio feito-vazio">Este treino foi marcado como feito sem registrar séries.</p>`;
  }
  return html`
    <ul class="feito-lista">
      ${itens.map((item) => {
        const exercicio = buscarExercicio(item.exercicioId);
        return html`
          <li class="feito-linha">
            <span class="feito-nome">${exercicio?.nome ?? item.exercicioId}</span>
            <span class="feito-valores">${item.series?.length ? descreverSeries(seriesDaSessao(item)) : '—'}</span>
            ${item.joelho ? html`<span class="feito-aviso">Encerrado no dia: o joelho incomodou</span>` : ''}
          </li>`;
      })}
      ${sessao.cardio
        ? html`
          <li class="feito-linha feito-linha--cardio">
            <span class="feito-nome">${buscarCardio(sessao.cardio.tipo)?.nome ?? 'Cardio'}</span>
            <span class="feito-valores">${resumoDoCardio(sessao.cardio)}</span>
          </li>`
        : ''}
    </ul>`;
}

// O registro guarda uma lista de séries; descreverSeries espera cargas e
// repetições em listas separadas.
function seriesDaSessao(item) {
  return {
    cargas: item.series.map((serie) => serie.carga ?? null),
    reps: item.series.map((serie) => serie.reps ?? 0),
    alvo: item.alvo,
  };
}

function resumoDoCardio(cardio) {
  const partes = [`${cardio.minutos} min`];
  if (Number.isFinite(cardio.nivel)) partes.push(`nível ${cardio.nivel}`);
  if (Number.isFinite(cardio.tiros)) partes.push(plural(cardio.tiros, 'tiro'));
  return partes.join(', ');
}

// Carga atual de cada exercício já feito. Vale para qualquer treino e ciclo.
function cargasAtuais(estado) {
  const registros = Object.entries(estado.progressao ?? {})
    .map(([id, registro]) => ({ exercicio: buscarExercicio(id), registro }))
    .filter(({ exercicio }) => exercicio)
    .sort((a, b) => a.exercicio.nome.localeCompare(b.exercicio.nome, 'pt-BR'));
  if (registros.length === 0) return '';

  return html`
    <section class="secao">
      <h2>Cargas atuais</h2>
      <p class="texto-apoio secao-ajuda">Valem para qualquer treino e ciclo, e mudam quando você finaliza um treino.</p>
      <ul class="lista">
        ${registros.map(({ exercicio, registro }) => html`
          <li class="lista-item lista-item--fixo">
            <span class="lista-texto">
              <span class="lista-titulo">${exercicio.nome}</span>
              <span class="lista-sub">${melhorMarca(registro)}</span>
            </span>
            <span class="lista-valor">${valorAtual(exercicio, registro)}</span>
          </li>`)}
      </ul>
    </section>`;
}

function valorAtual(exercicio, registro) {
  if (Number.isFinite(registro.carga)) return kg(registro.carga);
  if (usaCarga(exercicio)) return '— kg'; // fez sem informar a carga
  return exercicio.requer.includes('elastico') ? 'Elástico' : 'Peso do corpo';
}

function melhorMarca({ recorde, ultima }) {
  if (!recorde) return '';
  const unidade = ultima?.alvo?.medida === 'segundos' ? 's' : 'reps';
  const marca = recorde.carga === null ? `${recorde.reps} ${unidade}` : `${kg(recorde.carga)} × ${recorde.reps}`;
  return `Melhor marca: ${marca}, em ${dataCurta(recorde.data)}`;
}

function listaDeAnteriores(anteriores) {
  if (anteriores.length === 0) return '';
  return html`
    <section class="secao">
      <h2>Ciclos anteriores</h2>
      <ul class="lista">
        ${anteriores.map((ciclo) => html`
          <li class="lista-item lista-item--fixo">
            <span class="lista-texto">
              <span class="lista-titulo">${plural(ciclo.diasPorSemana, 'dia')} por semana</span>
              <span class="lista-sub">De ${dataCurta(ciclo.inicio)} a ${dataCurta(ciclo.fim)}, ${plural(ciclo.sessoes.length, 'treino feito', 'treinos feitos')}</span>
            </span>
          </li>`)}
      </ul>
    </section>`;
}

// Prende o arrasto depois de cada desenho: a tela se redesenha inteira a
// cada toque, então os ouvintes vão embora junto com os cartões antigos.
export function depoisDeRenderizar(_extras, ctx) {
  ligarReordenacao(document.getElementById('ordem-dos-treinos'), async (ordem) => {
    const mudou = await ctx.alterar((estado) => {
      const ciclo = cicloAtivo(estado);
      return ciclo ? reordenarTreinos(ciclo, ordem) : false;
    });
    ctx.render();
    if (mudou) avisar('Ordem dos treinos salva');
  });
}

export function aoSair() {
  sessoesAbertas.clear();
}

export const acoes = {
  'atualizar-plano': (_dados, ctx) => atualizarPlanoComAviso(ctx),

  'abrir-feito'({ sessao }, ctx) {
    if (sessoesAbertas.has(sessao)) sessoesAbertas.delete(sessao);
    else sessoesAbertas.add(sessao);
    ctx.render();
  },

  async encerrar(_dados, ctx) {
    const ok = await confirmar({
      titulo: 'Encerrar ciclo?',
      texto: 'O histórico e as cargas continuam salvos. Depois é só montar um novo ciclo.',
      botao: 'Encerrar ciclo',
    });
    if (!ok) return;
    await ctx.alterar((estado) => encerrarCiclo(estado));
    ctx.render();
    avisar('Ciclo encerrado');
  },
};
