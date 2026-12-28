package io.github.pauldavilafnc.ravenhall;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/** Lê em voz alta com o motor de fala do próprio Android. A página manda frase por frase e recebe o andamento. */
final class Voz extends UtteranceProgressListener implements TextToSpeech.OnInitListener, AudioManager.OnAudioFocusChangeListener {
    interface Ouvinte { void diga(String json); }
    private final Ouvinte ouvinte; private final AudioManager som; private final AudioFocusRequest foco; private final TextToSpeech motor;
    private volatile int estado; private String vozAtual = ""; private boolean comFoco;

    Voz(Context c, Ouvinte o) {
        ouvinte = o; som = c.getSystemService(AudioManager.class);
        AudioAttributes a = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
        // música de outro aplicativo abaixa; a do próprio leitor continua
        foco = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(a).setOnAudioFocusChangeListener(this).build();
        motor = new TextToSpeech(c.getApplicationContext(), this); motor.setAudioAttributes(a);
    }
    @Override public void onInit(int s) { if (s == TextToSpeech.SUCCESS) { motor.setOnUtteranceProgressListener(this); estado = 1; } else estado = -1; }

    /** Vazio enquanto o motor abre. */
    String vozes() {
        if (estado == 0) return ""; if (estado < 0) return "{\"erro\":\"motor\",\"lista\":[]}";
        try {
            JSONArray l = new JSONArray(); Set<android.speech.tts.Voice> vs = motor.getVoices();
            if (vs != null) for (android.speech.tts.Voice v : vs) {
                if (v.getFeatures() != null && v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                if (!v.getLocale().getLanguage().matches("pt|por|en|eng|es|spa")) continue;
                l.put(new JSONObject().put("id", v.getName()).put("nome", v.getName()).put("lingua", v.getLocale().toLanguageTag()).put("rede", v.isNetworkConnectionRequired()));
            }
            return new JSONObject().put("lista", l).toString();
        } catch (Exception e) { return "{\"erro\":\"motor\",\"lista\":[]}"; }
    }
    synchronized void falar(int id, String texto, float ritmo, String voz) {
        if (estado != 1) { diga("erro", String.valueOf(id), 0); return; }
        if (!comFoco) comFoco = som.requestAudioFocus(foco) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
        if (!voz.isEmpty() && !voz.equals(vozAtual)) { try { for (android.speech.tts.Voice v : motor.getVoices()) if (v.getName().equals(voz)) { motor.setVoice(v); vozAtual = voz; break; } } catch (Exception e) { /* fica a voz padrão */ } }
        motor.setSpeechRate(Math.max(.4f, Math.min(3f, ritmo)));
        if (motor.speak(texto, TextToSpeech.QUEUE_ADD, new Bundle(), String.valueOf(id)) == TextToSpeech.ERROR) diga("erro", String.valueOf(id), 0);
    }
    synchronized void parar() { if (estado == 1) motor.stop(); if (comFoco) { som.abandonAudioFocusRequest(foco); comFoco = false; } }
    void fechar() { parar(); motor.shutdown(); }

    private void diga(String t, String id, int a) { ouvinte.diga("{\"t\":\"" + t + "\",\"id\":" + (id.matches("\\d+") ? id : "0") + ",\"a\":" + a + "}"); }
    @Override public void onStart(String id) { diga("inicio", id, 0); }
    @Override public void onDone(String id) { diga("fim", id, 0); }
    @Override public void onStop(String id, boolean cortada) { /* foi a página que pediu */ }
    @SuppressWarnings("deprecation") @Override public void onError(String id) { diga("erro", id, 0); }
    @Override public void onError(String id, int codigo) { diga("erro", id, codigo); }
    @Override public void onRangeStart(String id, int a, int f, int quadro) { diga("palavra", id, a); }
    /** Ligação, outro vídeo: a leitura pausa. */
    @Override public void onAudioFocusChange(int m) { if (m == AudioManager.AUDIOFOCUS_LOSS || m == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) diga("interrompida", "0", 0); }
}
