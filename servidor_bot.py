import time
import uuid

LICENCAS_ATIVAS = {}

def gerar_token_ativacao(device_id_cliente):
    token_unico = str(uuid.uuid4())[:8].upper()
    LICENCAS_ATIVAS[token_unico] = {
        "device_id": device_id_cliente,
        "duracao_dias": 38,
        "ativo": True
    }
    return token_unico

def validar_token_no_servidor(token, device_id_tentativa):
    if token not in LICENCAS_ATIVAS:
        return {"status": "erro", "mensagem": "Token inválido."}
    
    licenca = LICENCAS_ATIVAS[token]
    if licenca["device_id"] != device_id_tentativa:
        return {
            "status": "bloqueado", 
            "mensagem": "Aviso: Esta assinatura Pro já está em uso em outro dispositivo! Apenas um celular deve estar conectado."
        }
    
    return {"status": "sucesso", "dias": licenca["duracao_dias"]}

if __name__ == "__main__":
    dispositivo_joao = "dev_abc123"
    token_gerado = gerar_token_ativacao(dispositivo_joao)
    print(f"Token gerado: {token_gerado}")
    print("Tentativa João:", validar_token_no_servidor(token_gerado, "dev_abc123"))
    print("Tentativa Amigo:", validar_token_no_servidor(token_gerado, "dev_xyz987"))
