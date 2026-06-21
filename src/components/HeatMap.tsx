import { useState, useMemo } from 'react';
import { useOrderBookStore } from '../store/useOrderBookStore';
import type { OrderBookLevel, LargeOrderAlert } from '../../shared/types';
import { cn } from '../lib/utils';

interface HeatMapRowProps {
  level: OrderBookLevel;
  maxQuantity: number;
  isBid: boolean;
  index: number;
  isTop?: boolean;
  alert?: LargeOrderAlert;
}

function HeatMapRow({ level, maxQuantity, isBid, index, isTop, alert }: HeatMapRowProps) {
  const [hovered, setHovered] = useState(false);
  
  const intensity = Math.min(level.quantity / maxQuantity, 1);
  const widthPercent = Math.max(intensity * 100, 5);
  
  const bgColor = isBid 
    ? `rgba(16, 185, 129, ${0.15 + intensity * 0.75})`
    : `rgba(239, 68, 68, ${0.15 + intensity * 0.75})`;
  
  const bgGradient = isBid
    ? `linear-gradient(to left, ${bgColor} 0%, ${bgColor} ${widthPercent}%, transparent ${widthPercent}%)`
    : `linear-gradient(to right, ${bgColor} 0%, ${bgColor} ${widthPercent}%, transparent ${widthPercent}%)`;

  const hasAlert = !!alert;

  return (
    <div
      className={cn(
        "relative h-9 flex items-center px-3 transition-all duration-200 cursor-pointer",
        "border-b border-dark-700/50",
        hovered && "bg-dark-700/30",
        isTop && "border-b-2",
        isTop && isBid && "border-bid-500/50",
        isTop && !isBid && "border-ask-500/50",
        hasAlert && "border-l-4 border-l-red-500 animate-flash",
        hasAlert && isBid && "ring-1 ring-inset ring-red-500/40",
        hasAlert && !isBid && "ring-1 ring-inset ring-red-500/40"
      )}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: bgGradient,
      }}
    >
      {hasAlert && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
      )}

      <div className="relative z-10 flex items-center justify-between w-full">
        <span className={cn(
          "font-mono text-sm font-medium",
          isBid ? "text-bid-400" : "text-ask-400",
          isTop && "text-gold-400 font-semibold",
          hasAlert && "text-white font-bold"
        )}>
          {level.price.toFixed(2)}
        </span>
        <div className="flex items-center gap-2">
          {hasAlert && (
            <span className="px-1.5 py-0.5 text-xs rounded bg-red-500/20 text-red-400 font-mono font-semibold">
              {alert!.multiplier}x
            </span>
          )}
          <span className={cn(
            "font-mono text-xs",
            isBid ? "text-bid-300" : "text-ask-300",
            hovered && "opacity-100",
            !hovered && "opacity-70",
            hasAlert && "opacity-100 text-white font-semibold"
          )}>
            {level.quantity.toLocaleString()}
          </span>
          <span className="font-mono text-xs text-dark-400 w-20 text-right">
            {level.total.toLocaleString()}
          </span>
        </div>
      </div>
      
      {hovered && (
        <div className={cn(
          "absolute z-20 px-3 py-2 rounded-lg bg-dark-800 border border-dark-600 shadow-xl",
          "text-xs whitespace-nowrap",
          isBid ? "left-full ml-2" : "right-full mr-2"
        )}>
          <div className="text-dark-300 mb-1">档位 {index + 1}</div>
          <div className="flex gap-4">
            <div>
              <span className="text-dark-400">价格: </span>
              <span className={isBid ? "text-bid-400" : "text-ask-400"}>
                ${level.price.toFixed(2)}
              </span>
            </div>
            <div>
              <span className="text-dark-400">挂单: </span>
              <span className="text-white">{level.quantity.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-dark-400">累计: </span>
              <span className="text-dark-200">{level.total.toLocaleString()}</span>
            </div>
          </div>
          {hasAlert && (
            <div className="mt-1 pt-1 border-t border-dark-600 text-red-400">
              大单预警: 均值 {alert!.avgQuantity.toLocaleString()} 的 {alert!.multiplier}x
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function HeatMap() {
  const { orderBook, alerts, activeAlertIds } = useOrderBookStore();
  
  const maxQuantity = useMemo(() => {
    if (!orderBook) return 1;
    
    const allQuantities = [
      ...orderBook.bids.map(b => b.quantity),
      ...orderBook.asks.map(a => a.quantity)
    ];
    
    return Math.max(...allQuantities, 1);
  }, [orderBook]);

  const activeAlerts = useMemo(() => {
    return alerts.filter(a => activeAlertIds.has(a.id));
  }, [alerts, activeAlertIds]);

  const bidAlertMap = useMemo(() => {
    const map = new Map<number, LargeOrderAlert>();
    for (const alert of activeAlerts) {
      if (alert.side === 'bid') {
        map.set(alert.levelIndex, alert);
      }
    }
    return map;
  }, [activeAlerts]);

  const askAlertMap = useMemo(() => {
    const map = new Map<number, LargeOrderAlert>();
    for (const alert of activeAlerts) {
      if (alert.side === 'ask') {
        map.set(alert.levelIndex, alert);
      }
    }
    return map;
  }, [activeAlerts]);

  if (!orderBook) {
    return (
      <div className="flex-1 flex items-center justify-center bg-dark-900 rounded-xl">
        <div className="text-dark-500 animate-pulse">等待连接...</div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-dark-900 rounded-xl border border-dark-700 overflow-hidden">
      <div className="px-4 py-3 border-b border-dark-700 bg-dark-800/50">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">盘口深度</h2>
          <div className="flex gap-6 text-xs">
            <span className="text-dark-400">
              买盘总量: <span className="text-bid-400 font-mono">{orderBook.totalBidQuantity.toLocaleString()}</span>
            </span>
            <span className="text-dark-400">
              卖盘总量: <span className="text-ask-400 font-mono">{orderBook.totalAskQuantity.toLocaleString()}</span>
            </span>
            {activeAlerts.length > 0 && (
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                <span className="text-red-400 font-mono">{activeAlerts.length} 大单</span>
              </span>
            )}
          </div>
        </div>
      </div>
      
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="grid grid-cols-3 px-4 py-2 text-xs text-dark-500 bg-dark-800/30 border-b border-dark-700">
          <span>价格</span>
          <span className="text-center">挂单量</span>
          <span className="text-right">累计量</span>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          <div className="flex flex-col">
            <div className="text-xs text-dark-500 px-4 py-1 bg-ask-900/20 border-b border-ask-900/30">
              卖盘
            </div>
            {[...orderBook.asks].reverse().map((ask, idx, arr) => (
              <HeatMapRow
                key={`ask-${ask.price}-${idx}`}
                level={ask}
                maxQuantity={maxQuantity}
                isBid={false}
                index={arr.length - 1 - idx}
                isTop={idx === arr.length - 1}
                alert={askAlertMap.get(arr.length - 1 - idx)}
              />
            ))}
            
            <div className="px-4 py-2 bg-dark-800 border-y border-dark-600">
              <div className="flex items-center justify-center gap-3">
                <span className={`text-2xl font-mono font-bold ${
                  orderBook.change >= 0 ? 'text-bid-400' : 'text-ask-400'
                }`}>
                  ${orderBook.lastPrice.toFixed(2)}
                </span>
                <span className={`text-sm font-mono ${
                  orderBook.change >= 0 ? 'text-bid-500' : 'text-ask-500'
                }`}>
                  {orderBook.change >= 0 ? '↑' : '↓'} {orderBook.changePercent.toFixed(2)}%
                </span>
              </div>
            </div>
            
            <div className="text-xs text-dark-500 px-4 py-1 bg-bid-900/20 border-b border-bid-900/30">
              买盘
            </div>
            {[...orderBook.bids].reverse().map((bid, idx, arr) => (
              <HeatMapRow
                key={`bid-${bid.price}-${idx}`}
                level={bid}
                maxQuantity={maxQuantity}
                isBid={true}
                index={arr.length - 1 - idx}
                isTop={idx === 0}
                alert={bidAlertMap.get(arr.length - 1 - idx)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}