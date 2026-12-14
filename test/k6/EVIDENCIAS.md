# Evidências das execuções de performance

## 1. Metodologia

Os testes foram escritos para a API eCommerce indicada pelo professor, usando somente rotas documentadas e confirmadas no OpenAPI servido pela própria aplicação. O código da API não foi alterado. As requisições da jornada usam dados que a API retorna; nenhum ID ou resposta foi inventado.

O `setup()` cria um usuário único por VU e autentica cada conta. As jornadas consultam catálogo, busca, produto e estoque; adicionam uma unidade a um carrinho próprio, consultam e removem o item; e consultam a lista de pedidos. O cenário de carga não submete pedidos para não consumir estoque repetidamente. No smoke, um fluxo isolado cria um pedido de uma unidade e consulta o pedido pelo ID retornado, para comprovar o contrato de escrita. O endpoint `POST /orders` reduz o estoque da API se a operação for bem-sucedida.

## 2. Ambiente de execução

- Sistema: Windows, execução local.
- Data da rodada: 09/12/2026, horário local UTC-03.
- API: `http://localhost:3001`, inicializada com `npm start` e `PORT=3001`; `/status` respondeu `{"status":"ok","execution":"local",...}` e o OpenAPI respondeu versão `3.0.3`.
- Node.js: `v22.13.0` (compatível com o requisito da API, Node.js 18 ou superior).
- Grafana k6: `v0.57.0`, `windows/amd64`.
- Máquina: especificações de CPU e memória não foram coletadas; não são inferidas neste relatório.
- A porta padrão `3000` já estava ocupada, por isso uma instância isolada da mesma API foi inicializada em `3001`; o processo existente não foi interrompido.

