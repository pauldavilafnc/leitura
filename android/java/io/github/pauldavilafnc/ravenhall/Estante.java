package io.github.pauldavilafnc.ravenhall;

import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.provider.DocumentsContract.Document;
import java.io.FileNotFoundException;
import java.io.InputStream;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** Procura livros na pasta que a pessoa escolheu. Só lê; nunca muda nem apaga nada lá. */
final class Estante {
    private static final int MAXIMO = 400, FUNDO = 4;
    private static volatile List<Uri> achados = new ArrayList<>();

    static Intent escolher() {
        return new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
            .putExtra(DocumentsContract.EXTRA_INITIAL_URI, DocumentsContract.buildDocumentUri("com.android.externalstorage.documents", "primary:Download"));
    }
    static String procurar(Context c) {
        Uri p = Copias.pasta(c, "livros"); if (p == null) return "{\"estado\":\"sem\",\"lista\":[]}";
        JSONArray l = new JSONArray(); List<Uri> us = new ArrayList<>(); ArrayDeque<String[]> fila = new ArrayDeque<>();
        String raiz = DocumentsContract.getTreeDocumentId(p); fila.add(new String[]{raiz, "0"}); boolean abriu = false;
        while (!fila.isEmpty() && l.length() < MAXIMO) {
            String[] x = fila.poll(); int nivel = Integer.parseInt(x[1]);
            try (Cursor q = c.getContentResolver().query(DocumentsContract.buildChildDocumentsUriUsingTree(p, x[0]), new String[]{Document.COLUMN_DOCUMENT_ID, Document.COLUMN_DISPLAY_NAME, Document.COLUMN_SIZE, Document.COLUMN_MIME_TYPE}, null, null, null)) {
                if (q == null) continue; abriu = true;
                while (q.moveToNext() && l.length() < MAXIMO) {
                    String nome = q.getString(1); if (nome == null || nome.startsWith(".")) continue;
                    if (Document.MIME_TYPE_DIR.equals(q.getString(3))) { if (nivel < FUNDO) fila.add(new String[]{q.getString(0), String.valueOf(nivel + 1)}); continue; }
                    if (!nome.toLowerCase(Locale.ROOT).matches(".*\\.(epub|pdf|mobi|azw3?|prc)") || q.getLong(2) <= 0) continue;
                    l.put(new JSONObject().put("n", us.size()).put("nome", nome).put("tamanho", q.getLong(2))); us.add(DocumentsContract.buildDocumentUriUsingTree(p, q.getString(0)));
                }
            } catch (Exception e) { /* pasta que sumiu no meio */ }
        }
        achados = us;
        try { return new JSONObject().put("estado", abriu ? "ok" : "sem").put("lista", l).toString(); } catch (Exception e) { return "{\"estado\":\"sem\",\"lista\":[]}"; }
    }
    static InputStream abrir(Context c, int n) throws FileNotFoundException {
        List<Uri> l = achados; if (n < 0 || n >= l.size()) throw new FileNotFoundException();
        try { InputStream s = c.getContentResolver().openInputStream(l.get(n)); if (s == null) throw new FileNotFoundException(); return s; } catch (SecurityException e) { throw new FileNotFoundException(); }
    }
}
