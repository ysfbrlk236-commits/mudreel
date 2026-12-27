package com.overmoor.oyun;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Display;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;
import org.json.JSONObject;

/** Overmoor: oyun bir WebView, araç ekranındaki sayfa ondan ayrı ve köprüsüz ikinci bir WebView. */
public class Ana extends Activity {
  static final String OYUN = "https://appassets.androidplatform.net/", EKRAN = "https://ekran.overmoor.invalid/";
  static final Pattern SIFRELI = Pattern.compile("(^|\\.)(netflix\\.com|primevideo\\.com|disneyplus\\.com|max\\.com|hbomax\\.com|tv\\.apple\\.com|hulu\\.com|gain\\.tv|exxen\\.com|todtv\\.com\\.tr|open\\.spotify\\.com|mubi\\.com|crunchyroll\\.com)$");
  FrameLayout kok, kutu;
  WebView oyun, ekr;
  View tamVideo;
  WebChromeClient.CustomViewCallback tamGeri;
  final Handler el = new Handler(Looper.getMainLooper());
  ValueCallback<Uri[]> secici;
  PermissionRequest mikIstek;
  String kayitMetni;
  volatile float hz = 60;
  int bW = 1280, bH = 720;
  double sesK = 1;
  boolean gorunur;
  int cokme;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    WindowManager.LayoutParams p = getWindow().getAttributes();
    if (Build.VERSION.SDK_INT >= 28) p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
    // aynı çözünürlükteki en yüksek yenileme hızı
    Display d = getWindowManager().getDefaultDisplay();
    Display.Mode m = d.getMode(), en = m;
    for (Display.Mode q : d.getSupportedModes()) if (q.getPhysicalWidth() == m.getPhysicalWidth() && q.getPhysicalHeight() == m.getPhysicalHeight() && q.getRefreshRate() > en.getRefreshRate()) en = q;
    p.preferredDisplayModeId = en.getModeId();
    hz = en.getRefreshRate();
    getWindow().setAttributes(p);
    kok = new FrameLayout(this);
    kok.setBackgroundColor(Color.rgb(42, 31, 24));
    setContentView(kok, new ViewGroup.LayoutParams(-1, -1));
    kur();
    tamEkran();
  }

  void ayarla(WebView w) {
    WebSettings s = w.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    s.setSupportZoom(false);
    s.setUseWideViewPort(true);
    w.setOverScrollMode(View.OVER_SCROLL_NEVER);
    w.setHapticFeedbackEnabled(false);
  }

  void kur() {
    oyun = new WebView(this);
    ayarla(oyun);
    oyun.setBackgroundColor(Color.rgb(42, 31, 24));
    oyun.setVerticalScrollBarEnabled(false);
    oyun.setHorizontalScrollBarEnabled(false);
    oyun.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
    oyun.addJavascriptInterface(new Kopru(), "OVMA");
    oyun.setOnLongClickListener(new View.OnLongClickListener() { @Override public boolean onLongClick(View v) { WebView.HitTestResult h = oyun.getHitTestResult(); return h == null || h.getType() != WebView.HitTestResult.EDIT_TEXT_TYPE; } });
    oyun.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return dosya(r.getUrl(), "appassets.androidplatform.net", "oyun"); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !r.getUrl().toString().startsWith(OYUN); }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { if (v == oyun) { ekrKapat(); kok.removeView(oyun); oyun.destroy(); oyun = null; cokme++; kur(); } return true; }
    });
    oyun.setWebChromeClient(new WebChromeClient() {
      @Override public void onPermissionRequest(final PermissionRequest q) { el.post(new Runnable() { @Override public void run() { mikrofon(q); } }); }
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams fp) {
        if (secici != null) secici.onReceiveValue(null);
        secici = cb;
        try { startActivityForResult(fp.createIntent(), 1); } catch (Exception e) { secici = null; return false; }
        return true;
      }
    });
    kok.addView(oyun, 0, new FrameLayout.LayoutParams(-1, -1));
    if (cokme > 2) { // sayfa üst üste çöktü: sonsuz döngü yerine söyle
      oyun.loadDataWithBaseURL(null, "<meta name=viewport content='width=device-width'><body style='background:#cda56c;color:#46301f;font:700 20px/1.4 sans-serif;display:grid;place-content:center;height:90vh;margin:0 12%'><p>Oyun bu telefonda üst üste kapandı.<br>Diğer uygulamaları kapat, Play Store'dan Android System WebView'u güncelle ve yeniden aç.</p>", "text/html", "utf-8", null);
      return;
    }
    yukle(oyun, 0);
  }

  /** Pencere yatay ve ölçülü olunca yükle; en çok 2 saniye bekler. */
  void yukle(final WebView w, final int n) {
    if (w != oyun) return;
    if ((w.getWidth() < 1 || w.getHeight() < 1 || w.getHeight() > w.getWidth()) && n < 40) { el.postDelayed(new Runnable() { @Override public void run() { yukle(w, n + 1); } }, 50); return; }
    w.loadUrl(OYUN + "index.html" + (cokme > 0 ? "#cokme=" + cokme : ""));
  }

  /** Uygulamanın içindeki dosya; bu iki adresin dışındaki hiçbir şey buradan verilmez. */
  WebResourceResponse dosya(Uri u, String konak, String klasor) {
    if (!konak.equals(u.getHost())) return null;
    String y = u.getPath();
    if (y == null || y.equals("/")) y = "/index.html";
    Map<String, String> h = new HashMap<String, String>();
    h.put("Cache-Control", "no-cache");
    try {
      if (y.contains("..")) throw new Exception();
      InputStream i = getAssets().open(klasor + y);
      boolean html = y.endsWith(".html");
      return new WebResourceResponse(html ? "text/html" : y.endsWith(".mp3") ? "audio/mpeg" : "text/plain", html || y.endsWith(".txt") ? "utf-8" : null, 200, "OK", h, i);
    } catch (Exception e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Yok", h, new ByteArrayInputStream(new byte[0])); }
  }

  void mikrofon(PermissionRequest q) {
    boolean ses = false;
    for (String r : q.getResources()) if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) ses = true;
    if (!ses || !OYUN.startsWith(q.getOrigin().toString().replaceAll("/+$", "") + "/")) { q.deny(); return; }
    if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) q.grant(new String[] {PermissionRequest.RESOURCE_AUDIO_CAPTURE});
    else { mikIstek = q; requestPermissions(new String[] {Manifest.permission.RECORD_AUDIO}, 2); }
  }

  @Override public void onRequestPermissionsResult(int k, String[] p, int[] g) {
    if (k != 2 || mikIstek == null) return;
    if (g.length > 0 && g[0] == PackageManager.PERMISSION_GRANTED) mikIstek.grant(new String[] {PermissionRequest.RESOURCE_AUDIO_CAPTURE}); else mikIstek.deny();
    mikIstek = null;
    tamEkran();
  }

  @Override protected void onActivityResult(int k, int s, Intent i) {
    if (k == 1 && secici != null) { secici.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(s, i)); secici = null; }
    if (k == 3 && s == RESULT_OK && i != null && i.getData() != null && kayitMetni != null) {
      try { OutputStream o = getContentResolver().openOutputStream(i.getData()); o.write(kayitMetni.getBytes("UTF-8")); o.close(); } catch (Exception e) { }
    }
    if (k == 3) kayitMetni = null;
    tamEkran();
  }

  // ---- araç ekranı ve sinema ----
  void js(String s) { if (oyun != null) oyun.evaluateJavascript(s, null); }
  void olay(String icerik) { js("window.__olay&&window.__olay({" + icerik + "})"); }
  static boolean sifreli(Uri u) {
    String h = u.getHost() == null ? "" : u.getHost().toLowerCase(Locale.ROOT), y = u.getPath() == null ? "" : u.getPath().toLowerCase(Locale.ROOT);
    return SIFRELI.matcher(h).find() || (h.contains("amazon.") && (y.contains("/gp/video") || y.contains("/prime-video")));
  }
  void dort(Uri u, String n) { if (ekr != null) ekr.loadUrl(EKRAN + "404.html?n=" + n + "&s=" + Uri.encode(u.getHost() == null ? "" : u.getHost().replaceFirst("^www\\.", ""))); }
  void gitEkr(String a) {
    if (ekr == null) return;
    Uri u = Uri.parse(a);
    if (!"https".equals(u.getScheme()) && !"http".equals(u.getScheme())) return;
    if (sifreli(u)) dort(u, "sifre"); else ekr.loadUrl(a);
  }

  void ekrAc() {
    if (ekr != null) return;
    kutu = new FrameLayout(this);
    kutu.setPivotX(0);
    kutu.setPivotY(0);
    kutu.setBackgroundColor(Color.BLACK);
    kutu.setVisibility(View.INVISIBLE);
    ekr = new WebView(this);
    ayarla(ekr);
    ekr.getSettings().setLoadWithOverviewMode(true);
    ekr.getSettings().setUserAgentString(ekr.getSettings().getUserAgentString().replace("; wv)", ")"));
    CookieManager.getInstance().setAcceptThirdPartyCookies(ekr, false);
    ekr.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return dosya(r.getUrl(), "ekran.overmoor.invalid", "ekran"); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (!"https".equals(u.getScheme()) && !"http".equals(u.getScheme())) return true;
        if (r.isForMainFrame() && sifreli(u)) { dort(u, "sifre"); return true; }
        return false;
      }
      @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame() && !r.getUrl().toString().startsWith(EKRAN)) dort(r.getUrl(), "yok"); }
      @Override public void doUpdateVisitedHistory(WebView v, String a, boolean y) { olay("t:'url',u:" + JSONObject.quote(a != null && a.startsWith(EKRAN) ? "" : a)); }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { ekrKapat(); return true; }
    });
    ekr.setWebChromeClient(new WebChromeClient() {
      @Override public void onPermissionRequest(PermissionRequest q) { q.deny(); }
      @Override public void onShowCustomView(View v, CustomViewCallback cb) { if (tamVideo != null) { cb.onCustomViewHidden(); return; } tamVideo = v; tamGeri = cb; kutu.addView(v, new FrameLayout.LayoutParams(-1, -1)); }
      @Override public void onHideCustomView() { if (tamVideo == null) return; if (kutu != null) kutu.removeView(tamVideo); tamVideo = null; tamGeri = null; }
    });
    kutu.addView(ekr, new FrameLayout.LayoutParams(-1, -1));
    kok.addView(kutu, new FrameLayout.LayoutParams(bW, bH));
    ekr.loadUrl(EKRAN + "index.html");
    el.postDelayed(bak, 900);
  }

  void ekrKapat() {
    el.removeCallbacks(bak);
    if (ekr == null) return;
    if (tamGeri != null) tamGeri.onCustomViewHidden();
    tamVideo = null;
    tamGeri = null;
    kok.removeView(kutu);
    kutu.removeAllViews();
    ekr.destroy();
    ekr = null;
    kutu = null;
  }

  /** Sayfadaki en büyük video: süresi, oynuyor mu, şifreli mi. Ses düzeyi oyundan gelir. */
  final Runnable bak = new Runnable() {
    @Override public void run() {
      if (ekr == null) return;
      ekr.evaluateJavascript("(function(){var L=[].slice.call(document.querySelectorAll('video,audio')),b=null,a=-1;L.forEach(function(m){var q=m.__u===undefined||Math.abs(m.volume-(m.__y||0))>.02&&m.__y!==undefined?(m.__u=m.volume):m.__u;m.__y=Math.min(1,q*" + sesK + ");if(Math.abs(m.volume-m.__y)>.01)m.volume=m.__y;var s=m.clientWidth*m.clientHeight;if(s>a){a=s;b=m}});return b?{s:b.currentTime,v:!b.paused&&!b.ended,e:!!b.mediaKeys}:null})()", new ValueCallback<String>() {
        @Override public void onReceiveValue(String s) {
          if (s == null || s.equals("null") || ekr == null) return;
          try {
            JSONObject o = new JSONObject(s);
            boolean v = o.optBoolean("v");
            double t = o.optDouble("s", 0);
            olay("t:'oynuyor',v:" + v);
            if (t > 0 && t < 1e7) olay("t:'zaman',s:" + t + ",v:" + v);
            if (o.optBoolean("e") && ekr.getUrl() != null && !ekr.getUrl().startsWith(EKRAN)) dort(Uri.parse(ekr.getUrl()), "sifre");
          } catch (Exception e) { }
        }
      });
      el.postDelayed(this, 1000);
    }
  };
  void video(String is) { if (ekr != null) ekr.evaluateJavascript("(function(){var b=null,a=-1;document.querySelectorAll('video').forEach(function(m){var s=m.clientWidth*m.clientHeight;if(s>a){a=s;b=m}});if(b){" + is + "}})()", null); }

  void yerles(double x, double y, double w, double h, double en, boolean tamBoy) {
    if (kutu == null) return;
    if (w < 1 || en < 1) { gorunur = false; kutu.setVisibility(View.INVISIBLE); return; }
    double k = oyun.getWidth() / en;
    int W = (int) Math.round(w * k), H = (int) Math.round(h * k);
    if (tamBoy) {
      bW = W; bH = H;
      kutu.setLayoutParams(new FrameLayout.LayoutParams(W, H));
      kutu.setScaleX(1); kutu.setScaleY(1);
      ekr.requestFocus();
    } else { kutu.setScaleX((float) W / bW); kutu.setScaleY((float) H / bH); }
    kutu.setTranslationX((float) (x * k));
    kutu.setTranslationY((float) (y * k));
    kutu.setVisibility(View.VISIBLE);
    gorunur = true;
  }

  class Kopru {
    @JavascriptInterface public double hz() { return hz; }
    @JavascriptInterface public void ac() { el.post(new Runnable() { @Override public void run() { ekrAc(); } }); }
    @JavascriptInterface public void git(final String u) { el.post(new Runnable() { @Override public void run() { gitEkr(u); } }); }
    @JavascriptInterface public void ana() { el.post(new Runnable() { @Override public void run() { if (ekr != null) ekr.loadUrl(EKRAN + "index.html"); } }); }
    @JavascriptInterface public void geri() { el.post(new Runnable() { @Override public void run() { if (tamGeri != null) tamGeri.onCustomViewHidden(); else if (ekr != null && ekr.canGoBack()) ekr.goBack(); } }); }
    @JavascriptInterface public void ileri() { el.post(new Runnable() { @Override public void run() { if (ekr != null && ekr.canGoForward()) ekr.goForward(); } }); }
    @JavascriptInterface public void yenile() { el.post(new Runnable() { @Override public void run() { if (ekr != null) ekr.reload(); } }); }
    @JavascriptInterface public void yer(final double x, final double y, final double w, final double h, final double en) { el.post(new Runnable() { @Override public void run() { yerles(x, y, w, h, en, true); } }); }
    @JavascriptInterface public void kon(final double x, final double y, final double w, final double h, final double en) { el.post(new Runnable() { @Override public void run() { yerles(x, y, w, h, en, false); } }); }
    /** Küçülünce yalnız film görünsün: en büyük video sayfayı kaplar. */
    @JavascriptInterface public void sade(final boolean v) { el.post(new Runnable() { @Override public void run() { video("var i='ovmSade',e=document.getElementById(i);if(e)e.remove();document.querySelectorAll('.ovmF').forEach(function(m){m.classList.remove('ovmF')});" + (v ? "e=document.createElement('style');e.id=i;e.textContent='.ovmF{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;transform:none!important;margin:0!important;z-index:2147483647!important;background:#000!important;object-fit:contain!important}';document.head.appendChild(e);b.classList.add('ovmF');" : "")); if (!v && oyun != null) { } } }); }
    @JavascriptInterface public void ses(final double k) { el.post(new Runnable() { @Override public void run() { sesK = Math.max(0, Math.min(1, k)); } }); }
    @JavascriptInterface public void dur(final boolean v) { el.post(new Runnable() { @Override public void run() { video(v ? "if(!b.paused){b.__d=1;b.pause()}" : "if(b.__d){b.__d=0;b.play()}"); } }); }
    @JavascriptInterface public void oynat(final boolean v) { el.post(new Runnable() { @Override public void run() { video(v ? "b.play()" : "b.pause()"); } }); }
    @JavascriptInterface public void atla(final double t) { el.post(new Runnable() { @Override public void run() { if (t >= 0 && t < 1e6) video("if(" + t + "<b.duration)b.currentTime=" + t); } }); }
    @JavascriptInterface public void kapat() { el.post(new Runnable() { @Override public void run() { ekrKapat(); } }); }
    @JavascriptInterface public void cik() { el.post(new Runnable() { @Override public void run() { js("window.__sakla&&window.__sakla()"); el.postDelayed(new Runnable() { @Override public void run() { finishAndRemoveTask(); } }, 200); } }); }
    @JavascriptInterface public void kaydet(final String ad, final String metin) { el.post(new Runnable() { @Override public void run() {
      kayitMetni = metin;
      Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
      i.addCategory(Intent.CATEGORY_OPENABLE);
      i.setType("application/json");
      i.putExtra(Intent.EXTRA_TITLE, ad);
      try { startActivityForResult(i, 3); } catch (Exception e) { kayitMetni = null; }
    } }); }
  }

  // ---- pencere ----
  @SuppressWarnings("deprecation") void tamEkran() {
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
  }
  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) tamEkran(); }
  @Override public void onBackPressed() { if (tamGeri != null && gorunur) { tamGeri.onCustomViewHidden(); return; } js("window.__geri&&window.__geri()"); }
  @Override protected void onPause() { super.onPause(); js("window.__sakla&&window.__sakla()"); if (ekr != null) { video("if(!b.paused){b.__d=1;b.pause()}"); ekr.onPause(); } if (oyun != null) oyun.onPause(); }
  @Override protected void onResume() { super.onResume(); if (oyun != null) oyun.onResume(); if (ekr != null) ekr.onResume(); tamEkran(); }
  @Override protected void onDestroy() { ekrKapat(); if (oyun != null) { kok.removeView(oyun); oyun.destroy(); oyun = null; } super.onDestroy(); }
}
