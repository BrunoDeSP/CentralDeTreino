import { html } from '../ui/html.js';
import { avisar } from '../ui/avisos.js';
import { PERFIS, escolherPerfil, estadoAntigo, nomeDoPerfil } from '../perfil.js';
import { perfilPeloHistorico } from '../planos/index.js';
import { plural } from '../util/texto.js';

// "Quem está treinando?": a primeira tela de um celular sem perfil escolhido.
//
// Vem antes de tudo: o app não carrega os dados nem liga a cópia na planilha
// enquanto não souber de quem é este celular. Quando há dados de antes dos
// perfis, a tela sugere o perfil pelo histórico de exercícios, mas a escolha
// continua sendo da pessoa.

export const titulo = 'Quem está treinando';

export function render() {
  const antigo = estadoAntigo();
  const sugerido = antigo ? perfilPeloHistorico(antigo) : null;

  return html`
    <h1>Quem está treinando?</h1>
    <p class="texto-apoio">Escolha o perfil deste celular. Os ciclos, as cargas, os hábitos e a cópia na planilha de cada perfil ficam separados.</p>

    ${sugerido ? notaDaSugestao(sugerido, antigo) : ''}

    <ul class="perfis">
      ${Object.entries(PERFIS).map(([id, perfil]) => html`
        <li>
          <button
            class="perfil-opcao ${id === sugerido ? 'perfil-opcao--sugerido' : ''}"
            type="button"
            data-acao="escolher"
            data-perfil="${id}"
            data-foco="perfil-${id}">
            <span class="perfil-nome">${perfil.nome}</span>
            <span class="perfil-plano">${perfil.plano}</span>
            ${id === sugerido ? html`<span class="perfil-marca">Sugerido</span>` : ''}
          </button>
        </li>`)}
    </ul>

    <p class="ajuda">Dá para trocar de perfil depois, nas Configurações. Trocar não apaga nada.</p>`;
}

// Quantos treinos os dados antigos têm, para a pessoa reconhecer de quem são.
function notaDaSugestao(sugerido, antigo) {
  const treinos = (antigo.ciclos ?? []).reduce((total, ciclo) => total + (ciclo.sessoes ?? []).length, 0);
  return html`
    <div class="nota">
      <p>
        <strong>Os dados deste celular parecem ser do treino da ${nomeDoPerfil(sugerido)}.</strong>
        ${treinos ? html`São ${plural(treinos, 'treino guardado', 'treinos guardados')}.` : ''}
        Se não for, escolha o outro perfil: nada é apagado.
      </p>
    </div>`;
}

export const acoes = {
  escolher({ perfil }) {
    // Nos outros casos, escolherPerfil recarrega a página.
    if (escolherPerfil(perfil) === 'falhou') {
      avisar('Não deu para mover os dados deste celular. Nada foi apagado. Tente de novo.');
    }
  },
};
