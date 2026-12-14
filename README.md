# Projeto de Testes de Performance eCommerce

Repositório de testes acadêmicos com Grafana k6 e JavaScript para a [API eCommerce oficial do professor](https://github.com/tiagotaq/ecommerce_performance_lab_api). Este repositório contém apenas os testes e suas evidências; a API original não é modificada nem republicada aqui.

## Início rápido

Pré-requisitos: Node.js 18+, npm e Grafana k6.

Em um terminal, a partir da raiz deste repositório, clone e inicie a API em uma pasta separada:

```powershell
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api.git api
cd .\api
npm install
$env:PORT = '3000'
npm start
```

Em outro terminal, volte à raiz deste repositório de testes e confirme a API:

```powershell
Invoke-RestMethod http://localhost:3000/status
```

Execute o smoke:

```powershell
k6 run test\k6\smoke.js
```

Consulte [`test/k6/README.md`](./test/k6/README.md) para os comandos de carga fechada e aberta, configuração de ambiente, interpretação de thresholds e explicação individual dos 13 conceitos obrigatórios.

## Entregáveis e evidências

- [`test/k6/`](./test/k6/): testes, módulos, configuração e dados JSON.
- [`docs/evidencias_performance.pdf`](./docs/evidencias_performance.pdf): relatório PDF com métricas e captura real do dashboard.
- [`test/k6/EVIDENCIAS.md`](./test/k6/EVIDENCIAS.md): metodologia, resultados por endpoint e detalhes de reprodução.
- [`test/k6/results/dashboard.html`](./test/k6/results/dashboard.html): Web Dashboard nativo exportado pelo k6.
- [`test/k6/results/`](./test/k6/results/): resumo JSON, console e captura PNG da execução do dashboard.

Os thresholds de SLO não são mascarados. Uma execução de carga pode retornar código k6 99 quando a API ultrapassa os limites avaliados.
