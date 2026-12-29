package com.rmfplay.tv;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity {
    private WebView webView;

    private static final int KEY_RETURN = 10009;
    private static final int KEY_CH_UP = 427;
    private static final int KEY_CH_DOWN = 428;
    private static final int KEY_PLAY = 415;
    private static final int KEY_PAUSE = 19;
    private static final int KEY_PLAY_PAUSE = 10252;
    private static final int KEY_STOP = 413;
    private static final int KEY_REWIND = 412;
    private static final int KEY_FF = 417;
    private static final int KEY_RED = 403;
    private static final int KEY_GREEN = 404;
    private static final int KEY_YELLOW = 405;
    private static final int KEY_BLUE = 406;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setFlags(
                WindowManager.LayoutParams.FLAG_FULLSCREEN,
                WindowManager.LayoutParams.FLAG_FULLSCREEN
        );
        hideSystemUi();

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#0b0e18"));
        webView.setFocusable(true);
        webView.setFocusableInTouchMode(true);
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        }
        webView.setInitialScale(0);

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public Bitmap getDefaultVideoPoster() {
                return Bitmap.createBitmap(1, 1, Bitmap.Config.ARGB_8888);
            }
        });

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url != null && (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("file://"))) {
                    return false;
                }
                return true;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP && request != null && request.getUrl() != null) {
                    String scheme = request.getUrl().getScheme();
                    if ("http".equals(scheme) || "https".equals(scheme) || "file".equals(scheme)) {
                        return false;
                    }
                    return true;
                }
                return false;
            }
        });

        webView.addJavascriptInterface(new AndroidBridge(), "RMFAndroidBridge");
        setContentView(webView);
        webView.requestFocus();
        webView.loadUrl("file:///android_asset/www/index.html");
    }

    private void hideSystemUi() {
        View decorView = getWindow().getDecorView();
        decorView.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
        );
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            hideSystemUi();
        }
    }

    private void dispatchDomKeyDown(final int domKeyCode) {
        if (webView == null) return;
        final String js = "(function(){"
                + "var ev=document.createEvent('Event');"
                + "ev.initEvent('keydown',true,true);"
                + "try{Object.defineProperty(ev,'keyCode',{get:function(){return " + domKeyCode + ";}});}catch(e){ev.keyCode=" + domKeyCode + ";}"
                + "try{Object.defineProperty(ev,'which',{get:function(){return " + domKeyCode + ";}});}catch(e){ev.which=" + domKeyCode + ";}"
                + "document.dispatchEvent(ev);"
                + "})();";
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (webView == null) return;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT) {
                    webView.evaluateJavascript(js, null);
                } else {
                    webView.loadUrl("javascript:" + js);
                }
            }
        });
    }

    private int mapToDomKey(int androidKeyCode) {
        switch (androidKeyCode) {
            case KeyEvent.KEYCODE_BACK:
            case KeyEvent.KEYCODE_ESCAPE:
                return KEY_RETURN;
            case KeyEvent.KEYCODE_CHANNEL_UP:
            case KeyEvent.KEYCODE_PAGE_UP:
                return KEY_CH_UP;
            case KeyEvent.KEYCODE_CHANNEL_DOWN:
            case KeyEvent.KEYCODE_PAGE_DOWN:
                return KEY_CH_DOWN;
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE:
                return KEY_PLAY_PAUSE;
            case KeyEvent.KEYCODE_MEDIA_PLAY:
                return KEY_PLAY;
            case KeyEvent.KEYCODE_MEDIA_PAUSE:
                return KEY_PAUSE;
            case KeyEvent.KEYCODE_MEDIA_STOP:
                return KEY_STOP;
            case KeyEvent.KEYCODE_MEDIA_FAST_FORWARD:
                return KEY_FF;
            case KeyEvent.KEYCODE_MEDIA_REWIND:
                return KEY_REWIND;
            case KeyEvent.KEYCODE_PROG_RED:
                return KEY_RED;
            case KeyEvent.KEYCODE_PROG_GREEN:
                return KEY_GREEN;
            case KeyEvent.KEYCODE_PROG_YELLOW:
                return KEY_YELLOW;
            case KeyEvent.KEYCODE_PROG_BLUE:
                return KEY_BLUE;
            default:
                return -1;
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        int keyCode = event.getKeyCode();
        int mapped = mapToDomKey(keyCode);
        if (mapped > 0) {
            if (event.getAction() == KeyEvent.ACTION_DOWN) {
                dispatchDomKeyDown(mapped);
            }
            return true;
        }
        if (keyCode == KeyEvent.KEYCODE_DPAD_CENTER) {
            KeyEvent enterEv = new KeyEvent(
                    event.getDownTime(),
                    event.getEventTime(),
                    event.getAction(),
                    KeyEvent.KEYCODE_ENTER,
                    event.getRepeatCount()
            );
            return super.dispatchKeyEvent(enterEv);
        }
        return super.dispatchKeyEvent(event);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
        }
        hideSystemUi();
    }

    @Override
    protected void onPause() {
        if (webView != null) {
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            try {
                webView.loadUrl("about:blank");
                webView.stopLoading();
                webView.destroy();
            } catch (Throwable ignored) {}
            webView = null;
        }
        super.onDestroy();
    }

    private class AndroidBridge {
        @JavascriptInterface
        public void exitApp() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.JELLY_BEAN) {
                        finishAffinity();
                    } else {
                        finish();
                    }
                }
            });
        }

        @JavascriptInterface
        public boolean isAndroidTv() {
            return true;
        }

        @JavascriptInterface
        public boolean openExternalApp(final String packageName, final String fallbackUrl) {
            if (packageName == null || packageName.trim().isEmpty()) {
                return false;
            }
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        PackageManager pm = getPackageManager();
                        Intent launch = null;
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                            launch = pm.getLeanbackLaunchIntentForPackage(packageName);
                        }
                        if (launch == null) {
                            launch = pm.getLaunchIntentForPackage(packageName);
                        }
                        if (launch != null) {
                            launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(launch);
                            return;
                        }
                    } catch (Throwable ignored) {}

                    try {
                        Intent market = new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + packageName));
                        market.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(market);
                        return;
                    } catch (ActivityNotFoundException ignored) {
                    } catch (Throwable ignored) {}

                    if (fallbackUrl != null && !fallbackUrl.trim().isEmpty()) {
                        try {
                            Intent web = new Intent(Intent.ACTION_VIEW, Uri.parse(fallbackUrl));
                            web.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(web);
                        } catch (Throwable ignored) {}
                    }
                }
            });
            return true;
        }
    }
}
