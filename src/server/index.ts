import { ROOM_RE } from '../shared/protocol';
import { Room } from './room';

export { Room };
export interface Env { ASSETS: Fetcher; ROOM: DurableObjectNamespace<Room> }

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/ws\/([^/]+)$/);
    if (m) {
      if (!ROOM_RE.test(m[1])) return new Response('Invalid room', { status: 400 });
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
      return env.ROOM.get(env.ROOM.idFromName(m[1])).fetch(req);
    }
    return env.ASSETS.fetch(req);
  },
} satisfies ExportedHandler<Env>;
