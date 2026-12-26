import { RE_SALA } from '../compartido/protocolo';
import { Sala } from './sala';

export { Sala };
export interface Env { ASSETS: Fetcher; SALA: DurableObjectNamespace<Sala> }

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/ws\/([^/]+)$/);
    if (m) {
      if (!RE_SALA.test(m[1])) return new Response('Sala inválida', { status: 400 });
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('Se esperaba un WebSocket', { status: 426 });
      return env.SALA.get(env.SALA.idFromName(m[1])).fetch(req);
    }
    return env.ASSETS.fetch(req);
  },
} satisfies ExportedHandler<Env>;
