const CHAVE_SERVIDORES = "diretorio_br_servidores_v1";
const CHAVE_USUARIO = "diretorio_br_usuario_v1";

async function carregarServidores() {
  const local = localStorage.getItem(CHAVE_SERVIDORES);
  if (local) {
    try {
      return JSON.parse(local);
    } catch (_) {}
  }
  try {
    const resp = await fetch("./data/servidores.json");
    const data = await resp.json();
    const lista = Array.isArray(data.servidores) ? data.servidores : [];
    localStorage.setItem(CHAVE_SERVIDORES, JSON.stringify(lista));
    return lista;
  } catch (_) {
    return [];
  }
}

function salvarServidores(lista) {
  localStorage.setItem(CHAVE_SERVIDORES, JSON.stringify(lista));
}

function salvarSessaoUsuario(email) {
  const atual = obterSessaoUsuario() || {};
  const nova = {
    email,
    vip: atual.vip || false,
    publicacoes_realizadas: atual.publicacoes_realizadas || 0
  };
  localStorage.setItem(CHAVE_USUARIO, JSON.stringify(nova));
  return nova;
}

function obterSessaoUsuario() {
  const raw = localStorage.getItem(CHAVE_USUARIO);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}