O conjunto automatizado original da API também foi executado: **20 de 21 testes passaram**. O caso de criação de pedido recebeu `503` na execução observada. A própria API injeta falhas probabilísticas em `POST /orders` quando a taxa global ultrapassa 10 requisições/s ([implementação do perfil de performance na API oficial](https://github.com/tiagotaq/ecommerce_performance_lab_api/blob/main/src/utils/performance.js)); esse comportamento original não foi alterado nem tratado como falha do script k6.

## 3. Configuração dos cenários medidos

| Execução | Executor | Configuração efetivamente usada | VUs / taxa observada |
|---|---|---|---|
| Smoke | `shared-iterations` | 1 iteração, 1 VU; setup de usuário, jornada completa e criação/consulta de pedido | 1 VU |
| Fechado | `ramping-vus` | Ramp-up 10 s, patamar 20 s, ramp-down 10 s; think time base 0,2 s | até 20 VUs; 41,93 req/s no resumo |
| Aberto A | `constant-arrival-rate` | 12 iterações/s durante 30 s; 90 VUs pré-alocados, máximo 100; think time base 0,2 s | 77,58 req/s observadas |
| Aberto B (repetição) | `constant-arrival-rate` | Mesma configuração de Aberto A | 77,71 req/s observadas |

O número de requisições/s é medido pelo Counter customizado de chamadas da API e inclui tráfego de setup no agregado; a duração e os erros apresentados por endpoint abaixo filtram `phase:journey`, separando preparação e jornada.

## 4. Endpoints e checks

As tags estáveis identificam os seguintes endpoints:

| Tag | Método e rota | Smoke | Carga |
|---|---|---:|---:|
| `products.list` | `GET /products` | Sim | Sim |
| `products.search` | `GET /search/products` | Sim | Sim |
| `products.detail` | `GET /products/:id` | Sim | Sim |
| `products.stock` | `GET /products/:id/stock` | Sim | Sim |
| `cart.items.add` | `POST /cart/items` | Sim | Sim |
| `cart.get` | `GET /cart` | Sim | Sim |
| `cart.items.remove` | `DELETE /cart/items/:productId` | Sim | Sim |
| `orders.list` | `GET /orders` | Sim | Sim |
| `orders.create` | `POST /orders` | Sim | Não |
| `orders.detail` | `GET /orders/:id` | Sim | Não |

O smoke final registrou **28/28 checks aprovados**, 0 erros de aplicação, 0 erros de transporte, 0 erros de script e 0 iterações descartadas. O pedido criado foi consultado pelo ID da resposta; uma unidade foi debitada nessa execução para testar o fluxo real.

## 5. Resultados e comparação com SLOs

SLOs definidos pelo enunciado:

- Média de duração por endpoint: **até 400 ms**.
- Erros da aplicação por endpoint: **até 1%**.

| Execução | Endpoint/tag | Amostras | Duração média | Erros da aplicação | Avaliação |
|---|---|---:|---:|---:|---|
| Fechado | `products.list` — `GET /products` | 221 | **553,30 ms** | 0% | Viola duração |
| Fechado | `products.search` — `GET /search/products` | 221 | 103,59 ms | 0% | Dentro dos SLOs |
| Fechado | `orders.list` — `GET /orders` | 221 | 58,23 ms | **25,34%** | Viola taxa de erros |
| Aberto A | `products.list` — `GET /products` | 361 | **1.208,54 ms** | 0% | Viola duração |
| Aberto A | `products.search` — `GET /search/products` | 361 | **1.420,00 ms** | 0% | Viola duração |
| Aberto A | `orders.list` — `GET /orders` | 361 | 57,85 ms | **66,76%** | Viola taxa de erros |
| Aberto B | `products.list` — `GET /products` | 360 | **1.206,25 ms** | 0% | Viola duração |
| Aberto B | `products.search` — `GET /search/products` | 360 | **1.417,72 ms** | 0% | Viola duração |
| Aberto B | `orders.list` — `GET /orders` | 360 | 57,32 ms | **64,72%** | Viola taxa de erros |
| Dashboard C | `products.list` — `GET /products` | 361 | **1.253,47 ms** | 0% | Viola duração |
| Dashboard C | `products.search` — `GET /search/products` | 361 | **1.387,12 ms** | 0% | Viola duração |
| Dashboard C | `orders.list` — `GET /orders` | 361 | 57,27 ms | **60,39%** | Viola taxa de erros |

Nas execuções abertas A, B e Dashboard C, a taxa global de erros da aplicação foi 8,34%, 8,09% e 7,55%; erros de transporte foram 0% e `script_errors` foi 0. As médias globais de duração da jornada ficaram abaixo de 400 ms porque endpoints rápidos reduzem a média geral; a avaliação correta por rota identifica as violações em `products.list` e `products.search`. O endpoint `orders.list` mantém duração média baixa, mas excede claramente o limite de erro.

O cenário fechado não descartou iterações. As execuções abertas finais também tiveram `dropped_iterations=0`, com VUs pré-alocados suficientes para o alvo. Os thresholds de aplicação permaneceram reprovados nos testes de carga por causa das respostas reais da API, não por erro de transporte ou script.

## 6. Repetibilidade e causas observadas

Os resultados abertos foram repetidos com os mesmos parâmetros e confirmaram as violações:

- `GET /products`: 1.208,54 ms e 1.206,25 ms de média.
- `GET /search/products`: 1.420,00 ms e 1.417,72 ms de média.
- `GET /orders`: 66,76% e 64,72% de erros da aplicação.
- A execução Dashboard C repetiu as violações: 1.253,47 ms, 1.387,12 ms e 60,39%, respectivamente. O dashboard HTML e sua captura PNG correspondem a esta execução.

A inspeção da API fornecida pelo professor explica a correlação, sem modificar seu comportamento:

- `GET /products` usa o perfil `gradual-latency`: o atraso sobe para 200 ms acima de 30 req/s, 800 ms acima de 60 req/s e 2.500 ms acima de 100 req/s.
- `GET /search/products` usa `abrupt-latency`: o atraso passa de 50 ms para 2.000 ms quando a taxa global supera 60 req/s.
- `GET /orders` usa `gradual-errors`: a chance de erro é 15% entre 31–60 req/s, 30% entre 61–100 req/s e 80% acima de 100 req/s.
- `POST /orders` usa `abrupt-errors` e pode responder 503 em 90% das solicitações acima de 10 req/s. Para não esgotar estoque nem contaminar o modelo de carga com pedidos mutáveis, foi executado apenas uma vez no smoke; o endpoint não entrou na carga.

## 7. Exemplos de requisições válidas

As requisições foram feitas contra a API local, com Content-Type JSON quando havia corpo. Nas rotas protegidas, o teste envia um JWT efêmero do VU correspondente; os tokens não foram gravados nas evidências:

```http
GET /products?limit=10
GET /search/products?q=<termo-de-data/search-terms.json>&limit=10
GET /products/1
GET /products/1/stock
POST /cart/items
{"productId":1,"quantity":1}
GET /cart
DELETE /cart/items/1
GET /orders
POST /orders
GET /orders/123
```

Os exemplos acima descrevem formato de rota e payload, não afirmam IDs específicos de resultado. No teste, o ID do produto veio de `GET /products` e o ID do pedido veio da resposta de `POST /orders`.

## 8. Trechos de implementação que sustentam as evidências

- [`lib/client.js`](./lib/client.js) marca cada requisição com `endpoint` e `phase`, valida status/conteúdo, registra duração e distingue respostas de aplicação de falhas de transporte.
- [`lib/config.js`](./lib/config.js) associa thresholds individuais de média e taxa de erro aos endpoints da jornada, além do limite de `dropped_iterations`.
- [`scenarios/journey.js`](./scenarios/journey.js) utiliza os termos do `SharedArray`, IDs retornados pela API, pausa de think time e operações de carrinho sem criar pedidos.
- [`scenarios/order-flow.js`](./scenarios/order-flow.js) demonstra criação e consulta de pedido somente no smoke.
- [`setup.js`](./setup.js) registra e autentica uma identidade separada para cada VU.

## 9. Arquivos de evidência

- [`smoke-summary.json`](./evidence/smoke-summary.json): checks, grupos, métricas e thresholds do smoke.
- [`smoke-run.log`](./evidence/smoke-run.log): saída completa de console do smoke, incluindo checks e resumo.
- [`open-run.log`](./evidence/open-run.log): resumo de console por endpoint da execução aberta; o k6 retornou código 99 por thresholds de SLO violados.
- [`closed-summary.json`](./evidence/closed-summary.json): resumo JSON do modelo fechado.
- [`open-summary.json`](./evidence/open-summary.json): resumo JSON da primeira execução aberta final.
- [`open-confirm-summary.json`](./evidence/open-confirm-summary.json): resumo JSON da repetição aberta.
- [`dashboard.html`](./results/dashboard.html): exportação HTML nativa associada à execução Dashboard C.
- [`dashboard-run-summary.json`](./results/dashboard-run-summary.json): resumo JSON normalizado, sem setup_data/JWTs, associado a `dashboard.html`.
- [`dashboard-run.log`](./results/dashboard-run.log): console da execução que produziu o dashboard.
- [`dashboard-overview.png`](./results/dashboard-overview.png): captura de tela do dashboard real, incluída no PDF.
- [`evidencias_performance.pdf`](../../docs/evidencias_performance.pdf): documento de evidências em PDF.
- [`evidencias_performance.html`](../../docs/evidencias_performance.html): fonte HTML usada para renderizar o PDF.

Os resumos JSON são a fonte dos números apresentados acima; arredondamentos na tabela são apenas de apresentação. Os JWTs temporários retornados pelo setup foram removidos dos arquivos de resumo. O dashboard HTML é uma visualização complementar, não a fonte de cálculo dos SLOs.

## 10. Conclusão e limitações

Foi possível reproduzir mais de dois endpoints fora dos SLOs: `GET /products` e `GET /search/products` ultrapassaram 400 ms nas cargas abertas repetidas; `GET /orders` excedeu 1% de erros tanto no modelo fechado quanto no aberto. O comportamento é consistente com os perfis de latência/erro implementados pela API oficial e documentados acima.

As medições refletem uma execução local em uma máquina cujas especificações não foram coletadas, portanto não devem ser generalizadas para outros ambientes. A API guarda dados em memória; usuários e pedidos do smoke acumulam-se até reiniciar o serviço. O `setup()` gera endereços novos para evitar duplicidade, mas não há rota documentada para excluir usuários. O teste não altera o código da API nem tenta corrigir/mascarar as lentidões e erros simulados.
