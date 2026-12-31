package com.jabrahundo.onupowerhouse;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.ImageView;
import android.widget.ProgressBar;
import android.view.Gravity;
import android.view.View;
import android.content.DialogInterface;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.Reader;
import java.nio.charset.StandardCharsets;

public final class GameActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String RELEASES = "https://github.com/jabrahundo-crypto/UNO-No-Mercy/releases/";
    private WebView game;
    private RoomBridge roomBridge;
    private android.speech.tts.TextToSpeech announcer;
    private boolean canSpeak;
    private long lastCall;
    public final class GameFeedback {
        @JavascriptInterface public void prepare() {
            runOnUiThread(()->{
                if(announcer!=null||!visible||isDestroyed())return;
                try {
                    announcer=new android.speech.tts.TextToSpeech(GameActivity.this,status->{
                        if(status!=android.speech.tts.TextToSpeech.SUCCESS||announcer==null)return;
                        try {
                            for(android.speech.tts.Voice v:announcer.getVoices()){
                                if(!v.isNetworkConnectionRequired() && "en".equals(v.getLocale().getLanguage())
                                  && !v.getFeatures().contains("notInstalled") && announcer.setVoice(v)==0){
                                    canSpeak=true;break;
                                }
                            }
                        } catch(RuntimeException ignored){}
                    });
                } catch(RuntimeException ignored){}
            });
        }
        @JavascriptInterface public void callUno(int volume){
            runOnUiThread(()->{
                long now=android.os.SystemClock.elapsedRealtime();
                if(!canSpeak||announcer==null||!visible||volume<=0||now-lastCall<900)return;
                lastCall=now;
                Bundle b=new Bundle();
                b.putFloat(android.speech.tts.TextToSpeech.Engine.KEY_PARAM_VOLUME,Math.min(1f,volume/100f));
                announcer.speak("Uno!",android.speech.tts.TextToSpeech.QUEUE_FLUSH,b,"uno");
            });
        }
        @JavascriptInterface public void pulse(boolean strong){
            runOnUiThread(()->{
                if(!visible)return;
                try {
                    android.os.Vibrator v=getSystemService(android.os.Vibrator.class);
                    if(v!=null && v.hasVibrator())v.vibrate(android.os.VibrationEffect.createOneShot(strong?38:12,-1));
                } catch(RuntimeException ignored){}
            });
        }
    }
    private UpdateBridge updateBridge;
    private PermissionRequest asking;
    private volatile boolean visible;
    private LinearLayout cover;
    private boolean ready;
    private int dp(int n) {return Math.round(n*getResources().getDisplayMetrics().density);}
    private void mount() {
        FrameLayout frame=new FrameLayout(this);
        frame.addView(game,FrameLayout.LayoutParams.MATCH_PARENT,FrameLayout.LayoutParams.MATCH_PARENT);
        cover=new LinearLayout(this);
        cover.setOrientation(LinearLayout.VERTICAL);
        cover.setGravity(Gravity.CENTER);
        cover.setClickable(true);
        android.graphics.drawable.GradientDrawable field=new android.graphics.drawable.GradientDrawable(
            android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM,new int[]{0xff154448,0xff061720,0xff040b16});
        field.setGradientType(android.graphics.drawable.GradientDrawable.RADIAL_GRADIENT);
        field.setGradientRadius(getResources().getDisplayMetrics().widthPixels*.92f);
        cover.setBackground(field);
        cover.setPadding(dp(20), dp(20), dp(20), dp(20));
        ImageView icon=new ImageView(this);
        icon.setImageResource(getResources().getIdentifier("mark","drawable",getPackageName()));
        icon.setScaleType(ImageView.ScaleType.FIT_CENTER);
        cover.addView(icon,dp(128),dp(128));
        TextView title=new TextView(this);
        title.setText("UNO POWER HOUSE");
        title.setTextSize(22);
        title.setGravity(Gravity.CENTER);
        title.setMaxLines(2);
        title.setAutoSizeTextTypeUniformWithConfiguration(14,26,1,android.util.TypedValue.COMPLEX_UNIT_SP);
        title.setLetterSpacing(.055f);
        title.setTypeface(android.graphics.Typeface.DEFAULT_BOLD,android.graphics.Typeface.BOLD_ITALIC);
        title.setTextColor(0xffffd439);
        title.setPadding(0,dp(7),0,dp(14));
        cover.addView(title,new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT,dp(70)));
        ProgressBar bar=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);
        bar.setIndeterminate(true);
        bar.setIndeterminateTintList(android.content.res.ColorStateList.valueOf(0xffffc756));
        bar.setContentDescription("গেম চালু হচ্ছে");
        cover.addView(bar,dp(176),dp(4));
        if(android.animation.ValueAnimator.areAnimatorsEnabled()){
            icon.setScaleX(.82f);icon.setScaleY(.82f);
            icon.animate().scaleX(1f).scaleY(1f).setDuration(330).start();
            title.setTranslationY(dp(9));title.animate().translationY(0).setDuration(300).start();
        }
        frame.addView(cover,FrameLayout.LayoutParams.MATCH_PARENT,FrameLayout.LayoutParams.MATCH_PARENT);
        setContentView(frame);
    }

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        game = new WebView(this);
        game.setBackgroundColor(0xff090d22);
        mount();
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
        roomBridge=new RoomBridge(this);
        game.addJavascriptInterface(roomBridge,"AndroidRoom");
        updateBridge=new UpdateBridge(this);
        game.addJavascriptInterface(updateBridge,"AndroidUpdate");
        game.addJavascriptInterface(new GameFeedback(),"AndroidFeedback");
        s.setDomStorageEnabled(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setMediaPlaybackRequiresUserGesture(false);
        game.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        game.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(final WebView view, String url) {
                if(isDestroyed() || isFinishing()) return;
                view.evaluateJavascript("!!document.querySelector('#app > *') && window.isSecureContext", new ValueCallback<String>(){
                    @Override public void onReceiveValue(String value) {
                        if(!"true".equals(value) || isDestroyed() || isFinishing()) return;
                        view.postVisualStateCallback(1,new WebView.VisualStateCallback(){
                            @Override public void onComplete(long requestId) {
                                ready=true;
                                cover.setVisibility(View.GONE);
                            }
                        });
                    }
                });
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (!request.isForMainFrame() && "data".equals(u.getScheme())) return null;
                if ("https".equals(u.getScheme()) && "api.github.com".equals(u.getHost())
                        && !request.isForMainFrame()) return null;
                return new WebResourceResponse("text/plain", "UTF-8", new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest r) {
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
        // Deliver all game content as one local document. Keep the same HTTPS
        // origin as 1.0.0 so local storage and microphone permissions survive.
        try (InputStream input=getAssets().open("index.html");
             Reader reader=new InputStreamReader(input,StandardCharsets.UTF_8)) {
            StringBuilder html=new StringBuilder(570000);
            char[] chunk=new char[8192];
            int n;
            while((n=reader.read(chunk))!=-1) html.append(chunk,0,n);
            game.loadDataWithBaseURL(ORIGIN+"/index.html",html.toString(),"text/html",null,ORIGIN+"/index.html");
        } catch(IOException e) {
            showStartupError();
            return;
        }
        game.postDelayed(new Runnable() {
            @Override public void run(){
                if (isFinishing() || isDestroyed() || ready) return;
                showStartupError();
            }
        },25000);
    }
    private void showStartupError() {
        new android.app.AlertDialog.Builder(this)
            .setTitle("UNO Power House")
            .setMessage("গেম চালু হয়নি। Android System WebView আপডেট আছে কি না দেখুন, তারপর আবার চেষ্টা করুন।")
            .setPositiveButton("আবার চেষ্টা করুন", new DialogInterface.OnClickListener(){
                @Override public void onClick(DialogInterface dialog,int which){recreate();}
            })
            .setNegativeButton("বন্ধ করুন", new DialogInterface.OnClickListener(){
                @Override public void onClick(DialogInterface dialog,int which){finish();}
            })
            .show();
    }

    boolean roomVisible(){return visible&&!isFinishing()&&!isDestroyed();}
    void evaluateRoom(String js){if(game!=null&&!isDestroyed()&&!isFinishing())game.evaluateJavascript(js,null);}
    void requestRoomMicrophone(){
        if(!roomVisible()){roomBridge.permissionResult(false);return;}
        boolean record=checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED;
        // Notification permission is not required to run a foreground service on Android 13+.
        // Do not prompt for notifications when the user only wants the microphone.
        if(record){roomBridge.permissionResult(true);return;}
        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},13);
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results) {
        super.onRequestPermissionsResult(code,permissions,results);
        if(code==13 && roomBridge!=null){
            roomBridge.permissionResult(checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED);
        }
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
        if(roomBridge!=null)roomBridge.refreshRoute();
        if(roomBridge!=null&&checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED)roomBridge.permissionResult(true);
    }
    @Override protected void onPause() {
        visible=false;
        // Private rooms have a native foreground voice service. Quick Match
        // and offline games keep the previous WebView lifecycle.
        if(roomBridge==null||!roomBridge.activeRoom()){
            if(asking==null)game.evaluateJavascript("window.pauseVoice && window.pauseVoice()",null);
            game.onPause();
        }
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
        if(roomBridge!=null)roomBridge.dispose();
        if(updateBridge!=null)updateBridge.dispose();
        game.removeJavascriptInterface("AndroidUpdate");
        game.removeJavascriptInterface("AndroidRoom");
        game.removeJavascriptInterface("AndroidFeedback");
        if(announcer!=null){announcer.shutdown();announcer=null;}
        game.destroy();
        super.onDestroy();
    }
}
