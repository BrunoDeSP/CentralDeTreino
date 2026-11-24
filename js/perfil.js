// Qual plano este celular segue.
//
// Os dois planos moram no mesmo site, no mesmo endereço, e por isso dividem o
// mesmo localStorage. O perfil é o que separa os dados: cada um tem as
// próprias chaves, com os ciclos, as cargas, os hábitos e a conexão com a
// planilha. Um celular escolhe o plano uma vez, na primeira abertura
// (js/telas/perfil.js), e pode trocar nas Configurações.
//
// O perfil é lido uma vez, quando este módulo carrega, e só muda com o
// recarregamento da página: escolherPerfil chama location.reload(). Por isso
// quem usa as chaves pode guardá-las numa constante, e por isso nunca se deve
// trocar de perfil sem recarregar.

export const PERFIS = {
  emagrecimento: { nome: 'Emagrecimento', descricao: 'Com cardio e intervalado' },
  hipertrofia: { nome: 'Hipertrofia', descricao: 'Com séries de aquecimento' },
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
// Sem perfil escolhido, ninguém lê nem grava dados: o app mostra a tela de
// escolha do plano antes de carregar o estado e antes de ligar a cópia na
// planilha. Mesmo assim as funções devolvem uma chave, porque os módulos de
// armazenamento calculam a deles ao carregar.
export function chaveDoEstado(perfil = escolhido) {
  return `central-de-treino:${perfil ?? 'sem-perfil'}`;
}

export function chaveDaPlanilha(perfil = escolhido) {
  return `central-de-treino-planilha:${perfil ?? 'sem-perfil'}`;
}

// --- Dados de antes dos perfis -------------------------------------------------

// Até a unificação, os dois sites usavam estas chaves, no mesmo domínio. No
// celular de cada um, os dados dele já estão aqui: a migração abaixo os move
// para as chaves do perfil escolhido.
export const CHAVES_ANTIGAS = { estado: 'central-de-treino', planilha: 'central-de-treino-planilha' };

// Recado para mostrar depois de um recarregamento (a troca de perfil recarrega
// a página, e um aviso na tela se perderia).
const CHAVE_DO_RECADO = 'central-de-treino-recado';

function lerJSON(chave) {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(chave) ?? 'null');
  } catch {
    return null;
  }
}

// O estado salvo antes dos perfis, se ainda estiver aqui.
export function estadoAntigo() {
  return lerJSON(CHAVES_ANTIGAS.estado);
}

export function guardarRecado(texto) {
  try {
    globalThis.localStorage?.setItem(CHAVE_DO_RECADO, texto);
  } catch {
    // Um recado perdido não é motivo para travar a troca de perfil.
  }
}

export function pegarRecado() {
  const recado = globalThis.localStorage?.getItem(CHAVE_DO_RECADO) ?? null;
  globalThis.localStorage?.removeItem(CHAVE_DO_RECADO);
  return recado;
}

// Move os dados de antes dos perfis para as chaves do perfil escolhido.
// Devolve:
//   'sem-dados'      não havia nada de antes dos perfis;
//   'migrado'        os dados antigos agora são deste perfil;
//   'perfil-ocupado' o perfil já tinha dados; nada foi sobrescrito nem apagado;
//   'falhou'         a cópia não conferiu; nada foi apagado.
//
// A conexão com a planilha vai junto, com o mesmo "dispositivo". Assim a
// planilha continua reconhecendo o celular como dono da cópia, e não aparece o
// bloqueio de "outro aparelho".
export function migrarDadosAntigos(perfil) {
  const loja = globalThis.localStorage;
  const antigo = loja?.getItem(CHAVES_ANTIGAS.estado) ?? null;
  if (!loja || antigo === null) return 'sem-dados';
  if (loja.getItem(chaveDoEstado(perfil)) !== null) return 'perfil-ocupado';

  const antigaPlanilha = loja.getItem(CHAVES_ANTIGAS.planilha);
  try {
    loja.setItem(chaveDoEstado(perfil), antigo);
    if (antigaPlanilha !== null) loja.setItem(chaveDaPlanilha(perfil), antigaPlanilha);
  } catch (erro) {
    console.error('Não foi possível copiar os dados antigos para o perfil.', erro);
    return 'falhou';
  }

  // Lê de volta e confere antes de apagar o original.
  const copiou = loja.getItem(chaveDoEstado(perfil)) === antigo
    && (antigaPlanilha === null || loja.getItem(chaveDaPlanilha(perfil)) === antigaPlanilha);
  if (!copiou) return 'falhou';

  loja.removeItem(CHAVES_ANTIGAS.estado);
  loja.removeItem(CHAVES_ANTIGAS.planilha);
  return 'migrado';
}

// Guarda o plano deste celular, move os dados antigos e recarrega a página,
// para todos os módulos pegarem o plano e as chaves novos. Devolve o
// resultado da migração; com 'falhou' nada é gravado e a página não recarrega.
export function escolherPerfil(id) {
  if (!PERFIS[id]) throw new Error(`Perfil desconhecido: ${id}.`);
  const migracao = migrarDadosAntigos(id);
  if (migracao === 'falhou') return migracao;
  if (migracao === 'perfil-ocupado') {
    guardarRecado(`O plano de ${PERFIS[id].nome.toLowerCase()} já tinha dados neste celular. Os de antes dos perfis continuam guardados e não foram usados.`);
  }
  try {
    globalThis.localStorage?.setItem(CHAVE_DO_PERFIL, id);
  } catch (erro) {
    console.error('Não foi possível guardar o perfil.', erro);
    return 'falhou';
  }
  globalThis.location?.reload();
  return migracao;
}

// Volta este celular para a tela de escolha do plano e recarrega. Não apaga
// nada: os dados de cada perfil continuam nas chaves deles.
export function esquecerPerfil() {
  globalThis.localStorage?.removeItem(CHAVE_DO_PERFIL);
  globalThis.location?.reload();
}
