import { useState, useRef } from 'react';
import { Plus, X, Search } from 'lucide-react';
import { useOrderBookStore } from '../store/useOrderBookStore';
import { cn } from '../lib/utils';

const COMMON_SYMBOLS = ['AAPL', 'GOOGL', 'MSFT', 'AMZN', 'TSLA', 'NVDA', 'META', 'NFLX', 'AMD', 'BABA'];

export function SymbolFilter() {
  const { watchSymbols, addWatchSymbol, removeWatchSymbol } = useOrderBookStore();
  const [inputValue, setInputValue] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const suggestions = COMMON_SYMBOLS.filter(
    s => !watchSymbols.includes(s) && s.startsWith(inputValue.toUpperCase())
  );

  const handleAdd = (symbol: string) => {
    const trimmed = symbol.trim().toUpperCase();
    if (trimmed && !watchSymbols.includes(trimmed)) {
      addWatchSymbol(trimmed);
    }
    setInputValue('');
    setShowSuggestions(false);
    inputRef.current?.blur();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && inputValue.trim()) {
      handleAdd(inputValue);
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
      inputRef.current?.blur();
    }
  };

  return (
    <div className="bg-dark-900 rounded-xl border border-dark-700 overflow-hidden">
      <div className="px-4 py-3 border-b border-dark-700 bg-dark-800/50">
        <div className="flex items-center gap-2">
          <Search className="w-4 h-4 text-dark-400" />
          <h2 className="text-sm font-semibold text-white">监控股票</h2>
        </div>
      </div>

      <div className="p-3">
        <div className="flex flex-wrap gap-2 mb-3">
          {watchSymbols.map(symbol => (
            <span
              key={symbol}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-dark-800 border border-dark-600 text-sm font-mono text-white group"
            >
              <span className="text-gold-400 text-xs font-sans mr-0.5">●</span>
              {symbol}
              <button
                onClick={() => removeWatchSymbol(symbol)}
                className="ml-1 text-dark-500 hover:text-ask-400 transition-colors opacity-0 group-hover:opacity-100"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>

        <div className="relative">
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value.toUpperCase());
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                onKeyDown={handleKeyDown}
                placeholder="输入股票代码..."
                className="w-full px-3 py-1.5 rounded-lg bg-dark-800 border border-dark-600 text-sm font-mono text-white placeholder-dark-500 focus:outline-none focus:border-gold-500/50 transition-colors"
              />
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-dark-800 border border-dark-600 rounded-lg shadow-xl z-50 max-h-40 overflow-y-auto">
                  {suggestions.map(s => (
                    <button
                      key={s}
                      onMouseDown={() => handleAdd(s)}
                      className="w-full text-left px-3 py-1.5 text-sm font-mono text-white hover:bg-dark-700 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={() => inputValue.trim() && handleAdd(inputValue)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
                inputValue.trim()
                  ? "bg-gold-500/20 text-gold-400 hover:bg-gold-500/30"
                  : "bg-dark-800 text-dark-500 cursor-not-allowed"
              )}
              disabled={!inputValue.trim()}
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="mt-2 text-xs text-dark-600">
          添加股票代码后，仅对监控列表中的股票发出大单预警
        </div>
      </div>
    </div>
  );
}