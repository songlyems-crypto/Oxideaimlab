package com.oxideaimlab;

import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.annotation.TargetApi;
import android.webkit.WebView;
import android.webkit.WebSettings;
import android.webkit.WebChromeClient;
import android.webkit.WebViewClient;
import android.webkit.RenderProcessGoneDetail;
import android.view.ViewGroup;
import android.content.ComponentCallbacks2;
import android.util.Log;
import android.webkit.ConsoleMessage;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceError;
import android.webkit.WebResourceResponse;
import androidx.webkit.WebViewAssetLoader;

public class MainActivity extends Activity {
    private WebView webView;
    private WebViewAssetLoader assetLoader;
    @Override public void onCreate(Bundle savedInstanceState) { super.onCreate(savedInstanceState); createGameView(savedInstanceState); }

    private void createGameView() { createGameView(null); }
    private void disposeGameView() {
        WebView old = webView;
        webView = null;
        if (old == null) return;
        try {
            old.stopLoading();
            if (old.getParent() instanceof ViewGroup) ((ViewGroup) old.getParent()).removeView(old);
            old.destroy();
        } catch (Exception ignored) {}
    }
    private void createGameView(Bundle savedState) {
        disposeGameView();
        webView = new WebView(this);
        assetLoader = new WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
            .build();
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        webView.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(ConsoleMessage message) {
                Log.d("WILDLAND_WEB", message.message() + " -- " + message.sourceId() + ":" + message.lineNumber());
                return true;
            }
        });
        webView.setWebViewClient(Build.VERSION.SDK_INT >= 26 ? new CrashAwareWebViewClient() : new LoggingWebViewClient());
        setContentView(webView, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        if (savedState == null || webView.restoreState(savedState) == null) webView.loadUrl("https://appassets.androidplatform.net/assets/index.html");
    }

    private class LoggingWebViewClient extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            return assetLoader.shouldInterceptRequest(request.getUrl());
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, String url) {
            return assetLoader.shouldInterceptRequest(android.net.Uri.parse(url));
        }
        @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            super.onReceivedError(view, request, error);
            Log.e("WILDLAND_WEB", "Web resource error: " + error.getDescription() + " URL=" + request.getUrl());
        }
        @Override public void onReceivedError(WebView view, int errorCode, String description, String failingUrl) {
            super.onReceivedError(view, errorCode, description, failingUrl);
            Log.e("WILDLAND_WEB", "Web error " + errorCode + ": " + description + " URL=" + failingUrl);
        }
    }

    @TargetApi(26)
    private class CrashAwareWebViewClient extends LoggingWebViewClient {
        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (view != webView) return true;
            createGameView();
            return true;
        }
    }

    @Override protected void onPause() { if (webView != null) { webView.evaluateJavascript("window.dispatchEvent(new Event('ws-app-pause'))", null); webView.onPause(); webView.pauseTimers(); } super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (webView != null) { webView.resumeTimers(); webView.onResume(); webView.evaluateJavascript("window.dispatchEvent(new Event('ws-app-resume'))", null); } }
    @Override protected void onSaveInstanceState(Bundle outState) { if (webView != null) webView.saveState(outState); super.onSaveInstanceState(outState); }
    @Override public void onLowMemory() { super.onLowMemory(); if (webView != null) webView.evaluateJavascript("window.dispatchEvent(new Event('ws-low-memory'))", null); }
    @Override public void onTrimMemory(int level) { super.onTrimMemory(level); if (level >= ComponentCallbacks2.TRIM_MEMORY_RUNNING_LOW && webView != null) webView.evaluateJavascript("window.dispatchEvent(new Event('ws-low-memory'))", null); }
    @Override public void onBackPressed() {
        if (webView != null) {
            webView.evaluateJavascript("window.dispatchEvent(new Event('ws-back-button'))", null);
            return;
        }
        super.onBackPressed();
    }

    @Override protected void onDestroy() { disposeGameView(); super.onDestroy(); }
}
