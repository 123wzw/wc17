import { useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler,
  Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { useOrderBookStore } from '../store/useOrderBookStore';
import { formatTime } from '../utils/format';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler,
  Legend
);

export function RatioChart() {
  const { ratioHistory, orderBook } = useOrderBookStore();

  const chartData = useMemo(() => {
    const labels = ratioHistory.map((item) => formatTime(item.timestamp));

    return {
      labels,
      datasets: [
        {
          label: '买盘占比',
          data: ratioHistory.map((item) => +(item.bidRatio * 100).toFixed(2)),
          borderColor: 'rgb(16, 185, 129)',
          backgroundColor: 'rgba(16, 185, 129, 0.15)',
          fill: true,
          tension: 0.3,
          pointRadius: 0,
          pointHoverRadius: 4,
          pointHoverBackgroundColor: 'rgb(16, 185, 129)',
          borderWidth: 2,
          order: 2,
        },
        {
          label: '卖盘占比',
          data: ratioHistory.map((item) => +(item.askRatio * 100).toFixed(2)),
          borderColor: 'rgb(239, 68, 68)',
          backgroundColor: 'rgba(239, 68, 68, 0.15)',
          fill: true,
          tension: 0.3,
          pointRadius: 0,
          pointHoverRadius: 4,
          pointHoverBackgroundColor: 'rgb(239, 68, 68)',
          borderWidth: 2,
          order: 1,
        },
      ],
    };
  }, [ratioHistory]);

  const options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 300,
        easing: 'easeOutQuart' as const,
      },
      interaction: {
        mode: 'index' as const,
        intersect: false,
      },
      plugins: {
        legend: {
          position: 'top' as const,
          labels: {
            color: '#94a3b8',
            font: {
              size: 11,
            },
            boxWidth: 12,
            padding: 16,
            usePointStyle: true,
            pointStyle: 'circle',
          },
        },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          titleColor: '#e2e8f0',
          bodyColor: '#cbd5e1',
          borderColor: '#475569',
          borderWidth: 1,
          padding: 12,
          displayColors: true,
          callbacks: {
            title: function(context: any) {
              const dataIndex = context[0]?.dataIndex;
              if (dataIndex !== undefined && ratioHistory[dataIndex]) {
                return formatTime(ratioHistory[dataIndex].timestamp);
              }
              return '';
            },
            label: function(context: any) {
              const value = context.parsed.y;
              return `${context.dataset.label}: ${value.toFixed(2)}%`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: {
            color: 'rgba(71, 85, 105, 0.25)',
            drawBorder: false,
          },
          ticks: {
            color: '#64748b',
            font: {
              size: 10,
            },
            maxRotation: 0,
            autoSkip: true,
            maxTicksLimit: 6,
          },
        },
        y: {
          min: 0,
          max: 100,
          grid: {
            color: 'rgba(71, 85, 105, 0.25)',
            drawBorder: false,
          },
          ticks: {
            color: '#64748b',
            font: {
              size: 10,
            },
            stepSize: 25,
            callback: function(value: any) {
              return value + '%';
            },
          },
        },
      },
    }),
    [ratioHistory]
  );

  const currentRatio = useMemo(() => {
    if (!orderBook) return null;
    const total = orderBook.totalBidQuantity + orderBook.totalAskQuantity;
    if (total === 0) return { bid: 50, ask: 50 };
    return {
      bid: ((orderBook.totalBidQuantity / total) * 100).toFixed(1),
      ask: ((orderBook.totalAskQuantity / total) * 100).toFixed(1),
    };
  }, [orderBook]);

  return (
    <div className="flex flex-col bg-dark-900 rounded-xl border border-dark-700 overflow-hidden">
      <div className="px-4 py-3 border-b border-dark-700 bg-dark-800/50">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">买卖盘比例</h2>
          <span className="text-xs text-dark-500">30秒滚动窗口</span>
        </div>
      </div>

      {currentRatio && (
        <div className="px-4 py-3 border-b border-dark-700 bg-dark-800/30">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-bid-500"></div>
              <span className="text-sm text-dark-300">买盘占比</span>
              <span className="text-xl font-mono font-bold text-bid-400">
                {currentRatio.bid}%
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-mono font-bold text-ask-400">
                {currentRatio.ask}%
              </span>
              <span className="text-sm text-dark-300">卖盘占比</span>
              <div className="w-3 h-3 rounded-full bg-ask-500"></div>
            </div>
          </div>
          <div className="h-2 rounded-full bg-dark-700 overflow-hidden flex">
            <div
              className="h-full bg-gradient-to-r from-bid-600 to-bid-500 transition-all duration-500"
              style={{ width: `${currentRatio.bid}%` }}
            ></div>
            <div
              className="h-full bg-gradient-to-r from-ask-500 to-ask-600 transition-all duration-500"
              style={{ width: `${currentRatio.ask}%` }}
            ></div>
          </div>
        </div>
      )}

      <div className="p-4 h-64">
        {ratioHistory.length > 0 ? (
          <Line data={chartData} options={options} />
        ) : (
          <div className="h-full flex items-center justify-center text-dark-500 animate-pulse">
            等待历史数据...
          </div>
        )}
      </div>
    </div>
  );
}
