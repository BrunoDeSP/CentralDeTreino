// Quem está treinando neste celular.
//
// Os dois planos moram no mesmo site, no mesmo endereço, e por isso dividem o
// mesmo localStorage. O perfil é o que separa os dados: cada um tem as
// próprias chaves, com os ciclos, as cargas, os hábitos e a conexão com a
// planilha. Um celular escolhe o perfil uma vez, na primeira abertura
// (js/telas/perfil.js), e pode trocar nas Configurações.
//
// O perfil é lido uma vez, quando este módulo carrega, e só muda com o
// recarregamento da página: escolherPerfil chama location.reload(). Por isso
// quem usa as chaves pode guardá-las numa constante, e por isso nunca se deve
// trocar de perfil sem recarregar.

export const PERFIS = {
  talita: { nome: 'Talita', plano: 'Emagrecimento' },
  bruno: { nome: 'Bruno', plano: 'Hipertrofia' },
};

export const CHAVE_DO_PERFIL = 'central-de-treino-perfil';

// globalThis.localStorage?: este módulo também roda no Node, nos testes de
// referência, onde não existe localStorage de verdade.
const escolhido = lerPerfilSalvo();

function lerPerfilSalvo() {
  const salvo = globalThis.localStorage?.getItem(CHAVE_DO_PERFIL) ?? null;
  return salvo && PERFIS[salvo] ? salvo : null;
}

export function perfilAtual() {
  return escolhido;
}

export function temPerfil() {
  return escolhido !== null;
}

export function nomeDoPerfil(id = escolhido) {
  return PERFIS[id]?.nome ?? '';
}

// Chaves de cada perfil. O argumento serve para a migração, que precisa das
// chaves do perfil que a pessoa acabou de escolher.
//
// Sem perfil escolhido, ninguém lê nem grava dados: o app mostra a tela "Quem
// está treinando?" antes de carregar o estado e antes de ligar a cópia na
// planilha. Mesmo assim as funções devolvem uma chave, porque os módulos de
// armazenamento calculam a deles ao carregar.
export function chaveDoEstado(perfil = escolhido) {
  return `central-de-treino:${perfil ?? 'sem-perfil'}`;
}

export function chaveDaPlanilha(perfil = escolhido) {
  return `central-de-treino-planilha:${perfil ?? 'sem-perfil'}`;
}
