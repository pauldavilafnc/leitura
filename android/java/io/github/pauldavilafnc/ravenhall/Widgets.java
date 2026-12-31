package io.github.pauldavilafnc.ravenhall;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.net.Uri;
import android.os.Bundle;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextPaint;
import android.text.TextUtils;
import android.util.Base64;
import android.widget.RemoteViews;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.util.Calendar;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widgets da tela inicial. Cada um é desenhado inteiro como imagem, com os dados que o aplicativo guardou por último. */
public abstract class Widgets extends AppWidgetProvider {
    public static class Livros extends Widgets { @Override String nome() { return "livros"; } }
    public static class Livro extends Widgets { @Override String nome() { return "livro"; } }
    public static class Continuar extends Widgets { @Override String nome() { return "continuar"; } }
    public static class Meta extends Widgets { @Override String nome() { return "meta"; } }
    public static class Semana extends Widgets { @Override String nome() { return "semana"; } }
    public static class Frase extends Widgets { @Override String nome() { return "frase"; } }
    private static final Class<?>[] TODOS = { Livros.class, Livro.class, Continuar.class, Meta.class, Semana.class, Frase.class };
    private static final String[] NOMES = { "livros", "livro", "continuar", "meta", "semana", "frase" };
    abstract String nome();

    static Class<?> classe(String nome) { for (int i = 0; i < NOMES.length; i++) if (NOMES[i].equals(nome)) return TODOS[i]; return null; }
    private static SharedPreferences guardado(Context c) { return c.getSharedPreferences("widgets", Context.MODE_PRIVATE); }
    private static JSONObject dados(Context c) { try { return new JSONObject(guardado(c).getString("dados", "{}")); } catch (Exception e) { return new JSONObject(); } }
    private static String limpo(String id) { return id.replaceAll("[^A-Za-z0-9-]", "_"); }
    private static File arquivo(Context c, String id) { File d = new File(c.getFilesDir(), "widgets"); d.mkdirs(); return new File(d, limpo(id) + ".jpg"); }

    /* ---------- o que chega do aplicativo ---------- */
    static void guardarCapa(Context c, String id, String b64) { try (FileOutputStream s = new FileOutputStream(arquivo(c, id))) { s.write(Base64.decode(b64, Base64.DEFAULT)); } catch (Exception e) { /* o widget usa a cor do tema */ } }
    static void guardar(Context c, String json) {
        guardado(c).edit().putString("dados", json).apply();
        try { // capas de livros que saíram do widget não ficam no aparelho
            Set<String> usados = new HashSet<>(); JSONArray l = new JSONObject(json).getJSONArray("livros");
            for (int i = 0; i < l.length(); i++) usados.add(limpo(l.getJSONObject(i).getString("id")) + ".jpg");
            File[] fs = new File(c.getFilesDir(), "widgets").listFiles(); if (fs != null) for (File f : fs) if (!usados.contains(f.getName())) f.delete();
        } catch (Exception e) { /* fica para a próxima */ }
        todos(c);
    }
    /** Redesenha os que estão na tela inicial e marca a próxima virada do dia. */
    static void todos(Context c) {
        AppWidgetManager m = c.getSystemService(AppWidgetManager.class); if (m == null) return; boolean ha = false;
        for (int i = 0; i < TODOS.length; i++) for (int id : m.getAppWidgetIds(new ComponentName(c, TODOS[i]))) { mostrar(c, m, id, NOMES[i]); ha = true; }
        virada(c, ha);
    }
    /** Os widgets só mudam quando a pessoa lê ou quando o dia vira. O alarme é do tipo que não acorda o aparelho: espera a tela acender. */
    private static void virada(Context c, boolean ha) {
        AlarmManager am = c.getSystemService(AlarmManager.class); PendingIntent p = PendingIntent.getBroadcast(c, 4, new Intent(c, Lembretes.class).setAction(Lembretes.VIRAR), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (!ha) { am.cancel(p); return; }
        Calendar k = Calendar.getInstance(); k.add(Calendar.DAY_OF_MONTH, 1); k.set(Calendar.HOUR_OF_DAY, 0); k.set(Calendar.MINUTE, 1); k.set(Calendar.SECOND, 0); am.set(AlarmManager.RTC, k.getTimeInMillis(), p);
    }

    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { for (int id : ids) mostrar(c, m, id, nome()); virada(c, true); }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle b) { mostrar(c, m, id, nome()); }

