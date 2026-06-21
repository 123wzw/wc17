export interface OrderBookLevel {
  price: number;
  quantity: number;
  total: number;
}

export interface OrderBookData {
  symbol: string;
  timestamp: number;
  lastPrice: number;
  prevClose: number;
  change: number;
  changePercent: number;
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
  totalBidQuantity: number;
  totalAskQuantity: number;
}

export interface RatioHistoryItem {
  timestamp: number;
  bidRatio: number;
  askRatio: number;
}

export interface LargeOrderAlert {
  id: string;
  symbol: string;
  timestamp: number;
  price: number;
  quantity: number;
  avgQuantity: number;
  multiplier: number;
  side: 'bid' | 'ask';
  levelIndex: number;
}

export type WebSocketMessageType = 'orderbook' | 'ratio_history' | 'status' | 'snapshot' | 'pong' | 'large_order_alert';

export interface WebSocketMessage<T = unknown> {
  type: WebSocketMessageType;
  data: T;
}

export interface StatusData {
  connected: boolean;
  clients?: number;
}

export interface SnapshotData {
  orderBook: OrderBookData;
  ratioHistory: RatioHistoryItem[];
}

export type WebSocketMessageBatch = WebSocketMessage[];
