package com.jabrahundo.onupowerhouse;

import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import org.json.JSONObject;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.Arrays;

/** In-app installer. Only the project's exact GitHub APK assets are accepted;
 * size, SHA-256, package identity, signer and monotonically increasing version
 * are verified before the system installer is allowed to read any bytes. */
public final class UpdateBridge {
    private static final String BASE="https://github.com/jabrahundo-crypto/UNO-No-Mercy/releases/download/v";
    private static final long MAX_BYTES=100L*1024*1024;
    private final GameActivity activity;
    private final Handler main=new Handler(Looper.getMainLooper());
    private volatile String phase="idle",version="",error="";
    private volatile long done,total;
    private volatile boolean cancel,disposed;
    private volatile HttpURLConnection connection;
    private volatile Thread worker;
    private File verified;
    UpdateBridge(GameActivity a){activity=a;}
    private File dir(){return new File(activity.getCacheDir(),"verified-update");}
    @JavascriptInterface public synchronized String status(){
        try{return new JSONObject().put("phase",phase).put("version",version).put("done",done)
            .put("total",total).put("error",error).toString();}catch(Exception e){return "{}";}
    }
    private void failed(String message){phase="error";error=message;}
    @JavascriptInterface public synchronized void start(String requested,String url,String sha,long size){
        if(disposed||!activity.roomVisible()||(worker!=null&&worker.isAlive()))return;
        version=requested==null?"":requested;done=0;total=size;error="";
        if(!version.matches("[0-9]{1,4}\\.[0-9]{1,4}\\.[0-9]{1,4}")||sha==null||!sha.matches("[0-9a-f]{64}")||
          size<=0||size>MAX_BYTES||url==null||!(url.equals(BASE+version+"/UNOPowerHouse-"+version+".apk")||
          url.equals(BASE+version+"/ONUPowerHouse-"+version+".apk"))){
            failed("আপডেটের নিরাপদ তথ্য মেলেনি। আবার চেক করুন।");return;
        }
        cancel=false;verified=null;phase="downloading";
        final String v=version;
        worker=new Thread(()->download(v,url,sha,size),"UNO-update");worker.start();
    }
    private void download(String v,String address,String expected,long size){
        File partial=null,target=null;
        try{
            File directory=dir();if(!directory.isDirectory()&&!directory.mkdirs())throw new IOException();
            File[] old=directory.listFiles();if(old!=null)for(File f:old)if(f.isFile())f.delete();
            partial=new File(directory,"partial-update.apk");target=new File(directory,"verified.apk");
            MessageDigest digest=MessageDigest.getInstance("SHA-256");
            URL url=new URL(address);
            for(int redirects=0;redirects<7;redirects++){
                if(cancel||disposed)throw new InterruptedIOException();
                String host=url.getHost();
                if(!"https".equals(url.getProtocol())||url.getUserInfo()!=null||
                    !(host.equals("github.com")||host.equals("release-assets.githubusercontent.com")||host.equals("objects.githubusercontent.com")||host.equals("github-releases.githubusercontent.com")))
                    throw new IOException("Unexpected download origin");
                HttpURLConnection c=(HttpURLConnection)url.openConnection();
                connection=c;c.setInstanceFollowRedirects(false);c.setConnectTimeout(15000);c.setReadTimeout(25000);
                c.setRequestProperty("User-Agent","UNO-Power-House-Android");c.setRequestProperty("Accept-Encoding","identity");
                int code=c.getResponseCode();
                if(code==301||code==302||code==303||code==307||code==308){
                    String next=c.getHeaderField("Location");c.disconnect();connection=null;if(next==null)throw new IOException();url=new URL(url,next);continue;
                }
                if(code!=200)throw new IOException("HTTP "+code);
                try(InputStream in=c.getInputStream();OutputStream out=new FileOutputStream(partial)){
                    byte[] buf=new byte[32768];int n;
                    while((n=in.read(buf))!=-1){
                        if(cancel||disposed)throw new InterruptedIOException();
                        if(done+n>size||done+n>MAX_BYTES)throw new IOException("Size mismatch");
                        out.write(buf,0,n);digest.update(buf,0,n);done+=n;
                    }
                }finally{c.disconnect();connection=null;}
                if(done!=size||!hex(digest.digest()).equals(expected))throw new SecurityException("Digest mismatch");
                if(cancel||disposed)throw new InterruptedIOException();
                phase="verifying";
                verifyArchive(partial,v);
                if(cancel||disposed)throw new InterruptedIOException();
                if(!partial.renameTo(target))throw new IOException("Cache move");
                synchronized(this){verified=target;phase="ready";error="";}
                return;
            }
            throw new IOException("Redirect limit");
        }catch(Exception e){
            if(partial!=null)partial.delete();if(target!=null)target.delete();
            synchronized(this){
                verified=null;
                if(cancel||disposed){phase="idle";done=0;error="ডাউনলোড বাতিল হয়েছে।";}
                else if(e instanceof SecurityException)failed("APK-এর নিরাপত্তা যাচাই সফল হয়নি। ইনস্টল বন্ধ রাখা হয়েছে।");
                else failed("ডাউনলোড সম্পন্ন হয়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।");
            }
        }finally{HttpURLConnection c=connection;if(c!=null)c.disconnect();connection=null;}
    }
    private static String hex(byte[] b){StringBuilder s=new StringBuilder();for(byte a:b)s.append(String.format(java.util.Locale.US,"%02x",a&255));return s.toString();}
    @SuppressWarnings("deprecation")
    private void verifyArchive(File f,String v)throws Exception{
        PackageManager pm=activity.getPackageManager();
        int flag=Build.VERSION.SDK_INT>=28?PackageManager.GET_SIGNING_CERTIFICATES:PackageManager.GET_SIGNATURES;
        PackageInfo next=pm.getPackageArchiveInfo(f.getAbsolutePath(),flag),current=pm.getPackageInfo(activity.getPackageName(),flag);
        if(next==null||!activity.getPackageName().equals(next.packageName)||!v.equals(next.versionName))throw new SecurityException();
        long a=Build.VERSION.SDK_INT>=28?next.getLongVersionCode():next.versionCode;
        long b=Build.VERSION.SDK_INT>=28?current.getLongVersionCode():current.versionCode;
        if(a<=b)throw new SecurityException();
        Signature[] n=Build.VERSION.SDK_INT>=28?(next.signingInfo==null?null:next.signingInfo.getApkContentsSigners()):next.signatures;
        Signature[] c=Build.VERSION.SDK_INT>=28?(current.signingInfo==null?null:current.signingInfo.getApkContentsSigners()):current.signatures;
        if(n==null||c==null||n.length==0||n.length!=c.length)throw new SecurityException();
        for(Signature sig:n)if(!Arrays.asList(c).contains(sig))throw new SecurityException();
    }
    @JavascriptInterface public void cancel(){if(!"downloading".equals(phase)&&!"verifying".equals(phase))return;cancel=true;HttpURLConnection c=connection;if(c!=null)c.disconnect();}
    @JavascriptInterface public void install(){main.post(()->{
        synchronized(this){
            if(disposed||!activity.roomVisible()||!"ready".equals(phase)||verified==null||!verified.isFile())return;
            if(!activity.getPackageManager().canRequestPackageInstalls()){
                try{activity.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+activity.getPackageName())));
                    error="এই অ্যাপ থেকে ইনস্টল করার অনুমতি দিয়ে ফিরে এসে আবার ইনস্টল করুন।";}
                catch(Exception e){error="ফোনের সেটিংসে এই অ্যাপ থেকে ইনস্টলের অনুমতি দিন।";}
                return;
            }
            try{
                Intent intent=new Intent(Intent.ACTION_VIEW);
                intent.setDataAndType(Uri.parse("content://"+activity.getPackageName()+".updates/verified.apk"),"application/vnd.android.package-archive");
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);activity.startActivity(intent);
                error="";
            }catch(Exception e){error="Android installer খুলতে পারেনি। আবার চেষ্টা করুন।";}
        }
    });}
    @JavascriptInterface public void voiceNotifications(){main.post(()->{
        if(disposed||!activity.roomVisible())return;
        try{RoomVoiceService.ensureChannel(activity);
            activity.startActivity(new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE,activity.getPackageName())
            .putExtra(Settings.EXTRA_CHANNEL_ID,RoomVoiceService.CHANNEL));}catch(Exception ignored){}
    });}
    void dispose(){disposed=true;cancel();}
}
