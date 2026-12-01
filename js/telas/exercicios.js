import { html } from '../ui/html.js';
import { exerciciosPorRegiao } from '../treino/historico.js';
import { dataCurta } from '../util/datas.js';
import { plural } from '../util/texto.js';

// Aba Exercícios: todos os exercícios do plano, separados por região do
// corpo. Os que você já fez mostram a carga atual e quantas vezes; os que
// ainda não, a dose que o plano sugere. Vale para qualquer treino e ciclo.
//
// As alternativas entram marcadas: elas não aparecem nos treinos montados,
// só pela troca no dia. Exercícios que saíram do plano continuam na lista
// enquanto tiverem histórico, para a carga antiga não sumir.

export const titulo = 'Exercícios';

export function render(_params, { estado }) {
  const grupos = exerciciosPorRegiao(estado).filter((grupo) => grupo.itens.length > 0);
  const feitos = grupos.reduce((total, grupo) => total + grupo.itens.filter((item) => item.feito).length, 0);

  return html`
    <h1>Exercícios</h1>
    <p class="texto-apoio pagina-intro">
      Tudo o que o plano pode colocar num treino. ${feitos
        ? html`Os que você já fez mostram a carga atual e quantas vezes, em qualquer treino ou ciclo.`
        : html`A carga aparece depois que você finaliza um treino marcando as séries.`}
    </p>
    ${grupos.map(({ regiao, itens }) => html`
      <section class="secao" aria-labelledby="regiao-${regiao.id}">
        <h2 id="regiao-${regiao.id}">${regiao.nome}</h2>
        <p class="texto-apoio secao-ajuda">${regiao.descricao}</p>
        <ul class="lista">${itens.map(linha)}</ul>
      </section>`)}`;
}

function linha(item) {
  return html`
    <li>
      <a class="lista-item ${item.feito ? '' : 'lista-item--novo'}" href="#/exercicio/${item.id}">
        <span class="lista-texto">
          <span class="lista-titulo">${item.nome}${item.papel === 'alternativa' ? html`<span class="selo-alternativa">alternativa</span>` : ''}</span>
          <span class="lista-sub">${sub(item)}</span>
        </span>
        <span class="lista-valor">${item.feito ? item.valor : '—'}</span>
        <svg class="lista-seta" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
      </a>
    </li>`;
}

function sub(item) {
  if (item.feito) return `${plural(item.resumo.vezes, 'vez', 'vezes')}, a última em ${dataCurta(item.resumo.ultima.data)}`;
  if (item.papel === 'fora') return 'Fora do plano atual';
  if (!item.dose) return 'Ainda não feito';
  return `Ainda não feito · ${dose(item.dose)}`;
}

// "3 × 8–12" | "2 × 30–45 s"
function dose({ series, alvo }) {
  const faixa = alvo.min === alvo.max ? `${alvo.min}` : `${alvo.min}–${alvo.max}`;
  return `${series} × ${faixa}${alvo.medida === 'segundos' ? ' s' : ''}`;
}
