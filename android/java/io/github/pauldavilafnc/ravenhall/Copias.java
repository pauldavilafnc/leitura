package io.github.pauldavilafnc.ravenhall;

import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.UriPermission;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import org.json.JSONArray;

/** Backup automático na pasta que a pessoa escolheu. Só apaga cópias antigas que este aplicativo mesmo criou. */
final class Copias {
    private static final int GUARDAR = 3, ACESSO = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
    private static SharedPreferences guardado(Context c) { return c.getSharedPreferences("copias", Context.MODE_PRIVATE); }
    private static Uri pasta(Context c) { return pasta(c, "pasta"); }
    /** "pasta" é a do backup; "livros", a que é vigiada. */
    static Uri pasta(Context c, String qual) { String s = guardado(c).getString(qual, ""); return s.isEmpty() ? null : Uri.parse(s); }
    private static Uri raiz(Uri p) { return DocumentsContract.buildDocumentUriUsingTree(p, DocumentsContract.getTreeDocumentId(p)); }

    static Intent escolher() {
        return new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).addFlags(ACESSO | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
            .putExtra(DocumentsContract.EXTRA_INITIAL_URI, DocumentsContract.buildDocumentUri("com.android.externalstorage.documents", "primary:Documents"));
    }
    static boolean usar(Context c, String qual, Uri nova) {
        ContentResolver r = c.getContentResolver();
        try { r.takePersistableUriPermission(nova, qual.equals("livros") ? Intent.FLAG_GRANT_READ_URI_PERMISSION : ACESSO); } catch (SecurityException e) { return false; }
        SharedPreferences.Editor e = guardado(c).edit().putString(qual, nova.toString()); if (qual.equals("pasta")) e.remove("feitas"); e.commit(); soltar(c); return true;
    }
    static void largar(Context c, String qual) { guardado(c).edit().remove(qual).commit(); soltar(c); }
    /** Devolve ao Android o acesso às pastas que não são mais usadas. */
    private static void soltar(Context c) {
        ContentResolver r = c.getContentResolver(); Uri a = pasta(c), b = pasta(c, "livros");
        for (UriPermission p : r.getPersistedUriPermissions()) if (!p.getUri().equals(a) && !p.getUri().equals(b)) try { r.releasePersistableUriPermission(p.getUri(), (p.isReadPermission() ? Intent.FLAG_GRANT_READ_URI_PERMISSION : 0) | (p.isWritePermission() ? Intent.FLAG_GRANT_WRITE_URI_PERMISSION : 0)); } catch (SecurityException e) { /* já não vale */ }
    }
    /** Nome da pasta, ou vazio se não há pasta ou ela sumiu. */
    static String nome(Context c, String qual) {
        Uri p = pasta(c, qual); if (p == null) return "";
        try (Cursor q = c.getContentResolver().query(raiz(p), new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null)) { return q != null && q.moveToFirst() && q.getString(0) != null ? q.getString(0) : ""; } catch (Exception e) { return ""; }
    }
    /** As cópias já feitas ficam na pasta para sempre: a contagem recomeça. */
    static void esquecer(Context c) { guardado(c).edit().remove("feitas").apply(); }

    static synchronized boolean gravar(Context c, File de, String nome, String tipo) {
        ContentResolver r = c.getContentResolver(); Uri nova = null;
        try {
            Uri p = pasta(c); if (p == null) return false;
            nova = DocumentsContract.createDocument(r, raiz(p), tipo, nome); if (nova == null) return false;
            long foi = 0; try (InputStream a = new FileInputStream(de); OutputStream s = r.openOutputStream(nova, "w")) { if (s == null) throw new IOException(); byte[] b = new byte[1 << 16]; for (int n; (n = a.read(b)) > 0; foi += n) s.write(b, 0, n); }
            if (foi == 0 || foi != de.length()) throw new IOException();
        } catch (Exception e) {
            if (nova != null) try { DocumentsContract.deleteDocument(r, nova); } catch (Exception x) { /* fica o pedaço */ }
            return false;
        }
        // só depois de a nova estar inteira é que a mais velha sai
        try {
            JSONArray l = new JSONArray(guardado(c).getString("feitas", "[]")), fica = new JSONArray(); l.put(nova.toString());
            for (int i = 0; i < l.length(); i++) { if (i < l.length() - GUARDAR) { try { DocumentsContract.deleteDocument(r, Uri.parse(l.getString(i))); } catch (Exception e) { /* a pessoa já apagou ou moveu */ } } else fica.put(l.getString(i)); }
            guardado(c).edit().putString("feitas", fica.toString()).apply();
        } catch (Exception e) { /* sobra uma cópia a mais */ }
        return true;
    }
}
