import { useMemo } from 'react';
import { TrendingUp, TrendingDown, Activity, BarChart3 } from 'lucide-react';
import { useOrderBookStore } from '../store/useOrderBookStore';
import { cn } from '../lib/utils';

export function PriceInfo() {
  const { orderBook, isConnected, lastUpdateTime, status } = useOrderBookStore();

  const updateInterval = useMemo(() => {
    if (!lastUpdateTime) return '--';
    const elapsed = Date.now() - lastUpdateTime;
    return `${elapsed}ms`;
  }, [lastUpdateTime, orderBook]);

  if (!orderBook) {
    return (
      <div className="bg-dark-900 rounded-xl border border-dark-700 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-dark-800 rounded w-1/3"></div>
          <div className="h-12 bg-dark-800 rounded w-1/2"></div>
          <div className="h-6 bg-dark-800 rounded w-1/4"></div>
        </div>
      </div>
    );
  }

  const isPositive = orderBook.change >= 0;

  return (
    <div className="bg-dark-900 rounded-xl border border-dark-700 overflow-hidden">
      <div className="px-6 py-4 border-b border-dark-700 bg-dark-800/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-gold-500" />
              <span className="text-xl font-bold text-white">{orderBook.symbol}</span>
            </div>
            <span className="px-2 py-0.5 text-xs rounded bg-dark-700 text-dark-300">
              纳斯达克
            </span>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className={cn(
                "w-2 h-2 rounded-full",
                isConnected ? "bg-bid-500 animate-pulse" : "bg-ask-500"
              )}></div>
              <span className="text-xs text-dark-400">
                {isConnected ? '已连接' : '断开连接'}
              </span>
            </div>
            {status?.clients !== undefined && (
              <span className="text-xs text-dark-500">
                在线: {status.clients}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="p-6">
        <div className="flex items-end gap-4 mb-4">
          <div>
            <div className="text-4xl font-mono font-bold text-white mb-1">
              ${orderBook.lastPrice.toFixed(2)}
            </div>
            <div className={cn(
              "flex items-center gap-2 text-lg font-mono",
              isPositive ? "text-bid-400" : "text-ask-400"
            )}>
              {isPositive ? (
                <TrendingUp className="w-5 h-5" />
              ) : (
                <TrendingDown className="w-5 h-5" />
              )}
              <span>
                {isPositive ? '+' : ''}{orderBook.change.toFixed(2)}
                {' '}
                ({isPositive ? '+' : ''}{orderBook.changePercent.toFixed(2)}%)
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-dark-700">
          <div>
            <div className="text-xs text-dark-500 mb-1">昨收价</div>
            <div className="font-mono text-white">
              ${orderBook.prevClose.toFixed(2)}
            </div>
          </div>
          <div>
            <div className="text-xs text-dark-500 mb-1">涨跌额</div>
            <div className={cn(
              "font-mono",
              isPositive ? "text-bid-400" : "text-ask-400"
            )}>
              {isPositive ? '+' : ''}{orderBook.change.toFixed(2)}
            </div>
          </div>
          <div>
            <div className="text-xs text-dark-500 mb-1">买盘总量</div>
            <div className="font-mono text-bid-400">
              {orderBook.totalBidQuantity.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-dark-500 mb-1">卖盘总量</div>
            <div className="font-mono text-ask-400">
              {orderBook.totalAskQuantity.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-dark-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-dark-500" />
            <span className="text-xs text-dark-500">
              数据延迟: <span className="text-dark-300">{updateInterval}</span>
            </span>
          </div>
          <span className="text-xs text-dark-600">
            {new Date(orderBook.timestamp).toLocaleTimeString('zh-CN', { hour12: false })}
          </span>
        </div>
      </div>
    </div>
  );
}
