package com.sproutisland.play;
import android.app.Activity;
import android.view.ViewTreeObserver;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import java.util.Locale;
import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;

public class MainActivity extends Activity implements TextToSpeech.OnInitListener {
    private WebView game;
    private boolean homeReady;
    private TextToSpeech voice;
    private volatile boolean ready;
    public class Reader {
        @JavascriptInterface public boolean read(String hanzi) {
            if (!ready || hanzi == null || !hanzi.matches("[一-龥]")) return false;
            return voice.speak(hanzi, TextToSpeech.QUEUE_FLUSH, null, "character") == TextToSpeech.SUCCESS;
        }
        @JavascriptInterface public void stop() { if (ready) voice.stop(); }
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        voice = new TextToSpeech(this, this);
        game = new WebView(this);
        setContentView(game);
        // Keep the system launch window until the first WebView frame is ready.
        game.getViewTreeObserver().addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener() {
            private final long deadline = android.os.SystemClock.uptimeMillis() + 2500;
            @Override public boolean onPreDraw() {
                if (!homeReady && android.os.SystemClock.uptimeMillis() < deadline) return false;
                game.getViewTreeObserver().removeOnPreDrawListener(this);
                return true;
            }
        });
        game.addJavascriptInterface(new Reader(), "IslandVoice");
        game.getSettings().setJavaScriptEnabled(true);
        game.getSettings().setDomStorageEnabled(true);
        game.getSettings().setMediaPlaybackRequiresUserGesture(false);
        game.getSettings().setAllowFileAccess(false);
        game.setWebViewClient(new WebViewClient(){
            @Override public void onPageFinished(WebView view, String url) {
                if (homeReady) return;
                // The document can finish loading before WebView has a frame ready.
                view.postVisualStateCallback(0, new WebView.VisualStateCallback() {
                    @Override public void onComplete(long id) {
                        if (isDestroyed() || isFinishing()) return;
                        homeReady = true;
                        game.invalidate();
                    }
                });
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request){ return true; }
        });
        if (android.os.Build.VERSION.SDK_INT >= 31) {
            getSplashScreen().setOnExitAnimationListener(new android.window.SplashScreen.OnExitAnimationListener() {
                @Override public void onSplashScreenExit(android.window.SplashScreenView splash) {
                    splash.remove();
                }
            });
        }
        if (android.os.Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, new android.window.OnBackInvokedCallback() {
                    @Override public void onBackInvoked() { handleBack(); }
                });
        }
        game.loadUrl("file:///android_asset/index.html");
    }
    @Override public void onBackPressed() { handleBack(); }

    private void handleBack() {
        game.evaluateJavascript("window.islandBack && islandBack()", new android.webkit.ValueCallback<String>() {
            @Override public void onReceiveValue(String result) {
                if ("false".equals(result) && !isFinishing() && !isDestroyed()) moveTaskToBack(true);
            }
        });
    }

    @Override public void onInit(int result){
        if (result == TextToSpeech.SUCCESS && voice != null)
            ready = voice.setLanguage(Locale.SIMPLIFIED_CHINESE) >= 0;
    }
    @Override protected void onDestroy(){
        ready = false;
        voice.shutdown();
        super.onDestroy();
    }
    @Override protected void onPause(){voice.stop();game.evaluateJavascript("window.stopSound && stopSound()",null);game.onPause();super.onPause();}
    @Override protected void onResume(){super.onResume();game.onResume();}
}
