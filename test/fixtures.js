export const products = [
  { id: 1, name: 'Armação A', category: 'ARMAÇÃO', color: 'PRETO', material: 'METAL', price: 100, active: true },
  { id: 2, name: 'Óculos B', category: 'SOLAR', color: null, material: null, price: 300, active: true },
  { id: 3, name: 'Estojo C', category: 'ACESSÓRIO', color: 'PRETO', material: null, price: 10, active: false },
];

export const customers = [
  {
    id: 10,
    age: 30,
    gender: 'FEMININE',
    purchases: [
      { orderId: 1, date: '2024-01-01', productId: 1 },
      { orderId: 1, date: '2024-01-01', productId: 3 },
      { orderId: 2, date: '2024-06-01', productId: 2 },
    ],
  },
  { id: 20, age: null, gender: null, purchases: [{ orderId: 3, date: '2024-02-01', productId: 3 }] },
];
