## 1. 架构设计

```mermaid
flowchart TB
    UI["React 前端界面"] --> Store["Zustand 状态管理"]
    Store --> Persist["localStorage 持久化"]
    UI --> Components["组件层<br/>Sidebar / ProductCard / StockDiffCard"]
    UI --> Pages["页面层<br/>Dashboard / Products / Sales / Inventory / Reports"]
    Components --> Pages
```

## 2. 技术描述

- **前端**：React@18 + TypeScript + Vite
- **样式**：TailwindCSS@3
- **状态管理**：Zustand（配合 persist 中间件持久化到 localStorage）
- **路由**：React Router DOM@6
- **图标**：Lucide React
- **后端**：无（纯前端应用，数据存储在浏览器 localStorage）
- **数据持久化**：localStorage

## 3. 路由定义

| 路由 | 页面 | 用途 |
|------|------|------|
| / | Dashboard | 仪表盘首页，数据概览和快捷入口 |
| /products | Products | 商品管理，增删改查商品SKU |
| /sales | Sales | 销售收银，点击商品扣减库存 |
| /inventory | Inventory | 盘点管理，扫码录入实际库存 |
| /reports | Reports | 统计报表，销售排行和分析 |

## 4. 数据模型

### 4.1 数据模型定义

```mermaid
erDiagram
    PRODUCT {
        string id PK "唯一ID"
        string sku "款号(条码)"
        string name "商品名称"
        string category "品类:T恤/牛仔裤/外套/裙子"
        string color "颜色"
        string size "尺码:S/M/L/XL"
        number costPrice "进价"
        number salePrice "售价"
        number stock "当前库存"
        string image "图片URL(可选)"
        string createdAt "创建时间"
    }
    
    SALE_RECORD {
        string id PK "唯一ID"
        string productId FK "商品ID"
        string sku "款号快照"
        string name "商品名称快照"
        string size "尺码快照"
        string color "颜色快照"
        number price "成交价"
        number quantity "数量"
        string soldAt "销售时间"
    }
    
    INVENTORY_RECORD {
        string id PK "唯一ID"
        string productId FK "商品ID"
        string sku "款号"
        number systemStock "系统库存"
        number actualStock "实际库存"
        number diff "差异值"
        string checkedAt "盘点时间"
        string batchId "盘点批次号"
    }
```

### 4.2 初始数据（示例）

系统启动时自动预置以下示例商品数据：
- 5款T恤（多尺码多颜色）
- 3款牛仔裤
- 3款外套
- 4款裙子

每个SKU初始化库存 20-50 件不等。
