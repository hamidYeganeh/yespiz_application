package com.yespiz.application;

import android.net.Uri;
import android.graphics.Color;
import android.os.Build;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import android.content.Intent;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import com.getcapacitor.WebViewListener;
import java.io.IOException;
import java.util.Collections;

public class MainActivity extends BridgeActivity {
    @Override
    protected void load() {
        super.load();
        drawBehindSystemBars();
        coverWebViewStartup();
        if (bridge.getServerUrl() != null) return;

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView web = bridge.getWebView();
                // Give sheets and overlays first refusal before leaving their parent page.
                web.evaluateJavascript("window.dispatchEvent(new Event('yespiz-back',{cancelable:true}))", result -> {
                    if ("false".equals(result) || isFinishing() || isDestroyed()) return;
                    if (web.canGoBack()) web.goBack();
                    else moveTaskToBack(true);
                });
            }
        });

        Uri local = Uri.parse(bridge.getAppUrl());
        bridge.setWebViewClient(new BridgeWebViewClient(bridge) {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                String path = url.getPath();
                if ("GET".equals(request.getMethod()) && local.getScheme().equals(url.getScheme())
                    && local.getAuthority().equals(url.getAuthority()) && path != null
                    && path.matches("/[A-Za-z0-9_/-]+") && !path.contains("//")) {
                    String route = path.endsWith("/") ? path.substring(0, path.length() - 1) : path;
                    try {
                        return new WebResourceResponse("text/html", "UTF-8", getAssets().open("public" + route + "/index.html"));
                    } catch (IOException missing) {
                        try {
                            return new WebResourceResponse("text/html", "UTF-8", 404, "Not Found",
                                Collections.emptyMap(), getAssets().open("public/404.html"));
                        } catch (IOException ignored) {
                            return super.shouldInterceptRequest(view, request);
                        }
                    }
                }
                return super.shouldInterceptRequest(view, request);
            }
        });
    }

    // Keep the system launch artwork on screen until Chromium can draw the first page.
    private void coverWebViewStartup() {
        ViewGroup root = findViewById(android.R.id.content);
        View splash = getLayoutInflater().inflate(R.layout.launch_screen, root, false);
        ViewCompat.setOnApplyWindowInsetsListener(splash, (view, insets) -> {
            int bottom = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()).bottom;
            view.setPadding(0, 0, 0, bottom);
            return insets;
        });
        root.addView(splash);
        bridge.addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView web) {
                WebViewListener listener = this;
                web.postVisualStateCallback(0, new WebView.VisualStateCallback() {
                    @Override
                    public void onComplete(long id) {
                        bridge.removeWebViewListener(listener);
                        root.removeView(splash);
                    }
                });
            }
        });
    }

    @SuppressWarnings("deprecation")
    private void drawBehindSystemBars() {
        Window window = getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, false);
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 28) window.setNavigationBarDividerColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 29) {
            // Three-button navigation otherwise adds a translucent contrast strip.
            window.setNavigationBarContrastEnforced(false);
            window.setStatusBarContrastEnforced(false);
        }
        hideNavigationBar();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideNavigationBar();
    }

    private void hideNavigationBar() {
        Window window = getWindow();
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
        controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        controller.hide(WindowInsetsCompat.Type.navigationBars());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        openPaymentReturn(intent);
    }

    private void openPaymentReturn(Intent intent) {
        if (bridge == null || bridge.getServerUrl() == null || intent == null) return;
        Uri link = intent.getData();
        if (link == null || !getPackageName().equals(link.getScheme())
            || !"payment".equals(link.getHost()) || !"/return".equals(link.getPath())) return;
        String reference = link.getQueryParameter("reference");
        if (reference == null || !reference.matches("(?i)FIT[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}")) return;
        String outcome = link.getQueryParameter("outcome");
        Uri server = Uri.parse(bridge.getAppUrl());
        if (!"https".equals(server.getScheme())) return;
        Uri.Builder destination = server.buildUpon().clearQuery().fragment(null);
        if ("return".equals(outcome)) {
            destination.path("/orders/" + reference).appendQueryParameter("payment", "return");
        } else if ("cancelled".equals(outcome)) {
            destination.path("/payment").appendQueryParameter("resume", reference).appendQueryParameter("payment", "cancelled");
        } else {
            return;
        }
        bridge.getWebView().loadUrl(destination.build().toString());
    }
}
