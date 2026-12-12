import { mkdir, writeFile } from 'node:fs/promises';
import mysql from 'mysql2/promise';

const OUTPUT_DIR = 'data';

const VALID_SALE = `
  COALESCE(o.operation, 0) = 0
  AND COALESCE(o.status1, 0) = 0
  AND COALESCE(o.status2, 0) = 0
  AND i.OSS_VALOR_UNITARIO > 0`;

const PRODUCTS_SQL = `
  SELECT s.id, s.SER_DESCRICAO AS name, c.CAT_DESCRICAO AS category, cl.description AS color,
         s.material1 AS material, AVG(i.OSS_VALOR_UNITARIO) AS price, COALESCE(s.ativo, 0) = 1 AS active
  FROM os_servico i
  JOIN os o ON o.id = i.OSS_OS
  JOIN servico s ON s.id = i.OSS_SERVICO
  JOIN categoria c ON c.id = s.SER_CATEGORIA
  LEFT JOIN color cl ON cl.id = s.color_id
  WHERE ${VALID_SALE}
  GROUP BY s.id, s.SER_DESCRICAO, c.CAT_DESCRICAO, cl.description, s.material1, s.ativo`;

const PURCHASES_SQL = `
  SELECT p.id AS customerId, TIMESTAMPDIFF(YEAR, p.PES_DATA_NASCIMENTO, CURDATE()) AS age, p.gender,
         o.id AS orderId, o.OS_RECEBIMENTO AS date, i.OSS_SERVICO AS productId
  FROM os_servico i
  JOIN os o ON o.id = i.OSS_OS
  JOIN pessoa p ON p.id = o.OS_PESSOA
  WHERE ${VALID_SALE}
  ORDER BY p.id, o.OS_RECEBIMENTO, o.id`;

const GENDERS = ['MASCULINE', 'FEMININE', 'OTHER'];
const MATERIALS = ['METAL', 'ACETATO', 'PLAQUETA', 'PONTE_DE_METAL', 'NYLON'];

const toProduct = (row) => ({
  id: row.id,
  name: row.name.trim(),
  category: row.category.trim(),
  color: row.color?.trim() ?? null,
  material: MATERIALS[row.material] ?? null,
  price: Number(Number(row.price).toFixed(2)),
  active: Boolean(row.active),
});

const isValidAge = (age) => age > 0 && age < 110;

function groupCustomers(rows) {
  const customers = new Map();
  for (const row of rows) {
    if (!customers.has(row.customerId)) {
      customers.set(row.customerId, {
        id: row.customerId,
        age: isValidAge(row.age) ? row.age : null,
        gender: GENDERS[row.gender] ?? null,
        purchases: [],
      });
    }
    customers.get(row.customerId).purchases.push({
      orderId: row.orderId,
      date: row.date,
      productId: row.productId,
    });
  }
  return [...customers.values()];
}

async function extract() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    dateStrings: true,
  });
  try {
    const [productRows] = await connection.query(PRODUCTS_SQL);
    const [purchaseRows] = await connection.query(PURCHASES_SQL);
    const products = productRows.map(toProduct);
    const customers = groupCustomers(purchaseRows);

    await mkdir(OUTPUT_DIR, { recursive: true });
    await writeFile(`${OUTPUT_DIR}/products.json`, JSON.stringify(products));
    await writeFile(`${OUTPUT_DIR}/customers.json`, JSON.stringify(customers));
    console.log(`Extraídos ${products.length} produtos e ${customers.length} clientes em ./${OUTPUT_DIR}`);
  } finally {
    await connection.end();
  }
}

await extract();
