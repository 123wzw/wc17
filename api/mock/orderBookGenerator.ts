import type { OrderBookData, OrderBookLevel } from '../../shared/types';

const BASE_PRICE = 185.50;
const SYMBOL = 'AAPL';

function generateOrderBookLevels(
  basePrice: number,
  isBid: boolean,
  count: number = 10
): OrderBookLevel[] {
  const levels: OrderBookLevel[] = [];
  let total = 0;
  const tickSize = 0.01;
  
  for (let i = 0; i < count; i++) {
    const priceOffset = (i + 1) * tickSize * (Math.random() * 0.5 + 0.75);
    const price = isBid 
      ? +(basePrice - priceOffset).toFixed(2)
      : +(basePrice + priceOffset).toFixed(2);
    
    const baseQuantity = Math.floor(Math.random() * 5000) + 1000;
    const spikeFactor = Math.random() > 0.80 ? Math.random() * 8 + 4 : 1;
    const quantity = Math.floor(baseQuantity * spikeFactor);
    
    total += quantity;
    levels.push({ price, quantity, total });
  }
  
  return levels;
}

let lastPrice = BASE_PRICE;
let prevClose = BASE_PRICE;

export function generateMockOrderBook(): OrderBookData {
  const priceChange = (Math.random() - 0.5) * 0.3;
  lastPrice = +(lastPrice + priceChange).toFixed(2);
  lastPrice = Math.max(lastPrice, 175);
  lastPrice = Math.min(lastPrice, 200);
  
  const change = +(lastPrice - prevClose).toFixed(2);
  const changePercent = +((change / prevClose) * 100).toFixed(2);
  
  const bids = generateOrderBookLevels(lastPrice, true).reverse();
  const asks = generateOrderBookLevels(lastPrice, false);
  
  const totalBidQuantity = bids.reduce((sum, level) => sum + level.quantity, 0);
  const totalAskQuantity = asks.reduce((sum, level) => sum + level.quantity, 0);
  
  return {
    symbol: SYMBOL,
    timestamp: Date.now(),
    lastPrice,
    prevClose,
    change,
    changePercent,
    bids,
    asks,
    totalBidQuantity,
    totalAskQuantity,
  };
}

export function setBasePrice(price: number): void {
  lastPrice = price;
  prevClose = price;
}
