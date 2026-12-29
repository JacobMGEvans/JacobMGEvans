import { DurableObject } from 'cloudflare:workers';

export interface PresenceUserLocation {
  id: string;
  lat: number;
  lng: number;
  name?: string;
  status?: string;
  affiliation?: string;
  lastSeen: string;
  ping?: number;
}

/**
 * Retained Durable Object class for live presence tracking on the `website` Worker.
 * Preserves compatibility with existing Durable Object namespaces deployed under tag `v2`.
 */
export class PresenceDO extends DurableObject<Env> {
  private users: Map<string, PresenceUserLocation> = new Map();
  private sessions: Map<string, WebSocket> = new Map();
  private sessionToUser: Map<string, string> = new Map();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      const entries = await ctx.storage.get<[string, PresenceUserLocation][]>('users');
      if (entries) {
        this.users = new Map(entries);
      }
    });
  }

  override async fetch(request: Request): Promise<Response> {
    if (request.headers.get('upgrade')?.toLowerCase() === 'websocket') {
      return this.handleWebSocket();
    }

    if (request.method === 'GET') {
      return Response.json(Array.from(this.users.values()));
    }

    if (request.method === 'POST') {
      try {
        const data = (await request.json()) as PresenceUserLocation;
        data.lastSeen = new Date().toISOString();
        this.users.set(data.id, data);
        await this.ctx.storage.put('users', Array.from(this.users.entries()));
        this.broadcast();
        return Response.json({ success: true });
      } catch (err) {
        return new Response(String(err), { status: 400 });
      }
    }

    return new Response('Not found', { status: 404 });
  }

  private handleWebSocket(): Response {
    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    server.accept();

    const sessionId = crypto.randomUUID();
    this.sessions.set(sessionId, server);

    server.addEventListener('message', async (evt) => {
      try {
        const parsed = JSON.parse(String(evt.data)) as Record<string, unknown>;
        if (parsed.type === 'ping') {
          const userId = String(parsed.id ?? '');
          const existing = userId ? this.users.get(userId) : undefined;
          if (existing) {
            existing.lastSeen = new Date().toISOString();
            this.users.set(userId, existing);
            await this.ctx.storage.put('users', Array.from(this.users.entries()));
          }
          return;
        }

        const data = parsed as unknown as PresenceUserLocation;
        if (!data.id) return;
        data.lastSeen = new Date().toISOString();
        this.users.set(data.id, data);

        if (!this.sessionToUser.has(sessionId)) {
          this.sessionToUser.set(sessionId, data.id);
        }

        await this.ctx.storage.put('users', Array.from(this.users.entries()));
        this.broadcast();
      } catch (err) {
        console.error('Error processing WebSocket message:', err);
      }
    });

    const cleanup = async () => {
      this.sessions.delete(sessionId);
      const userId = this.sessionToUser.get(sessionId);
      if (userId) {
        this.sessionToUser.delete(sessionId);
        if (this.users.delete(userId)) {
          await this.ctx.storage.put('users', Array.from(this.users.entries()));
          this.broadcast();
        }
      }
    };

    server.addEventListener('close', cleanup);
    server.addEventListener('error', cleanup);

    server.send(JSON.stringify(Array.from(this.users.values())));
    return new Response(null, { status: 101, webSocket: client });
  }

  private broadcast() {
    const msg = JSON.stringify(Array.from(this.users.values()));
    for (const ws of this.sessions.values()) {
      try {
        ws.send(msg);
      } catch {
        // Ignore stale WebSocket send failures during disconnect.
      }
    }
  }
}
