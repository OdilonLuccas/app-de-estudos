package br.estudos.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.concurrent.*;
import org.json.*;

/** A janela do aplicativo: mostra as telas (assets/web) e guarda os perfis em arquivos só deste aplicativo. */
public class Principal extends Activity {
    static final String CASA = "https://estudos.app.local/";
    static final int ARQUIVO = 1, SALVAR = 2;
    WebView tela;
    ValueCallback<Uri[]> escolha;
    String paraSalvar;
    final ExecutorService fila = Executors.newFixedThreadPool(4);

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().setStatusBarColor(0xFF0D4350);
        getWindow().setNavigationBarColor(0xFF0D4350);
        if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        tela = new WebView(this);
        setContentView(tela);
        WebSettings s = tela.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100); // o tamanho da letra é escolhido dentro do app
        tela.addJavascriptInterface(new Ponte(), "Android");
        tela.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!u.toString().startsWith(CASA)) return new WebResourceResponse("text/plain", "utf-8", 403, "Nao permitido", null, new ByteArrayInputStream(new byte[0]));
                String p = u.getPath().equals("/") ? "/index.html" : u.getPath();
                try { return new WebResourceResponse(tipo(p), "utf-8", getAssets().open("web" + p)); }
                catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Nao encontrado", null, new ByteArrayInputStream(new byte[0])); }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return fora(r.getUrl()); }
        });
        tela.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> c, FileChooserParams p) {
                if (escolha != null) escolha.onReceiveValue(null);
                escolha = c;
                startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), ARQUIVO);
                return true;
            }
        });
        if (android.os.Build.VERSION.SDK_INT >= 33) requestPermissions(new String[] {"android.permission.POST_NOTIFICATIONS"}, 0);
        tela.loadUrl(CASA);
    }

    /** Os endereços da internet abrem no navegador do celular, nunca dentro do app. */
    boolean fora(Uri u) {
        if (u.toString().startsWith(CASA)) return false;
        if ("https".equals(u.getScheme()) || "http".equals(u.getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
        return true;
    }

    static String tipo(String p) {
        return p.endsWith(".html") ? "text/html" : p.endsWith("js") ? "text/javascript" : p.endsWith(".css") ? "text/css" : p.endsWith(".json") ? "application/json"
            : p.endsWith(".svg") ? "image/svg+xml" : p.endsWith(".webp") ? "image/webp" : p.endsWith(".woff2") ? "font/woff2" : "application/octet-stream";
    }

    @Override public void onBackPressed() {
        tela.evaluateJavascript("window.voltar?.()", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }

    @Override protected void onActivityResult(int q, int r, Intent d) {
        Uri u = r == RESULT_OK && d != null ? d.getData() : null;
        if (q == ARQUIVO && escolha != null) { escolha.onReceiveValue(u == null ? null : new Uri[] {u}); escolha = null; }
        if (q == SALVAR && u != null && paraSalvar != null) try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(paraSalvar.getBytes(StandardCharsets.UTF_8)); } catch (IOException e) { android.widget.Toast.makeText(this, "Não consegui salvar a cópia.", 1).show(); }
        if (q == SALVAR) paraSalvar = null;
    }

    class Ponte {
        File pasta(String n) { File p = new File(getFilesDir(), n); p.mkdirs(); return p; }
        File arq(String id) { if (!id.matches("[a-f0-9]{12}")) throw new IllegalArgumentException(); return new File(pasta("perfis"), id + ".json"); }

        @JavascriptInterface public String listar() {
            JSONArray a = new JSONArray();
            for (String n : pasta("perfis").list()) if (n.matches("[a-f0-9]{12}\\.json")) a.put(n.substring(0, 12));
            return a.toString();
        }
        @JavascriptInterface public String ler(String id) { try { return new String(Files.readAllBytes(arq(id).toPath()), StandardCharsets.UTF_8); } catch (Exception e) { return ""; } }
        @JavascriptInterface public synchronized boolean gravar(String id, String t) {
            try {
                Path f = arq(id).toPath(), n = new File(pasta("perfis"), id + ".novo").toPath();
                Files.write(n, t.getBytes(StandardCharsets.UTF_8));
                Files.move(n, f, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
                return true;
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface public void apagar(String id) { arq(id).renameTo(new File(pasta("lixeira"), id + "-" + System.currentTimeMillis() + ".json")); }
        @JavascriptInterface public void avisar(int id, double quando, String titulo, String texto) { Aviso.agendar(Principal.this, id, (long) quando, titulo, texto); }
        @JavascriptInterface public void cancelar(int id) { Aviso.cancelar(Principal.this, id); }
        @JavascriptInterface public void salvar(String nome, String texto) {
            runOnUiThread(() -> { paraSalvar = texto; startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, nome), SALVAR); });
        }

        /** Só dois destinos: as fontes de notícias fixas e o computador da pessoa, na rede de casa. */
        String destino(String d) throws Exception {
            if (d.startsWith("google:")) return "https://news.google.com/rss/search?hl=pt-BR&gl=BR&ceid=BR:pt-419&q=" + URLEncoder.encode(d.substring(7), "UTF-8");
            switch (d) {
                case "g1": return "https://g1.globo.com/rss/g1/concursos-e-emprego/";
                case "educacao": return "https://agenciabrasil.ebc.com.br/rss/educacao/feed.xml";
                case "cert": return "https://www.cert.br/rss/certbr-rss.xml";
            }
            if (d.matches("http://(\\d{1,3}\\.){3}\\d{1,3}:\\d{2,5}/juntar") && InetAddress.getByName(new URL(d).getHost()).isSiteLocalAddress()) return d;
            throw new IOException("destino");
        }
        @JavascriptInterface public void rede(int n, String metodo, String destino, String corpo) {
            fila.execute(() -> {
                JSONObject r = new JSONObject();
                try {
                    HttpURLConnection c = (HttpURLConnection) new URL(destino(destino)).openConnection();
                    c.setConnectTimeout(10000); c.setReadTimeout(30000);
                    c.setRequestProperty("User-Agent", "Mozilla/5.0 (leitor de noticias)");
                    if (metodo.equals("POST")) { c.setRequestMethod("POST"); c.setDoOutput(true); c.setRequestProperty("Content-Type", "application/json"); try (OutputStream o = c.getOutputStream()) { o.write(corpo.getBytes(StandardCharsets.UTF_8)); } }
                    int s = c.getResponseCode();
                    ByteArrayOutputStream o = new ByteArrayOutputStream();
                    try (InputStream i = s < 400 ? c.getInputStream() : c.getErrorStream()) { byte[] b = new byte[16384]; int k; while (i != null && (k = i.read(b)) > 0 && o.size() < 30000000) o.write(b, 0, k); }
                    String t = o.toString("UTF-8");
                    if (s < 400) r.put("corpo", t); else { String m = "Resposta " + s; try { m = new JSONObject(t).getString("erro"); } catch (JSONException e) { } r.put("erro", m); }
                } catch (Exception e) { try { r.put("erro", "rede"); } catch (JSONException x) { } }
                runOnUiThread(() -> tela.evaluateJavascript("window.rede(" + n + "," + JSONObject.quote(r.toString()) + ")", null));
            });
        }
    }
}
