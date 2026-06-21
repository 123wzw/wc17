import { create } from 'zustand';
import type { OrderBookData, RatioHistoryItem, StatusData, LargeOrderAlert } from '../../shared/types';

const MAX_ALERTS = 50;

interface OrderBookState {
  orderBook: OrderBookData | null;
  ratioHistory: RatioHistoryItem[];
  status: StatusData | null;
  isConnected: boolean;
  lastUpdateTime: number;
  alerts: LargeOrderAlert[];
  activeAlertIds: Set<string>;
  watchSymbols: string[];
  alertEnabled: boolean;
  setOrderBook: (data: OrderBookData) => void;
  setRatioHistory: (data: RatioHistoryItem[]) => void;
  setStatus: (data: StatusData) => void;
  setConnected: (connected: boolean) => void;
  addAlert: (alert: LargeOrderAlert) => void;
  dismissAlert: (id: string) => void;
  clearAlerts: () => void;
  setActiveAlerts: (ids: Set<string>) => void;
  setWatchSymbols: (symbols: string[]) => void;
  addWatchSymbol: (symbol: string) => void;
  removeWatchSymbol: (symbol: string) => void;
  setAlertEnabled: (enabled: boolean) => void;
}

export const useOrderBookStore = create<OrderBookState>((set) => ({
  orderBook: null,
  ratioHistory: [],
  status: null,
  isConnected: false,
  lastUpdateTime: 0,
  alerts: [],
  activeAlertIds: new Set<string>(),
  watchSymbols: ['AAPL'],
  alertEnabled: true,
  setOrderBook: (data) => set({ orderBook: data, lastUpdateTime: Date.now() }),
  setRatioHistory: (data) => set({ ratioHistory: data }),
  setStatus: (data) => set({ status: data }),
  setConnected: (connected) => set({ isConnected: connected }),
  addAlert: (alert) => set((state) => {
    if (state.alerts.some(a => a.id === alert.id)) return state;
    const newAlerts = [alert, ...state.alerts].slice(0, MAX_ALERTS);
    const newActiveIds = new Set(state.activeAlertIds);
    newActiveIds.add(alert.id);
    return { alerts: newAlerts, activeAlertIds: newActiveIds };
  }),
  dismissAlert: (id) => set((state) => {
    const newActiveIds = new Set(state.activeAlertIds);
    newActiveIds.delete(id);
    return { activeAlertIds: newActiveIds };
  }),
  clearAlerts: () => set({ alerts: [], activeAlertIds: new Set() }),
  setActiveAlerts: (ids) => set({ activeAlertIds: ids }),
  setWatchSymbols: (symbols) => set({ watchSymbols: symbols }),
  addWatchSymbol: (symbol) => set((state) => {
    if (state.watchSymbols.includes(symbol)) return state;
    return { watchSymbols: [...state.watchSymbols, symbol] };
  }),
  removeWatchSymbol: (symbol) => set((state) => ({
    watchSymbols: state.watchSymbols.filter(s => s !== symbol),
  })),
  setAlertEnabled: (enabled) => set({ alertEnabled: enabled }),
}));
