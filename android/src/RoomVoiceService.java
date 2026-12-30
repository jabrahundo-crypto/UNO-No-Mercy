package com.jabrahundo.onupowerhouse;
import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.media.*;
import android.os.*;

/** Foreground live-room audio. A persistent notification lets the player mute or leave. */
public final class RoomVoiceService extends Service {
    static volatile RoomVoiceService instance;
    static final String CHANNEL="uno_live_room";
    private static final int NOTIFICATION=108;
    private PowerManager.WakeLock wake;
    private AudioManager audio;
    private int priorMode;
    private AudioFocusRequest focus;
    private boolean priorSpeaker, changedRoute;
    private volatile boolean mic;
    @Override public void onCreate(){
        super.onCreate();instance=this;
        ensureChannel(this);
    }
    static void ensureChannel(Context context){
        NotificationChannel ch=new NotificationChannel(CHANNEL,"UNO লাইভ রুম",NotificationManager.IMPORTANCE_LOW);
        ch.setDescription("লাইভ রুমের মাইক, স্পিকার ও সংযোগের অবস্থা");
        ch.setShowBadge(false);
        ch.setSound(null,null);
        ch.enableVibration(false);
        context.getSystemService(NotificationManager.class).createNotificationChannel(ch);
    }
    @Override public int onStartCommand(Intent intent,int flags,int id){
        String action=intent==null?null:intent.getAction();
        RoomBridge b=RoomBridge.active;
        if("mute".equals(action)){if(b!=null)b.notificationMute();return START_NOT_STICKY;}
        if("leave".equals(action)){if(b!=null)b.notificationLeave();else stopSelf();return START_NOT_STICKY;}
        if(b==null){stopSelf();return START_NOT_STICKY;}
        try{
            foreground(mic);
            if(wake==null){
                wake=getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"UNO:live-room");
                wake.setReferenceCounted(false);wake.acquire(3*60*60*1000L);
                audio=getSystemService(AudioManager.class);priorMode=audio.getMode();priorSpeaker=audio.isSpeakerphoneOn();
                audio.setMode(AudioManager.MODE_IN_COMMUNICATION);
                focus=new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                    .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                    .setOnAudioFocusChangeListener(change->{RoomBridge r=RoomBridge.active;if(r!=null)r.audioFocus(change==AudioManager.AUDIOFOCUS_GAIN);})
                    .build();
                if(audio.requestAudioFocus(focus)!=AudioManager.AUDIOFOCUS_REQUEST_GRANTED)b.audioFocus(false);
                boolean headset=false;
                for(AudioDeviceInfo d:audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS)){
                    int t=d.getType();if(t==AudioDeviceInfo.TYPE_BLUETOOTH_SCO||t==AudioDeviceInfo.TYPE_BLUETOOTH_A2DP||
                        t==AudioDeviceInfo.TYPE_WIRED_HEADPHONES||t==AudioDeviceInfo.TYPE_WIRED_HEADSET||t==AudioDeviceInfo.TYPE_USB_HEADSET||
                        (Build.VERSION.SDK_INT>=31&&t==AudioDeviceInfo.TYPE_BLE_HEADSET)){headset=true;break;}
                }
                if(!headset){audio.setSpeakerphoneOn(true);changedRoute=true;}
            }
        }catch(Exception e){b.notificationLeave();stopSelf();}
        return START_NOT_STICKY;
    }
    private PendingIntent action(String name,int request){
        return PendingIntent.getService(this,request,new Intent(this,RoomVoiceService.class).setAction(name),
            PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    private Notification notification(boolean recording){
        Intent go=new Intent(this,GameActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent open=PendingIntent.getActivity(this,21,go,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder n=new Notification.Builder(this,CHANNEL)
            .setSmallIcon(icon()).setContentTitle("UNO Power House • লাইভ রুম")
            .setContentText(recording?"মাইক চালু • অ্যাপ মিনিমাইজেও কথা বলা যাবে":"মাইক বন্ধ • রুমে সংযুক্ত")
            .setContentIntent(open).setOngoing(true).setOnlyAlertOnce(true).setPriority(Notification.PRIORITY_LOW).setSound(null).setCategory(Notification.CATEGORY_SERVICE)
            .setVisibility(Notification.VISIBILITY_PUBLIC).setShowWhen(false);
        if(recording)n.addAction(new Notification.Action.Builder(null,"মাইক বন্ধ",action("mute",22)).build());
        n.addAction(new Notification.Action.Builder(null,"রুম ছাড়ুন",action("leave",23)).build());
        return n.build();
    }
    // Build script links resources without generating a Java R class.
    private int icon(){return getResources().getIdentifier("voice_status","drawable",getPackageName());}
    void foreground(boolean recording){
        Notification n=notification(recording);
        if(Build.VERSION.SDK_INT>=29){
            int type=ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK;
            if(recording&&Build.VERSION.SDK_INT>=30)type|=ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE;
            startForeground(NOTIFICATION,n,type);
        }else startForeground(NOTIFICATION,n);
        mic=recording;
    }
    void micOff(){try{foreground(false);}catch(Exception ignored){}}
    @Override public IBinder onBind(Intent i){return null;}
    @Override public void onTaskRemoved(Intent root){RoomBridge b=RoomBridge.active;if(b!=null)b.notificationLeave();stopSelf();}
    @Override public void onDestroy(){
        if(instance==this)instance=null;
        RoomBridge b=RoomBridge.active;if(b!=null)b.serviceStopped();
        if(wake!=null&&wake.isHeld())wake.release();
        if(audio!=null){try{if(focus!=null)audio.abandonAudioFocusRequest(focus);if(changedRoute)audio.setSpeakerphoneOn(priorSpeaker);audio.setMode(priorMode);}catch(Exception ignored){}}
        stopForeground(STOP_FOREGROUND_REMOVE);super.onDestroy();
    }
}
