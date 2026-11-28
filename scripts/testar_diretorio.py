from diretorio_externo import (
    listar_ordenados,
    publicar_servidor_externo,
    salvar_json_servidores,
    upar_servidor_externo,
)

# 1. Publica um servidor comum e um VIP
comum = publicar_servidor_externo(
    nome="Guilda BR",
    descricao="Comunidade de jogos e bate-papo",
    categorias=["jogos", "amizade"],
    vip=False,
)
vip = publicar_servidor_externo(
    nome="VIP Legends",
    descricao="Comunidade destaque com eventos semanais",
    categorias=["anime", "comunidade"],
    vip=True,
)

# 2. Testa a pegadinha de publicar o mesmo servidor novamente
duplicado = publicar_servidor_externo(
    nome="Guilda BR",
    descricao="Comunidade de jogos e bate-papo",
    categorias=["jogos", "amizade"],
    vip=False,
)

# 3. Testa o cooldown de 15 minutos no "upar"
ok_up, msg_up = upar_servidor_externo(comum["id"])
assert ok_up is False, f"Esperava bloqueio de 15 min, mas retornou: {msg_up}"

ordenados = listar_ordenados()
assert ordenados[0]["id"] == vip["id"], "VIP deve ficar sempre no topo"
print("OK! Total publicado no teste:", len(ordenados), "| Primeiro da lista:", ordenados[0]["nome"])

# 4. Limpa o JSON para deixar zerado como no inicio
salvar_json_servidores([])
