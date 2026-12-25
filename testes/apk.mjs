// Instala o APK em um Android (emulador) e usa o aplicativo. Uso: node testes/apk.mjs v1.apk v2.apk
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os'; import path from 'node:path';
import * as L from './livros.mjs';
const [A, B, VELHA] = process.argv.slice(2), PKG = 'io.github.pauldavilafnc.ravenhall', TELAS = '/tmp/telas', tmp = mkdtempSync(path.join(os.tmpdir(), 'apk-')); mkdirSync(TELAS, { recursive: true });
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1 << 26 }), sh = (c) => adb('shell', c), dorme = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0, falhas = 0, foto = 0; const tela = (nome) => { try { writeFileSync(`${TELAS}/${String(++foto).padStart(2, '0')}-${nome}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 26 })); } catch { /* só a foto falhou */ } };
const t = async (nome, f) => { try { await f(); n++; console.log('ok', nome); } catch (e) { falhas++; console.log('FALHOU', nome, '\n   ', String(e.stack).split('\n').slice(0, 9).join('\n    ')); tela('falha'); } };

/* ---------- conversa com a página dentro do aplicativo ---------- */
let ws, vez = 0; const espera = new Map();
const pagina = async (f, ...a) => {
  const id = ++vez, r = await new Promise((ok, erro) => { espera.set(id, ok); setTimeout(() => { if (espera.delete(id)) erro(new Error('a página não respondeu')); }, 20000); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: `(${f})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true, userGesture: true } })); });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text);
  return r.result?.result?.value;
};
const ate = async (oque, f, ...a) => { for (let i = 0; i < 60; i++) { try { const v = await pagina(f, ...a); if (v) return v; } catch (e) { if (i === 59) throw e; } await dorme(300); } throw new Error(`não aconteceu: ${oque}`); };
const abrir = async () => {
  sh(`am start -W -n ${PKG}/.Principal`); let u;
  for (let i = 0; i < 60 && !u; i++) { await dorme(1000); try { const pid = sh(`pidof ${PKG}`).trim(); adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`); u = (await (await fetch('http://127.0.0.1:9333/json')).json()).find((x) => x.url.includes('appassets'))?.webSocketDebuggerUrl; } catch { /* ainda abrindo */ } }
  assert.ok(u, 'a tela do aplicativo não abriu');
  ws = new WebSocket(u); await new Promise((ok, erro) => { ws.onopen = ok; ws.onerror = () => erro(new Error('sem ligação com a página')); });
  ws.onmessage = (m) => { const j = JSON.parse(m.data); if (j.id) { espera.get(j.id)?.(j); espera.delete(j.id); } };
  await ate('fim da introdução', () => !document.getElementById('intro') && !document.querySelector('.carregando'));
};
const bt = (nome) => ate(`botão ${nome}`, (n) => { const b = [...document.querySelectorAll('button,a,[role=switch]')].filter((x) => x.getClientRects().length && !x.disabled).reverse().find((x) => new RegExp(n, 'i').test((x.getAttribute('aria-label') || x.innerText).trim())); if (!b) return false; b.click(); return true; }, `^(${nome})$`).then(() => dorme(500));
const campo = (nome, v) => ate(`campo ${nome}`, (n, v) => { const l = [...document.querySelectorAll('label')].filter((x) => x.innerText.trim().startsWith(n)).pop(), i = l && (l.control ?? l.querySelector('input')); if (!i) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, v); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); return true; }, nome, v);
const texto = (s) => ate(`texto ${s}`, (x) => new RegExp(x).test(document.body.innerText), s), ir = async (r) => { await pagina((x) => { location.hash = x; }, r); await dorme(900); };
const banco = (s) => pagina((s) => new Promise((ok) => { const r = indexedDB.open('app-leitura'); r.onsuccess = () => { const q = r.result.transaction(s).objectStore(s).getAll(); q.onsuccess = () => { r.result.close(); ok(JSON.parse(JSON.stringify(q.result))); }; }; }), s);
/** Procura na tela do Android, fora do aplicativo, e toca de verdade. */
const tocarEm = async (re) => {
  for (let i = 0; i < 12; i++) {
    try {
      sh('uiautomator dump /sdcard/u.xml');
      for (const m of sh('cat /sdcard/u.xml').matchAll(/<node [^>]*>/g)) {
        const g = (k) => new RegExp(` ${k}="([^"]*)"`).exec(m[0])?.[1] ?? '';
        if (re.test(g('text')) || re.test(g('content-desc'))) { const c = /\[(\d+),(\d+)\]\[(\d+),(\d+)\]/.exec(g('bounds')).slice(1).map(Number); sh(`input tap ${(c[0] + c[2]) >> 1} ${(c[1] + c[3]) >> 1}`); await dorme(1500); return; }
      }
    } catch { /* a tela mudou no meio */ }
    await dorme(1000);
  }
  throw new Error(`não achei ${re} na tela`);
};

