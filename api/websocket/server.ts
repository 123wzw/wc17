import { WebSocketServer, WebSocket } from 'ws';
import http from 'http';
import type { OrderBookData, RatioHistoryItem, LargeOrderAlert, WebSocketMessage } from '../../shared/types';

const PUSH_INTERVAL = 1000;
const RATIO_HISTORY_WINDOW = 30;
const HEARTBEAT_INTERVAL = 15000;
const LARGE_ORDER_WINDOW = 30;
const LARGE_ORDER_MULTIPLIER = 5;

interface ClientData {
  ws: WebSocket;
  isAlive: boolean;
  sendQueue: string[];
  isSending: boolean;
}

interface SnapshotData {
  orderBook: OrderBookData;
  ratioHistory: RatioHistoryItem[];
}

interface QuantityRecord {
  timestamp: number;
  totalBidQuantity: number;
  totalAskQuantity: number;
  bids: { price: number; quantity: number }[];
  asks: { price: number; quantity: number }[];
}

export class OrderBookWebSocketServer {
  private wss: WebSocketServer;
  private clients: Map<string, ClientData> = new Map();
  private pushTimer: NodeJS.Timeout | null = null;
  private heartbeatTimer: NodeJS.Timeout | null = null;
  private ratioHistory: RatioHistoryItem[] = [];
  private currentOrderBook: OrderBookData | null = null;
  private getDataCallback: () => Promise<OrderBookData>;
  private clientIdCounter = 0;
  private quantityHistory: QuantityRecord[] = [];
  private alertIdCounter = 0;
  private readonly alertPrefix = `a${Date.now().toString(36)}_`;

  constructor(server: http.Server, getDataCallback: () => Promise<OrderBookData>) {
    this.wss = new WebSocketServer({ 
      server, 
      path: '/ws',
      perMessageDeflate: false,
      maxPayload: 1024 * 1024,
    });
    this.getDataCallback = getDataCallback;
    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.wss.on('connection', (ws: WebSocket) => {
      const clientId = `client_${++this.clientIdCounter}`;
      console.log(`Client connected: ${clientId}, total: ${this.clients.size + 1}`);
      
      const clientData: ClientData = {
        ws,
        isAlive: true,
        sendQueue: [],
        isSending: false,
      };
      
      this.clients.set(clientId, clientData);

      ws.binaryType = 'arraybuffer';

      ws.on('pong', () => {
        const client = this.clients.get(clientId);
        if (client) {
          client.isAlive = true;
        }
      });

      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          if (message.type === 'ping') {
            this.sendToClient(clientId, { type: 'pong', data: { timestamp: Date.now() } });
          }
        } catch {
          // ignore malformed messages
        }
      });

      ws.on('close', (code, reason) => {
        console.log(`Client disconnected: ${clientId}, code: ${code}, reason: ${reason || 'unknown'}`);
        this.clients.delete(clientId);
      });

      ws.on('error', (error) => {
        console.error(`WebSocket error for ${clientId}:`, error.message);
        ws.terminate();
        this.clients.delete(clientId);
      });

