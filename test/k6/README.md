# Testes de performance eCommerce com k6

Este conjunto exercita exclusivamente a [API oficial do laboratório do professor](https://github.com/tiagotaq/ecommerce_performance_lab_api). A implementação da API não foi alterada. Os testes usam os contratos do README, do OpenAPI servido em `/api-docs/openapi.json` e das rotas implementadas em [`src/app.js`](https://github.com/tiagotaq/ecommerce_performance_lab_api/blob/main/src/app.js).

## Pré-requisitos e inicialização

- Node.js 18 ou superior e npm.
- Grafana k6 instalado e disponível no `PATH` (`winget install Grafana.k6` no Windows, ou instalador oficial do Grafana).
- API e k6 executados em terminais separados.

### API (terminal 1)

Clone a API oficial em uma pasta separada do repositório de testes:

```powershell
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api.git api
cd .\api
npm install
$env:PORT = '3000'
npm start
```

Se já existe uma cópia local da API, use essa pasta em vez de cloná-la novamente. Não é necessário alterar a API.

Confirme antes de iniciar os testes:

```powershell
Invoke-RestMethod http://localhost:3000/status
Invoke-RestMethod http://localhost:3000/api-docs/openapi.json
```

Se a porta 3000 já estiver ocupada, não encerre o processo existente. Inicie outra instância da API em uma porta livre, por exemplo:

```powershell
$env:PORT = '3001'
npm start
```

### Testes (terminal 2)

Volte à raiz do repositório dos testes, onde existe `test\k6`. A URL padrão é `http://localhost:3000`; para outra porta, configure `K6_API_URL`.

## Contratos e fluxo exercitado

O Swagger local é publicado em `http://localhost:<PORT>/api-docs`; a especificação JSON está em `/api-docs/openapi.json`. Os contratos foram confirmados no [`src/app.js` da API oficial](https://github.com/tiagotaq/ecommerce_performance_lab_api/blob/main/src/app.js):

| Método | Rota | Autenticação | Parâmetros/corpo principais | Resposta de sucesso | Cobertura |
|---|---|---|---|---|---|
| `GET` | `/status` | Pública | — | `200`, `{ status, execution, timestamp }` | Validação manual |
| `POST` | `/auth/register` | Pública | `name`, `email`, `password` | `201`, `{ user }` | Setup |
| `POST` | `/auth/login` | Pública | `email`, `password` | `200`, `{ token, user }` | Setup |
| `GET` | `/auth/me` | JWT | — | `200`, `{ user }` | Disponível; não necessário à jornada |
| `GET` | `/categories` | Pública | — | `200`, `{ items }` | Disponível |
| `POST` | `/categories` | JWT | `name` | `201`, categoria | Disponível |
| `GET` | `/categories/:id` | Pública | `id` no path | `200`, categoria | Disponível |
| `GET` | `/products` | Pública | Query: `category`, `minPrice`, `maxPrice`, `search`, `page`, `limit` | `200`, `{ items, page, limit, total, totalPages }` | Catálogo |
| `POST` | `/products` | JWT | `name`, `categoryId`, `price`; opcionais `description`, `stock` | `201`, produto | Disponível |
| `GET` | `/products/:id` | Pública | `id` no path | `200`, produto | Detalhes |
| `PATCH` | `/products/:id` | JWT | Campos parciais do produto | `200`, produto atualizado | Disponível |
| `DELETE` | `/products/:id` | JWT | `id` no path | `204`, sem corpo | Disponível |
| `GET` | `/products/:id/stock` | Pública | `id` no path | `200`, `{ productId, stock }` | Estoque |
| `GET` | `/search/products` | Pública | Query: `q`, `category`, `minPrice`, `maxPrice`, `page`, `limit` | `200`, resultado paginado | Busca |
| `GET` | `/cart` | JWT | — | `200`, `{ items }` | Consulta de carrinho |
| `DELETE` | `/cart` | JWT | — | `204`, sem corpo | Disponível |
| `POST` | `/cart/items` | JWT | `productId`, `quantity` | `201`, `{ items }` | Adição de item |
| `PATCH` | `/cart/items/:productId` | JWT | `quantity` | `200`, `{ items }` | Disponível |
| `DELETE` | `/cart/items/:productId` | JWT | `productId` no path | `204`, sem corpo | Remoção de item |
| `GET` | `/orders` | JWT | Query opcional `status` | `200`, `{ items }` | Consulta de pedidos |
| `POST` | `/orders` | JWT | Carrinho autenticado não vazio; sem corpo | `201`, pedido com `id`, `userId`, `items`, `total`, `status` | Smoke apenas |
| `GET` | `/orders/:id` | JWT | `id` no path | `200`, pedido do usuário autenticado | Smoke apenas |
| `PATCH` | `/orders/:id/status` | JWT | `status` do enum documentado | `200`, pedido atualizado | Disponível |
| `GET` | `/users/me` | JWT | — | `200`, perfil público do usuário | Disponível |
| `PATCH` | `/users/me` | JWT | Opcional: `name`, `email`, `password` | `200`, perfil atualizado | Disponível |

As respostas de erro documentadas incluem, conforme a rota, `400` (dados inválidos), `401` (não autenticado/credenciais), `404` (recurso ausente) e `409` (conflito de e-mail/estoque). A implementação também pode devolver `503` por seus perfis de falha sob carga. Os testes não enviam corpos inválidos nem usam IDs inexistentes.

O login de demonstração `admin@ecommerce.local` não é compartilhado entre VUs. Em vez disso, o `setup()` registra e autentica uma conta única por VU, garantindo que os carrinhos sejam independentes. As contas ficam no armazenamento em memória até a API ser reiniciada.

O cenário de carga não cria pedidos: `POST /orders` debita estoque em caso de sucesso. A criação e a consulta de pedido ficam no smoke, que cria um único pedido por execução, com uma unidade. Os cenários de carga exercitam `GET /orders`, sem mutação de pedidos ou estoque. O carrinho é limpo ao fim de cada jornada bem-sucedida.

## Como executar

Todos os comandos a seguir partem do diretório raiz do repositório de testes (o diretório que contém `test\k6`).

### Git Bash

No Git Bash, use barras normais (`/`) nos caminhos. Os comandos abaixo partem da raiz do repositório de testes e funcionam sem definir variáveis de ambiente:

```bash
k6 run ./test/k6/smoke.js
k6 run ./test/k6/closed.js
k6 run ./test/k6/open.js
```

Para iniciar a API em outro terminal Git Bash, entre na pasta clonada da API e execute:

```bash
cd /caminho/para/ecommerce_performance_lab_api
PORT=3000 npm start
```

Se a API estiver em outra porta, configure a URL dos testes na sessão atual do Git Bash antes de executar o k6:

```bash
export K6_API_URL='http://localhost:3001'
k6 run ./test/k6/smoke.js
```

### Smoke

```powershell
$env:K6_API_URL = 'http://localhost:3000'
$env:K6_SUMMARY_FILE = 'test\k6\evidence\smoke-summary.json'
k6 run test\k6\smoke.js *> test\k6\evidence\smoke-run.log
```

O smoke executa uma jornada, valida cadastro e autenticação no `setup()`, percorre catálogo, busca, detalhes, estoque, carrinho e pedidos, e verifica a criação e consulta de um pedido. O usuário virtual padrão é 1.

### Modelo fechado (`ramping-vus`)

```powershell
$env:K6_API_URL = 'http://localhost:3000'
$env:K6_CLOSED_MAX_VUS = '20'
$env:K6_CLOSED_RAMP_UP = '10s'
$env:K6_CLOSED_HOLD = '20s'
$env:K6_CLOSED_RAMP_DOWN = '10s'
$env:K6_THINK_TIME_SECONDS = '0.2'
$env:K6_SUMMARY_FILE = 'test\k6\evidence\closed-summary.json'
k6 run test\k6\closed.js
```

### Modelo aberto (`constant-arrival-rate`)

```powershell
$env:K6_API_URL = 'http://localhost:3000'
$env:K6_OPEN_RATE = '12'
$env:K6_OPEN_DURATION = '30s'
$env:K6_OPEN_PRE_ALLOCATED_VUS = '90'
$env:K6_OPEN_MAX_VUS = '100'
$env:K6_THINK_TIME_SECONDS = '0.2'
$env:K6_SUMMARY_FILE = 'test\k6\evidence\open-summary.json'
k6 run test\k6\open.js
```

Uma saída com código diferente de zero é esperada quando thresholds são violados. Isso não significa necessariamente erro do script: verifique `script_errors`, `transport_errors`, checks e os thresholds de SLO no resumo.

## Variáveis de ambiente

| Variável | Padrão | Finalidade |
|---|---:|---|
| `PORT` | `3000` | Porta da API Node.js |
| `K6_API_URL` | `http://localhost:3000` | URL base da API |
| `K6_TEST_PASSWORD` | `K6-local-test-2026` | Senha das contas descartáveis criadas no setup; mínimo de 6 caracteres conforme a rota |
| `K6_THINK_TIME_SECONDS` | `0.2` | Base do intervalo de espera aleatório entre ações |
| `K6_SMOKE_VUS` | `1` | VUs do smoke; cada VU registra seu próprio usuário |
| `K6_SMOKE_MAX_DURATION` | `2m` | Duração máxima das iterações do smoke |
| `K6_CLOSED_MAX_VUS` | `20` | VUs-alvo do modelo fechado |
| `K6_CLOSED_RAMP_UP` | `1m` | Duração do ramp-up fechado |
| `K6_CLOSED_HOLD` | `2m` | Duração do patamar fechado |
| `K6_CLOSED_RAMP_DOWN` | `1m` | Duração do ramp-down fechado |
| `K6_OPEN_RATE` | `10` | Iterações iniciadas por unidade de tempo no modelo aberto |
| `K6_OPEN_DURATION` | `1m` | Duração do modelo aberto |
| `K6_OPEN_PRE_ALLOCATED_VUS` | `50` | VUs alocados antes do início da taxa de chegada |
| `K6_OPEN_MAX_VUS` | `100` | Limite de VUs do modelo aberto |
| `K6_SUMMARY_FILE` | Varia por entrypoint | Caminho para o resumo JSON; `setup_data` é removido para não persistir JWTs temporários |

Os valores de carga devem ser positivos; contagens e taxas são inteiros. `setup()` cria usuários suficientes para o máximo de VUs configurado no cenário em execução. Use uma senha de teste, não uma credencial pessoal.

## Métricas, checks e critérios

- **Checks:** cada chamada verifica o status HTTP esperado e o formato/conteúdo contratado da resposta. O resumo JSON preserva a contagem de passes e falhas por check.
- **Duração:** `endpoint_duration` é uma Trend com tags `endpoint` e `phase`; `http_req_duration` continua disponível como métrica nativa. O SLO de duração avalia a média de cada endpoint da jornada abaixo de 400 ms.
- **Erros da aplicação:** `application_errors` é uma Rate. Considera falha uma resposta HTTP inesperada (incluindo 4xx/5xx em chamadas válidas) ou uma resposta 2xx incompatível com o contrato. O threshold é taxa inferior a 1%.
- **Transporte:** status `0` é contado separadamente em `transport_errors`; não aumenta `application_errors`.
- **Script:** uma pré-condição de script ausente (por exemplo, JWT não fornecido pelo setup) incrementa `script_errors` e interrompe a iteração com erro explícito. Erros de transporte e de aplicação não são reclassificados como erro do script.
- **`dropped_iterations`:** é exibido e tem threshold `count==0`. Se o gerador não iniciar as iterações previstas, o resultado fica explicitamente reprovado; não confunda isso com falha HTTP da API.
- **Tags estáveis:** `endpoint` usa identificadores como `products.list`, `products.search`, `cart.get` e `orders.list`; `phase` separa `setup` de `journey`. O SLO da jornada não mistura o custo de preparar as contas.

Os thresholds usam medições reais, sem descartar status de erro nem substituir respostas lentas. O `http_req_failed` nativo também é útil, mas para distinguir categorias use as métricas customizadas acima. Uma resposta 503 produzida pela própria API em uma chamada válida é uma falha da aplicação, não transporte ou script.

## Os 13 conceitos obrigatórios

1. **Ramp-up e ramp-down** — Alterar VUs gradualmente evita saltos bruscos e permite observar a resposta ao aumento e à redução de carga. Implementado em [`lib/config.js`](./lib/config.js), na lista `stages` de `closedOptions`: ramp-up, patamar e ramp-down. A execução registrada usou 10 s, 20 s e 10 s.
2. **Think Time** — Pausa entre ações para representar leitura/interação do usuário. Implementado por `sleep()` em [`scenarios/journey.js`](./scenarios/journey.js); a pausa é aleatória entre `K6_THINK_TIME_SECONDS` e o dobro desse valor.
3. **Checks** — Asserções funcionais sobre status e payload, sem confundir resposta HTTP com sucesso funcional. Implementadas por `check()` e validadores em [`lib/client.js`](./lib/client.js), além dos contratos específicos em [`scenarios/journey.js`](./scenarios/journey.js) e [`scenarios/order-flow.js`](./scenarios/order-flow.js).
4. **Thresholds** — Critérios objetivos de aceitação da execução. [`lib/config.js`](./lib/config.js) define média inferior a 400 ms por endpoint, taxa de erros da aplicação inferior a 1%, limites para transporte/script e zero iterações descartadas.
5. **Geração dinâmica de dados** — Previne colisão de cadastros entre execuções. [`setup.js`](./setup.js) combina timestamp, sufixo aleatório e índice para o e-mail de cada usuário virtual.
6. **Reaproveitamento de dados** — Reutiliza informações da resposta em ações seguintes. [`setup.js`](./setup.js) retorna o JWT e ID do usuário; [`scenarios/journey.js`](./scenarios/journey.js) reaproveita o ID de produto retornado pelo catálogo; [`scenarios/order-flow.js`](./scenarios/order-flow.js) usa o ID devolvido pela criação para consultar o pedido.
7. **Variáveis de ambiente** — Permitem trocar URL, senha e configuração de carga sem editar código. Validadas e consumidas por [`lib/config.js`](./lib/config.js) e [`setup.js`](./setup.js).
8. **Data Driven Testing (`SharedArray`)** — Lê entradas externas uma vez e as compartilha entre VUs. Implementado em [`data/search-data.js`](./data/search-data.js), que carrega [`data/search-terms.json`](./data/search-terms.json); [`scenarios/journey.js`](./scenarios/journey.js) usa os termos nas buscas.
9. **Setup** — Prepara pré-condições fora da jornada medida: cria e autentica as contas antes dos cenários. A função `setup()` está nos três entrypoints ([`smoke.js`](./smoke.js), [`closed.js`](./closed.js), [`open.js`](./open.js)) e delega a `prepareUsers()` em [`setup.js`](./setup.js).
10. **Métricas customizadas** — `Trend` (`endpoint_duration`), `Rate` (`application_errors`, `transport_errors`) e `Counter` (`script_errors`, `endpoint_requests`) são declaradas em [`lib/metrics.js`](./lib/metrics.js) e atualizadas em [`lib/client.js`](./lib/client.js).
11. **Modelo de carga fechado** — O número de VUs é controlado por `ramping-vus`; cada VU inicia a próxima iteração ao terminar a anterior. Implementado em [`lib/config.js`](./lib/config.js) e executado por [`closed.js`](./closed.js).
12. **Modelo de carga aberto** — O início das iterações é controlado por taxa fixa, independente do tempo de resposta. Implementado com `constant-arrival-rate` em [`lib/config.js`](./lib/config.js) e executado por [`open.js`](./open.js).
13. **Modularização** — Configuração, métricas, cliente HTTP, setup, dados e jornadas têm responsabilidades separadas em [`lib/`](./lib/), [`data/`](./data/) e [`scenarios/`](./scenarios/); [`smoke.js`](./smoke.js), [`closed.js`](./closed.js) e [`open.js`](./open.js) são entrypoints pequenos.

## Evidências e reprodutibilidade

As execuções registradas, o resumo JSON do k6 (sem os JWTs transitórios de `setup_data`) e a análise dos SLOs estão em [`evidence/`](./evidence/) e [`results/`](./results/). O relatório detalhado está em [`EVIDENCIAS.md`](./EVIDENCIAS.md), e o PDF solicitado está em [`docs/evidencias_performance.pdf`](../../docs/evidencias_performance.pdf). Para repetir uma medição comparável, use a mesma versão da API, k6, taxa, duração, VUs, think time e instância local; reinicie a API entre séries se desejar zerar usuários, pedidos e estoque da memória.

O dashboard HTML nativo pode ser exportado em uma execução longa definindo `K6_WEB_DASHBOARD=true` e `K6_WEB_DASHBOARD_EXPORT=test\k6\results\dashboard.html` antes do `k6 run`. O resumo JSON e os checks continuam sendo as evidências numéricas dos SLOs.

Exemplo de exportação:

```powershell
$env:K6_WEB_DASHBOARD = 'true'
$env:K6_WEB_DASHBOARD_EXPORT = 'test\k6\results\dashboard.html'
$env:K6_SUMMARY_FILE = 'test\k6\evidence\open-confirm-summary.json'
k6 run test\k6\open.js
```
