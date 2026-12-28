package com.jabrahundo.onupowerhouse;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.*;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;

public final class GameActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String RELEASES = "https://github.com/jabrahundo-crypto/UNO-No-Mercy/releases/";
    private WebView game;
    private PermissionRequest asking;
    private boolean visible;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        game = new WebView(this);
        game.setBackgroundColor(0xff090d22);
        setContentView(game);
        if (Build.VERSION.SDK_INT >= 35) {
            game.setOnApplyWindowInsetsListener(new android.view.View.OnApplyWindowInsetsListener() {
                @Override public android.view.WindowInsets onApplyWindowInsets(
                        android.view.View view, android.view.WindowInsets insets) {
                    android.graphics.Insets pad = insets.getInsets(
                        android.view.WindowInsets.Type.systemBars()
                        | android.view.WindowInsets.Type.displayCutout()
                        | android.view.WindowInsets.Type.ime());
                    android.view.ViewGroup.MarginLayoutParams params =
                        (android.view.ViewGroup.MarginLayoutParams) view.getLayoutParams();
                    if (params.topMargin != pad.top || params.bottomMargin != pad.bottom ||
                            params.leftMargin != pad.left || params.rightMargin != pad.right) {
                        params.setMargins(pad.left,pad.top,pad.right,pad.bottom);
                        view.setLayoutParams(params);
                    }
                    return android.view.WindowInsets.CONSUMED;
                }
            });
        }
        WebSettings s = game.getSettings();
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setMediaPlaybackRequiresUserGesture(false);
        game.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        game.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("https".equals(u.getScheme()) && "api.github.com".equals(u.getHost())
                        && !request.isForMainFrame()) return null;
                if (u.toString().startsWith(ORIGIN + "/") && u.getPath()!=null &&
                        u.getPath().matches("/[a-z0-9_-]+[.](html|css|js|webp|woff|svg)")) {
                    String path = u.getPath().substring(1);
                    String type = path.endsWith(".js") ? "application/javascript" :
                        path.endsWith(".css") ? "text/css" : path.endsWith(".webp") ? "image/webp" :
                        path.endsWith(".woff") ? "font/woff" : path.endsWith(".svg") ? "image/svg+xml" : "text/html";
                    try {
                        return new WebResourceResponse(type, type.startsWith("image") || type.startsWith("font") ?
                            null : "UTF-8", getAssets().open(path));
                    } catch(IOException ignored) {}
                }
                return new WebResourceResponse("text/plain", "UTF-8", new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest r) {
                if (r.isForMainFrame() && r.hasGesture() && r.getUrl().toString().startsWith(RELEASES)) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW,r.getUrl()));
                    } catch (android.content.ActivityNotFoundException e) {
                        Toast.makeText(GameActivity.this,"Please install a browser.",Toast.LENGTH_LONG).show();
                    }
                }
                return true;
            }
        });
        game.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest p) {
                String[] resources = p.getResources();
                String origin = p.getOrigin().toString();
                if (!visible || asking != null || (!ORIGIN.equals(origin) && !(ORIGIN+"/").equals(origin)) ||
                      resources.length!=1 || !PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resources[0])) {
                    p.deny();
                    return;
                }
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED) {
                    p.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                } else {
                    asking=p;
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},12);
                }
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest p) {
                if (asking==p) asking=null;
            }
        });
        game.loadUrl(ORIGIN+"/index.html");
    }

    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results) {
        super.onRequestPermissionsResult(code,permissions,results);
        if(code==12 && asking!=null) {
            PermissionRequest p=asking;
            asking=null;
            if(results.length==1 && results[0]==PackageManager.PERMISSION_GRANTED && !isFinishing())
                p.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            else p.deny();
        }
    }
    @Override protected void onResume() {
        super.onResume();
        visible=true;
        game.onResume();
    }
    @Override protected void onPause() {
        visible=false;
        if(asking==null) game.evaluateJavascript("window.pauseVoice && window.pauseVoice()",null);
        game.onPause();
        super.onPause();
    }
    @Override public void onBackPressed() {
        game.evaluateJavascript("window.goBack ? window.goBack() : false", new ValueCallback<String>() {
            @Override public void onReceiveValue(String value) {
                if (!"true".equals(value)) moveTaskToBack(true);
            }
        });
    }
    @Override protected void onDestroy() {
        if(asking!=null) asking.deny();
        game.destroy();
        super.onDestroy();
    }
}