adb('install', A); sh('settings put global window_animation_scale 0');
await t('abre sem navegador, com a introdução e o endereço interno', async () => { sh(`am start -W -n ${PKG}/.Principal`); await dorme(1800); tela('intro'); await abrir(); assert.equal(await pagina(() => location.origin + isSecureContext), 'https://appassets.androidplatform.nettrue'); await dorme(700); tela('abertura'); });
await t('boas-vindas e entrada com senha', async () => { await bt('Começar'); await dorme(900); tela('slide'); await bt('Pular'); await campo('Seu nome', 'Paul'); await bt('Continuar'); await bt('Continuar'); await campo('Senha', 'corvo123'); await campo('Repita a senha', 'corvo123'); await bt('Criar senha'); await bt('Já guardei'); await texto('Paul'); await dorme(900); tela('inicio'); });
await t('o conteúdo respeita a barra de status e a de gestos', async () => { const m = await pagina(() => ['--cima', '--baixo'].map((k) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(k)))); assert.ok(m[0] > 10 && m[1] > 5, m.join()); });
adb('push', L.epub(tmp), '/sdcard/Download/pensao.epub');
let id = '';
await t('importa EPUB pelo seletor de arquivos do Android', async () => { await ir('#/adicionar'); const [x, y] = await pagina(() => { const c = document.querySelector('.soltar').getBoundingClientRect(); return [(c.x + c.width / 2) * devicePixelRatio, (c.y + c.height / 2) * devicePixelRatio].map(Math.round); }); sh(`input tap ${x} ${y}`); await dorme(3500); tela('seletor'); await tocarEm(/pensao/); await ate('livro importado', () => /livro\//.test(location.hash)); [{ id }] = await banco('livros'); await dorme(1200); tela('livro'); });
// EXPERIMENTO
{
  const cru = () => { const b = execFileSync('adb', ['exec-out', 'screencap'], { maxBuffer: 1 << 26 }); return { w: b.readUInt32LE(0), h: b.readUInt32LE(4), d: b.subarray(b.length - b.readUInt32LE(0) * b.readUInt32LE(4) * 4) }; };
  const dif = (a, b) => { let n = 0; for (let y = 236; y < 330; y++) for (let x = 20; x < 470; x++) { const i = (y * a.w + x) * 4; if (Math.abs(a.d[i] - b.d[i]) + Math.abs(a.d[i + 1] - b.d[i + 1]) + Math.abs(a.d[i + 2] - b.d[i + 2]) > 60) n++; } return n; };
  await ir(`#/ler/${id}`); await dorme(2500); sh('input tap 660 800'); await dorme(1500); await ir('#/'); await dorme(500);
  const H = (x) => `${x}{visibility:hidden!important}`;
  const V = '{visibility:hidden!important}';
  const CSS = { normal: '', moldura: '.destaque::before{display:none!important}', vitral: '.destaque .vitral{display:none!important}', capa: '.destaque .capa{display:none!important}', sombra: '.destaque{box-shadow:none!important}', sombracapa: '.destaque .capa{box-shadow:none!important}', poleiro: '.poleiro,.poleiro *' + V, fundocartao: '.destaque{background:var(--cor)!important}', rolo: '.continuar .trilho{overflow:visible!important}', snap: '.trilho{scroll-snap-type:none!important}', limpo: '.destaque::before,.destaque .vitral{display:none!important}.destaque,.destaque .capa{box-shadow:none!important}', barra: '.destaque .barra,.destaque .barra *{border-radius:0!important;overflow:visible!important;box-shadow:none!important}', recentes: '.fila{display:none!important}', nada: '.continuar *' + V };
  const refaz = async (r, css) => { await pagina(() => { setTimeout(() => location.reload(), 50); }); await dorme(1200); await ate('pronto', () => document.querySelector('.pagina') && !document.querySelector('.carregando')); await pagina((c, r) => { const s = document.createElement('style'); s.textContent = c; document.head.append(s); location.hash = '#/ajustes'; }, css, r); await dorme(700); await pagina((r) => { location.hash = r; }, r); await dorme(1800); };
  await pagina(() => window.RavenhallAndroid.camada(1)); await refaz('#/', ''); const ref = cru(); tela('ref'); await pagina(() => window.RavenhallAndroid.camada(0));
  for (const rota of ['#/']) for (const [nome, css] of Object.entries(CSS)) try {
const l = [];
    for (const c of [0]) { await pagina((c) => window.RavenhallAndroid.camada(c), c); const v = []; for (let k = 0; k < 2; k++) { await refaz(rota, css); if (nome === 'renova') { await pagina(() => { document.querySelector('.pagina').style.willChange = 'transform'; }); await dorme(400); await pagina(() => { document.querySelector('.pagina').style.willChange = ''; }); await dorme(700); } const x = cru(), q = dif(ref, x); v.push(q); if (k === 0) tela(`${rota.slice(2) || 'ini'}-${nome}-c${c}-${k}`); } l.push(`camada${c} ${v.join(' ')}`); }
    console.log('ok EXP', rota, nome, l.join(' | '));
  } catch (e) { console.log('ok EXP erro', nome, e.message); sh(`am force-stop ${PKG}`); await abrir(); }
  process.exit(0);
}
await t('abre o livro, vira a página e entra em tela cheia', async () => { await ir(`#/ler/${id}`); await ate('texto do livro', () => document.querySelector('.conteudo')?.innerText.length > 100); await dorme(1200); sh('input tap 660 800'); await dorme(900); sh('input tap 660 800'); await dorme(1500); tela('leitor'); sh('input tap 360 800'); await dorme(1000); tela('leitor-menu'); await bt('Tela cheia'); await dorme(1500); tela('tela-cheia'); assert.ok(await pagina(() => window.RavenhallAndroid.emTelaCheia())); });
await t('Voltar do Android anda dentro do aplicativo e sair do livro fecha a tela cheia', async () => { await ir('#/'); assert.equal(await pagina(() => window.RavenhallAndroid.emTelaCheia()), false); await ir('#/ajustes'); await ir('#/ajustes/dados'); sh('input keyevent 4'); await dorme(1000); assert.equal(await pagina(() => location.hash), '#/ajustes'); });
await t('salva o backup completo na pasta escolhida', async () => { await ir('#/ajustes/dados'); await bt('Exportar tudo[\\s\\S]*'); await dorme(3000); tela('salvar'); await tocarEm(/^(save|salvar)$/i); await texto('Backup exportado'); assert.match(sh('ls -l /sdcard/Download /sdcard/Documents 2>/dev/null || true'), /ravenhall-completo.*\.zip/); });
await t('desenho em camada própria e modo seguro mostram a mesma tela', async () => {
  await ir('#/'); await dorme(1500); tela('inicio-livro'); await ir('#/ajustes/aparencia'); await bt('Desenho seguro[\\s\\S]*'); assert.equal(await pagina(() => window.RavenhallAndroid.desenhoSeguro()), true); await dorme(800); tela('aparencia-seguro'); await ir('#/'); await dorme(1500); tela('inicio-seguro');
  await ir('#/ajustes/aparencia'); await bt('Desenho seguro[\\s\\S]*'); assert.equal(await pagina(() => window.RavenhallAndroid.desenhoSeguro()), false);
});
await t('lembrete pede permissão, testa e arma o despertador', async () => { await ir('#/lembretes'); await bt('Novo'); await campo('Horário', '21:00'); await bt('Salvar'); await bt('Permitir notificações'); await dorme(1500); await tocarEm(/^(allow|permitir)$/i); await bt('Testar notificação'); await dorme(1500); assert.match(sh('dumpsys notification --noredact'), /Assim chega o seu aviso/); sh('cmd statusbar expand-notifications'); await dorme(1500); tela('notificacao'); sh('cmd statusbar collapse'); assert.match(sh('dumpsys alarm'), /ravenhall\.TOCAR/); });
await t('lembrete toca na hora com o aplicativo fechado', async () => { sh('input keyevent 3'); await dorme(800); adb('root'); await dorme(4000); adb('wait-for-device'); sh(`am kill ${PKG}`); sh('settings put global auto_time 0'); const [m, dia, y] = sh('date +%m,%d,%Y').trim().split(','); sh(`date ${m}${dia}2059${y}.45`); await dorme(26000); assert.match(sh('dumpsys notification --noredact'), /Hora de ler/); });
await t('atualizar por cima mantém livro e senha', async () => { adb('install', '-r', B); await abrir(); await campo('Senha', 'corvo123'); await dorme(500); tela('senha'); await bt('Entrar'); await texto('Paul'); assert.equal((await banco('livros')).length, 1); assert.equal(await pagina(() => JSON.parse(window.RavenhallAndroid.versao()).codigo), 2); await ir('#/ajustes/aplicativo'); await texto('1\\.0\\.2'); tela('aplicativo'); });
await t('nenhuma falha do aplicativo no registro do Android', async () => { const l = adb('logcat', '-d', '-b', 'crash'); assert.ok(!l.includes(PKG), l.slice(0, 1500)); });
if (VELHA && existsSync(VELHA)) await t('botão Atualizar baixa a versão publicada, instala e mantém os dados', async () => {
  adb('uninstall', PKG); adb('install', VELHA); sh('settings put global auto_time 1'); sh(`date @${Math.floor(Date.now() / 1000)}`); sh(`appops set ${PKG} REQUEST_INSTALL_PACKAGES allow`); await abrir(); await bt('Começar'); await bt('Pular'); await campo('Seu nome', 'Paul'); await bt('Continuar'); await bt('Continuar'); await bt('Entrar sem senha'); await texto('Paul');
  await ir('#/ajustes/aplicativo'); await texto('Atualizar'); tela('atualizar'); await bt('Atualizar[\\s\\S]*'); await dorme(12000); tela('instalador'); await tocarEm(/^(update|atualizar)$/i); let v = 3; for (let i = 0; i < 30 && v === 3; i++) { await dorme(2000); v = Number(/versionCode=(\d+)/.exec(sh(`dumpsys package ${PKG}`))?.[1]); } assert.ok(v > 3, `continuou na versão ${v}`); console.log('   versão instalada pela internet:', v);
  sh(`am start -W -n ${PKG}/.Principal`); await dorme(9000); tela('atualizado'); let achou = false; for (let i = 0; i < 8 && !achou; i++) { sh('uiautomator dump /sdcard/u.xml'); achou = /Boa noite, Paul|Bom dia, Paul|Boa tarde, Paul/.test(sh('cat /sdcard/u.xml')); if (!achou) await dorme(2000); } assert.ok(achou, 'o nome não apareceu depois de atualizar');
});
console.log(`\n${n} passaram, ${falhas} falharam`); process.exit(falhas ? 1 : 0);
