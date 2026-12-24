package io.github.pauldavilafnc.ravenhall;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import java.util.Calendar;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** Lembretes de leitura pelo despertador do Android: tocam na hora mesmo com o aplicativo fechado. */
public class Lembretes extends BroadcastReceiver {
    static final String TOCAR = "io.github.pauldavilafnc.ravenhall.TOCAR", CANAL = "leitura";

    static SharedPreferences guardado(Context c) { return c.getSharedPreferences("lembretes", Context.MODE_PRIVATE); }

    @Override public void onReceive(Context c, Intent i) {
        if (TOCAR.equals(i.getAction())) tocar(c, i.getLongExtra("hora", 0));
        agendar(c);
    }

    /** Recebe do aplicativo: {"lista":[{titulo,hora,dias,ativo}],"cumprida":"2026-12-24"} */
    static void guardar(Context c, String json) {
        guardado(c).edit().putString("dados", json).apply();
        agendar(c);
    }

    private static JSONArray lista(Context c) {
        try { return new JSONObject(guardado(c).getString("dados", "{}")).optJSONArray("lista"); } catch (Exception e) { return null; }
    }

    static long proxima(JSONObject l, long depois) throws Exception {
        if (!l.optBoolean("ativo")) return Long.MAX_VALUE;
        String[] h = l.getString("hora").split(":");
        JSONArray dias = l.getJSONArray("dias");
        for (int n = 0; n < 8; n++) {
            Calendar k = Calendar.getInstance();
            k.setTimeInMillis(depois);
            k.add(Calendar.DAY_OF_MONTH, n);
            k.set(Calendar.HOUR_OF_DAY, Integer.parseInt(h[0])); k.set(Calendar.MINUTE, Integer.parseInt(h[1])); k.set(Calendar.SECOND, 0); k.set(Calendar.MILLISECOND, 0);
            if (k.getTimeInMillis() <= depois) continue;
            for (int d = 0; d < dias.length(); d++) if (dias.getInt(d) == k.get(Calendar.DAY_OF_WEEK) - 1) return k.getTimeInMillis();
        }
        return Long.MAX_VALUE;
    }

    static void agendar(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        long agora = System.currentTimeMillis(), menor = Long.MAX_VALUE;
        JSONArray l = lista(c);
        for (int i = 0; l != null && i < l.length(); i++) try { menor = Math.min(menor, proxima(l.getJSONObject(i), agora)); } catch (Exception e) { /* registro estranho não derruba os outros */ }
        PendingIntent p = PendingIntent.getBroadcast(c, 1, new Intent(c, Lembretes.class).setAction(TOCAR).putExtra("hora", menor), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (menor == Long.MAX_VALUE) { am.cancel(p); return; }
        if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, menor, p);
        else am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, menor, p);
    }

    private static void tocar(Context c, long hora) {
        // aparelho desligado na hora marcada: um aviso muito atrasado só atrapalha
        if (hora == 0 || System.currentTimeMillis() - hora > 3 * 3600_000L) return;
        try {
            Calendar k = Calendar.getInstance();
            String hoje = String.format(Locale.ROOT, "%04d-%02d-%02d", k.get(Calendar.YEAR), k.get(Calendar.MONTH) + 1, k.get(Calendar.DAY_OF_MONTH));
            if (hoje.equals(new JSONObject(guardado(c).getString("dados", "{}")).optString("cumprida"))) return;
            JSONArray l = lista(c);
            for (int i = 0; l != null && i < l.length(); i++) if (proxima(l.getJSONObject(i), hora - 1) == hora) { mostrar(c, l.getJSONObject(i).getString("titulo"), "Algumas páginas hoje já contam."); return; }
        } catch (Exception e) { /* nada para mostrar */ }
    }

    static void mostrar(Context c, String titulo, String texto) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(CANAL, "Lembretes de leitura", NotificationManager.IMPORTANCE_HIGH));
        PendingIntent abrir = PendingIntent.getActivity(c, 2, new Intent(c, Principal.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), PendingIntent.FLAG_IMMUTABLE);
        nm.notify(1, new Notification.Builder(c, CANAL).setSmallIcon(R.drawable.aviso).setColor(0xFF74379B).setContentTitle(titulo).setContentText(texto).setContentIntent(abrir).setAutoCancel(true).build());
    }
}
