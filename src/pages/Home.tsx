import { HeatMap } from '../components/HeatMap';
import { RatioChart } from '../components/RatioChart';
import { PriceInfo } from '../components/PriceInfo';
import { AlertNotification, AlertHistory } from '../components/AlertNotification';
import { SymbolFilter } from '../components/SymbolFilter';
import { useWebSocket } from '../hooks/useWebSocket';

export default function Home() {
  useWebSocket();

  return (
    <div className="min-h-screen bg-dark-950 text-white">
      <header className="border-b border-dark-800 bg-dark-900/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-[1800px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold-500 to-gold-600 flex items-center justify-center shadow-lg shadow-gold-500/20">
                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-white to-dark-300 bg-clip-text text-transparent">
                  Level 2 盘口深度
                </h1>
                <p className="text-xs text-dark-500">实时美股盘口数据可视化 · 大单预警</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-xs text-dark-500">数据来源</div>
                <div className="text-sm text-dark-300">WebSocket 实时推送</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <AlertNotification />

      <main className="max-w-[1800px] mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 flex flex-col gap-6">
            <HeatMap />
          </div>

          <div className="lg:col-span-2 flex flex-col gap-6">
            <SymbolFilter />
            <PriceInfo />
            <RatioChart />
            <AlertHistory />
            
            <div className="bg-dark-900 rounded-xl border border-dark-700 p-4">
              <h3 className="text-sm font-semibold text-white mb-3">图例说明</h3>
              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded bg-gradient-to-r from-bid-900/40 to-bid-500/80"></div>
                  <span className="text-dark-400">买盘挂单 - 颜色越深挂单量越大</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded bg-gradient-to-l from-ask-900/40 to-ask-500/80"></div>
                  <span className="text-dark-400">卖盘挂单 - 颜色越深挂单量越大</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded bg-gold-500"></div>
                  <span className="text-dark-400">买一/卖一 关键价位</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded border-2 border-l-4 border-l-red-500 border-red-500/50"></div>
                  <span className="text-dark-400">大单预警 - 挂单量超均值5倍</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-2 rounded-full bg-dark-700 overflow-hidden flex">
                    <div className="w-1/2 h-full bg-bid-500"></div>
                    <div className="w-1/2 h-full bg-ask-500"></div>
                  </div>
                  <span className="text-dark-400">买卖盘力量对比</span>
                </div>
              </div>
            </div>

            <div className="bg-dark-900/50 rounded-xl border border-dark-800 p-4">
              <div className="text-xs text-dark-500">
                <p className="mb-2">💡 <span className="text-dark-400">使用提示:</span></p>
                <ul className="space-y-1 text-dark-500">
                  <li>• 鼠标悬停在挂单行上可查看详细数据</li>
                  <li>• 买盘绿色系，卖盘红色系</li>
                  <li>• 热力条宽度和颜色深度代表挂单量大小</li>
                  <li>• 折线图显示最近30秒买卖盘比例变化</li>
                  <li>• 大单预警自动弹出通知，盘口用红色边框标出</li>
                  <li>• 在监控股票筛选器中添加/移除关注的代码</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-dark-800 mt-8">
        <div className="max-w-[1800px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between text-xs text-dark-600">
            <span>Level 2 盘口深度可视化工具 © 2024</span>
            <span>数据每秒更新 | 支持自动重连 | 大单预警</span>
          </div>
        </div>
      </footer>
    </div>
  );
}