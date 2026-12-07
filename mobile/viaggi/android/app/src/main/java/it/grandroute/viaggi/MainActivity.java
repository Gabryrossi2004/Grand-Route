package it.grandroute.viaggi;

import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.URLUtil;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.activity.EdgeToEdge;
import androidx.core.content.FileProvider;
import com.getcapacitor.BridgeActivity;
import java.io.File;
import java.io.IOException;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        WebView webView = bridge.getWebView();
        // Il sito chiama window.GrandRouteAndroid per stampare e aprire i file (vedi NativeBridge nel sito)
        webView.addJavascriptInterface(new NativeTools(), "GrandRouteAndroid");
        // File scaricati dal sito (fatture XML, esportazioni, calendario): li salva in «Download» con l'accesso dell'utente
        webView.setDownloadListener((url, userAgent, contentDisposition, mimeType, length) -> download(url, userAgent, contentDisposition, mimeType));
    }

    private void download(String url, String userAgent, String contentDisposition, String mimeType) {
        if (url == null || !(url.startsWith("https://") || url.startsWith("http://"))) return;
        try {
            String name = URLUtil.guessFileName(url, contentDisposition, mimeType);
            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
            String cookies = CookieManager.getInstance().getCookie(url);
            if (cookies != null) req.addRequestHeader("Cookie", cookies);
            req.addRequestHeader("User-Agent", userAgent);
            req.setTitle(name);
            req.setMimeType(mimeType);
            req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name);
            } else {
                // Android 8-9: senza permessi si salva nella cartella dell'app; si apre dalla notifica
                req.setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, name);
            }
            DownloadManager dm = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
            dm.enqueue(req);
            Toast.makeText(this, "Scarico " + name + "…", Toast.LENGTH_SHORT).show();
        } catch (Exception e) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
            } catch (ActivityNotFoundException ignored) {
                Toast.makeText(this, "Non riesco a scaricare il file.", Toast.LENGTH_SHORT).show();
            }
        }
    }

    private class NativeTools {

        // window.print() del sito: apre la stampa di Android (da lì anche «Salva come PDF»)
        @JavascriptInterface
        public void print(String title) {
            runOnUiThread(() -> {
                WebView webView = bridge.getWebView();
                String name = title == null || title.trim().isEmpty() ? "Grand Route" : title.trim();
                PrintManager pm = (PrintManager) getSystemService(PRINT_SERVICE);
                pm.print(name, webView.createPrintDocumentAdapter(name), new PrintAttributes.Builder().build());
            });
        }

        // Apre con l'app giusta del telefono (PDF, foto, Excel…) un file che il sito ha salvato nella cache dell'app
        @JavascriptInterface
        public boolean openFile(String path, String mimeType) {
            try {
                File file = new File(Uri.parse(path).getPath());
                File cache = getCacheDir().getCanonicalFile();
                if (!file.getCanonicalPath().startsWith(cache.getPath() + File.separator) || !file.isFile()) return false;
                Uri uri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".fileprovider", file);
                Intent intent = new Intent(Intent.ACTION_VIEW);
                intent.setDataAndType(uri, mimeType == null || mimeType.isEmpty() ? "*/*" : mimeType);
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivity(Intent.createChooser(intent, file.getName()).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
                return true;
            } catch (ActivityNotFoundException | IOException | IllegalArgumentException e) {
                return false;
            }
        }
    }
}
