# FilaLab Front

## Publicar a imagem no Docker Hub

No diretório do projeto, faça login no Docker Hub e construa/envie a imagem:

```sh
docker login
docker build -t netoad/filalabfront:latest .
docker push netoad/filalabfront:latest
```

## Rodar em outra máquina

Instale Docker com Docker Compose, crie um arquivo `.env` ao lado do `docker-compose.yml` com o endereço da API acessível pelo navegador:

```env
API_URL=http://IP_OU_DOMINIO_DA_API:8081
```

Depois execute:

```sh
docker compose pull
docker compose up -d
```

O front ficará disponível em `http://IP_DA_MAQUINA:8080`. A URL da API é aplicada quando o container inicia; não é necessário reconstruir a imagem para mudar de servidor.

O endereço configurado em `API_URL` precisa ser acessível pelo navegador do usuário, e a API deve permitir requisições CORS da origem do front (por exemplo, `http://IP_DA_MAQUINA:8080`). `localhost` só funciona quando o navegador e a API estão na mesma máquina.

Para atualizar depois de publicar uma nova versão, rode `docker compose pull` e `docker compose up -d` novamente.
