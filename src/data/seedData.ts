import { Product, Category, Size } from "@/types";

const generateId = () => Math.random().toString(36).substring(2, 15);
const now = new Date().toISOString();

interface ProductTemplate {
  baseSku: string;
  name: string;
  category: Category;
  colors: string[];
  sizes: Size[];
  costPrice: number;
  salePrice: number;
  stockBase: number;
}

const templates: ProductTemplate[] = [
  {
    baseSku: "T001",
    name: "圆领基础款T恤",
    category: "T恤",
    colors: ["白色", "黑色", "灰色"],
    sizes: ["S", "M", "L", "XL"],
    costPrice: 35,
    salePrice: 89,
    stockBase: 30,
  },
  {
    baseSku: "T002",
    name: "V领修身T恤",
    category: "T恤",
    colors: ["白色", "黑色", "粉色"],
    sizes: ["S", "M", "L"],
    costPrice: 40,
    salePrice: 99,
    stockBase: 25,
  },
  {
    baseSku: "T003",
    name: "印花图案T恤",
    category: "T恤",
    colors: ["白色", "蓝色"],
    sizes: ["M", "L", "XL"],
    costPrice: 45,
    salePrice: 119,
    stockBase: 20,
  },
  {
    baseSku: "T004",
    name: "条纹短袖T恤",
    category: "T恤",
    colors: ["藏青色", "米白色"],
    sizes: ["S", "M", "L"],
    costPrice: 42,
    salePrice: 109,
    stockBase: 22,
  },
  {
    baseSku: "T005",
    name: "落肩款宽松T恤",
    category: "T恤",
    colors: ["黑色", "灰色", "绿色"],
    sizes: ["M", "L", "XL"],
    costPrice: 48,
    salePrice: 129,
    stockBase: 18,
  },
  {
    baseSku: "J001",
    name: "经典直筒牛仔裤",
    category: "牛仔裤",
    colors: ["蓝色", "黑色"],
    sizes: ["S", "M", "L", "XL"],
    costPrice: 90,
    salePrice: 239,
    stockBase: 20,
  },
  {
    baseSku: "J002",
    name: "修身小脚牛仔裤",
    category: "牛仔裤",
    colors: ["蓝色", "灰色"],
    sizes: ["S", "M", "L"],
    costPrice: 95,
    salePrice: 259,
    stockBase: 18,
  },
  {
    baseSku: "J003",
    name: "阔腿牛仔裤",
    category: "牛仔裤",
    colors: ["浅蓝色", "深蓝色"],
    sizes: ["S", "M", "L", "XL"],
    costPrice: 100,
    salePrice: 279,
    stockBase: 15,
  },
  {
    baseSku: "C001",
    name: "基础款牛仔外套",
    category: "外套",
    colors: ["蓝色", "黑色"],
    sizes: ["S", "M", "L", "XL"],
    costPrice: 150,
    salePrice: 399,
    stockBase: 15,
  },
  {
    baseSku: "C002",
    name: "休闲西装外套",
    category: "外套",
    colors: ["黑色", "卡其色", "灰色"],
    sizes: ["S", "M", "L"],
    costPrice: 200,
    salePrice: 499,
    stockBase: 12,
  },
  {
    baseSku: "C003",
    name: "短款棒球服",
    category: "外套",
    colors: ["黑色", "粉色"],
    sizes: ["S", "M", "L"],
    costPrice: 120,
    salePrice: 329,
    stockBase: 14,
  },
  {
    baseSku: "D001",
    name: "法式碎花连衣裙",
    category: "裙子",
    colors: ["粉色", "米白色"],
    sizes: ["S", "M", "L"],
    costPrice: 80,
    salePrice: 229,
    stockBase: 18,
  },
  {
    baseSku: "D002",
    name: "高腰A字半身裙",
    category: "裙子",
    colors: ["黑色", "卡其色"],
    sizes: ["S", "M", "L", "XL"],
    costPrice: 65,
    salePrice: 179,
    stockBase: 22,
  },
  {
    baseSku: "D003",
    name: "针织百褶长裙",
    category: "裙子",
    colors: ["灰色", "藏青色"],
    sizes: ["S", "M", "L"],
    costPrice: 85,
    salePrice: 239,
    stockBase: 16,
  },
  {
    baseSku: "D004",
    name: "吊带连衣裙",
    category: "裙子",
    colors: ["黑色", "白色", "红色"],
    sizes: ["S", "M", "L"],
    costPrice: 70,
    salePrice: 199,
    stockBase: 20,
  },
];

const categoryImages: Record<Category, string[]> = {
  T恤: [
    "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1562157873-818bc0726f68?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=400&h=400&fit=crop",
  ],
  牛仔裤: [
    "https://images.unsplash.com/photo-1542272604-787c3835535d?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=400&h=400&fit=crop",
  ],
  外套: [
    "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=400&h=400&fit=crop",
  ],
  裙子: [
    "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=400&h=400&fit=crop",
    "https://images.unsplash.com/photo-1583496661160-fb5886a13d44?w=400&h=400&fit=crop",
  ],
};

export function generateSeedProducts(): Product[] {
  const products: Product[] = [];

  templates.forEach((tpl) => {
    tpl.colors.forEach((color) => {
      tpl.sizes.forEach((size) => {
        const images = categoryImages[tpl.category];
        const imageIndex = Math.floor(Math.random() * images.length);
        const stockVariation = Math.floor(Math.random() * 11) - 5;

        products.push({
          id: generateId(),
          sku: `${tpl.baseSku}-${color.charAt(0)}-${size}`,
          name: `${tpl.name}(${color})`,
          category: tpl.category,
          color,
          size,
          costPrice: tpl.costPrice,
          salePrice: tpl.salePrice,
          stock: Math.max(5, tpl.stockBase + stockVariation),
          image: images[imageIndex],
          createdAt: now,
        });
      });
    });
  });

  return products;
}
