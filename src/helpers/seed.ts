import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding categories and products...");

  const electronics = await prisma.category.upsert({
    where: { id: "seed-electronics" },
    update: {},
    create: { id: "seed-electronics", name: "Electronics" },
  });

  const laptops = await prisma.category.upsert({
    where: { id: "seed-laptops" },
    update: {},
    create: { id: "seed-laptops", name: "Laptops", parentId: electronics.id },
  });

  const phones = await prisma.category.upsert({
    where: { id: "seed-phones" },
    update: {},
    create: { id: "seed-phones", name: "Phones", parentId: electronics.id },
  });

  console.log("Categories seeded.");

  const products = [
    {
      name: "ThinkPad X1 Carbon",
      sku: "TP-X1-001",
      price: 1499.99,
      stock: 10,
      categoryId: laptops.id,
    },
    {
      name: "ThinkPad T14",
      sku: "TP-T14-002",
      price: 1099.99,
      stock: 15,
      categoryId: laptops.id,
    },
    {
      name: "MacBook Air M3",
      sku: "MBA-M3-003",
      price: 1299.0,
      stock: 8,
      categoryId: laptops.id,
    },
    {
      name: "iPhone 15",
      sku: "IP-15-004",
      price: 999.0,
      stock: 20,
      categoryId: phones.id,
    },
    {
      name: "Galaxy S24",
      sku: "GS-S24-005",
      price: 899.0,
      stock: 12,
      categoryId: phones.id,
    },
  ];

  for (const p of products) {
    await prisma.product.upsert({
      where: { sku: p.sku },
      update: {},
      create: p,
    });
  }

  console.log(`${products.length} products seeded.`);
  console.log("Done.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
