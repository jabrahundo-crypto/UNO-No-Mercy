package com.jabrahundo.onupowerhouse;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
/** The native audio path uses the same independently encrypted 60 ms packets as Web Audio. */
final class VoiceCodec {
    static final int RATE=12000, LENGTH=720;
    private static final SecureRandom RANDOM=new SecureRandom();
    static byte[] nonce(){byte[] v=new byte[12];RANDOM.nextBytes(v);return v;}
    static byte pack(double v){
        double x=Math.max(-1,Math.min(1,v));
        return (byte)(128+Math.round(127*Math.signum(x)*Math.log1p(255*Math.abs(x))/Math.log(256)));
    }
    private static final short[] PCM=new short[256];
    static {
        for(int i=0;i<PCM.length;i++){
            int d=i-128;
            long sample=Math.round(32767*Math.signum(d)*(Math.pow(256,Math.abs(d)/127.0)-1)/255);
            PCM[i]=(short)Math.max(-32768,Math.min(32767,sample));
        }
    }
    static short unpack(byte v){return PCM[v&255];}

    // A silent open mic must never lower another player's level. Give quiet
    // speech extra headroom, then round off peaks before writing signed PCM.
    static short speech(int sum){
        int v=Math.abs(sum)*3/2;
        if(v>21000){
            int excess=v-21000;
            v=21000+(int)(11767L*excess/(11767+excess));
        }
        return (short)(sum<0?-v:v);
    }
    static byte[] crypt(boolean encrypt,byte[] key,byte[] iv,String from,long n,byte[] input)throws Exception{
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
        c.init(encrypt?Cipher.ENCRYPT_MODE:Cipher.DECRYPT_MODE,new SecretKeySpec(key,"AES"),new GCMParameterSpec(128,iv));
        c.updateAAD((from+"|voice|"+n).getBytes(StandardCharsets.UTF_8));
        return c.doFinal(input);
    }
}
