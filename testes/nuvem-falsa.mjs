// Servidor de mentira com as mesmas regras de servidor/supabase.sql: conta única, última mudança vence, cada um na sua pasta.
import http from 'node:http';
import { randomUUID } from 'node:crypto';
export const EMAIL = 'paul@teste.com', SENHA = 'corvo-de-teste', CHAVE = 'sb_publishable_teste';
export async function nuvemFalsa(porta) {
  const uid = randomUUID(), n = { uid, linhas: new Map(), objetos: new Map(), acessos: new Map(), renovas: new Set(), versao: 0, validade: 3600, fora: false, log: [], recusa: null, atraso: 0 };
  const novo = () => { const a = randomUUID(), r = randomUUID(); n.acessos.set(a, Date.now() + n.validade * 1000); n.renovas.add(r); return { access_token: a, refresh_token: r, expires_in: n.validade, user: { id: uid, email: EMAIL } }; };
  const srv = http.createServer(async (q, s) => {
    const pedacos = []; for await (const x of q) pedacos.push(x); const corpo = Buffer.concat(pedacos), u = new URL(q.url, 'http://x'), p = decodeURIComponent(u.pathname), cab = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization, apikey, content-type, prefer, x-client-info, cache-control', 'access-control-allow-methods': '*' };
    const fim = (c, d, t = 'application/json') => { s.writeHead(c, { ...cab, 'content-type': t }); s.end(d === undefined ? undefined : Buffer.isBuffer(d) ? d : JSON.stringify(d)); };
    if (q.method === 'OPTIONS') return fim(200); if (n.atraso) await new Promise((r) => setTimeout(r, n.atraso)); n.log.push({ m: q.method, p: p + u.search, n: corpo.length });
    if (n.fora) return fim(540, { message: 'Project paused' }); if (q.headers.apikey !== CHAVE) return fim(401, { message: 'No API key' });
    if (p === '/auth/v1/token') { const d = JSON.parse(corpo); if (u.searchParams.get('grant_type') === 'password') return d.email === EMAIL && d.password === SENHA ? fim(200, novo()) : fim(400, { error_code: 'invalid_credentials', msg: 'Invalid login credentials' }); if (!n.renovas.delete(d.refresh_token)) return fim(400, { error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' }); return fim(200, novo()); }
    const ac = (q.headers.authorization ?? '').replace('Bearer ', ''), vale = (n.acessos.get(ac) ?? 0) > Date.now(); if (p === '/auth/v1/logout') return fim(204);
    if (p === '/rest/v1/registros') {
      if (!vale) return fim(401, { code: 'PGRST301', message: 'JWT expired' });
      if (q.method === 'GET') { const desde = Number(u.searchParams.get('versao').replace('gt.', '')); return fim(200, [...n.linhas.values()].filter((x) => x.versao > desde).sort((a, b) => a.versao - b.versao).slice(0, Number(u.searchParams.get('limit')))); }
      if (q.method === 'POST') {
        const t = corpo.toString(); if (/\\u0000|\\ud[89a-f][0-9a-f]{2}/i.test(t)) return fim(400, { code: '22P05', message: 'unsupported Unicode escape sequence' }); const l = JSON.parse(t); if (n.recusa && l.some(n.recusa)) return fim(400, { message: 'recusado' });
        if (new Set(l.map((x) => `${x.tipo}/${x.id}`)).size !== l.length) return fim(500, { message: 'ON CONFLICT cannot affect row a second time' });
        for (const x of l) { if (x.dono !== uid) return fim(403, { code: '42501' }); if (!x.tipo || !x.id || x.id.length > 200 || !Number.isInteger(x.mudou)) return fim(400, { message: 'check' }); const k = `${x.tipo}/${x.id}`, a = n.linhas.get(k), mudou = Math.min(x.mudou, Date.now() + 300000); if (a && mudou < a.mudou) continue; n.linhas.set(k, { tipo: x.tipo, id: x.id, dados: x.dados, apagado: x.apagado, mudou, versao: ++n.versao }); } return fim(201);
      }
    }
    const o = /^\/storage\/v1\/object\/(?:authenticated\/)?ravenhall\/(.+)$/.exec(p);
    if (o) { if (!vale) return fim(400, { statusCode: '403', error: 'Unauthorized', message: 'jwt expired' }); if (!o[1].startsWith(uid + '/')) return fim(400, { statusCode: '403', message: 'new row violates row-level security policy' });
      if (q.method === 'POST') { if (corpo.length > 52428800) return fim(413, { statusCode: '413', message: 'The object exceeded the maximum allowed size' }); if (n.objetos.has(o[1])) return fim(400, { statusCode: '409', error: 'Duplicate', message: 'The resource already exists' }); n.objetos.set(o[1], corpo); return fim(200, { Key: o[1] }); }
      if (q.method === 'DELETE') return n.objetos.delete(o[1]) ? fim(200, {}) : fim(400, { statusCode: '404', message: 'Object not found' });
      if (q.method === 'GET') return n.objetos.has(o[1]) ? fim(200, n.objetos.get(o[1]), 'application/octet-stream') : fim(400, { statusCode: '404', message: 'Object not found' }); }
    fim(404, { message: p });
  });
  await new Promise((r) => srv.listen(porta, r)); n.vivo = (t) => [...n.linhas.values()].filter((x) => x.tipo === t && !x.apagado); n.fechar = () => srv.close(); return n;
}
