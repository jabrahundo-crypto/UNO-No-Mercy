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
    static short unpack(byte v){int d=(v&255)-128;return (short)Math.max(-32768,Math.min(32767,Math.round(32767*Math.signum(d)*(Math.pow(256,Math.abs(d)/127.0)-1)/255)));}
    static byte[] crypt(boolean encrypt,byte[] key,byte[] iv,String from,long n,byte[] input)throws Exception{
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
        c.init(encrypt?Cipher.ENCRYPT_MODE:Cipher.DECRYPT_MODE,new SecretKeySpec(key,"AES"),new GCMParameterSpec(128,iv));
        c.updateAAD((from+"|voice|"+n).getBytes(StandardCharsets.UTF_8));
        return c.doFinal(input);
    }
}
