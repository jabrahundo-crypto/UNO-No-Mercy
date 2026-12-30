package com.jabrahundo.onupowerhouse;
import java.util.*;
import java.util.concurrent.*;
import java.security.*;
public final class NativeWireCheck {
    static void check(boolean b,String why){if(!b)throw new AssertionError(why);}
    static String hex(byte[] b){StringBuilder s=new StringBuilder();for(byte v:b)s.append(String.format("%02x",v&255));return s.toString();}
    public static void main(String[] args)throws Exception{
        byte[] key=new byte[32],iv=new byte[12];for(int i=0;i<key.length;i++)key[i]=(byte)i;for(int i=0;i<iv.length;i++)iv[i]=(byte)(100+i);
        byte[] plain={0,(byte)128,(byte)255,(byte)213,7};
        byte[] encrypted=VoiceCodec.crypt(true,key,iv,"ABCDEFGHJKLMNPQR",9,plain);
        check("489b21b37ef7f69260522c1e3c94007d62f1dfb29b".equals(hex(encrypted)),"WebCrypto interoperability");
        check(Arrays.equals(plain,VoiceCodec.crypt(false,key,iv,"ABCDEFGHJKLMNPQR",9,encrypted)),"AES round-trip");
        check((VoiceCodec.pack(0)&255)==128&&VoiceCodec.unpack((byte)128)==0,"silence");
        check(VoiceCodec.unpack(VoiceCodec.pack(.7))>19000,"companding");
        check(VoiceCodec.speech(0)==0,"silent output");
        check(VoiceCodec.speech(2000)==3000&&VoiceCodec.speech(-2000)==-3000,"quiet speech gain");
        int last=0;
        for(int v=0;v<=32768*5;v+=7){
            int sample=VoiceCodec.speech(v);
            check(sample>=last && sample<=32767 && VoiceCodec.speech(-v)==-sample,"5-way mix limiter");
            last=sample;
        }
        check(last>30000,"strong peaks");
        System.out.println("PASS quiet voice, silent channels and bounded speech mix");
        byte[] room=new byte[32];new SecureRandom().nextBytes(room);String url="wss://router.metapage.io/onu-room-v4-"+hex(room);
        CountDownLatch ready=new CountDownLatch(2),received=new CountDownLatch(2);
        String a="{\"test\":\"java-one\"}",b="{\"test\":\"java-two\"}";
        RoomWire x=new RoomWire(url,new RoomWire.Listener(){public void open(){ready.countDown();}public void text(String s){if(b.equals(s))received.countDown();}public void closed(){}});
        RoomWire y=new RoomWire(url,new RoomWire.Listener(){public void open(){ready.countDown();}public void text(String s){if(a.equals(s))received.countDown();}public void closed(){}});
        try{x.start();y.start();check(ready.await(20,TimeUnit.SECONDS),"TLS WebSocket opening");
            for(int i=0;i<5&&received.getCount()>0;i++){check(x.send(a,false)&&y.send(b,false),"native send");received.await(2,TimeUnit.SECONDS);}
            check(received.getCount()==0,"two-way native WSS");System.out.println("PASS Java AES-GCM with WebCrypto reference, companding, two-way native TLS WebSocket");
        }finally{x.close();y.close();}
    }
}
