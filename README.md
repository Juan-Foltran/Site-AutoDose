# AutoDose 💊

Aplicação web e API para acompanhar os compartimentos de um dispensador AutoDose, os horários cadastrados e o histórico de movimentações.

## 📌 Sobre o Projeto

O AutoDose reúne em um painel os medicamentos cadastrados em até três compartimentos, suas quantidades, os horários programados e as movimentações registradas. A interface consulta a API periodicamente, permite filtrar o histórico e apresenta gráficos de retiradas e estoque.

A API grava os dados em PostgreSQL. Ao registrar uma movimentação, verifica o estoque e atualiza a quantidade dentro de uma transação. Este painel é de acompanhamento: uma retirada registrada não confirma que o medicamento foi tomado.

## 🛠️ Tecnologias e Ferramentas Utilizadas

![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-f7df1e?style=for-the-badge&logo=javascript&logoColor=222)
![Node.js](https://img.shields.io/badge/Node.js-Runtime-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-API-404d59?style=for-the-badge&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169e1?style=for-the-badge&logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-Deploy-000?style=for-the-badge&logo=vercel&logoColor=white)

## 🧭 Como o Código Funciona

- `frontend/public/` contém a aplicação estática: HTML, CSS e módulos JavaScript. `app.js` busca os recursos, atualiza as telas e controla filtros e navegação; `data.js` valida e prepara os dados; `charts.js` desenha o gráfico.
- `frontend/public/config.js` define a URL pública da API, o intervalo de atualização e o tempo limite das requisições.
- `backend/app.js` configura o Express e conecta as rotas e o middleware CORS. `backend/index.js` inicia o servidor local na porta `3333` por padrão.
- `backend/src/controllers/` valida as requisições; `backend/src/models/` executa as consultas SQL; `backend/src/db/conn.js` cria o pool PostgreSQL usando `DATABASE_URL`.
- `database/migrations/` contém as alterações de esquema necessárias para slots, agendamentos, histórico, estados dos compartimentos e identificação única de eventos.

O firmware executado no dispensador está no repositório [Firmware-Autodose](https://github.com/Juan-Foltran/Firmware-Autodose). Este repositório contém o painel web e a API de acompanhamento.

## 🏗️ Arquitetura do sistema

- Arquitetura Iot

![Arquitetura Iot](docs/images/Architeture-IoT.svg)

- Arquitetura do Website

![Arquitetura Website](docs/images/Architeture-site-autodose.svg)


## 🗃️ Documentação do banco de dados (PostgreSQL)

O diagrama abaixo mostra a estrutura do banco de dados do site da AutoDose, incluindo nele: relacionamento entre tabelas, chaves estrangeira, chaves primárias, entidades e atributos 

![ERD](docs/images/ERD.png)


## 🖥️ Telas do Painel

As capturas abaixo mostram as telas do painel com dados de demonstração.

### Visão geral

A página inicial reúne os horários cadastrados, os compartimentos, o gráfico de retiradas, o estoque atual e as movimentações mais recentes.

![Visão geral com os horários por compartimento](docs/images/visao-geral-horarios.png)

O gráfico resume as unidades registradas no histórico para os últimos 7 ou 30 dias. O painel de estoque compara as quantidades atuais dos medicamentos.

![Gráfico de retiradas e estoque disponível](docs/images/visao-geral-estoque-grafico.png)

Na seção de movimentações recentes, cada registro mostra o medicamento, o compartimento, a quantidade, a data, o horário e o status.

![Movimentações recentes na visão geral](docs/images/visao-geral-movimentacoes.png)


### Medicamentos e horários

A tela de medicamentos exibe os três compartimentos e as quantidades disponíveis.

![Tela de medicamentos](docs/images/medicamentos.png)

A tela de horários organiza as doses cadastradas por compartimento.

![Tela de horários](docs/images/horarios.png)

### Histórico de movimentações

O histórico apresenta os registros em ordem cronológica, com filtros por medicamento, status e período. As cores ajudam a distinguir os tipos de ocorrência:

| Cor do status | Ocorrências | O que indica |
| :-- | :-- | :-- |
| Verde | Retirada confirmada; devolução confirmada | A movimentação foi registrada como confirmada. |
| Vermelho | Retirada não confirmada | A retirada foi registrada como não confirmada. |
| Amarelo | Retirada fora do horário; dose acima ou abaixo do previsto | A movimentação foi registrada fora do padrão do horário ou da quantidade prevista. |
| Cinza | Acréscimo desfeito; status desconhecido ou não informado | A movimentação foi desfeita ou não corresponde a um status reconhecido pela interface. |

As cores representam o status informado ao sistema; não comprovam que a pessoa tomou o medicamento. Uma retirada registrada descreve o evento do dispensador, não a ingestão da dose.

![Tela de histórico com status e filtros](docs/images/historico.png)

## 🚀 Como Executar

### 1️⃣ Pré-requisitos

Instale Node.js e npm e tenha acesso a um banco PostgreSQL. Na raiz do projeto, crie um arquivo `.env` com a URL de conexão:

```env
DATABASE_URL=postgresql://usuario:senha@host:5432/nome_do_banco
```

Não compartilhe nem versione esse arquivo. Em produção, configure `DATABASE_URL` nas variáveis de ambiente do serviço que hospeda a API.

### 2️⃣ Preparar o Banco de Dados

Execute os arquivos SQL em `database/migrations/` em ordem numérica, de `001_schema.sql` a `006_add_history_event_id.sql`, no banco PostgreSQL configurado.

### 3️⃣ Instalar e Iniciar a API

```bash
cd backend
npm install
npm run dev
```

O modo de desenvolvimento carrega `../.env` e reinicia o servidor quando os arquivos mudam. Para iniciar sem o modo de observação:

```bash
npm start
```

A API local fica disponível em `http://localhost:3333`. O frontend já aponta para a URL de produção configurada em `frontend/public/config.js`; para usar uma API local, atualize `apiUrl` nesse arquivo.

### 4️⃣ Publicar

O backend inclui `backend/vercel.json` para deploy na Vercel. Configure o diretório do projeto como `backend` e adicione `DATABASE_URL` nas variáveis de ambiente do projeto Vercel. O frontend é estático e pode ser publicado em um serviço de hospedagem de arquivos estáticos.

## 🎯 Scripts Disponíveis

Execute os comandos dentro de `backend/`:

- `npm run dev`: inicia a API com reinicialização automática e carrega `../.env`.
- `npm start`: inicia a API sem modo de observação e carrega `../.env`.
- `npm test`: executa os testes Node.js encontrados pelo executor `node --test`.

## 📍 Endpoints da API

As rotas também são montadas na raiz e sob `/api`. A tabela abaixo usa o prefixo `/api`.

| Método | Rota | Descrição |
| :-- | :-- | :-- |
| `GET` | `/api/` | Verifica se a API está disponível. |
| `GET` | `/api/slots` | Lista os compartimentos. |
| `POST` | `/api/slots` | Cadastra um compartimento. |
| `PUT` | `/api/slots/:id` | Atualiza ou altera o estado de um compartimento. |
| `GET` | `/api/schedules` | Lista os horários. |
| `POST` | `/api/schedules` | Cadastra um horário e a quantidade da dose. |
| `PUT` | `/api/schedules/:id` | Atualiza um horário. |
| `DELETE` | `/api/schedules/:id` | Remove um horário. |
| `GET` | `/api/history` | Lista o histórico de movimentações. |
| `POST` | `/api/history` | Registra uma movimentação e atualiza o estoque. |

O cadastro de movimentação recebe `slot_id`, `quantity_removed`, `status` e `event_id` (UUID). Os status aceitos são `RETIRADA_CONFIRMADA`, `RETIRADA_NAO_CONFIRMADA`, `DEVOLUCAO_CONFIRMADA`, `ACRESCIMO_DESFEITO`, `RETIRADA_FORA_DO_HORARIO`, `DOSE_ACIMA_DO_PREVISTO` e `DOSE_ABAIXO_DO_PREVISTO`.

## 🔐 Configuração e Segredos

`DATABASE_URL` é a única credencial de ambiente usada diretamente pelo backend. Mantenha-a em `.env` local ou nas configurações do provedor em produção. O `.gitignore` exclui arquivos `.env` e a pasta `.vercel`.

---

Projeto desenvolvido como Trabalho de Conclusão de Curso (TCC) em Eletrônica.
