package io.github.pauldavilafnc.ravenhall;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** Entrega a outro aplicativo só a imagem que a pessoa mandou compartilhar. */
public final class Imagens extends ContentProvider {
    static File pasta(Context c) { return new File(c.getCacheDir(), "imagens"); }
    static Uri endereco(Context c, String nome) { return Uri.parse("content://" + c.getPackageName() + ".imagens/" + Uri.encode(nome)); }
    private File arquivo(Uri u) throws FileNotFoundException {
        String n = u.getLastPathSegment(); if (n == null || !n.matches("[\\w -]+\\.jpg")) throw new FileNotFoundException();
        File f = new File(pasta(getContext()), n); if (!f.isFile()) throw new FileNotFoundException(); return f;
    }
    @Override public boolean onCreate() { return true; }
    @Override public ParcelFileDescriptor openFile(Uri u, String modo) throws FileNotFoundException { if (!"r".equals(modo)) throw new FileNotFoundException(); return ParcelFileDescriptor.open(arquivo(u), ParcelFileDescriptor.MODE_READ_ONLY); }
    @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) {
        String[] cols = p == null ? new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE} : p; MatrixCursor c = new MatrixCursor(cols); Object[] l = new Object[cols.length];
        try { File f = arquivo(u); for (int i = 0; i < cols.length; i++) l[i] = OpenableColumns.DISPLAY_NAME.equals(cols[i]) ? f.getName() : OpenableColumns.SIZE.equals(cols[i]) ? (Object) f.length() : null; c.addRow(l); } catch (FileNotFoundException e) { /* vazio */ }
        return c;
    }
    @Override public String getType(Uri u) { return "image/jpeg"; }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
