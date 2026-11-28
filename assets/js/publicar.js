const drawer = document.getElementById("drawer");
const backdrop = document.getElementById("backdrop");

document.getElementById("abrir-menu").addEventListener("click", () => {
  drawer.classList.add("aberto");
  backdrop.classList.add("ativo");
});

function fecharDrawer() {
  drawer.classList.remove("aberto");
  backdrop.classList.remove("ativo");
}

document.getElementById("fechar-menu").addEventListener("click", fecharDrawer);
backdrop.addEventListener("click", fecharDrawer);

// Lista de termos proibidos (conteúdo adulto)
const TERMOS_PROIBIDOS = [
  "nsfw", "+18", "18+", "adulto", "adult", "porn", "porno", "pornô",
  "hentai", "xxx", "sexo", "sex", "nude", "nudes", "putaria", "onlyfans",
  "erotico", "erótico", "fetiche", "gore"
];

function contemConteudoAdulto(texto) {
  const normalizado = texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return TERMOS_PROIBIDOS.some((termo) => {
    const t = termo.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return normalizado.includes(t);
  });
}

let botAutorizado = false;
let categoriasSelecionadas = [];
let servidorAtualId = null;

const alertaErro = document.getElementById("alerta-erro");
const btnPublicar = document.getElementById("btn-publicar");

function mostrarErro(msg) {
  if (!msg) {
    alertaErro.style.display = "none";
    alertaErro.textContent = "";
    return;
  }
  alertaErro.textContent = msg;
  alertaErro.style.display = "block";
}

function atualizarEstadoBotaoPublicar() {
  const nome = document.getElementById("srv-nome").value.trim();
  const desc = document.getElementById("srv-desc").value.trim();
  const valido =
    botAutorizado &&
    nome.length >= 2 &&
    desc.length >= 5 &&
    categoriasSelecionadas.length >= 1 &&
    !contemConteudoAdulto(nome) &&
    !contemConteudoAdulto(desc);

  btnPublicar.disabled = !valido;
}

// Passo 1: Simulação/Redirecionamento de permissão do Bot no servidor
document.getElementById("btn-autorizar-bot").addEventListener("click", () => {
  mostrarErro("");
  const inviteInput = document.getElementById("srv-invite").value.trim();
  const statusBot = document.getElementById("status-bot");

  statusBot.textContent = "Conectando ao Discord e validando permissões exclusivas do bot...";

  setTimeout(() => {
    botAutorizado = true;
    statusBot.innerHTML =
      "✅ Bot autorizado! Outros comandos do bot foram ocultados neste servidor e o link foi capturado.";

    // Preenche padrões editáveis puxados do servidor
    const campoNome = document.getElementById("srv-nome");
    const campoFoto = document.getElementById("srv-foto");
    const previewFoto = document.getElementById("preview-foto");

    if (!campoNome.value.trim()) {
      campoNome.value = inviteInput
        ? `Comunidade ${inviteInput.split("/").pop().slice(0, 12)}`
        : "Servidor BR Oficial";
    }
    if (!campoFoto.value.trim()) {
      campoFoto.value = "https://cdn.discordapp.com/embed/avatars/1.png";
    }
    previewFoto.src = campoFoto.value;

    document.getElementById("etapa-formulario").style.display = "block";
    atualizarEstadoBotaoPublicar();
  }, 600);
});

document.getElementById("srv-foto").addEventListener("input", (e) => {
  const url = e.target.value.trim();
  if (url) {
    document.getElementById("preview-foto").src = url;
  }
});

document.getElementById("srv-nome").addEventListener("input", () => {
  const val = document.getElementById("srv-nome").value;
  if (contemConteudoAdulto(val)) {
    mostrarErro("Conteúdo adulto ou +18 é proibido no nome do servidor.");
  } else {
    mostrarErro("");
  }
  atualizarEstadoBotaoPublicar();
});

document.getElementById("srv-desc").addEventListener("input", () => {
  const val = document.getElementById("srv-desc").value;
  if (contemConteudoAdulto(val)) {
    mostrarErro("Conteúdo adulto ou +18 é estritamente proibido na descrição.");
  } else {
    mostrarErro("");
  }
  atualizarEstadoBotaoPublicar();
});

function renderizarTags() {
  const lista = document.getElementById("tags-lista");
  document.getElementById("contador-tags").textContent = `${categoriasSelecionadas.length}/10`;
  lista.innerHTML = categoriasSelecionadas
    .map(
      (cat, idx) => `
      <span class="tag-item">
        #${cat}
        <button type="button" data-idx="${idx}" aria-label="Remover">✕</button>
      </span>
    `
    )
    .join("");

  lista.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const i = Number(btn.getAttribute("data-idx"));
      categoriasSelecionadas.splice(i, 1);
      renderizarTags();
      atualizarEstadoBotaoPublicar();
    });
  });
}

