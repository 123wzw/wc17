import axios from 'axios';
import { generateMockOrderBook } from '../mock/orderBookGenerator';
import type { OrderBookData } from '../../shared/types';

const MOCK_MODE = process.env.MOCK_MODE !== 'false';
const JUHE_API_KEY = process.env.JUHE_API_KEY || '';
const JUHE_API_URL = process.env.JUHE_API_URL || 'https://stock.api.juhe.cn/stock/uslevel2';

async function fetchFromAPI(symbol: string): Promise<OrderBookData | null> {
  try {
    const response = await axios.get(JUHE_API_URL, {
      params: {
        key: JUHE_API_KEY,
        symbol,
      },
      timeout: 5000,
    });

    const data = response.data;
    
    if (data.error_code !== 0) {
      console.error('API Error:', data.reason);
      return null;
    }

    return transformAPIData(data.result);
  } catch (error) {
    console.error('Fetch API error:', error);
    return null;
  }
}

function transformAPIData(apiData: any): OrderBookData {
  const bids = apiData.bids?.map((b: any, i: number, arr: any[]) => ({
    price: parseFloat(b.price),
    quantity: parseInt(b.volume),
    total: arr.slice(0, i + 1).reduce((sum: number, item: any) => sum + parseInt(item.volume), 0),
  })) || [];

  const asks = apiData.asks?.map((a: any, i: number, arr: any[]) => ({
    price: parseFloat(a.price),
    quantity: parseInt(a.volume),
    total: arr.slice(0, i + 1).reduce((sum: number, item: any) => sum + parseInt(item.volume), 0),
  })) || [];

  const lastPrice = parseFloat(apiData.lastPrice || apiData.price || 0);
  const prevClose = parseFloat(apiData.prevClose || lastPrice);
  const change = parseFloat(apiData.change || (lastPrice - prevClose).toFixed(2));
  const changePercent = parseFloat(apiData.changePercent || ((change / prevClose) * 100).toFixed(2));

  return {
    symbol: apiData.symbol || 'AAPL',
    timestamp: Date.now(),
    lastPrice,
    prevClose,
    change,
    changePercent,
    bids,
    asks,
    totalBidQuantity: bids.reduce((sum: number, b: any) => sum + b.quantity, 0),
    totalAskQuantity: asks.reduce((sum: number, a: any) => sum + a.quantity, 0),
  };
}

export async function getOrderBookData(symbol: string = 'AAPL'): Promise<OrderBookData> {
  if (MOCK_MODE || !JUHE_API_KEY) {
    return generateMockOrderBook();
  }

  const apiData = await fetchFromAPI(symbol);
  if (apiData) {
    return apiData;
  }

  return generateMockOrderBook();
}
