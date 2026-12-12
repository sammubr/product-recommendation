# Recomendação de produtos com TensorFlow.js

Recomenda produtos para clientes de uma ótica a partir do histórico real de vendas, usando uma rede neural em TensorFlow.js (Node.js).

## Como funciona

1. **Extração** (`src/extract.js`): lê vendas válidas de um banco MySQL e gera `data/products.json` e `data/customers.json`. Nenhum dado pessoal identificável é extraído (apenas id interno, idade e gênero do cliente).
2. **Features** (`src/features.js`):
   - Produto: preço (log, normalizado), popularidade no treino, one-hot de categoria, cor e material.
   - Cliente: idade normalizada, gênero (one-hot) e média dos vetores dos produtos já comprados.
3. **Dataset** (`src/dataset.js`): divisão temporal — o último pedido de cada cliente com mais de um pedido vira teste; o restante é treino. Pares negativos são amostrados entre produtos não comprados.
4. **Modelo** (`src/recommender.js`): rede densa `[cliente + produto] → 64 → 32 → 1 (sigmoid)` que estima a probabilidade de compra.
5. **Avaliação** (`src/train.js`): `hitRate@K` no conjunto de teste, comparado com o baseline "mais vendidos".

## Formato dos dados

```json
// data/products.json
[{ "id": 1, "name": "...", "category": "...", "color": null, "material": "METAL", "price": 199.9, "active": true }]

// data/customers.json
[{ "id": 1, "age": 42, "gender": "FEMININE", "purchases": [{ "orderId": 7, "date": "2024-01-31", "productId": 1 }] }]
```

## Uso

Requer Node.js 20+.

```bash
npm install
cp .env.example .env   # preencha as credenciais do banco
npm run extract        # gera ./data (ignorado pelo git)
npm run train          # treina, avalia e salva o modelo em ./model (ignorado pelo git)
npm run recommend -- <idCliente> [quantidade]
npm test
```

As pastas `data/` e `model/` e o arquivo `.env` não são versionados, pois contêm dados reais.
