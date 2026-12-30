package com.jabrahundo.onupowerhouse;

import android.media.*;
import android.media.audiofx.AcousticEchoCanceler;
import android.media.audiofx.NoiseSuppressor;
import android.os.Process;
import org.json.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

/** In-memory, real-time voice; never saves a recording. */
final class NativeVoice {
    interface Events { void micReady(int request,boolean ok); void micEnded(); boolean packet(String value); }
    private final Events events;
    private final AtomicLong sequence=new AtomicLong();
    private volatile Config config=Config.EMPTY;
    private final ConcurrentHashMap<String,Queue<byte[]>> frames=new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String,Long> latest=new ConcurrentHashMap<>(),talk=new ConcurrentHashMap<>();
    private volatile Capture capture;
    private volatile Playback playback;
    private volatile boolean focused=true;
    private static final class Config {
        static final Config EMPTY=new Config("",new byte[0],Collections.emptySet(),false,false);
        final String own;final byte[] key;final Set<String> allowed;final boolean send,listen;
        Config(String id,byte[] k,Set<String> a,boolean s,boolean l){own=id;key=k;allowed=a;send=s;listen=l;}
    }
    NativeVoice(Events e){events=e;}
    synchronized void configure(String json){
        try{
            JSONObject o=new JSONObject(json);String own=o.optString("own");
            byte[] key=Base64.getDecoder().decode(o.optString("key"));if(!valid(own)||key.length!=32){clear();return;}
            Set<String> allowed=new HashSet<>();JSONArray ids=o.getJSONArray("allowed");
            for(int i=0;i<Math.min(4,ids.length());i++){String id=ids.optString(i);if(valid(id)&&!own.equals(id))allowed.add(id);}
            Config old=config;
            boolean send=o.optBoolean("send"),listen=o.optBoolean("listen");
            if(old.own.equals(own)&&Arrays.equals(old.key,key)&&old.allowed.equals(allowed)&&old.send==send&&old.listen==listen){
                if(listen&&focused&&playback==null)startPlayback();
                return;
            }
            Config next=new Config(own,key,allowed,send,listen);config=next;
            if(!old.own.equals(own)||!Arrays.equals(old.key,key)){frames.clear();latest.clear();talk.clear();}
            frames.keySet().retainAll(allowed);
            if(!next.listen){frames.clear();stopPlayback();}
            else if(focused&&playback==null)startPlayback();
        }catch(Exception e){clear();}
    }
    private static boolean valid(String s){return s!=null&&s.matches("[A-Z2-9]{16}");}
    private void startPlayback(){Playback p=new Playback();playback=p;new Thread(p,"UNO audio playback").start();}
    synchronized void focus(boolean on){focused=on;if(!on){frames.clear();stopPlayback();}else if(config.listen&&playback==null)startPlayback();}
    synchronized void clear(){config=Config.EMPTY;frames.clear();latest.clear();talk.clear();stopCapture();stopPlayback();}
    synchronized void startCapture(int request){
        if(capture!=null||!focused){events.micReady(request,false);return;}
        Capture c=new Capture(request);capture=c;new Thread(c,"UNO voice capture").start();
    }
    synchronized void stopCapture(){Capture c=capture;capture=null;if(c!=null)c.stop();Config o=config;config=new Config(o.own,o.key,o.allowed,false,o.listen);}
    synchronized void stopPlayback(){Playback p=playback;playback=null;if(p!=null)p.stop();}
    boolean talking(String id){Long t=talk.get(id);return t!=null&&android.os.SystemClock.elapsedRealtime()-t<420;}
    void receive(JSONObject m){
        Config c=config;
        try{
            String from=m.optString("f");long n=m.optLong("n",-1);
            if(!focused||!c.listen||!c.allowed.contains(from)||n<=0||n>9007199254740991L||n<=latest.getOrDefault(from,0L))return;
            String data=m.optString("data"),ivText=m.optString("iv");if(data.length()>1100||ivText.length()!=16)return;
            byte[] iv=Base64.getDecoder().decode(ivText),encrypted=Base64.getDecoder().decode(data);
            if(c.key.length!=32||iv.length!=12||encrypted.length!=VoiceCodec.LENGTH+16)return;
            byte[] decoded=VoiceCodec.crypt(false,c.key,iv,from,n,encrypted);
            if(config!=c||decoded.length!=VoiceCodec.LENGTH)return;
            latest.put(from,n);detect(from,decoded);
            Queue<byte[]> q=frames.computeIfAbsent(from,x->new ConcurrentLinkedQueue<>());
            while(q.size()>=3)q.poll();q.offer(decoded);
        }catch(Exception ignored){}
    }
    private void detect(String id,byte[] b){for(int i=0;i<b.length;i+=8){if(Math.abs(VoiceCodec.unpack(b[i]))>650){talk.put(id,android.os.SystemClock.elapsedRealtime());break;}}}
    private void send(byte[] b){
        Config c=config;if(!c.send||c.key.length!=32||capture==null)return;
        try{
            long n=sequence.incrementAndGet();byte[] iv=VoiceCodec.nonce(),encrypted=VoiceCodec.crypt(true,c.key,iv,c.own,n,b);
            if(config!=c||capture==null)return;
            detect(c.own,b);
            JSONObject m=new JSONObject().put("f",c.own).put("to","voice").put("n",n)
                .put("iv",Base64.getEncoder().encodeToString(iv)).put("data",Base64.getEncoder().encodeToString(encrypted));
            events.packet(m.toString());
        }catch(Exception ignored){}
    }
    private final class Capture implements Runnable {
        final int request;volatile boolean running=true;volatile AudioRecord record;
        Capture(int r){request=r;}
        void stop(){running=false;AudioRecord a=record;if(a!=null)try{a.stop();}catch(Exception ignored){}}
        @Override public void run(){
            AudioRecord local=null;AcousticEchoCanceler echo=null;NoiseSuppressor noise=null;boolean started=false;
            try{
                Process.setThreadPriority(Process.THREAD_PRIORITY_AUDIO);
                int rate=48000;
                for(int r:new int[]{48000,16000,12000}){
                    int min=AudioRecord.getMinBufferSize(r,AudioFormat.CHANNEL_IN_MONO,AudioFormat.ENCODING_PCM_16BIT);
                    if(min<=0)continue;
                    try{
                        local=new AudioRecord(MediaRecorder.AudioSource.VOICE_COMMUNICATION,r,AudioFormat.CHANNEL_IN_MONO,AudioFormat.ENCODING_PCM_16BIT,Math.max(min*2,r/5*2));
                        if(local.getState()==AudioRecord.STATE_INITIALIZED){rate=r;break;}
                    }catch(Exception ignored){}
                    if(local!=null)local.release();local=null;
                }
                if(local==null||!running)throw new IllegalStateException();
                record=local;
                try{if(AcousticEchoCanceler.isAvailable()){echo=AcousticEchoCanceler.create(local.getAudioSessionId());if(echo!=null)echo.setEnabled(true);}}catch(Exception ignored){}
                try{if(NoiseSuppressor.isAvailable()){noise=NoiseSuppressor.create(local.getAudioSessionId());if(noise!=null)noise.setEnabled(true);}}catch(Exception ignored){}
                local.startRecording();
                if(!running||local.getRecordingState()!=AudioRecord.RECORDSTATE_RECORDING)throw new IllegalStateException();
                started=true;events.micReady(request,true);
                short[] pcm=new short[Math.max(240,rate/50)];byte[] packet=new byte[VoiceCodec.LENGTH];
                int pos=0,phase=0,count=0;double sum=0;
                while(running){
                    int n=local.read(pcm,0,pcm.length);
                    if(n<0)break;if(n==0)continue;
                    for(int i=0;i<n&&running;i++){sum+=pcm[i]/32768.0;count++;phase+=VoiceCodec.RATE;
                        if(phase>=rate){phase-=rate;packet[pos++]=VoiceCodec.pack(sum/count);sum=0;count=0;
                            if(pos==packet.length){send(packet);pos=0;}}}
                }
            }catch(Exception ignored){}finally{
                record=null; boolean unexpected;
                synchronized(NativeVoice.this){unexpected=capture==this&&running;if(capture==this)capture=null;}
                if(local!=null){try{local.stop();}catch(Exception ignored){}local.release();}
                if(echo!=null)echo.release();if(noise!=null)noise.release();
                if(!started)events.micReady(request,false);else if(unexpected)events.micEnded();
            }
        }
    }
    private final class Playback implements Runnable {
        volatile boolean running=true;volatile AudioTrack track;
        void stop(){running=false;AudioTrack t=track;if(t!=null)try{t.pause();t.flush();}catch(Exception ignored){}}
        @Override public void run(){
            AudioTrack local=null;
            try{
                Process.setThreadPriority(Process.THREAD_PRIORITY_AUDIO);
                int min=AudioTrack.getMinBufferSize(VoiceCodec.RATE,AudioFormat.CHANNEL_OUT_MONO,AudioFormat.ENCODING_PCM_16BIT);
                if(min<=0)return;
                local=new AudioTrack.Builder()
                    .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                    .setAudioFormat(new AudioFormat.Builder().setSampleRate(VoiceCodec.RATE).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).setEncoding(AudioFormat.ENCODING_PCM_16BIT).build())
                    .setBufferSizeInBytes(Math.max(min,VoiceCodec.LENGTH*2*3)).setTransferMode(AudioTrack.MODE_STREAM).build();
                if(!running||local.getState()!=AudioTrack.STATE_INITIALIZED)return;track=local;local.play();
                short[] out=new short[VoiceCodec.LENGTH];int[] sum=new int[VoiceCodec.LENGTH];
                while(running){
                    Config c=config;Arrays.fill(sum,0);int count=0;
                    if(c.listen)for(String id:c.allowed){
                        Queue<byte[]> q=frames.get(id);byte[] b=q==null?null:q.poll();if(b==null)continue;count++;
                        for(int i=0;i<out.length;i++)sum[i]+=VoiceCodec.unpack(b[i]);
                    }
                    for(int i=0;i<out.length;i++)out[i]=(short)Math.max(-32768,Math.min(32767,(int)(sum[i]/Math.max(1,Math.sqrt(count)))));
                    if(local.write(out,0,out.length,AudioTrack.WRITE_BLOCKING)<0)break;
                }
            }catch(Exception ignored){}finally{
                track=null;if(local!=null){try{local.stop();}catch(Exception ignored){}local.release();}
                synchronized(NativeVoice.this){if(playback==this)playback=null;}
            }
        }
    }
}
