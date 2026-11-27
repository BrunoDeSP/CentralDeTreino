// Lista que se reordena arrastando os cartões, de cima para baixo.
//
// Feita para o celular: o arrasto começa no pegador (o ícone de linhas), e não
// no cartão inteiro, para não brigar com a rolagem da página nem com o toque
// que abre o treino. Usa eventos de ponteiro, que valem para dedo e mouse.
//
// Enquanto arrasta, nada é salvo: os cartões só andam na tela, com transform.
// Ao soltar, a tela recebe a ordem nova e decide o que guardar.

// Prende a reordenação numa lista. Cada item precisa ser um filho direto com
// data-id, e o pegador, um elemento com data-arrastar dentro dele.
//
//   ligarReordenacao(lista, (ordemDeIds) => salvar(ordemDeIds))
export function ligarReordenacao(lista, aoSoltar) {
  if (!lista) return;
  let arrasto = null;

  const itens = () => [...lista.children];

  const limpar = () => {
    itens().forEach((item) => {
      item.style.transform = '';
      item.classList.remove('arrastavel--pegado');
    });
    lista.classList.remove('arrastavel--ativa');
  };

  lista.addEventListener('pointerdown', (evento) => {
    const pegador = evento.target.closest('[data-arrastar]');
    if (!pegador || !lista.contains(pegador) || evento.button > 0) return;
    const item = pegador.closest('li');
    if (!item) return;
    evento.preventDefault();
    // A captura mantém o arrasto preso ao pegador mesmo que o dedo saia de
    // cima dele. Se o navegador recusar, os ouvintes da lista dão conta.
    try {
      pegador.setPointerCapture(evento.pointerId);
    } catch {
      // ponteiro já solto
    }

    const lugares = itens().map((elemento) => {
      const caixa = elemento.getBoundingClientRect();
      return { topo: caixa.top, centro: caixa.top + caixa.height / 2, altura: caixa.height };
    });
    const origem = itens().indexOf(item);
    // O quanto cada cartão anda quando o arrastado passa por ele: a altura do
    // arrastado mais o espaço entre cartões. É sempre a mesma distância,
    // mesmo com cartões de alturas diferentes.
    const espaco = lugares.length > 1 ? Math.max(0, lugares[1].topo - (lugares[0].topo + lugares[0].altura)) : 0;
    arrasto = { pegador, item, origem, destino: origem, inicioY: evento.clientY, lugares, passo: lugares[origem].altura + espaco };

    item.classList.add('arrastavel--pegado');
    lista.classList.add('arrastavel--ativa');
  });

  lista.addEventListener('pointermove', (evento) => {
    if (!arrasto) return;
    const { origem, lugares, passo } = arrasto;
    const deslocamento = evento.clientY - arrasto.inicioY;
    const centro = lugares[origem].centro + deslocamento;
    // Onde ele cai: quantos cartões (fora ele mesmo) ficaram acima do centro.
    const destino = lugares.filter((lugar, i) => i !== origem && lugar.centro < centro).length;
    arrasto.destino = destino;

    itens().forEach((item, i) => {
      if (i === origem) {
        item.style.transform = `translateY(${deslocamento}px)`;
        return;
      }
      const sobe = i > origem && i <= destino;
      const desce = i < origem && i >= destino;
      item.style.transform = sobe ? `translateY(${-passo}px)` : desce ? `translateY(${passo}px)` : '';
    });
  });

  const soltar = () => {
    if (!arrasto) return;
    const { origem, destino } = arrasto;
    const ids = itens().map((item) => item.dataset.id);
    arrasto = null;
    limpar();
    if (destino === origem) return;
    const [movido] = ids.splice(origem, 1);
    ids.splice(destino, 0, movido);
    aoSoltar(ids);
  };

  lista.addEventListener('pointerup', soltar);
  lista.addEventListener('pointercancel', () => {
    arrasto = null;
    limpar();
  });

  // Sem dedo: o pegador é um botão, e as setas sobem e descem o cartão.
  lista.addEventListener('keydown', (evento) => {
    if (evento.key !== 'ArrowUp' && evento.key !== 'ArrowDown') return;
    const pegador = evento.target.closest('[data-arrastar]');
    if (!pegador) return;
    const item = pegador.closest('li');
    const ids = itens().map((elemento) => elemento.dataset.id);
    const origem = itens().indexOf(item);
    const destino = origem + (evento.key === 'ArrowUp' ? -1 : 1);
    if (destino < 0 || destino >= ids.length) return;
    evento.preventDefault();
    const [movido] = ids.splice(origem, 1);
    ids.splice(destino, 0, movido);
    aoSoltar(ids);
  });
}