    private static PendingIntent abrir(Context c, String rota) {
        return PendingIntent.getActivity(c, 3, new Intent(Intent.ACTION_VIEW, Uri.parse("ravenhall://abrir" + rota), c, Principal.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
    private static String rotaDoLivro(JSONObject l) { return (l.optBoolean("ler") && l.optBoolean("lendo") ? "/ler/" : "/livro/") + Uri.encode(l.optString("id")); }

    private static void mostrar(Context c, AppWidgetManager m, int id, String nome) {
        Bundle o = m.getAppWidgetOptions(id); int i = 0; while (!NOMES[i].equals(nome)) i++;
        int[][] padrao = { { 320, 150 }, { 100, 150 }, { 320, 150 }, { 150, 150 }, { 320, 72 }, { 320, 150 } };
        int l = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0), a = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        if (l < 40 || a < 40) { l = padrao[i][0]; a = padrao[i][1]; }
        JSONObject d = dados(c); JSONArray livros = d.optJSONArray("livros"); int n = livros == null ? 0 : livros.length();
        RemoteViews v;
        if (nome.equals("livros") && n > 0) {
            v = new RemoteViews(c.getPackageName(), R.layout.w_livros); int[] onde = { R.id.livro1, R.id.livro2, R.id.livro3 };
            for (int k = 0; k < 3; k++) {
                if (k >= n) { v.setImageViewBitmap(onde[k], null); continue; }
                JSONObject x = livros.optJSONObject(k); Pintor p = new Pintor(c, d, l / 3, a); p.capaReta(x);
                v.setImageViewBitmap(onde[k], p.b); v.setContentDescription(onde[k], x.optString("titulo")); v.setOnClickPendingIntent(onde[k], abrir(c, rotaDoLivro(x)));
            }
        } else {
            v = new RemoteViews(c.getPackageName(), R.layout.w_inteiro); Pintor p = new Pintor(c, d, l, a); p.pintar(nome);
            String rota = n == 0 ? "/explorar" : nome.equals("meta") || nome.equals("semana") ? "/" : nome.equals("frase") ? "/notas" : rotaDoLivro(livros.optJSONObject(0));
            v.setImageViewBitmap(R.id.tela, p.b); v.setContentDescription(R.id.tela, p.fala); v.setOnClickPendingIntent(R.id.tudo, abrir(c, rota));
        }
        try { m.updateAppWidget(id, v); } catch (Exception e) { /* imagem grande demais para esta tela: o widget anterior continua */ }
    }
    static String amostra(Context c, String nome, int l, int a) {
        JSONObject d = dados(c); Pintor p = new Pintor(c, d, l, a); JSONArray x = d.optJSONArray("livros");
        if (nome.equals("livros") && x != null && x.length() > 0) { int n = Math.min(3, x.length()); for (int k = 0; k < n; k++) { Pintor q = new Pintor(c, d, l / 3, a); q.capaReta(x.optJSONObject(k)); p.g.drawBitmap(q.b, k * p.L / 3f, 0, null); } } else p.pintar(nome);
        ByteArrayOutputStream s = new ByteArrayOutputStream(); p.b.compress(Bitmap.CompressFormat.PNG, 100, s); return Base64.encodeToString(s.toByteArray(), Base64.NO_WRAP);
    }

    /* ---------- desenho ---------- */
    private static class Pintor {
        final Context c; final JSONObject d; final int L, A; final float u; final Bitmap b; final Canvas g; String fala = "Ravenhall";
        final int cor, cor2, superficie, tinta, tinta2, realce, sobre;
        Pintor(Context c, JSONObject d, int l, int a) {
            this.c = c; this.d = d; float k = Math.min(c.getResources().getDisplayMetrics().density, 1000f / Math.max(l, a)); u = k; L = Math.max(1, Math.round(l * k)); A = Math.max(1, Math.round(a * k));
            b = Bitmap.createBitmap(L, A, Bitmap.Config.ARGB_8888); g = new Canvas(b);
            cor = cor("cor", 0xFF7C3AED); cor2 = cor("cor2", 0xFF4C1D95); superficie = cor("superficie", 0xFF271C48); tinta = cor("tinta", 0xFFF2EDF7); tinta2 = cor("tinta2", 0xFFB9AECB); realce = cor("realce", 0xFFC4A5FF); sobre = cor("sobre", Color.WHITE);
        }
        private int cor(String n, int p) { JSONArray x = d.optJSONArray(n); return x == null ? p : Color.rgb(x.optInt(0), x.optInt(1), x.optInt(2)); }
        private static int comAlfa(int c, float a) { return Color.argb(Math.round(255 * a), Color.red(c), Color.green(c), Color.blue(c)); }
        private TextPaint letra(float t, int peso, int cor) { TextPaint p = new TextPaint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG); p.setTypeface(c.getResources().getFont(R.font.manrope)); p.setFontVariationSettings("'wght' " + peso); p.setTextSize(t * u); p.setColor(cor); p.setLetterSpacing(-.01f); return p; }
        private StaticLayout bloco(String t, TextPaint p, float larg, int linhas, Layout.Alignment al) { return StaticLayout.Builder.obtain(t, 0, t.length(), p, Math.max(1, Math.round(larg))).setMaxLines(linhas).setEllipsize(TextUtils.TruncateAt.END).setAlignment(al).setIncludePad(false).setLineSpacing(0, 1.04f).build(); }
        private void em(StaticLayout s, float x, float y) { g.save(); g.translate(x, y); s.draw(g); g.restore(); }
        private void cartao(boolean colorido) {
            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); float r = 24 * u; RectF f = new RectF(0, 0, L, A);
            if (colorido) p.setShader(new LinearGradient(0, 0, L, A, cor, cor2, Shader.TileMode.CLAMP)); else p.setColor(comAlfa(superficie, .95f)); g.drawRoundRect(f, r, r, p);
            p.setShader(null); p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(Math.max(1, u)); p.setColor(comAlfa(colorido ? Color.WHITE : tinta, colorido ? .22f : .10f)); f.inset(u / 2, u / 2); g.drawRoundRect(f, r, r, p);
        }
        private Bitmap capa(JSONObject l) { Bitmap x = BitmapFactory.decodeFile(arquivo(c, l.optString("id")).getPath()); if (x != null) return x; x = Bitmap.createBitmap(2, 3, Bitmap.Config.ARGB_8888); x.eraseColor(cor2); return x; }
        private JSONObject livro(int i) { JSONArray l = d.optJSONArray("livros"); return l == null ? null : l.optJSONObject(i); }

        void pintar(String nome) {
            JSONObject l = livro(0);
            switch (nome) {
                case "meta": meta(); break; case "semana": semana(); break; case "frase": frase(); break;
                case "livro": if (l == null) vazio(); else { fala = l.optString("titulo"); emPe(l, 4 * u, 4 * u, L - 8 * u, A - 12 * u); } break;
                case "continuar": if (l == null) vazio(); else continuar(l); break;
                default: vazio();
            }
        }
        private void vazio() { cartao(true); fala = "Escolha seu primeiro livro"; StaticLayout s = bloco(fala, letra(15, 700, sobre), L - 28 * u, 3, Layout.Alignment.ALIGN_CENTER); em(s, 14 * u, (A - s.getHeight()) / 2f); }

        /** Capa de frente, com cantos e vinco, ocupando a altura que houver. */
        void capaReta(JSONObject l) {
            float m = 5 * u, larg = Math.min(L - 2 * m, (A - 2 * m) * 2 / 3f), alt = larg * 1.5f, x = (L - larg) / 2, y = (A - alt) / 2; RectF f = new RectF(x, y, x + larg, y + alt); Path r = new Path(); r.addRoundRect(f, 7 * u, 7 * u, Path.Direction.CW);
            g.save(); g.clipPath(r); g.drawBitmap(capa(l), null, f, new Paint(Paint.FILTER_BITMAP_FLAG)); Paint p = new Paint(); p.setShader(new LinearGradient(x, 0, x + larg * .12f, 0, new int[] { 0x66000000, 0x22FFFFFF, 0x26000000, 0 }, new float[] { 0, .3f, .55f, 1 }, Shader.TileMode.CLAMP)); g.drawRect(f, p); g.restore();
        }
        /** Livro virado de lado: a capa e a lombada são distorcidas em perspectiva. */
        private float emPe(JSONObject l, float x, float y, float larg, float alt) {
            final float K = .60f, S = .115f; // largura da capa e da lombada em relação à altura
            float h = Math.min(alt, larg / (K + S)), w = h * K, s = h * S, x0 = x + (larg - w - s) / 2, y0 = y + (alt - h) / 2;
            Bitmap capa = capa(l); int cw = capa.getWidth(), ch = capa.getHeight(); Paint f = new Paint(Paint.FILTER_BITMAP_FLAG | Paint.ANTI_ALIAS_FLAG);
            Paint sombra = new Paint(); float sx = x0 + (w + s) * .55f, sy = y0 + h * .985f; g.save(); g.translate(sx, sy); g.scale(1, .10f); sombra.setShader(new RadialGradient(0, 0, (w + s) * .54f, new int[] { 0x99000000, 0x44000000, 0 }, new float[] { 0, .55f, 1 }, Shader.TileMode.CLAMP)); g.drawCircle(0, 0, (w + s) * .54f, sombra); g.restore();
            float e = h * .030f, t = h * .055f; Path frente = quadro(x0 + s, y0, x0 + s + w, y0 + t, x0 + s + w, y0 + h - t, x0 + s, y0 + h), lado = quadro(x0, y0 + e, x0 + s, y0, x0 + s, y0 + h, x0, y0 + h - e);
            Matrix m = new Matrix();
            m.setPolyToPoly(new float[] { 0, 0, cw, 0, cw, ch, 0, ch }, 0, new float[] { x0 + s, y0, x0 + s + w, y0 + t, x0 + s + w, y0 + h - t, x0 + s, y0 + h }, 0, 4); g.drawBitmap(capa, m, f);
            Paint luz = new Paint(Paint.ANTI_ALIAS_FLAG); luz.setShader(new LinearGradient(x0 + s, 0, x0 + s + w, 0, new int[] { 0x3D000000, 0, 0x2EFFFFFF, 0, 0x33000000 }, new float[] { 0, .05f, .08f, .4f, 1 }, Shader.TileMode.CLAMP)); g.drawPath(frente, luz);
            int fatia = Math.max(1, cw / 28); Bitmap tira = Bitmap.createBitmap(capa, 0, 0, fatia, ch); // a lombada continua a borda da capa
            m.setPolyToPoly(new float[] { 0, 0, fatia, 0, fatia, ch, 0, ch }, 0, new float[] { x0, y0 + e, x0 + s, y0, x0 + s, y0 + h, x0, y0 + h - e }, 0, 4); g.drawBitmap(tira, m, f);
            luz.setShader(new LinearGradient(x0, 0, x0 + s, 0, 0x99000000, 0x4D000000, Shader.TileMode.CLAMP)); g.drawPath(lado, luz);
            TextPaint p = letra(1, 700, 0xF2FFFFFF); p.setTextSize(s * .46f); String n = TextUtils.ellipsize(l.optString("titulo"), p, h * .8f, TextUtils.TruncateAt.END).toString(); g.save(); g.translate(x0 + s * .5f, y0 + h / 2); g.rotate(90); p.setTextAlign(Paint.Align.CENTER); g.drawText(n, 0, s * .16f, p); g.restore();
            return x0 + s + w;
        }
        private static Path quadro(float... p) { Path q = new Path(); q.moveTo(p[0], p[1]); q.lineTo(p[2], p[3]); q.lineTo(p[4], p[5]); q.lineTo(p[6], p[7]); q.close(); return q; }
        private void barra(float x, float y, float l, float a, float v, int fundo, int cheio) { Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); p.setColor(fundo); g.drawRoundRect(x, y, x + l, y + a, a / 2, a / 2, p); if (v <= 0) return; p.setColor(cheio); g.drawRoundRect(x, y, x + Math.max(a, l * Math.min(1, v)), y + a, a / 2, a / 2, p); }

