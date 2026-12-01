import { html, cru } from '../ui/html.js';
import { anilha } from '../ui/componentes.js';
import { avisar } from '../ui/avisos.js';
import { EXERCICIOS, buscarExercicio } from '../dados/exercicios.js';
import { REGIOES } from '../dados/regioes.js';
import { cicloAtivo, criarTreinoLivre, copiarTreinoDoCiclo, registrarDiaTreinado } from '../treino/regras-do-ciclo.js';
import { iniciarSessao } from '../treino/sessao.js';
import { doseSugerida } from '../treino/gerador.js';
import { dataPorExtenso, hojeISO } from '../util/datas.js';
import { plural } from '../util/texto.js';
import { telaSemCiclo } from './comum.js';

// Registrar um treino feito fora do app (rota #/registrar).
//
// É para o dia em que você treinou com outra pessoa, em outra academia, ou
// fora do plano. O treino entra como dia a mais: não mexe em qual treino vem
// agora e conta como dia treinado, planejado e feito.
//
// Três caminhos:
//   - escolher os exercícios  → vira um treino normal, com cartões de séries;
//   - usar um treino do plano → o mesmo, já com os exercícios dele;
//   - só marcar que treinei   → registra o dia e pronto.

export const titulo = 'Registrar treino';

// Exercícios marcados na escolha, na ordem em que foram tocados.
let escolhidos = [];
let caminho = null; // null | 'exercicios' | 'plano'

export function render(_params, { estado }) {
  const ciclo = cicloAtivo(estado);
  if (!ciclo) return html`${telaSemCiclo(estado)}`;
  if (caminho === 'exercicios') return escolhaDeExercicios();
  if (caminho === 'plano') return escolhaDeTreino(ciclo);

  return html`
    <a class="voltar" href="#/hoje" data-acao="voltar">Voltar</a>
    <h1>Registrar treino</h1>
    <p class="texto-apoio pagina-intro">
      Para o treino que você fez fora do app. Ele entra como dia a mais em
      ${dataPorExtenso(hojeISO())}: conta como dia treinado e na constância, e
      não muda qual treino vem agora.
    </p>

    <ul class="caminhos">
      ${caminhoDo('exercicios', 'Escolher os exercícios', 'Monta um treino com o que você fez, em cartões como os de sempre: séries, carga e repetições entram na progressão.')}
      ${caminhoDo('plano', 'Usar um treino do plano', `Os ${plural(ciclo.treinos.length, 'treino')} deste ciclo, já com os exercícios. Para quando você fez justamente um deles fora do app.`)}
      ${caminhoDo('dia', 'Só marcar que treinei', 'Registra o dia sem exercício nenhum. Nenhuma carga muda.')}
    </ul>`;
}

function caminhoDo(acao, titulo, texto) {
  return html`
    <li>
      <button class="caminho" type="button" data-acao="${acao}">
        <span class="caminho-texto">
          <span class="caminho-titulo">${titulo}</span>
          <span class="caminho-sub">${texto}</span>
        </span>
        <svg class="lista-seta" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
      </button>
    </li>`;
}

// --- Escolher os exercícios ----------------------------------------------------

function escolhaDeExercicios() {
  const porRegiao = REGIOES
    .filter((regiao) => regiao.id !== 'cardio')
    .map((regiao) => ({
      regiao,
      itens: EXERCICIOS
        .filter((item) => ['liberado', 'alternativa'].includes(item.status) && item.regiao === regiao.id)
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    }))
    .filter((grupo) => grupo.itens.length > 0);

  return html`
    <button class="voltar voltar--botao" type="button" data-acao="inicio">Voltar</button>
    <h1>O que você fez?</h1>
    <p class="texto-apoio pagina-intro">Marque os exercícios do treino. A ordem é a que você tocar. Dá para trocar e acrescentar depois, dentro do treino.</p>

    <div class="busca">
      <label class="visualmente-oculto" for="busca-exercicio">Procurar exercício</label>
      <input class="campo-texto" id="busca-exercicio" type="search" placeholder="Procurar exercício" autocomplete="off">
    </div>

    ${porRegiao.map(({ regiao, itens }) => html`
      <section class="secao busca-secao" aria-labelledby="escolher-${regiao.id}">
        <h2 id="escolher-${regiao.id}">${regiao.nome}</h2>
        <ul class="lista">
          ${itens.map((exercicio) => {
            const posicao = escolhidos.indexOf(exercicio.id);
            const marcado = posicao >= 0;
            return html`
              <li data-nome="${exercicio.nome.toLowerCase()}">
                <button
                  class="lista-item lista-item--botao ${marcado ? 'lista-item--marcado' : ''}"
                  type="button"
                  data-acao="alternar"
                  data-exercicio="${exercicio.id}"
                  aria-pressed="${marcado ? 'true' : 'false'}">
                  <span class="escolha-marca" aria-hidden="true">${marcado ? posicao + 1 : ''}</span>
                  <span class="lista-texto">
                    <span class="lista-titulo">${exercicio.nome}</span>
                    <span class="lista-sub">${exercicio.grupo} · ${dose(exercicio.id)}</span>
                  </span>
                </button>
              </li>`;
          })}
        </ul>
      </section>`)}

    <p class="busca-vazia texto-apoio" hidden>Nenhum exercício com esse nome.</p>

    <div class="barra-acao">
      <button class="botao" type="button" data-acao="montar" ${escolhidos.length ? '' : cru('disabled')}>
        ${escolhidos.length ? `Montar treino com ${plural(escolhidos.length, 'exercício')}` : 'Marque ao menos um exercício'}
      </button>
    </div>`;
}

