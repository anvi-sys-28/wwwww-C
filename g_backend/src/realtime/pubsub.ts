import { redisPublisher, redisSubscriber } from '../redis.js';

type Handler = (message: string) => void;

/**
 * Reference-counted fan-out over the single shared Redis subscriber connection.
 * Each SSE client registers a handler; the Redis channel is only unsubscribed
 * when the last listener for it goes away.
 */
const handlers = new Map<string, Set<Handler>>();
let wired = false;

function wire(): void {
  if (wired) return;
  wired = true;
  redisSubscriber.on('message', (channel: string, message: string) => {
    const set = handlers.get(channel);
    if (!set) return;
    for (const handler of set) {
      try {
        handler(message);
      } catch (err: any) {
        console.warn(`[PubSub] Handler error on ${channel}:`, err.message);
      }
    }
  });
}

export async function subscribe(channel: string, handler: Handler): Promise<() => Promise<void>> {
  wire();
  let set = handlers.get(channel);
  if (!set) {
    set = new Set();
    handlers.set(channel, set);
    try {
      await redisSubscriber.subscribe(channel);
    } catch (err: any) {
      console.warn(`[PubSub] Subscribe to ${channel} failed:`, err.message);
    }
  }
  set.add(handler);

  return async () => {
    const current = handlers.get(channel);
    if (!current) return;
    current.delete(handler);
    if (current.size === 0) {
      handlers.delete(channel);
      await redisSubscriber.unsubscribe(channel).catch(() => {});
    }
  };
}

export async function publish(channel: string, payload: unknown): Promise<void> {
  try {
    await redisPublisher.publish(channel, typeof payload === 'string' ? payload : JSON.stringify(payload));
  } catch (err: any) {
    console.warn(`[PubSub] Publish to ${channel} failed:`, err.message);
  }
}