        private void continuar(JSONObject l) {
            cartao(true); boolean baixo = A < 118 * u; float pad = 14 * u, lb = Math.min(L * .36f, (A - 2 * pad) * .74f), x = pad + lb + 14 * u, w = L - x - pad; emPe(l, pad, pad, lb, A - 2 * pad - 4 * u);
            double pct = l.optDouble("pct", -1); int pg = l.optInt("pagina"), tot = l.optInt("paginas"); String n = pct < 0 ? "Página " + pg : (int) Math.floor(pct) + "%"; fala = l.optString("titulo") + ", " + n;
            StaticLayout t = bloco(l.optString("titulo"), letra(15.5f, 750, sobre), w, baixo ? 1 : 2, Layout.Alignment.ALIGN_NORMAL); TextPaint np = letra(24, 800, sobre), sp = letra(12, 500, comAlfa(sobre, .85f));
            float botao = baixo ? 0 : 36 * u, alt = t.getHeight() + 30 * u + 14 * u + (botao > 0 ? botao + 8 * u : 0), y = (A - alt) / 2; em(t, x, y); y += t.getHeight() + 26 * u; g.drawText(n, x, y, np);
            if (pct >= 0) { String s = pg + " de " + tot; float nx = x + np.measureText(n) + 8 * u; if (nx + sp.measureText(s) <= x + w) g.drawText(s, nx, y, sp); barra(x, y + 9 * u, w, 6 * u, (float) (pct / 100), comAlfa(sobre, .28f), sobre); }
            if (botao > 0) { y += 24 * u; Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); p.setColor(comAlfa(sobre, .20f)); g.drawRoundRect(x, y, x + w, y + botao, 11 * u, 11 * u, p); TextPaint bp = letra(14, 700, sobre); bp.setTextAlign(Paint.Align.CENTER); g.drawText(l.optBoolean("ler") ? "Continuar" : "Registrar", x + w / 2, y + botao / 2 + 5 * u, bp); }
        }
        private int lidas(int atras) { Calendar k = Calendar.getInstance(); k.add(Calendar.DAY_OF_MONTH, -atras); JSONObject x = d.optJSONObject("dias"); return x == null ? 0 : x.optInt(String.format(Locale.ROOT, "%04d-%02d-%02d", k.get(Calendar.YEAR), k.get(Calendar.MONTH) + 1, k.get(Calendar.DAY_OF_MONTH))); }
        /** A sequência só continua valendo se houve leitura hoje ou ontem. */
        private int sequencia() { return lidas(0) > 0 || lidas(1) > 0 ? d.optInt("sequencia") : 0; }

        private void meta() {
            cartao(false); int h = lidas(0), alvo = Math.max(1, d.optInt("meta", 20)); fala = h + " de " + alvo + " páginas hoje"; TextPaint np = letra(24, 800, tinta), sp = letra(13, 600, tinta2), fp = letra(12, 500, tinta2); String n = String.valueOf(h), s = " de " + alvo;
            float t = Math.min(A - 74 * u, L - 40 * u), y = (A - t - 48 * u) / 2; if (t > 24 * u) tinteiro((L - t) / 2, y, t, h / (float) alvo); else t = 0;
            float w = np.measureText(n) + sp.measureText(s), x = (L - w) / 2; y += t + 26 * u; g.drawText(n, x, y, np); g.drawText(s, x + np.measureText(n), y, sp); fp.setTextAlign(Paint.Align.CENTER); g.drawText("páginas hoje", L / 2f, y + 17 * u, fp);
        }
        private void tinteiro(float x, float y, float t, float nivel) {
            g.save(); g.translate(x, y); g.scale(t / 100, t / 100); g.translate(0, -5); Path v = new Path(); v.moveTo(34, 34); v.rLineTo(32, 0); v.rLineTo(0, 7); v.rCubicTo(0, 3, 2, 4.5f, 5, 6); v.rCubicTo(11, 5, 17, 13, 17, 25); v.rLineTo(0, 14); v.rCubicTo(0, 9, -6, 14, -15, 14); v.lineTo(27, 100); v.rCubicTo(-9, 0, -15, -5, -15, -14); v.lineTo(12, 72); v.rCubicTo(0, -12, 6, -20, 17, -25); v.rCubicTo(3, -1.5f, 5, -3, 5, -6); v.close();
            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); p.setColor(comAlfa(tinta, .13f)); g.drawPath(v, p);
            if (nivel > 0) { float topo = 96 - Math.min(1, nivel) * 54; g.save(); g.clipPath(v); Path o = new Path(); o.moveTo(0, topo + 2); o.quadTo(25, topo - 4, 50, topo + 2); o.quadTo(75, topo + 8, 100, topo + 2); o.lineTo(100, 104); o.lineTo(0, 104); o.close(); p.setColor(Color.BLACK); p.setShader(new LinearGradient(0, topo, 0, 100, cor, cor2, Shader.TileMode.CLAMP)); g.drawPath(o, p); p.setShader(null); g.restore(); }
            p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(1.6f); p.setColor(comAlfa(tinta, .42f)); g.drawPath(v, p); p.setStrokeWidth(3.5f); p.setStrokeCap(Paint.Cap.ROUND); p.setColor(0xD9FFFFFF); Path b = new Path(); b.moveTo(20, 72); b.rCubicTo(0, -8, 4, -13, 10, -17); g.drawPath(b, p); g.drawLine(19.5f, 81, 19.5f, 85, p);
            p.setStyle(Paint.Style.FILL); p.setColor(cor); g.drawRoundRect(30, 25, 70, 35, 4, 4, p); p.setColor(cor2); g.drawRoundRect(36, 13, 64, 27, 5, 5, p); g.restore();
        }
        private void gota(float x, float y, float t, boolean cheia, boolean hoje) {
            Path q = new Path(); q.moveTo(x, y - t * .56f); q.cubicTo(x + t * .16f, y - t * .28f, x + t * .38f, y - t * .06f, x + t * .38f, y + t * .16f); q.cubicTo(x + t * .38f, y + t * .40f, x + t * .2f, y + t * .54f, x, y + t * .54f); q.cubicTo(x - t * .2f, y + t * .54f, x - t * .38f, y + t * .40f, x - t * .38f, y + t * .16f); q.cubicTo(x - t * .38f, y - t * .06f, x - t * .16f, y - t * .28f, x, y - t * .56f); q.close();
            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); if (cheia) p.setColor(realce); else { p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(1.7f * u); p.setColor(hoje ? realce : comAlfa(tinta, .38f)); } g.drawPath(q, p);
        }
        private void semana() {
            cartao(false); int s = sequencia(); fala = s + (s == 1 ? " dia seguido" : " dias seguidos"); boolean alto = A > 104 * u; float pad = 16 * u; TextPaint np = letra(alto ? 34 : 28, 800, tinta), sp = letra(12.5f, 500, tinta2), dp = letra(11, 600, tinta2); dp.setTextAlign(Paint.Align.CENTER);
            float x, w, y; String n = String.valueOf(s), r = s == 1 ? "dia seguido" : "dias seguidos";
            if (alto) { g.drawText(n, pad, pad + 30 * u, np); g.drawText(r, pad + np.measureText(n) + 8 * u, pad + 30 * u, sp); x = pad; w = L - 2 * pad; y = A - pad - 14 * u; }
            else { g.drawText(n, pad, A / 2f + 4 * u, np); g.drawText(r, pad, A / 2f + 21 * u, sp); x = pad + sp.measureText(r) + 16 * u; w = L - x - pad; y = A / 2f + 9 * u; }
            float passo = w / 7, t = Math.min(20 * u, passo * .85f); Calendar k = Calendar.getInstance(); k.add(Calendar.DAY_OF_MONTH, -6);
            for (int i = 0; i < 7; i++) { float cx = x + passo * (i + .5f); dp.setColor(i == 6 ? realce : tinta2); g.drawText("DSTQQSS".substring(k.get(Calendar.DAY_OF_WEEK) - 1, k.get(Calendar.DAY_OF_WEEK)), cx, y - 15 * u, dp); gota(cx, y + 2 * u, t, lidas(6 - i) > 0, i == 6); k.add(Calendar.DAY_OF_MONTH, 1); }
        }
        private void frase() {
            JSONArray f = d.optJSONArray("frases"); cartao(true); float pad = 18 * u; int n = f == null ? 0 : f.length(); String t = "Os trechos que você destacar nos livros aparecem aqui.", l = "";
            if (n > 0) { JSONObject x = f.optJSONObject((int) (System.currentTimeMillis() / (6 * 3600_000L) % n)); t = "“" + x.optString("texto").replaceAll("\\s+", " ").trim() + "”"; l = x.optString("livro"); } fala = t;
            float rod = l.isEmpty() ? 0 : 22 * u, alt = A - 2 * pad - rod; StaticLayout s = null; for (float k = 18; k >= 12; k -= 1) { TextPaint p = letra(k, 600, sobre); int linhas = Math.max(1, (int) (alt / (p.getFontSpacing() * 1.04f))); s = bloco(t, p, L - 2 * pad, linhas, Layout.Alignment.ALIGN_NORMAL); if (s.getLineCount() == 0 || s.getEllipsisCount(s.getLineCount() - 1) == 0) break; }
            em(s, pad, pad + Math.max(0, (alt - s.getHeight()) / 2)); if (rod > 0) em(bloco(l, letra(12.5f, 600, comAlfa(sobre, .8f)), L - 2 * pad, 1, Layout.Alignment.ALIGN_NORMAL), pad, A - pad - 15 * u);
        }
    }
}
