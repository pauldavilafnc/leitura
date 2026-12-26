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
const pin = async (x) => { for (const n of x) await ate(`tecla ${n}`, (n) => { const b = [...document.querySelectorAll('.pin-teclas button')].find((b) => b.innerText === n && !b.disabled); if (!b) return false; b.click(); return true; }, n); await dorme(700); };
await t('boas-vindas e entrada com PIN e senha', async () => { await bt('Começar'); await dorme(900); tela('slide'); await bt('Pular'); await campo('Seu nome', 'Paul'); await bt('Continuar'); await bt('Continuar'); await dorme(600); tela('pin'); await pin('2580'); await pin('2580'); await campo('Senha', 'corvo123'); await campo('Repita a senha', 'corvo123'); await bt('Criar senha'); await bt('Já guardei'); await texto('Paul'); await dorme(900); tela('inicio'); });
await t('o conteúdo respeita a barra de status e a de gestos', async () => { const m = await pagina(() => ['--cima', '--baixo'].map((k) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(k)))); assert.ok(m[0] > 10 && m[1] > 5, m.join()); });
adb('push', L.epub(tmp), '/sdcard/Download/pensao.epub');
let id = '';
await t('importa EPUB pelo seletor de arquivos do Android', async () => { await ir('#/adicionar'); const [x, y] = await pagina(() => { const c = document.querySelector('.soltar').getBoundingClientRect(); return [(c.x + c.width / 2) * devicePixelRatio, (c.y + c.height / 2) * devicePixelRatio].map(Math.round); }); sh(`input tap ${x} ${y}`); await dorme(3500); tela('seletor'); await tocarEm(/pensao/); await ate('livro importado', () => /livro\//.test(location.hash)); [{ id }] = await banco('livros'); await dorme(1200); tela('livro'); });
await t('abre o livro, vira a página e entra em tela cheia', async () => { await ir(`#/ler/${id}`); await ate('texto do livro', () => document.querySelector('.conteudo')?.innerText.length > 100); await dorme(1200); sh('input tap 660 800'); await dorme(900); sh('input tap 660 800'); await dorme(1500); tela('leitor'); sh('input tap 360 800'); await dorme(1000); tela('leitor-menu'); await bt('Tela cheia'); await dorme(1500); tela('tela-cheia'); assert.ok(await pagina(() => window.RavenhallAndroid.emTelaCheia())); });
await t('Voltar do Android anda dentro do aplicativo e sair do livro fecha a tela cheia', async () => { await ir('#/'); assert.equal(await pagina(() => window.RavenhallAndroid.emTelaCheia()), false); await ir('#/ajustes'); await ir('#/ajustes/dados'); sh('input keyevent 4'); await dorme(1000); assert.equal(await pagina(() => location.hash), '#/ajustes'); });
await t('salva o backup completo na pasta escolhida', async () => { await ir('#/ajustes/dados'); await bt('Exportar tudo[\\s\\S]*'); await dorme(3000); tela('salvar'); await tocarEm(/^(save|salvar)$/i); await texto('Backup exportado'); assert.match(sh('ls -l /sdcard/Download /sdcard/Documents 2>/dev/null || true'), /ravenhall-completo.*\.zip/); });
// as bases de livros não são consultadas neste teste: a página responde como se estivesse sem internet
const semBases = () => pagina(() => { if (window.semBases) return; window.semBases = 1; const f = window.fetch; window.fetch = (u, o) => (/openlibrary|brasilapi/.test(String(u)) ? Promise.reject(new TypeError('sem internet')) : f(u, o)); });
await t('Explorar abre e a câmera liga depois da permissão do Android', async () => { await semBases(); await ir('#/explorar'); await texto('Noites góticas'); tela('explorar'); await bt('Escanear código de barras'); await dorme(1500); tela('permissao'); await tocarEm(/^(while using the app|durante o uso do app)$/i); await ate('imagem da câmera', () => { const v = document.querySelector('.mira video'); return !!v && v.videoWidth > 0 && v.currentTime > 0; }); await dorme(1500); tela('camera'); await ir('#/'); });
const cru = () => { const b = execFileSync('adb', ['exec-out', 'screencap'], { maxBuffer: 1 << 26 }), w = b.readUInt32LE(0), h = b.readUInt32LE(4); return { w, h, d: b.subarray(b.length - w * h * 4) }; };
await t('a placa gráfica desenha igual ao processador, sem blocos fora do lugar', async () => {
  const ruins = []; await ate('sem avisos', () => !document.querySelector('.aviso'));
  for (const rota of ['#/', '#/biblioteca', '#/explorar', '#/explorar/s-dracula', `#/livro/${id}`, '#/estatisticas', '#/ajustes/aplicativo']) {
    const v = []; for (const seguro of [true, false]) { await pagina((x) => window.RavenhallAndroid.desenhoDeTeste(x), seguro); await ir('#/ajustes'); await ir(rota); await pagina(() => { document.getElementById('parado')?.remove(); const s = document.createElement('style'); s.id = 'parado'; s.textContent = '.corvo,.tinteiro{visibility:hidden}'; document.head.append(s); }); await dorme(1800); v.push(cru()); tela(`desenho-${rota.slice(2, 8).replace('/', '-') || 'inicio'}-${seguro ? 'cpu' : 'gpu'}`); }
    const [a, b] = v, linhas = {}; let n = 0; for (let i = 90 * a.w * 4; i < a.d.length; i += 4) if (Math.abs(a.d[i] - b.d[i]) + Math.abs(a.d[i + 1] - b.d[i + 1]) + Math.abs(a.d[i + 2] - b.d[i + 2]) > 90) { n++; const x = (i / 4) % a.w, y = (i / 4 / a.w) | 0, k = `${Math.floor(x / 60) * 60},${Math.floor(y / 60) * 60}`; linhas[k] = (linhas[k] ?? 0) + 1; } console.log(`   ${rota.slice(0, 14)}: ${n} pixels diferentes`, n > 1500 ? `onde: ${Object.entries(linhas).sort((p, q) => q[1] - p[1]).slice(0, 14).map((e) => e.join('=')).join(' ')}` : ''); /* borda suavizada muda um pouco em todo lugar; pedaço fora do lugar enche um quadro de 60 por 60 */ const pior = Math.max(0, ...Object.values(linhas)); if (pior > 400) ruins.push(`${rota} ${pior}`);
  }
  assert.deepEqual(ruins, []);
});
await t('widgets são desenhados com os dados do aplicativo', async () => {
  await pagina((id) => new Promise((ok) => { const r = indexedDB.open('app-leitura'); r.onsuccess = () => { const db = r.result, t = db.transaction(['livros', 'sessoes', 'marcas'], 'readwrite'), s = t.objectStore('livros'), D = (n) => { const d = new Date(Date.now() - n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }; s.get(id).onsuccess = (e) => { const b = e.target.result; [['w1', 'Drácula', 'Bram Stoker', 480, 172], ['w2', 'O Retrato de Dorian Gray', 'Oscar Wilde', 254, 60], ['w3', 'Frankenstein', 'Mary Shelley', 280, 20]].forEach(([i, titulo, autor, paginas, paginaAtual], k) => { const { arquivo, ...x } = b; s.put({ ...x, id: i, titulo, autor, paginas, paginaAtual, status: 'lendo', capa: 0, atualizadoEm: Date.now() }); t.objectStore('sessoes').put({ id: 'x' + i, livroId: i, dia: D(k), quando: Date.now() + 1e6 - k * 1000, de: 0, ate: 12 + k * 6, minutos: 5, statusAntes: 'lendo' }); }); t.objectStore('marcas').put({ id: 'm1', livroId: 'w1', tipo: 'destaque', s: 0, c: 0, f: 9, texto: 'Há trevas na vida e há luzes, e você é uma das luzes, a luz de todas as luzes.', nota: '', cor: 'amarelo', favorito: false, pagina: 1, criadoEm: Date.now() }); }; t.oncomplete = () => { db.close(); location.reload(); ok(1); }; }; }), id).catch(() => 0);
  await dorme(3500); await abrir(); if (await pagina(() => !!document.querySelector('.pin-teclas'))) await pin('2580'); await ir('#/'); await texto('Paul'); await dorme(3000);
  for (const [n, l, a] of [['livros', 330, 160], ['livro', 110, 160], ['continuar', 330, 160], ['meta', 160, 160], ['semana', 330, 76], ['frase', 330, 160]]) { const b = Buffer.from(await pagina((n, l, a) => window.RavenhallAndroid.amostraDeWidget(n, l, a), n, l, a), 'base64'); assert.ok(b.length > 3000, `${n}: ${b.length}`); writeFileSync(`${TELAS}/amostra-${n}.png`, b); }
});
await t('widgets entram na tela inicial e abrem o livro certo', async () => {
  for (const n of ['Últimos três livros', 'Continuar lendo', 'Meta de hoje']) { await ir('#/'); await ir('#/ajustes/aplicativo?f=widgets'); await dorme(600); if (n[0] === 'Ú') tela('lista-widgets'); await bt(n); await dorme(2500); if (n[0] === 'Ú') tela('por-widget'); await tocarEm(/^(add to home screen|add automatically|adicionar à tela inicial|adicionar automaticamente|add|adicionar)$/i); await dorme(2500); console.log('   ', n, (sh('dumpsys appwidget').match(/Widgets\$\w+/g) ?? []).slice(-3).join(' ')); }
  sh('input keyevent 3'); await dorme(2500); tela('tela-inicial'); sh('input swipe 650 1000 60 1000 350'); await dorme(1500); tela('tela-inicial-b'); sh('input keyevent 3'); await dorme(1500); assert.match(sh('dumpsys appwidget'), /ravenhall/); let achou = false; for (let k = 0; k < 3 && !achou; k++) { try { await tocarEm(/^Drácula$/); achou = true; } catch { sh('input swipe 600 800 100 800 200'); await dorme(1200); tela('tela-inicial-2'); } } assert.ok(achou, 'widget não apareceu'); await dorme(2500); assert.match(await pagina(() => location.hash), /^#\/livro\/w1/);
});
await t('atalhos do ícone existem e abrem a parte certa', async () => { assert.match(sh('dumpsys shortcut'), /ShortcutInfo[^]*id=escanear/); sh(`am start -W -a android.intent.action.VIEW -d ravenhall://abrir/explorar/escanear ${PKG}/.Principal`); await dorme(1200); assert.equal(await pagina(() => location.hash), '#/explorar/escanear'); sh(`am force-stop ${PKG}`); sh(`am start -W -a android.intent.action.VIEW -d ravenhall://abrir/nova-nota ${PKG}/.Principal`); await abrir(); assert.equal(await pagina(() => !!document.querySelector('.pin-teclas')), true); await pin('2580'); await ate('nota', () => /^#\/nota\//.test(location.hash)); tela('nova-nota'); await ir('#/'); });
await t('impressão digital do Android liga e destrava', async () => {
  assert.equal(await pagina(() => window.RavenhallAndroid.digitalDisponivel()), false); sh('locksettings set-pin 1234'); sh('am start -a android.settings.FINGERPRINT_ENROLL'); await dorme(3000); tela('cadastro-digital'); sh('input text 1234'); sh('input keyevent 66'); await dorme(3000); tela('cadastro-digital-2');
  for (let k = 0; k < 4; k++) { try { await tocarEm(/^(more|i agree|agree|continue|next|start)$/i); } catch { break; } } tela('cadastro-digital-3'); for (let k = 0; k < 22; k++) { adb('emu', 'finger', 'touch', '1'); await dorme(500); adb('emu', 'finger', 'remove'); await dorme(500); } tela('cadastro-digital-4'); sh('input keyevent 3'); await dorme(1000); await abrir(); if (await pagina(() => !!document.querySelector('.pin-teclas'))) await pin('2580');
  const tem = await pagina(() => window.RavenhallAndroid.digitalDisponivel()); console.log('   digital cadastrada no emulador:', tem); if (!tem) { sh('locksettings clear --old 1234'); throw new Error('não consegui cadastrar a digital no emulador'); }
  const dedo = async () => { await dorme(1500); tela('digital'); adb('emu', 'finger', 'touch', '1'); await dorme(400); adb('emu', 'finger', 'remove'); };
  await ir('#/ajustes/seguranca'); await bt('Impressão digital'); await dedo(); await texto('Impressão digital ligada'); await bt('Bloquear agora'); await dedo(); await ate('destravou', () => !document.querySelector('.pin-teclas')); await bt('Impressão digital'); sh('locksettings clear --old 1234');
});
await t('lembrete pede permissão, testa e arma o despertador', async () => { await ir('#/lembretes'); await bt('Novo'); await campo('Horário', '21:00'); await bt('Salvar'); await bt('Permitir notificações'); await dorme(1500); await tocarEm(/^(allow|permitir)$/i); await bt('Testar notificação'); await dorme(1500); assert.match(sh('dumpsys notification --noredact'), /Assim chega o seu aviso/); sh('cmd statusbar expand-notifications'); await dorme(1500); tela('notificacao'); sh('cmd statusbar collapse'); assert.match(sh('dumpsys alarm'), /ravenhall\.TOCAR/); });
await t('lembrete toca na hora com o aplicativo fechado', async () => { sh('input keyevent 3'); await dorme(800); adb('root'); await dorme(4000); adb('wait-for-device'); sh(`am kill ${PKG}`); sh('settings put global auto_time 0'); const [m, dia, y] = sh('date +%m,%d,%Y').trim().split(','); sh(`date ${m}${dia}2059${y}.45`); await dorme(26000); assert.match(sh('dumpsys notification --noredact'), /Hora de ler/); });
await t('atualizar por cima mantém livro e senha', async () => { adb('install', '-r', B); await abrir(); await dorme(500); tela('trava'); await pin('2580'); await texto('Paul'); assert.equal((await banco('livros')).length, 4); assert.equal(await pagina(() => JSON.parse(window.RavenhallAndroid.versao()).codigo), 2); await ir('#/ajustes/aplicativo'); await texto('1\\.0\\.2'); tela('aplicativo'); });
await t('nenhuma falha do aplicativo no registro do Android', async () => { const l = adb('logcat', '-d', '-b', 'crash'); assert.ok(!l.includes(PKG), l.slice(0, 1500)); });
if (VELHA && existsSync(VELHA)) await t('botão Atualizar baixa a versão publicada, instala e mantém os dados', async () => {
  adb('uninstall', PKG); adb('install', VELHA); sh('settings put global auto_time 1'); sh(`date @${Math.floor(Date.now() / 1000)}`); sh(`appops set ${PKG} REQUEST_INSTALL_PACKAGES allow`); await abrir(); await bt('Começar'); await bt('Pular'); await campo('Seu nome', 'Paul'); await bt('Continuar'); await bt('Continuar'); await bt('Entrar sem PIN'); await texto('Paul');
  await ir('#/ajustes/aplicativo'); await texto('Atualizar'); tela('atualizar'); await bt('Atualizar[\\s\\S]*'); await dorme(12000); tela('instalador'); await tocarEm(/^(update|atualizar)$/i); let v = 3; for (let i = 0; i < 30 && v === 3; i++) { await dorme(2000); v = Number(/versionCode=(\d+)/.exec(sh(`dumpsys package ${PKG}`))?.[1]); } assert.ok(v > 3, `continuou na versão ${v}`); console.log('   versão instalada pela internet:', v);
  await tocarEm(/^(open|abrir)$/i); await dorme(9000); tela('atualizado'); let achou = false; for (let i = 0; i < 8 && !achou; i++) { sh('uiautomator dump /sdcard/u.xml'); achou = /(Boa|Bom) \S+, Paul/.test(sh('cat /sdcard/u.xml')); if (!achou) await dorme(2000); } assert.ok(achou, 'o nome não apareceu depois de atualizar');
});
console.log(`\n${n} passaram, ${falhas} falharam`); process.exit(falhas ? 1 : 0);
