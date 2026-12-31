package io.github.pauldavilafnc.ravenhall;

import android.Manifest;
import android.app.Activity;
import android.app.DownloadManager;
import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.net.Uri;
import android.os.CancellationSignal;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import org.json.JSONObject;

/**
 * Tela do Ravenhall. O aplicativo inteiro está dentro do APK (assets/site) e é entregue daqui mesmo,
 * num endereço interno seguro. A internet só é usada para saber se existe versão nova e para links externos.
 */
public class Principal extends Activity {
    static final String CASA = "appassets.androidplatform.net", ENTRADA = "https://" + CASA + "/";
    static final String PUBLICADO = "https://pauldavilafnc.github.io/leitura/";
    private static final int ESCOLHER = 10, SALVAR = 11, AVISOS = 12, CAMERA = 13, PASTA = 14, LIVROS = 15;
    /** Com o aplicativo na frente, notificação só atrapalha. */
    static volatile boolean visivel;
    private PermissionRequest pedidoCamera;
    private FrameLayout raiz;
    private WebView tela;
    private ValueCallback<Uri[]> escolha;
    private File rascunho;
    private OutputStream escrita;
    private long baixando = -1;
    private int cima, baixo;
    private boolean cheia;

    private final BroadcastReceiver baixou = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) { if (i.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -2) == baixando) instalar(); }
    };

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        raiz = new FrameLayout(this);
        raiz.setBackgroundColor(getColor(R.color.noite));
        setContentView(raiz);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            getWindow().setStatusBarColor(Color.TRANSPARENT); getWindow().setNavigationBarColor(Color.TRANSPARENT); getWindow().setNavigationBarContrastEnforced(false);
            raiz.setOnApplyWindowInsetsListener((v, w) -> {
                Insets s = w.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()), t = w.getInsets(WindowInsets.Type.ime());
                boolean teclado = t.bottom > s.bottom;
                raiz.setPadding(s.left, 0, s.right, teclado ? t.bottom : 0);
                cima = s.top; baixo = teclado ? 0 : s.bottom; margens();
                return WindowInsets.CONSUMED;
            });
        }
        if (teste()) WebView.setWebContentsDebuggingEnabled(true);
        IntentFilter f = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(baixou, f, Context.RECEIVER_EXPORTED); else registerReceiver(baixou, f);
        registerReceiver(energia, new IntentFilter(android.os.PowerManager.ACTION_POWER_SAVE_MODE_CHANGED));
        // reaberto pela lista de recentes, o Android repete o pedido antigo: aí o livro não é aberto de novo
        boolean livro = b == null && (getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0 && receber(getIntent());
        abrir(livro ? "#/abrindo" : b == null ? rotaDe(getIntent()) : b.getString("rota", ""));
    }
    /** Widgets e atalhos abrem ravenhall://abrir/caminho, que vira a rota #/caminho. */
    private static String rotaDe(Intent i) {
        Uri u = i == null ? null : i.getData();
        return u != null && "ravenhall".equals(u.getScheme()) && u.getEncodedPath() != null && u.getEncodedPath().length() > 1 ? "#" + u.getEncodedPath() + (u.getEncodedQuery() == null ? "" : "?" + u.getEncodedQuery()) : "";
    }
    /* ---------- livro aberto por fora ---------- */
    private final java.util.concurrent.ExecutorService copias = java.util.concurrent.Executors.newSingleThreadExecutor();
    private volatile String recebido = ""; private volatile int vezRecebido;
    private File pastaRecebido() { return new File(getCacheDir(), "recebido"); }
    private static String dados(String estado, int n, String nome, String tipo) { return "{\"estado\":\"" + estado + "\",\"n\":" + n + ",\"nome\":" + JSONObject.quote(nome) + ",\"tipo\":" + JSONObject.quote(tipo) + "}"; }
    /** Copia o arquivo para dentro do aplicativo enquanto a permissão de leitura vale. A página busca a cópia em /recebido/n. */
    @SuppressWarnings("deprecation") private boolean receber(Intent i) {
        if (i == null) return false; Uri u = Intent.ACTION_VIEW.equals(i.getAction()) ? i.getData() : Intent.ACTION_SEND.equals(i.getAction()) ? (Uri) i.getParcelableExtra(Intent.EXTRA_STREAM) : null;
        if (u == null || !("content".equals(u.getScheme()) || "file".equals(u.getScheme()))) return false;
        // o endereço vem de outro aplicativo: nunca pode apontar para os arquivos do próprio Ravenhall
        if ("file".equals(u.getScheme()) && u.getPath() != null) { try { if (new File(u.getPath()).getCanonicalPath().contains(getPackageName())) return false; } catch (java.io.IOException e) { return false; } }
        if (u.getAuthority() != null && u.getAuthority().startsWith(getPackageName())) return false;
        final int n = ++vezRecebido; final String pedido = i.getType(); recebido = dados("copiando", n, "", "");
        copias.execute(() -> {
            String nome = "", tipo = "", r;
            try {
                if ("content".equals(u.getScheme())) { String t = getContentResolver().getType(u); tipo = t == null ? "" : t; try (android.database.Cursor c = getContentResolver().query(u, new String[]{android.provider.OpenableColumns.DISPLAY_NAME}, null, null, null)) { if (c != null && c.moveToFirst() && c.getString(0) != null) nome = c.getString(0); } catch (Exception e) { /* sem nome: usa o fim do endereço */ } }
                if (tipo.isEmpty() && pedido != null) tipo = pedido; if (nome.isEmpty() && u.getLastPathSegment() != null) nome = u.getLastPathSegment(); nome = nome.substring(nome.lastIndexOf('/') + 1); if (nome.isEmpty()) nome = "Livro";
                File p = pastaRecebido(); p.mkdirs(); File[] velhos = p.listFiles(); if (velhos != null) for (File v : velhos) v.delete();
                try (InputStream e = getContentResolver().openInputStream(u); OutputStream s = new FileOutputStream(new File(p, String.valueOf(n)))) { if (e == null) throw new java.io.IOException(); byte[] b = new byte[65536]; int k; while ((k = e.read(b)) > 0) s.write(b, 0, k); }
                r = dados("pronto", n, nome, tipo);
            } catch (Exception e) { r = dados("erro", n, nome, tipo); }
            final String f = r; if (n != vezRecebido) return; recebido = f; runOnUiThread(() -> { if (!isDestroyed()) avisar("recebido", f); });
        });
        avisar("recebido", recebido); return true;
    }

    private final java.util.concurrent.ExecutorService buscas = java.util.concurrent.Executors.newSingleThreadExecutor();
    private volatile boolean teclasVolume;
    /** Com a opção ligada e um livro aberto, os botões de volume viram a página em vez de mudar o som. */
    @Override public boolean dispatchKeyEvent(android.view.KeyEvent e) {
        int k = e.getKeyCode(); boolean menos = k == android.view.KeyEvent.KEYCODE_VOLUME_DOWN;
        if (!teclasVolume || !(menos || k == android.view.KeyEvent.KEYCODE_VOLUME_UP)) return super.dispatchKeyEvent(e);
        if (e.getAction() == android.view.KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0) avisar("volume", "{\"estado\":\"" + (menos ? "menos" : "mais") + "\"}");
        return true;
    }
    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i); setIntent(i); if (receber(i)) return;
        String r = rotaDe(i); if (!r.isEmpty()) tela.evaluateJavascript("location.hash=" + JSONObject.quote(r), null);
    }

    private boolean teste() { return (getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0; }
    private void abrir(String rota) {
        teclasVolume = false;
        tela = new WebView(this);
        tela.setBackgroundColor(getColor(R.color.noite));
        tela.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = tela.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setTextZoom(letra());
        s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setSupportZoom(false); s.setSupportMultipleWindows(false); s.setGeolocationEnabled(false); s.setMediaPlaybackRequiresUserGesture(false);
        tela.setWebViewClient(new Cliente()); tela.setWebChromeClient(new Janelas());
        tela.addJavascriptInterface(new Ponte(), "RavenhallAndroid");
        raiz.addView(tela, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        tela.loadUrl(ENTRADA + rota);
    }

    /** Tamanho de letra escolhido nos ajustes do celular. Acima de 1,3 as telas deixariam de caber. */
    private int letra() { return Math.round(Math.max(.85f, Math.min(1.3f, getResources().getConfiguration().fontScale)) * 100); }
    @Override public void onConfigurationChanged(android.content.res.Configuration n) { super.onConfigurationChanged(n); if (tela != null) { tela.getSettings().setTextZoom(letra()); margens(); } }
    private final BroadcastReceiver energia = new BroadcastReceiver() { @Override public void onReceive(Context c, Intent i) { avisar("economia", "{}"); } };

    @Override protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        String u = tela.getUrl();
        if (u != null && u.contains("#")) b.putString("rota", u.substring(u.indexOf('#')));
    }
    @Override protected void onPause() { visivel = false; super.onPause(); tela.onPause(); }
    @Override protected void onResume() { visivel = true; super.onResume(); tela.onResume(); avisar("volta", "{}"); }
    private volatile Voz voz;
    @Override protected void onDestroy() { if (voz != null) voz.fechar(); copias.shutdown(); buscas.shutdown(); unregisterReceiver(baixou); unregisterReceiver(energia); raiz.removeAllViews(); tela.destroy(); super.onDestroy(); }
    @SuppressWarnings("deprecation") @Override public void onBackPressed() { if (tela.canGoBack()) tela.goBack(); else super.onBackPressed(); }

    /** Espaço da barra de status e da barra de gestos, em pontos da página. */
    private void margens() {
        if (tela == null) return;
        float d = getResources().getDisplayMetrics().density;
        tela.evaluateJavascript(String.format(Locale.ROOT, "(function(e){if(!e)return;e.style.setProperty('--cima','%.1fpx');e.style.setProperty('--baixo','%.1fpx');e.style.setProperty('--escala','%.2f')})(document.documentElement)", cima / d, baixo / d, letra() / 100f), null);
    }
    private void avisar(String nome, String json) { if (tela != null) tela.evaluateJavascript("window.dispatchEvent(new CustomEvent('android-" + nome + "',{detail:" + json + "}))", null); }

    private class Cliente extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!CASA.equals(u.getHost())) return null;
            String c = u.getPath() == null || u.getPath().equals("/") ? "/index.html" : u.getPath();
            Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-cache");
            try {
                if (c.contains("..")) throw new java.io.IOException();
                if (c.matches("/recebido/\\d+")) return new WebResourceResponse("application/octet-stream", null, 200, "OK", h, new FileInputStream(new File(pastaRecebido(), c.substring(10))));
                if (c.matches("/pasta/\\d{1,4}")) return new WebResourceResponse("application/octet-stream", null, 200, "OK", h, Estante.abrir(Principal.this, Integer.parseInt(c.substring(7))));
                InputStream e = getAssets().open("site" + c);
                String t = tipo(c);
                return new WebResourceResponse(t, t.startsWith("text/") || t.endsWith("json") ? "utf-8" : null, 200, "OK", h, e);
            } catch (java.io.IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0])); }
        }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (CASA.equals(r.getUrl().getHost())) return false;
            String h = r.getUrl().getHost(); if (!r.isForMainFrame() && h != null && (h.endsWith(".youtube.com") || h.endsWith(".youtube-nocookie.com"))) return false; // o vídeo dentro do leitor
            fora(r.getUrl()); return true;
        }
        @Override public void onPageStarted(WebView v, String u, android.graphics.Bitmap i) { margens(); }
        @Override public void onPageFinished(WebView v, String u) { margens(); }
        /** O Android pode encerrar o motor da tela por falta de memória: volta para onde a pessoa estava. */
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            String u = v.getUrl(); raiz.removeView(v); v.destroy();
            // a página que pediu tudo isto não existe mais
            if (voz != null) voz.parar(); getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
            abrir(u != null && u.contains("#") ? u.substring(u.indexOf('#')) : ""); return true;
        }
    }
    private static String tipo(String c) {
        switch (c.substring(c.lastIndexOf('.') + 1)) {
            case "html": return "text/html"; case "js": return "text/javascript"; case "css": return "text/css"; case "json": case "webmanifest": return "application/json";
            case "webp": return "image/webp"; case "png": return "image/png"; case "woff2": return "font/woff2"; case "woff": return "font/woff"; case "webm": return "audio/webm"; case "wasm": return "application/wasm"; default: return "application/octet-stream";
        }
    }
    private void fora(Uri u) {
        String s = u.getScheme();
        if (!"https".equals(s) && !"http".equals(s) && !"mailto".equals(s)) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception e) { /* nenhum aplicativo abre esse link */ }
    }

    private class Janelas extends WebChromeClient {
        /** A câmera só é liberada para o próprio aplicativo, sem microfone, e o Android pergunta antes. */
        @Override public void onPermissionRequest(PermissionRequest p) {
            boolean so = CASA.equals(p.getOrigin().getHost()) && p.getResources().length == 1 && PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(p.getResources()[0]);
            if (!so) { p.deny(); return; }
            if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) { p.grant(p.getResources()); return; }
            if (pedidoCamera != null) pedidoCamera.deny();
            pedidoCamera = p; requestPermissions(new String[] { Manifest.permission.CAMERA }, CAMERA);
        }
        @Override public void onPermissionRequestCanceled(PermissionRequest p) { if (p == pedidoCamera) pedidoCamera = null; }
        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> r, FileChooserParams p) {
            if (escolha != null) escolha.onReceiveValue(null);
            escolha = r;
            boolean imagem = true, audio = p.getAcceptTypes().length > 0;
            for (String a : p.getAcceptTypes()) { imagem &= a.startsWith("image/"); audio &= a.startsWith("audio/"); }
            Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(imagem && p.getAcceptTypes().length > 0 ? "image/*" : audio ? "audio/*" : "*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
            try { startActivityForResult(i, ESCOLHER); return true; } catch (Exception e) { escolha = null; return false; }
        }
    }

    @Override protected void onActivityResult(int q, int ok, Intent i) {
        if (q == ESCOLHER && escolha != null) {
            Uri[] u = null;
            if (ok == RESULT_OK && i != null) {
                ClipData c = i.getClipData();
                if (c != null) { u = new Uri[c.getItemCount()]; for (int n = 0; n < u.length; n++) u[n] = c.getItemAt(n).getUri(); }
                else if (i.getData() != null) u = new Uri[] { i.getData() };
            }
            escolha.onReceiveValue(u); escolha = null;
        } else if (q == SALVAR) {
            final File de = rascunho; rascunho = null;
            final Uri para = ok == RESULT_OK && i != null ? i.getData() : null;
            if (para == null || de == null) { if (de != null) de.delete(); avisar("salvo", "{\"estado\":\"cancelado\"}"); return; }
            new Thread(() -> {
                String e = "salvo";
                try (InputStream a = new FileInputStream(de); OutputStream s = getContentResolver().openOutputStream(para, "w")) { byte[] b = new byte[1 << 16]; for (int n; (n = a.read(b)) > 0; ) s.write(b, 0, n); } catch (Exception x) { e = "erro"; }
                de.delete(); final String f = e;
                runOnUiThread(() -> avisar("salvo", "{\"estado\":\"" + f + "\"}"));
            }).start();
        } else if (q == PASTA || q == LIVROS) {
            Uri p = ok == RESULT_OK && i != null ? i.getData() : null;
            avisar("pasta", "{\"estado\":\"" + (p == null ? "cancelado" : Copias.usar(this, q == PASTA ? "pasta" : "livros", p) ? "ok" : "erro") + "\"}");
        } else super.onActivityResult(q, ok, i);
    }

    private String avisos() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            return Lembretes.guardado(this).getBoolean("pediu", false) && !shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS) ? "denied" : "default";
        return getSystemService(NotificationManager.class).areNotificationsEnabled() ? "granted" : "denied";
    }
    @Override public void onRequestPermissionsResult(int q, String[] p, int[] r) {
        super.onRequestPermissionsResult(q, p, r);
        if (q == CAMERA && pedidoCamera != null) {
            PermissionRequest c = pedidoCamera; pedidoCamera = null;
            if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) c.grant(c.getResources()); else c.deny();
        }
        if (q == AVISOS) { Lembretes.guardado(this).edit().putBoolean("pediu", true).apply(); avisar("avisos", "{\"estado\":\"" + avisos() + "\"}"); }
    }
    private void instalar() {
        Uri u = getSystemService(DownloadManager.class).getUriForDownloadedFile(baixando); baixando = -1;
        if (u == null) { avisar("atualizacao", "{\"estado\":\"erro\"}"); return; }
        avisar("atualizacao", "{\"estado\":\"pronta\"}");
        try { startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(u, "application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK)); }
        catch (Exception e) { avisar("atualizacao", "{\"estado\":\"erro\"}"); }
    }

    /** O que a tela pode pedir ao Android. Só o conteúdo do próprio APK é carregado aqui. */
    private class Ponte {
        @JavascriptInterface public String versao() {
            try { return new JSONObject().put("nome", getPackageManager().getPackageInfo(getPackageName(), 0).versionName).put("codigo", getPackageManager().getPackageInfo(getPackageName(), 0).versionCode).toString(); } catch (Exception e) { return "{}"; }
        }
        @JavascriptInterface public void tema(int r, int g, int b, boolean escuro) {
            runOnUiThread(() -> {
                int cor = Color.rgb(r, g, b); raiz.setBackgroundColor(cor); tela.setBackgroundColor(cor);
                if (Build.VERSION.SDK_INT >= 30) {
                    int m = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                    getWindow().getInsetsController().setSystemBarsAppearance(escuro ? 0 : m, m);
                } else {
                    getWindow().setStatusBarColor(cor); getWindow().setNavigationBarColor(cor);
                    raiz.setSystemUiVisibility(escuro ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
                }
            });
        }
        /** Só nas montagens de teste: desenha pelo processador, para comparar com a placa gráfica. */
        @JavascriptInterface public void desenhoDeTeste(boolean v) { if (teste()) runOnUiThread(() -> tela.setLayerType(v ? View.LAYER_TYPE_SOFTWARE : View.LAYER_TYPE_NONE, null)); }
        @JavascriptInterface public boolean emTelaCheia() { return cheia; }
        /** Economia de bateria do Android ligada. */
        @JavascriptInterface public boolean economia() { return getSystemService(android.os.PowerManager.class).isPowerSaveMode(); }
        /** A aba de atalhos fica na beirada: ali o arrasto dela vale mais que o gesto de voltar. O Android limita a 200 dp de altura por lado. */
        @JavascriptInterface public void semGesto(float e, float c, float d, float b) {
            if (Build.VERSION.SDK_INT < 29) return;
            runOnUiThread(() -> { float k = getResources().getDisplayMetrics().density; tela.setSystemGestureExclusionRects(d > e ? java.util.Collections.singletonList(new android.graphics.Rect((int) (e * k), (int) (c * k), (int) Math.ceil(d * k), (int) Math.ceil(b * k))) : java.util.Collections.emptyList()); });
        }
        @JavascriptInterface public void telaCheia(boolean v) {
            cheia = v;
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 30) {
                    WindowInsetsController k = getWindow().getInsetsController();
                    k.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                    if (v) k.hide(WindowInsets.Type.systemBars()); else k.show(WindowInsets.Type.systemBars());
                } else getWindow().getDecorView().setSystemUiVisibility(v ? View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY : 0);
                avisar("cheia", "{}");
            });
        }
        @JavascriptInterface public void telaAcesa(boolean v) { runOnUiThread(() -> { if (v) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); }); }
        @JavascriptInterface public void orientacao(String o) { runOnUiThread(() -> setRequestedOrientation("vertical".equals(o) ? ActivityInfo.SCREEN_ORIENTATION_USER_PORTRAIT : "horizontal".equals(o) ? ActivityInfo.SCREEN_ORIENTATION_USER_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED)); }
        @SuppressWarnings("deprecation") @JavascriptInterface public void vibrar(int ms) { if (Settings.System.getInt(getContentResolver(), Settings.System.HAPTIC_FEEDBACK_ENABLED, 1) == 0) return; Vibrator v = getSystemService(Vibrator.class); if (v != null && ms > 0) v.vibrate(VibrationEffect.createOneShot(Math.min(ms, 200), VibrationEffect.DEFAULT_AMPLITUDE)); }

        // salvar arquivo: chega em pedaços, vai para um rascunho e a pessoa escolhe a pasta
        @JavascriptInterface public synchronized boolean arquivoInicio() {
            try { if (escrita != null) escrita.close(); if (rascunho != null) rascunho.delete(); rascunho = File.createTempFile("saida", null, getCacheDir()); escrita = new FileOutputStream(rascunho); return true; } catch (Exception e) { return false; }
        }
        @JavascriptInterface public synchronized boolean arquivoParte(String b64) { try { escrita.write(Base64.decode(b64, Base64.DEFAULT)); return true; } catch (Exception e) { return false; } }
        @JavascriptInterface public synchronized boolean arquivoFim(String nome, String tipo) {
            try { escrita.close(); escrita = null; startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(tipo.isEmpty() ? "application/octet-stream" : tipo).putExtra(Intent.EXTRA_TITLE, nome), SALVAR); return true; } catch (Exception e) { return false; }
        }

        /* backup automático */
        @JavascriptInterface public String pastaCopia() { return Copias.nome(Principal.this, "pasta"); }
        /* livros novos na pasta vigiada */
        @JavascriptInterface public String pastaLivros() { return Copias.nome(Principal.this, "livros"); }
        @JavascriptInterface public boolean escolherPastaLivros() { try { startActivityForResult(Estante.escolher(), LIVROS); return true; } catch (Exception e) { return false; } }
        @JavascriptInterface public void largarPastaLivros() { Copias.largar(Principal.this, "livros"); }
        @JavascriptInterface public void procurarLivros() { copias.execute(() -> { String j = Estante.procurar(Principal.this); runOnUiThread(() -> { if (!isDestroyed()) avisar("estante", j); }); }); }
        @JavascriptInterface public boolean escolherPasta() { try { startActivityForResult(Copias.escolher(), PASTA); return true; } catch (Exception e) { return false; } }
        @JavascriptInterface public void esquecerCopias() { Copias.esquecer(Principal.this); }
        @JavascriptInterface public synchronized boolean arquivoNaPasta(String nome, String tipo) {
            if (!nome.matches("[\\w.-]+")) return false; final File de = rascunho; rascunho = null;
            try { escrita.close(); escrita = null; } catch (Exception e) { if (de != null) de.delete(); return false; }
            new Thread(() -> { boolean foi = Copias.gravar(getApplicationContext(), de, nome, tipo); de.delete(); runOnUiThread(() -> { if (!isDestroyed()) avisar("copia", "{\"estado\":\"" + (foi ? "salvo" : "erro") + "\"}"); }); }).start(); return true;
        }

        @JavascriptInterface public String avisos() { return Principal.this.avisos(); }
        @JavascriptInterface public void pedirAvisos() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 33 && "default".equals(Principal.this.avisos())) requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, AVISOS);
                else startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()));
            });
        }
        @JavascriptInterface public boolean notificar(String titulo, String texto) { if (!"granted".equals(Principal.this.avisos())) return false; Lembretes.mostrar(Principal.this, titulo, texto); return true; }
        @JavascriptInterface public void lembretes(String json) { Lembretes.guardar(Principal.this, json); }

        /** Livro que outro aplicativo mandou abrir, ou vazio. */
        @JavascriptInterface public String recebido() { return recebido; }
        @JavascriptInterface public void recebidoFeito(int n) { if (n != vezRecebido) return; recebido = ""; copias.execute(() -> new File(pastaRecebido(), String.valueOf(n)).delete()); }
        /** Quem abre livros hoje, quando a pessoa já escolheu um aplicativo fixo. */
        @JavascriptInterface public String padraoDeLivros() {
            android.content.pm.ResolveInfo r = getPackageManager().resolveActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(Uri.parse("content://livros/livro.epub"), "application/epub+zip"), android.content.pm.PackageManager.MATCH_DEFAULT_ONLY);
            String p = r == null || r.activityInfo == null ? "" : r.activityInfo.packageName; boolean fixo = !p.isEmpty() && !p.equals("android") && !r.activityInfo.name.contains("Resolver") && !r.activityInfo.name.contains("Chooser");
            return "{\"nosso\":" + p.equals(getPackageName()) + ",\"nome\":" + JSONObject.quote(fixo ? String.valueOf(r.activityInfo.applicationInfo.loadLabel(getPackageManager())) : "") + ",\"pacote\":" + JSONObject.quote(fixo ? p : "") + "}";
        }
        /** Tela de ajustes do Android do aplicativo que abre livros hoje, onde fica "Abrir por padrão". */
        @JavascriptInterface public void ajustesDe(String pacote) { if (pacote.matches("[\\w.]+")) runOnUiThread(() -> { try { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pacote))); } catch (Exception e) { /* tela não existe neste aparelho */ } }); }
        /* leitura em voz alta */
        @JavascriptInterface public String vozes() { if (voz == null) { runOnUiThread(() -> { if (voz == null && !isDestroyed()) voz = new Voz(Principal.this, j -> runOnUiThread(() -> { if (!isDestroyed()) avisar("voz", j); })); }); return ""; } return voz.vozes(); }
        @JavascriptInterface public void vozFalar(int id, String texto, float ritmo, String nome) { Voz v = voz; if (v != null) v.falar(id, texto, ritmo, nome); }
        @JavascriptInterface public void vozParar() { Voz v = voz; if (v != null) v.parar(); }
        /** Tela do Android para baixar ou escolher vozes. */
        @JavascriptInterface public void ajustesDeVoz() { runOnUiThread(() -> { if (voz != null) { voz.fechar(); voz = null; } for (String a : new String[]{"com.android.settings.TTS_SETTINGS", android.speech.tts.TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA, Settings.ACTION_ACCESSIBILITY_SETTINGS}) try { startActivity(new Intent(a)); return; } catch (Exception e) { /* tenta a próxima */ } }); }
        /** Google Tradutor por cima do livro. Falso se ele não está instalado. */
        @JavascriptInterface public boolean traduzir(String texto) {
            Intent i = new Intent(Intent.ACTION_PROCESS_TEXT).setType("text/plain").setPackage("com.google.android.apps.translate").putExtra(Intent.EXTRA_PROCESS_TEXT, texto).putExtra(Intent.EXTRA_PROCESS_TEXT_READONLY, true);
            if (getPackageManager().resolveActivity(i, 0) == null) return false; runOnUiThread(() -> { try { startActivity(i); } catch (Exception e) { /* some entre a consulta e o toque */ } }); return true;
        }
        @JavascriptInterface public boolean compartilharImagem(String nome, String b64) {
            if (!nome.matches("[\\w -]+\\.jpg")) return false;
            try {
                File p = Imagens.pasta(Principal.this); p.mkdirs(); File[] velhas = p.listFiles(); if (velhas != null) for (File v : velhas) v.delete();
                try (OutputStream s = new FileOutputStream(new File(p, nome))) { s.write(Base64.decode(b64, Base64.DEFAULT)); }
                Uri u = Imagens.endereco(Principal.this, nome); Intent i = new Intent(Intent.ACTION_SEND).setType("image/jpeg").putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); i.setClipData(android.content.ClipData.newRawUri(null, u));
                runOnUiThread(() -> { try { startActivity(Intent.createChooser(i, null)); } catch (Exception e) { /* nada para receber */ } }); return true;
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface public void compartilhar(String titulo, String texto) {
            Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, texto); if (!titulo.isEmpty()) i.putExtra(Intent.EXTRA_SUBJECT, titulo);
            runOnUiThread(() -> { try { startActivity(Intent.createChooser(i, null)); } catch (Exception e) { /* nada para receber o texto */ } });
        }
        /** Lê o começo de uma página pública, para mostrar o nome e a logo de um link das notas. Sem cookies, só HTTPS e nunca a rede de casa. */
        @JavascriptInterface public void buscar(String id, String endereco, int max) { buscas.execute(() -> {
            String dados = "", tipo = "", fim = endereco; java.net.HttpURLConnection c = null;
            try {
                java.net.URL u = new java.net.URL(endereco.replaceFirst("^(?i)http:", "https:"));
                for (int k = 0; k < 6; k++) {
                    if (!"https".equals(u.getProtocol())) throw new java.io.IOException();
                    for (java.net.InetAddress a : java.net.InetAddress.getAllByName(u.getHost())) if (a.isLoopbackAddress() || a.isSiteLocalAddress() || a.isLinkLocalAddress() || a.isAnyLocalAddress() || a instanceof java.net.Inet6Address && (a.getAddress()[0] & 0xfe) == 0xfc) throw new java.io.IOException();
                    c = (java.net.HttpURLConnection) u.openConnection(); c.setInstanceFollowRedirects(false); c.setConnectTimeout(8000); c.setReadTimeout(8000);
                    c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36"); c.setRequestProperty("Accept-Language", "pt-BR,pt;q=0.9,en;q=0.6");
                    int s = c.getResponseCode(); if (s >= 300 && s < 400 && c.getHeaderField("Location") != null) { u = new java.net.URL(u, c.getHeaderField("Location")); c.disconnect(); continue; }
                    if (s != 200) throw new java.io.IOException();
                    java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream(); byte[] b = new byte[16384]; int n, teto = Math.min(max, 500000);
                    try (InputStream e = c.getInputStream()) { while (o.size() < teto && (n = e.read(b)) > 0) o.write(b, 0, n); }
                    dados = Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP); tipo = c.getContentType() == null ? "" : c.getContentType(); fim = u.toString(); break;
                }
            } catch (Exception e) { dados = ""; } finally { if (c != null) c.disconnect(); }
            String j = "{\"id\":" + JSONObject.quote(id) + ",\"dados\":\"" + dados + "\",\"tipo\":" + JSONObject.quote(tipo) + ",\"url\":" + JSONObject.quote(fim) + "}";
            runOnUiThread(() -> { if (!isDestroyed()) avisar("busca", j); });
        }); }
        @JavascriptInterface public void teclasVolume(boolean v) { teclasVolume = v; }
        @JavascriptInterface public void widgets(String json) { Widgets.guardar(Principal.this, json); }
        @JavascriptInterface public void widgetCapa(String id, String b64) { Widgets.guardarCapa(Principal.this, id, b64); }
        /** Abre a janela do Android que põe o widget na tela inicial. */
        @JavascriptInterface public boolean porWidget(String nome) {
            Class<?> c = Widgets.classe(nome); android.appwidget.AppWidgetManager m = getSystemService(android.appwidget.AppWidgetManager.class);
            return c != null && m != null && m.isRequestPinAppWidgetSupported() && m.requestPinAppWidget(new android.content.ComponentName(Principal.this, c), null, null);
        }
        /** Só nas montagens de teste: devolve o desenho de um widget, em PNG. */
        @JavascriptInterface public String amostraDeWidget(String nome, int l, int a) { return teste() ? Widgets.amostra(Principal.this, nome, l, a) : ""; }

        @JavascriptInterface public boolean digitalDisponivel() {
            if (Build.VERSION.SDK_INT < 29) return false;
            BiometricManager m = getSystemService(BiometricManager.class); if (m == null) return false;
            return (Build.VERSION.SDK_INT >= 30 ? m.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK) : m.canAuthenticate()) == BiometricManager.BIOMETRIC_SUCCESS;
        }
        /** A janela é do Android; aqui só chega se a pessoa foi reconhecida. */
        @JavascriptInterface public void pedirDigital() {
            if (Build.VERSION.SDK_INT < 28) { runOnUiThread(() -> avisar("digital", "{\"estado\":\"erro\"}")); return; }
            runOnUiThread(() -> {
                BiometricPrompt.Builder p = new BiometricPrompt.Builder(Principal.this).setTitle("Ravenhall").setSubtitle("Confirme que é você").setNegativeButton("Cancelar", getMainExecutor(), (d, n) -> avisar("digital", "{\"estado\":\"cancelado\"}"));
                if (Build.VERSION.SDK_INT >= 29) p.setConfirmationRequired(false);
                if (Build.VERSION.SDK_INT >= 30) p.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK);
                p.build().authenticate(new CancellationSignal(), getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                    @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) { avisar("digital", "{\"estado\":\"ok\"}"); }
                    @Override public void onAuthenticationError(int c, CharSequence t) { avisar("digital", "{\"estado\":\"cancelado\"}"); }
                });
            });
        }

        /** Baixa a versão nova publicada e abre o instalador do Android, que confere se a assinatura é a mesma. */
        @JavascriptInterface public boolean atualizar(String versao) {
            if (baixando != -1) return true;
            try {
                File d = new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "ravenhall.apk"); d.delete();
                baixando = getSystemService(DownloadManager.class).enqueue(new DownloadManager.Request(Uri.parse(PUBLICADO + "ravenhall.apk?v=" + Uri.encode(versao))).setTitle("Ravenhall " + versao).setMimeType("application/vnd.android.package-archive").setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE).setDestinationUri(Uri.fromFile(d)));
                return true;
            } catch (Exception e) { return false; }
        }
    }
}
