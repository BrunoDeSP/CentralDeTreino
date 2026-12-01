import { html, cru } from '../ui/html.js';
import { anilha } from '../ui/componentes.js';
import { avisar } from '../ui/avisos.js';
import { CONFIG } from '../config.js';
import { FASES, buscarFase } from '../dados/modelos.js';
import { cicloAtivo, criarCiclo, sugerirProximoCiclo } from '../treino/regras-do-ciclo.js';
import { iniciarSessao } from '../treino/sessao.js';
import { resumoDoModelo } from '../treino/gerador.js';
import { dataCurta } from '../util/datas.js';

// Ela escolhe a fase e quantos dias por semana quer treinar. A fase não tem
// duração: ela acaba quando os critérios de prontidão fecham, e o app já deixa
// marcada a fase sugerida. Dá para escolher outra; avançar sem estar pronta só
// mostra um aviso. Vindo do botão "Criar ciclo" do Início (rota
// #/novo-ciclo/treinar), o primeiro treino já começa.

// Ordem das fases que avançam. A semana leve fica fora: ela é um respiro, não
// um degrau.
const AVANCO = ['adaptacao', 'construcao', 'consolidacao'];

export const titulo = 'Novo ciclo';

let rascunho = null; // escolhas feitas na tela, antes de montar
let sugerida = null; // a sugestão da prontidão, para o aviso de avanço
let comecarDepois = false;

export function render([destino], { estado }) {
  comecarDepois = destino === 'treinar';
  const ativo = cicloAtivo(estado);
  const sugestao = sugerirProximoCiclo(estado);
  rascunho ??= {
    fase: sugestao.fase,
    dias: sugestao.dias ?? ativo?.diasPorSemana ?? CONFIG.diasPorSemana.padrao,
  };
  sugerida = sugestao;
  const { min, max } = CONFIG.diasPorSemana;
  const opcoesDias = Array.from({ length: max - min + 1 }, (_, i) => min + i);

  return html`
    <a class="voltar" href="#/hoje" data-acao="voltar">Voltar</a>
    <h1>Novo ciclo</h1>
    <form class="formulario" novalidate>
      <fieldset class="escolha">
        <legend>Qual fase?</legend>
        <div class="fases">
          ${FASES.map((fase) => html`
            <label class="fase-opcao">
              <input type="radio" name="fase" value="${fase.id}" ${fase.id === rascunho.fase ? cru('checked') : ''}>
              <span>
                <strong>${fase.nome}${fase.id === sugestao.fase ? html` <em class="fase-sugerida">sugerida</em>` : ''}</strong>
                <small>${fase.resumo}</small>
              </span>
            </label>`)}
        </div>
        <div class="nota nota--compacta fase-sugestao">
          <p>${sugestao.motivo}</p>
          ${sugestao.lembretes.map((lembrete) => html`<p>${lembrete}</p>`)}
          ${!estado.configuracoes.checkupFeito
            ? html`<p>O intervalado só entra depois do check-up médico. Marque em Configurações quando fizer.</p>`
            : ''}
        </div>
        <p class="nota nota--atencao nota--compacta" id="aviso-da-fase" aria-live="polite" ${avisoDeAvanco(rascunho.fase) ? '' : cru('hidden')}>${avisoDeAvanco(rascunho.fase)}</p>
      </fieldset>

      <fieldset class="escolha">
        <legend>Quantos dias por semana?</legend>
        <div class="escolha-opcoes" style="--colunas: ${opcoesDias.length}">
          ${opcoesDias.map((n) => opcao('dias', n, n === rascunho.dias))}
        </div>
      </fieldset>
      <div class="previa" id="previa" aria-live="polite">${previa(rascunho.dias)}</div>

      ${ativo
        ? html`<p class="nota nota--atencao">Montar um novo ciclo encerra o atual, que começou em ${dataCurta(ativo.inicio)}. O histórico e as cargas continuam salvos.</p>`
        : ''}
      <button class="botao" type="submit">${comecarDepois ? 'Montar ciclo e começar' : 'Montar ciclo'}</button>
    </form>`;
}

function opcao(nome, valor, marcada) {
  return html`
    <label class="escolha-opcao">
      <input type="radio" name="${nome}" value="${valor}" ${marcada ? cru('checked') : ''}>
      <span>${valor}</span>
    </label>`;
}

function previa(dias) {
  const modelo = resumoDoModelo(dias);
  if (!modelo) return '';
  const [minimo, maximo] = modelo.cardio;
  return html`
    <div class="previa-anilhas">
      ${modelo.treinos.map((treino) => anilha(treino.id, { tamanho: 'p' }))}
    </div>
    <p class="previa-nome">${modelo.nome}</p>
    <p class="previa-texto">${modelo.descricao}</p>
    <p class="previa-texto">Cerca de ${modelo.tempo} por treino, com ${minimo} a ${maximo} min de cardio no fim.</p>`;
}

// A fase escolhida está à frente da sugerida, e a prontidão não fechou.
function avisoDeAvanco(fase) {
  if (!sugerida || sugerida.prontidao?.pronto) return '';
  if (AVANCO.indexOf(fase) <= AVANCO.indexOf(sugerida.fase)) return '';
  const { cumpridos, total } = sugerida.prontidao;
  if (!total) return 'Dá para avançar, mas o plano sugere esperar.';
  return `Faltam ${total - cumpridos} de ${total} critérios. Dá para avançar, mas o plano sugere esperar.`;
}

export function aoMudar(evento) {
  const campo = evento.target;
  if (campo.name === 'dias') {
    rascunho.dias = Number(campo.value);
    document.getElementById('previa').innerHTML = String(previa(rascunho.dias));
  }
  if (campo.name === 'fase') {
    rascunho.fase = campo.value;
    const aviso = document.getElementById('aviso-da-fase');
    if (aviso) {
      aviso.textContent = avisoDeAvanco(rascunho.fase);
      aviso.hidden = !aviso.textContent;
    }
  }
}

export async function aoEnviar(dados, ctx) {
  const diasPorSemana = Number(dados.get('dias'));
  const fase = String(dados.get('fase') || 'construcao');
  const retorno = Boolean(sugerida?.retorno) && fase === 'adaptacao';
  const ciclo = await ctx.alterar((estado) => criarCiclo(estado, { diasPorSemana, fase, retorno }));
  rascunho = null;
  const nomeDaFase = buscarFase(fase).nome;
  if (comecarDepois) {
    await ctx.alterar((estado) => iniciarSessao(estado, ciclo.treinos[0].id));
    ctx.ir('#/sessao');
    avisar(`Ciclo de ${nomeDaFase} montado. Bom treino!`);
    return;
  }
  ctx.ir('#/hoje');
  avisar(`Ciclo de ${nomeDaFase} montado`);
}

export function aoSair() {
  rascunho = null;
  sugerida = null;
}
