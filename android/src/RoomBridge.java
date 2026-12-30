package com.jabrahundo.onupowerhouse;

import android.Manifest;
import android.content.*;
import android.content.pm.PackageManager;
import android.os.*;
import android.webkit.JavascriptInterface;
import org.json.JSONObject;

/** Bridges only the packaged local document, never remote Web content. */
public final class RoomBridge implements NativeVoice.Events {
    static volatile RoomBridge active;
    private final GameActivity activity;
    private final Handler main=new Handler(Looper.getMainLooper());
    private final NativeVoice voice=new NativeVoice(this);
    private volatile RoomWire wire;
    private volatile int token=-1;
    private volatile boolean room,disposed;
    private int pending=-1, pendingToken=-1;
    RoomBridge(GameActivity a){activity=a;}
    boolean activeRoom(){return room&&!disposed;}
    private void event(int id,String type,String value){
        main.post(()->{if(!disposed)activity.evaluateRoom("window.__nativeRoomEvent("+id+","+JSONObject.quote(type)+","+JSONObject.quote(value)+")");});
    }
    private void script(String call){main.post(()->{if(!disposed)activity.evaluateRoom(call);});}
    @JavascriptInterface public void open(String url,int id){
        main.post(()->{
            if(disposed)return;
            if(!room&&!activity.roomVisible()){event(id,"close","");return;}
            cut();token=id;room=true;active=this;
            activity.setVolumeControlStream(android.media.AudioManager.STREAM_VOICE_CALL);
            try{
                if(RoomVoiceService.instance==null){
                    activity.startForegroundService(new Intent(activity,RoomVoiceService.class));
                }
                RoomWire[] holder=new RoomWire[1];
                RoomWire w=new RoomWire(url,new RoomWire.Listener(){
                    public void open(){if(wire==holder[0]){event(id,"open","");main.post(RoomBridge.this::refreshRoute);}}
                    public void text(String value){
                        if(wire!=holder[0]||value.length()>36000)return;
                        try{JSONObject o=new JSONObject(value);if("voice".equals(o.optString("to"))){voice.receive(o);return;}}catch(Exception ignored){return;}
                        event(id,"message",value);
                    }
                    public void closed(){
                        if(wire!=holder[0])return;
                        voice.clear();main.post(()->{if(wire==holder[0]){micNotificationOff();event(id,"close","");}});
                    }
                });
                holder[0]=w;wire=w;w.start();
                main.removeCallbacks(pulse);main.postDelayed(pulse,1800);
            }catch(Exception e){finish(false);event(id,"close","");}
        });
    }
    private final Runnable pulse=new Runnable(){
        @Override public void run(){if(room&&!disposed){int id=token;event(id,"pulse","");main.postDelayed(this,2200);}}
    };
    @JavascriptInterface public boolean send(int id,String value){RoomWire w=wire;return id==token&&w!=null&&w.send(value,false);}
    @JavascriptInterface public int pendingBytes(int id){RoomWire w=wire;return id==token&&w!=null?w.pending():0;}
    @JavascriptInterface public void close(int id){main.post(()->{if(id==token){cut();}});}
    @JavascriptInterface public void endRoom(){main.post(()->finish(false));}
    @JavascriptInterface public void config(int id,String json){if(id==token&&room&&json!=null&&json.length()<2500)voice.configure(json);}
    @JavascriptInterface public void output(int id,String mode){
        main.post(()->{
            RoomVoiceService s=RoomVoiceService.instance;
            if(s!=null && activeRoom() && token==id)s.chooseRoute(mode);
        });
    }
    void refreshRoute(){
        RoomVoiceService s=RoomVoiceService.instance;
        if(s!=null && activeRoom())s.refreshRoute();
    }
    void routeChanged(String choice,String actual){
        if(activeRoom())event(token,"route",choice+"/"+actual);
    }
    @JavascriptInterface public boolean talking(String id){return voice.talking(id);}
    @JavascriptInterface public void requestMic(int id,int request){
        main.post(()->{
            if(id!=token||!room||disposed||!activity.roomVisible()){micReady(request,false);return;}
            pending=request;pendingToken=id;activity.requestRoomMicrophone();
        });
    }
    void permissionResult(boolean allowed){
        if(pending<0)return;
        if(!allowed){int req=pending;pending=-1;micReady(req,false);return;}
        if(!activity.roomVisible())return; // onResume retries after the permission dialog.
        int req=pending,id=pendingToken;pending=-1;
        startMic(id,req,0);
    }
    private void startMic(int id,int req,int tries){
        if(disposed||!activity.roomVisible()||!room||id!=token||activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED){micReady(req,false);return;}
        RoomVoiceService s=RoomVoiceService.instance;
        if(s==null&&tries<8){main.postDelayed(()->startMic(id,req,tries+1),180);return;}
        try{if(s==null)throw new IllegalStateException();s.foreground(true);voice.startCapture(req);}
        catch(Exception ex){micNotificationOff();micReady(req,false);}
    }
    @JavascriptInterface public void stopMic(){main.post(()->{pending=-1;voice.stopCapture();micNotificationOff();});}
    private void micNotificationOff(){RoomVoiceService s=RoomVoiceService.instance;if(s!=null&&room)s.micOff();}
    @Override public void micReady(int req,boolean ok){
        main.post(()->{
            if(!room||disposed)return;
            if(!ok)micNotificationOff();else refreshRoute();
            activity.evaluateRoom("window.__nativeMicResult("+req+","+ok+")");
        });
    }
    @Override public void micEnded(){main.post(()->{voice.stopCapture();micNotificationOff();activity.evaluateRoom("window.__nativeMicEnded && window.__nativeMicEnded()");});}
    @Override public boolean packet(String value){RoomWire w=wire;return room&&w!=null&&w.send(value,true);}
    void audioFocus(boolean focus){voice.focus(focus);if(!focus)notificationMute();}
    void notificationMute(){voice.stopCapture();pending=-1;micNotificationOff();script("window.__nativeMicEnded && window.__nativeMicEnded()");}
    void notificationLeave(){finish(true);}
    void serviceStopped(){if(room)finish(true);}
    private void cut(){RoomWire w=wire;wire=null;voice.clear();pending=-1;micNotificationOff();if(w!=null)w.close();}
    private void finish(boolean notify){
        if(room)activity.setVolumeControlStream(android.media.AudioManager.USE_DEFAULT_STREAM_TYPE);
        room=false;main.removeCallbacks(pulse);cut();token=-1;
        if(active==this)active=null;
        activity.stopService(new Intent(activity,RoomVoiceService.class));
        if(notify)script("window.__nativeRoomEnded && window.__nativeRoomEnded()");
    }
    void dispose(){disposed=true;finish(false);}
}