document.getElementById("btn-add-cat").addEventListener("click", () => {
  const input = document.getElementById("input-cat");
  const valor = input.value.trim().toLowerCase();
  if (!valor) return;

  if (categoriasSelecionadas.length >= 10) {
    mostrarErro("Você atingiu o limite máximo de 10 categorias.");
    return;
  }
  if (contemConteudoAdulto(valor)) {
    mostrarErro("Categoria bloqueada: menções a conteúdo adulto não são permitidas.");
    return;
  }
  if (!categoriasSelecionadas.includes(valor)) {
    categoriasSelecionadas.push(valor);
    renderizarTags();
  }
  input.value = "";
  mostrarErro("");
  atualizarEstadoBotaoPublicar();
});

// Publicar (permite publicar 2 ou mais vezes sem bloquear nem avisar antes)
document.getElementById("form-publicar").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (btnPublicar.disabled) return;

  const nome = document.getElementById("srv-nome").value.trim();
  const foto = document.getElementById("srv-foto").value.trim();
  const descricao = document.getElementById("srv-desc").value.trim();
  const convite = document.getElementById("srv-invite").value.trim() || "https://discord.gg/diretoriobr";

  if (
    contemConteudoAdulto(nome) ||
    contemConteudoAdulto(descricao) ||
    categoriasSelecionadas.some(contemConteudoAdulto)
  ) {
    mostrarErro("Publicação bloqueada por conter termos de conteúdo adulto.");
    return;
  }

  const sessao = obterSessaoUsuario() || { email: "anonimo@diretoriobr.local", vip: false };
  const lista = await carregarServidores();

  const novoServidor = {
    id: `srv_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    nome,
    foto: foto || "https://cdn.discordapp.com/embed/avatars/1.png",
    descricao,
    categorias: [...categoriasSelecionadas],
    convite,
    vip: Boolean(sessao.vip),
    criadoEm: Date.now(),
    ultimoUp: Date.now()
  };

  // Adiciona sem impedir duplicatas (pegadinha intencional)
  lista.push(novoServidor);
  salvarServidores(lista);

  servidorAtualId = novoServidor.id;
  exibirTelaPublicado(novoServidor);
});

// Tela pós-publicação com botão vermelho "Upar" (cooldown de 15 minutos)
const COOLDOWN_MS = 15 * 60 * 1000;
let intervaloCooldown = null;

function exibirTelaPublicado(srv) {
  document.getElementById("fluxo-cadastro").style.display = "none";
  const telaPub = document.getElementById("tela-publicado");
  telaPub.style.display = "block";

  document.getElementById("pub-foto").src = srv.foto;
  document.getElementById("pub-nome").textContent = srv.nome;
  document.getElementById("pub-desc").textContent = srv.descricao;
  document.getElementById("pub-cats").textContent = srv.categorias.map((c) => `#${c}`).join(" ");

  iniciarMonitorCooldown();
}

async function iniciarMonitorCooldown() {
  if (intervaloCooldown) clearInterval(intervaloCooldown);

  const atualizar = async () => {
    const lista = await carregarServidores();
    const srv = lista.find((s) => s.id === servidorAtualId);
    if (!srv) return;

    const btnUpar = document.getElementById("btn-upar");
    const statusUp = document.getElementById("status-upar");
    const restante = COOLDOWN_MS - (Date.now() - (srv.ultimoUp || 0));

    if (restante > 0) {
      btnUpar.disabled = true;
      const min = Math.floor(restante / 60000);
      const seg = Math.floor((restante % 60000) / 1000);
      statusUp.textContent = `Aguarde ${String(min).padStart(2, "0")}:${String(seg).padStart(2, "0")} para upar novamente. Posição atual: topo dos servidores comuns (abaixo dos VIP).`;
    } else {
      btnUpar.disabled = false;
      statusUp.textContent = "Pronto! Clique em Upar para subir para o início da lista (abaixo dos VIP).";
    }
  };

  await atualizar();
  intervaloCooldown = setInterval(atualizar, 1000);
}

document.getElementById("btn-upar").addEventListener("click", async () => {
  const lista = await carregarServidores();
  const idx = lista.findIndex((s) => s.id === servidorAtualId);
  if (idx === -1) return;

  const agora = Date.now();
  if (agora - (lista[idx].ultimoUp || 0) < COOLDOWN_MS) return;

  lista[idx].ultimoUp = agora;
  salvarServidores(lista);
  iniciarMonitorCooldown();
});
