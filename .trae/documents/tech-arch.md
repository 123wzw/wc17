## 1. 架构设计

```mermaid
flowchart TD
    subgraph "外部服务"
        A["聚合数据API\n(美股Level 2行情)"]
    end
    
    subgraph "后端服务 (Node.js + WebSocket)"
        B["行情数据适配器"] --> C["数据格式化服务"]
        C --> D["WebSocket广播服务"]
        E["Mock数据生成器\n(开发模式)"] --> C
    end
    
    subgraph "前端应用 (React + Vite)"
        F["WebSocket客户端"] --> G["数据状态管理 (Zustand)"]
        G --> H["盘口热力图组件"]
        G --> I["买卖盘比例折线图组件 (Chart.js)"]
        G --> J["价格信息组件"]
    end
    
    A --> B
```

## 2. 技术描述

- **前端**：React@18 + TypeScript + Vite + TailwindCSS@3 + Zustand + Chart.js + react-chartjs-2
- **后端**：Node.js + Express + ws (WebSocket库) + axios + dotenv
- **数据来源**：聚合数据美股Level 2 API（开发阶段使用Mock数据模拟）
- **通信协议**：WebSocket (ws://)，实时双向通信

## 3. 路由定义

| 路由 | 用途 |
|-------|---------|
| / | 主界面，盘口热力图 + 折线图 |

## 4. API 与 WebSocket 数据格式

### 4.1 WebSocket 消息类型定义

```typescript
// 单个挂单档位
interface OrderBookLevel {
  price: number;      // 价格
  quantity: number;   // 挂单数量
  total: number;      // 累计数量
}

// 完整盘口数据
interface OrderBookData {
  symbol: string;              // 股票代码
  timestamp: number;           // 时间戳
  lastPrice: number;           // 最新成交价
  prevClose: number;           // 昨收价
  change: number;              // 涨跌额
  changePercent: number;       // 涨跌幅
  bids: OrderBookLevel[];      // 买盘 1-10档
  asks: OrderBookLevel[];      // 卖盘 1-10档
  totalBidQuantity: number;    // 买盘总挂单量
  totalAskQuantity: number;    // 卖盘总挂单量
}

// 买卖盘比例历史数据
interface RatioHistoryItem {
  timestamp: number;
  bidRatio: number;  // 买盘占比 0-1
  askRatio: number;  // 卖盘占比 0-1
}

// WebSocket 消息格式
interface WebSocketMessage {
  type: 'orderbook' | 'ratio_history' | 'status';
  data: OrderBookData | RatioHistoryItem[] | { connected: boolean };
}
```

### 4.2 后端配置接口（环境变量）

```
# .env
PORT=3001
WEBSOCKET_PORT=8080
JUHE_API_KEY=your_api_key
JUHE_API_URL=https://stock.api.juhe.cn/stock/uslevel2
MOCK_MODE=true  # 开发模式下使用Mock数据
```

## 5. 服务器架构图

```mermaid
flowchart TD
    subgraph "WebSocket 服务"
        A["ws.Server\n监听 8080 端口"] --> B["连接管理"]
        B --> C["客户端池"]
        D["数据推送调度器"] --> C
    end
    
    subgraph "行情数据层"
        E["API 轮询器\n(1s间隔)"] --> F["数据适配器"]
        F --> G["数据缓存"]
        G --> D
        H["Mock数据生成器\n(开发模式)"] --> G
    end
    
    subgraph "HTTP 服务"
        I["Express Server\n监听 3001 端口"]
        J["静态文件服务\n(前端构建产物)"]
        K["健康检查接口 /health"]
        I --> J
        I --> K
    end
```

## 6. 项目目录结构

```
wc17/
├── server/                    # 后端服务
│   ├── src/
│   │   ├── index.js           # 服务入口
│   │   ├── websocket/         # WebSocket服务
│   │   ├── market/            # 行情数据模块
│   │   └── mock/              # Mock数据生成
│   ├── package.json
│   └── .env.example
├── client/                    # 前端应用
│   ├── src/
│   │   ├── components/        # React组件
│   │   │   ├── HeatMap.tsx    # 热力图组件
│   │   │   ├── RatioChart.tsx # 比例折线图组件
│   │   │   └── PriceInfo.tsx  # 价格信息组件
│   │   ├── store/             # Zustand状态管理
│   │   ├── hooks/             # 自定义Hooks
│   │   └── App.tsx
│   ├── package.json
│   └── vite.config.ts
└── .trae/documents/           # 项目文档
```

## 7. 关键技术点

1. **实时数据推送**：WebSocket 保持长连接，每秒推送一次盘口数据
2. **热力图渲染**：使用 CSS 渐变 + 动态宽度表示挂单量，颜色深度由挂单数量决定
3. **折线图滚动**：Chart.js 实现30秒滚动时间窗口，保持最新数据
4. **Mock数据模拟**：开发阶段无需真实API，通过模拟数据生成器模拟真实盘口波动
5. **自动重连**：前端 WebSocket 断线自动重连机制