// --- Usar um treino do plano ---------------------------------------------------

function escolhaDeTreino(ciclo) {
  return html`
    <button class="voltar voltar--botao" type="button" data-acao="inicio">Voltar</button>
    <h1>Qual treino você fez?</h1>
    <p class="texto-apoio pagina-intro">Uma cópia dele entra como dia a mais. O treino do plano continua na fila, no lugar em que estava.</p>
    <ul class="lista">
      ${ciclo.treinos.map((treino) => html`
        <li>
          <button class="lista-item lista-item--botao" type="button" data-acao="copiar" data-treino="${treino.id}">
            ${anilha(treino.letra ?? treino.id, { tamanho: 'p' })}
            <span class="lista-texto">
              <span class="lista-titulo">${treino.nome}</span>
              <span class="lista-sub">${treino.foco}${treino.exercicios.length ? `, ${plural(treino.exercicios.length, 'exercício')}` : ''}</span>
            </span>
            <svg class="lista-seta" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </button>
        </li>`)}
    </ul>`;
}

// "3 × 8–12" | "2 × 30–45 s"
function dose(exercicioId) {
  const { series, alvo } = doseSugerida(exercicioId);
  const faixa = alvo.min === alvo.max ? `${alvo.min}` : `${alvo.min}–${alvo.max}`;
  return `${series} × ${faixa}${alvo.medida === 'segundos' ? ' s' : ''}`;
}

// Filtra a lista sem redesenhar a tela: um toque no teclado não pode perder o
// foco do campo nem a rolagem.
export function depoisDeRenderizar() {
  const busca = document.getElementById('busca-exercicio');
  if (!busca) return;
  busca.addEventListener('input', () => {
    const procurado = busca.value.trim().toLowerCase();
    let achou = 0;
    for (const secao of document.querySelectorAll('.busca-secao')) {
      let visiveis = 0;
      for (const item of secao.querySelectorAll('li[data-nome]')) {
        const mostra = !procurado || item.dataset.nome.includes(procurado);
        item.hidden = !mostra;
        if (mostra) visiveis += 1;
      }
      secao.hidden = visiveis === 0;
      achou += visiveis;
    }
    const vazio = document.querySelector('.busca-vazia');
    if (vazio) vazio.hidden = achou > 0;
  });
}

export function aoSair() {
  escolhidos = [];
  caminho = null;
}

export const acoes = {
  exercicios(_dados, ctx) {
    caminho = 'exercicios';
    ctx.render();
  },

  plano(_dados, ctx) {
    caminho = 'plano';
    ctx.render();
  },

  inicio(_dados, ctx) {
    caminho = null;
    escolhidos = [];
    ctx.render();
  },

  alternar({ exercicio }, ctx) {
    if (escolhidos.includes(exercicio)) escolhidos = escolhidos.filter((id) => id !== exercicio);
    else escolhidos.push(exercicio);
    ctx.render();
  },

  async dia(_dados, ctx) {
    await ctx.alterar((estado) => registrarDiaTreinado(cicloAtivo(estado)));
    caminho = null;
    ctx.ir('#/hoje');
    avisar('Treino registrado');
  },

  async montar(_dados, ctx) {
    if (escolhidos.length === 0) return;
    const exercicios = escolhidos.map((id) => doseSugerida(id));
    const nomes = escolhidos.map((id) => buscarExercicio(id)?.nome).filter(Boolean);
    await ctx.alterar((estado) => {
      const ciclo = cicloAtivo(estado);
      const treino = criarTreinoLivre(ciclo, {
        nome: 'Treino fora do app',
        foco: nomes.slice(0, 2).join(' e ') + (nomes.length > 2 ? ` e mais ${nomes.length - 2}` : ''),
        exercicios,
      });
      return iniciarSessao(estado, treino.id);
    });
    escolhidos = [];
    caminho = null;
    ctx.ir('#/sessao');
  },

  async copiar({ treino: treinoId }, ctx) {
    await ctx.alterar((estado) => {
      const ciclo = cicloAtivo(estado);
      const treino = copiarTreinoDoCiclo(ciclo, treinoId);
      if (!treino) return null;
      return iniciarSessao(estado, treino.id);
    });
    caminho = null;
    ctx.ir('#/sessao');
  },
};