      if (this.currentOrderBook) {
        this.sendSnapshot(clientId);
      }
    });

    this.wss.on('error', (error) => {
      console.error('WebSocket server error:', error);
    });

    this.wss.on('close', () => {
      console.log('WebSocket server closed');
    });
  }

  private sendSnapshot(clientId: string): void {
    if (!this.currentOrderBook) return;
    
    const snapshot: WebSocketMessage<SnapshotData> = {
      type: 'snapshot',
      data: {
        orderBook: this.currentOrderBook,
        ratioHistory: [...this.ratioHistory],
      },
    };
    
    this.sendToClient(clientId, snapshot);
  }

  private sendToClient(clientId: string, message: WebSocketMessage): void {
    const client = this.clients.get(clientId);
    if (!client || client.ws.readyState !== WebSocket.OPEN) {
      return;
    }

    const messageStr = JSON.stringify(message);
    client.sendQueue.push(messageStr);
    this.flushSendQueue(clientId);
  }

  private flushSendQueue(clientId: string): void {
    const client = this.clients.get(clientId);
    if (!client || client.isSending || client.sendQueue.length === 0) {
      return;
    }

    client.isSending = true;
    
    const combinedMessage = client.sendQueue.length === 1 
      ? client.sendQueue[0] 
      : `[${client.sendQueue.join(',')}]`;
    
    client.sendQueue = [];

    client.ws.send(combinedMessage, (err) => {
      client.isSending = false;
      
      if (err) {
        console.error(`Send error for ${clientId}:`, err.message);
        client.ws.terminate();
        this.clients.delete(clientId);
        return;
      }

      if (client.sendQueue.length > 0) {
        setImmediate(() => this.flushSendQueue(clientId));
      }
    });
  }

  private broadcast(message: WebSocketMessage): void {
    const messageStr = JSON.stringify(message);
    
    this.clients.forEach((client, clientId) => {
      if (client.ws.readyState === WebSocket.OPEN) {
        client.sendQueue.push(messageStr);
        this.flushSendQueue(clientId);
      }
    });
  }

  private broadcastCombined(messages: WebSocketMessage[]): void {
    const combinedStr = `[${messages.map(m => JSON.stringify(m)).join(',')}]`;
    
    this.clients.forEach((client, clientId) => {
      if (client.ws.readyState === WebSocket.OPEN) {
        client.sendQueue.push(combinedStr);
        this.flushSendQueue(clientId);
      }
    });
  }

  private updateRatioHistory(orderBook: OrderBookData): void {
    const total = orderBook.totalBidQuantity + orderBook.totalAskQuantity;
    const bidRatio = total > 0 ? orderBook.totalBidQuantity / total : 0.5;
    const askRatio = total > 0 ? orderBook.totalAskQuantity / total : 0.5;

    this.ratioHistory.push({
      timestamp: orderBook.timestamp,
      bidRatio,
      askRatio,
    });

    if (this.ratioHistory.length > RATIO_HISTORY_WINDOW) {
      this.ratioHistory.shift();
    }
  }

  private detectLargeOrders(orderBook: OrderBookData): LargeOrderAlert[] {
    const now = orderBook.timestamp;
    
    this.quantityHistory.push({
      timestamp: now,
      totalBidQuantity: orderBook.totalBidQuantity,
      totalAskQuantity: orderBook.totalAskQuantity,
      bids: orderBook.bids.map(b => ({ price: b.price, quantity: b.quantity })),
      asks: orderBook.asks.map(a => ({ price: a.price, quantity: a.quantity })),
    });

    this.quantityHistory = this.quantityHistory.filter(
      r => now - r.timestamp <= LARGE_ORDER_WINDOW * 1000
    );

    if (this.quantityHistory.length < 5) {
      return [];
    }

    const alerts: LargeOrderAlert[] = [];

    const avgBidQty = this.quantityHistory.reduce((s, r) => s + r.totalBidQuantity, 0) / this.quantityHistory.length;
    const avgAskQty = this.quantityHistory.reduce((s, r) => s + r.totalAskQuantity, 0) / this.quantityHistory.length;

    const avgPerLevelBid = avgBidQty / 10;
    const avgPerLevelAsk = avgAskQty / 10;

    for (let i = 0; i < orderBook.bids.length; i++) {
      const level = orderBook.bids[i];
      if (level.quantity > avgPerLevelBid * LARGE_ORDER_MULTIPLIER) {
        alerts.push({
          id: `${this.alertPrefix}${++this.alertIdCounter}`,
          symbol: orderBook.symbol,
          timestamp: now,
          price: level.price,
          quantity: level.quantity,
          avgQuantity: Math.round(avgPerLevelBid),
          multiplier: +(level.quantity / avgPerLevelBid).toFixed(1),
          side: 'bid',
          levelIndex: i,
        });
      }
    }

    for (let i = 0; i < orderBook.asks.length; i++) {
      const level = orderBook.asks[i];
      if (level.quantity > avgPerLevelAsk * LARGE_ORDER_MULTIPLIER) {
        alerts.push({
          id: `${this.alertPrefix}${++this.alertIdCounter}`,
          symbol: orderBook.symbol,
          timestamp: now,
          price: level.price,
          quantity: level.quantity,
          avgQuantity: Math.round(avgPerLevelAsk),
          multiplier: +(level.quantity / avgPerLevelAsk).toFixed(1),
          side: 'ask',
          levelIndex: i,
        });
      }
    }

    return alerts;
  }

  private async pushData(): Promise<void> {
    try {
      const orderBook = await this.getDataCallback();
      
      this.currentOrderBook = orderBook;
      this.updateRatioHistory(orderBook);

      const messages: WebSocketMessage[] = [
        { type: 'orderbook', data: orderBook },
        { type: 'ratio_history', data: [...this.ratioHistory] },
      ];

      const alerts = this.detectLargeOrders(orderBook);
      for (const alert of alerts) {
        messages.push({ type: 'large_order_alert', data: alert });
      }

      this.broadcastCombined(messages);
    } catch (error) {
      console.error('Error pushing data:', error);
    }
  }

  private startHeartbeat(): void {
    this.heartbeatTimer = setInterval(() => {
      const deadClients: string[] = [];
      
      this.clients.forEach((client, clientId) => {
        if (!client.isAlive) {
          deadClients.push(clientId);
          return;
        }
        
        client.isAlive = false;
        if (client.ws.readyState === WebSocket.OPEN) {
          try {
            client.ws.ping();
          } catch (e) {
            deadClients.push(clientId);
          }
        }
      });

      deadClients.forEach(clientId => {
        console.log(`Client ${clientId} heartbeat failed, terminating`);
        const client = this.clients.get(clientId);
        if (client) {
          client.ws.terminate();
        }
        this.clients.delete(clientId);
      });
    }, HEARTBEAT_INTERVAL);
  }

  public start(): void {
    this.startHeartbeat();
    this.pushTimer = setInterval(() => this.pushData(), PUSH_INTERVAL);
    this.pushData();
    console.log(`WebSocket server started on /ws, pushing every ${PUSH_INTERVAL}ms`);
  }

  public stop(): void {
    if (this.pushTimer) {
      clearInterval(this.pushTimer);
      this.pushTimer = null;
    }
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    
    this.clients.forEach((client) => {
      client.ws.terminate();
    });
    this.clients.clear();
    
    this.wss.close();
    console.log('WebSocket server stopped');
  }

  public getClientCount(): number {
    return this.clients.size;
  }
}
