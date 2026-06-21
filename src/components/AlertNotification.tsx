import { useEffect, useState } from 'react';
import { AlertTriangle, X, TrendingUp, TrendingDown } from 'lucide-react';
import { useOrderBookStore } from '../store/useOrderBookStore';
import type { LargeOrderAlert } from '../../shared/types';
import { formatTime } from '../utils/format';
import { cn } from '../lib/utils';

const AUTO_DISMISS_MS = 8000;

interface AlertPopupProps {
  alert: LargeOrderAlert;
  onDismiss: (id: string) => void;
}

function AlertPopup({ alert, onDismiss }: AlertPopupProps) {
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
    
    const timer = setTimeout(() => {
      setExiting(true);
      setTimeout(() => onDismiss(alert.id), 400);
    }, AUTO_DISMISS_MS);

    return () => clearTimeout(timer);
  }, [alert.id, onDismiss]);

  const isBid = alert.side === 'bid';

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border-2 shadow-2xl transition-all duration-400",
        "max-w-sm",
        isBid ? "border-bid-500 bg-dark-900" : "border-ask-500 bg-dark-900",
        visible && !exiting ? "translate-x-0 opacity-100" : "translate-x-8 opacity-0",
      )}
    >
      <div className={cn(
        "absolute inset-0 opacity-10",
        isBid ? "bg-bid-500" : "bg-ask-500"
      )} />
      
      <div className="relative p-4">
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className={cn(
              "flex items-center justify-center w-8 h-8 rounded-lg",
              isBid ? "bg-bid-500/20" : "bg-ask-500/20"
            )}>
              <AlertTriangle className={cn(
                "w-5 h-5",
                isBid ? "text-bid-400" : "text-ask-400"
              )} />
            </div>
            <div>
              <div className="text-sm font-bold text-white">大单预警</div>
              <div className="text-xs text-dark-400">{alert.symbol}</div>
            </div>
          </div>
          <button
            onClick={() => {
              setExiting(true);
              setTimeout(() => onDismiss(alert.id), 300);
            }}
            className="text-dark-500 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2">
            {isBid ? (
              <TrendingUp className="w-4 h-4 text-bid-400" />
            ) : (
              <TrendingDown className="w-4 h-4 text-ask-400" />
            )}
            <span className={cn(
              "text-sm font-medium",
              isBid ? "text-bid-400" : "text-ask-400"
            )}>
              {isBid ? '买盘大单' : '卖盘大单'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
            <div className="text-dark-500">价格</div>
            <div className="font-mono text-white text-right">${alert.price.toFixed(2)}</div>
            
            <div className="text-dark-500">挂单量</div>
            <div className={cn(
              "font-mono text-right font-semibold",
              isBid ? "text-bid-400" : "text-ask-400"
            )}>
              {alert.quantity.toLocaleString()}
            </div>
            
            <div className="text-dark-500">平均量</div>
            <div className="font-mono text-dark-300 text-right">{alert.avgQuantity.toLocaleString()}</div>
            
            <div className="text-dark-500">倍数</div>
            <div className="font-mono text-gold-400 text-right font-bold">
              {alert.multiplier}x
            </div>
          </div>
        </div>

        <div className="mt-2 pt-2 border-t border-dark-700 flex items-center justify-between text-xs text-dark-500">
          <span>档位 {alert.levelIndex + 1}</span>
          <span>{formatTime(alert.timestamp)}</span>
        </div>
      </div>

      <div className="h-1 bg-dark-800">
        <div
          className={cn(
            "h-full transition-all ease-linear",
            isBid ? "bg-bid-500" : "bg-ask-500"
          )}
          style={{
            width: '100%',
            animation: `shrink ${AUTO_DISMISS_MS}ms linear forwards`,
          }}
        />
      </div>
    </div>
  );
}

export function AlertNotification() {
  const { alerts, activeAlertIds, dismissAlert, alertEnabled } = useOrderBookStore();

  if (!alertEnabled) return null;

  const activeAlerts = alerts.filter(a => activeAlertIds.has(a.id)).slice(0, 3);

  if (activeAlerts.length === 0) return null;

  return (
    <div className="fixed top-20 right-6 z-[100] flex flex-col gap-3 pointer-events-none">
      <style>{`
        @keyframes shrink {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
      {activeAlerts.map(alert => (
        <div key={alert.id} className="pointer-events-auto">
          <AlertPopup alert={alert} onDismiss={dismissAlert} />
        </div>
      ))}
    </div>
  );
}

export function AlertHistory() {
  const { alerts, alertEnabled, clearAlerts, setAlertEnabled } = useOrderBookStore();

  return (
    <div className="bg-dark-900 rounded-xl border border-dark-700 overflow-hidden">
      <div className="px-4 py-3 border-b border-dark-700 bg-dark-800/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-gold-500" />
            <h2 className="text-lg font-semibold text-white">大单预警</h2>
            {alerts.length > 0 && (
              <span className="px-1.5 py-0.5 text-xs rounded-full bg-ask-500/20 text-ask-400 font-mono">
                {alerts.length}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <span className="text-xs text-dark-400">启用</span>
              <div 
                className={cn(
                  "w-9 h-5 rounded-full transition-colors relative cursor-pointer",
                  alertEnabled ? "bg-bid-500" : "bg-dark-600"
                )}
                onClick={() => setAlertEnabled(!alertEnabled)}
              >
                <div className={cn(
                  "absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform",
                  alertEnabled ? "translate-x-4" : "translate-x-0.5"
                )} />
              </div>
            </label>
            {alerts.length > 0 && (
              <button
                onClick={clearAlerts}
                className="text-xs text-dark-500 hover:text-dark-300 transition-colors"
              >
                清空
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-h-60 overflow-y-auto">
        {alerts.length === 0 ? (
          <div className="px-4 py-6 text-center text-xs text-dark-600">
            暂无预警 · 等待大单异动...
          </div>
        ) : (
          <div className="divide-y divide-dark-700/50">
            {alerts.map(alert => (
              <div
                key={alert.id}
                className={cn(
                  "px-4 py-2.5 flex items-center justify-between",
                  "hover:bg-dark-800/50 transition-colors"
                )}
              >
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-1.5 h-8 rounded-full",
                    alert.side === 'bid' ? "bg-bid-500" : "bg-ask-500"
                  )} />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-white">{alert.symbol}</span>
                      <span className={cn(
                        "text-xs font-mono",
                        alert.side === 'bid' ? "text-bid-400" : "text-ask-400"
                      )}>
                        ${alert.price.toFixed(2)}
                      </span>
                      <span className="px-1 py-0.5 text-xs rounded bg-gold-500/20 text-gold-400 font-mono font-semibold">
                        {alert.multiplier}x
                      </span>
                    </div>
                    <div className="text-xs text-dark-500 font-mono">
                      {alert.quantity.toLocaleString()} 股 · 档位{alert.levelIndex + 1}
                    </div>
                  </div>
                </div>
                <span className="text-xs text-dark-600 font-mono">
                  {formatTime(alert.timestamp)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}