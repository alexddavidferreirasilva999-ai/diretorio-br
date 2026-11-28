import json
import sys
from pathlib import Path

from diretorio_externo import carregar_json_servidores, listar_ordenados, salvar_json_servidores


def importar_json_bruto(caminho_arquivo: str) -> int:
    origem = Path(caminho_arquivo).expanduser().resolve()
    raw = json.loads(origem.read_text(encoding="utf-8"))
    if isinstance(raw, list):
        servidores = raw
    elif isinstance(raw, dict) and isinstance(raw.get("servidores"), list):
        servidores = raw["servidores"]
    else:
        raise ValueError("JSON invalido: esperado lista ou objeto com chave 'servidores'.")

    salvar_json_servidores(servidores)
    return len(servidores)


def resumo() -> None:
    todos = carregar_json_servidores()
    ordenados = listar_ordenados()
    print(f"Servidores no arquivo: {len(todos)} | Ordenados (VIP primeiro): {len(ordenados)}")
    for idx, srv in enumerate(ordenados, start=1):
        tag = "[VIP]" if srv.get("vip") else "[COMUM]"
        cats = ", ".join(srv.get("categorias") or [])
        print(f"  {idx}. {tag} {srv.get('nome')} — {cats}")


if __name__ == "__main__":
    if len(sys.argv) >= 3 and sys.argv[1] == "importar":
        qtd = importar_json_bruto(sys.argv[2])
        print(f"Importados {qtd} servidores para data/servidores.json.")
    resumo()
