package com.jabrahundo.onupowerhouse;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import javax.net.ssl.*;

/** Bounded RFC 6455 TLS text transport. Only the game's existing relay is allowed. */
final class RoomWire {
    static final String HOST="router.metapage.io";
    interface Listener { void open(); void text(String text); void closed(); }
    private final Listener listener;
    private final String path;
    private final AtomicBoolean stopped=new AtomicBoolean();
    private final ArrayBlockingQueue<Frame> q=new ArrayBlockingQueue<>(80);
    private final SecureRandom random=new SecureRandom();
    private volatile Socket rawSocket;
    private volatile boolean ready;
    private volatile OutputStream out;
    private Thread reader,writer;
    private static final class Frame {final int op;final byte[] bytes;Frame(int op,byte[] bytes){this.op=op;this.bytes=bytes;}}
    RoomWire(String url, Listener cb) {
        URI uri=URI.create(url);
        if(!"wss".equals(uri.getScheme())||!HOST.equals(uri.getHost())||uri.getPort()!=-1||
            uri.getUserInfo()!=null||uri.getQuery()!=null||uri.getFragment()!=null||
            !uri.getPath().matches("/onu-room-v[34]-[a-f0-9]{64}"))throw new IllegalArgumentException("Invalid room");
        path=uri.getRawPath();listener=cb;
    }
    void start(){reader=new Thread(this::run,"UNO relay");reader.start();}
    boolean isReady(){return ready&&!stopped.get();}
    int pending(){return q.size()*1800;}
    boolean send(String value,boolean audio) {
        if(!isReady()||value==null||value.length()>36000)return false;
        if(audio&&q.size()>7)return false;
        boolean ok=q.offer(new Frame(1,value.getBytes(StandardCharsets.UTF_8)));
        if(!ok&&!audio)close();
        return ok;
    }
    private static byte[] read(InputStream in,int n)throws IOException{
        byte[] b=new byte[n];int i=0;while(i<n){int r=in.read(b,i,n-i);if(r<0)throw new EOFException();i+=r;}return b;
    }
    private static String line(InputStream in)throws IOException{
        ByteArrayOutputStream b=new ByteArrayOutputStream();int c;
        while((c=in.read())!=-1){if(c==10)return new String(b.toByteArray(),StandardCharsets.US_ASCII).trim();
            if(b.size()>8192)throw new IOException("Header too large");b.write(c);}
        throw new EOFException();
    }
    private void run(){
        try {
            Socket raw=new Socket();rawSocket=raw;if(stopped.get()){raw.close();return;}raw.connect(new InetSocketAddress(HOST,443),9000);raw.setSoTimeout(12000);
            SSLSocket tls=(SSLSocket)((SSLSocketFactory)SSLSocketFactory.getDefault()).createSocket(raw,HOST,443,true);
            SSLParameters params=tls.getSSLParameters();params.setEndpointIdentificationAlgorithm("HTTPS");tls.setSSLParameters(params);
            tls.startHandshake();if(stopped.get())return;
            tls.setTcpNoDelay(true);tls.setSoTimeout(60000);
            InputStream in=new BufferedInputStream(tls.getInputStream());out=tls.getOutputStream();
            byte[] nonce=new byte[16];random.nextBytes(nonce);
            String key=Base64.getEncoder().encodeToString(nonce);
            String req="GET "+path+" HTTP/1.1\r\nHost: "+HOST+"\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: "+key+"\r\nSec-WebSocket-Version: 13\r\n\r\n";
            out.write(req.getBytes(StandardCharsets.US_ASCII));out.flush();
            String status=line(in);if(!status.matches("HTTP/1\\.[01] 101(?: .*|)"))throw new IOException("Upgrade rejected");
            Map<String,String> headers=new HashMap<>();for(int i=0;i<65;i++){String h=line(in);if(h.isEmpty())break;int a=h.indexOf(':');if(a>0)headers.put(h.substring(0,a).toLowerCase(Locale.ROOT),h.substring(a+1).trim());if(i==64)throw new IOException("Headers");}
            String expected=Base64.getEncoder().encodeToString(MessageDigest.getInstance("SHA-1").digest((key+"258EAFA5-E914-47DA-95CA-C5AB0DC85B11").getBytes(StandardCharsets.US_ASCII)));
            if(!expected.equals(headers.get("sec-websocket-accept"))||!"websocket".equalsIgnoreCase(headers.get("upgrade")))throw new IOException("Invalid upgrade");
            if(stopped.get())return;ready=true;
            writer=new Thread(this::writeLoop,"UNO relay writer");writer.start();listener.open();
            ByteArrayOutputStream parts=null;
            while(!stopped.get()){
                int a=in.read(),b=in.read();if(a<0||b<0)throw new EOFException();
                if((a&0x70)!=0||(b&128)!=0)throw new IOException("Unsupported frame");
                boolean fin=(a&128)!=0;int op=a&15;long n=b&127;
                if(n==126){byte[] x=read(in,2);n=((x[0]&255)<<8)|(x[1]&255);}
                else if(n==127){byte[] x=read(in,8);n=0;for(byte v:x){if(n>65536)throw new IOException("Large frame");n=(n<<8)|(v&255);}}
                if(n>65536||n<0||(op>=8&&(!fin||n>125)))throw new IOException("Large frame");
                byte[] data=read(in,(int)n);
                if(op==8)break;
                if(op==9){if(!q.offer(new Frame(10,data)))break;continue;}
                if(op==10)continue;
                if(op==1){if(parts!=null)throw new IOException("Fragment");if(fin)listener.text(new String(data,StandardCharsets.UTF_8));else {parts=new ByteArrayOutputStream();parts.write(data);}}
                else if(op==0&&parts!=null){if(parts.size()+data.length>65536)throw new IOException("Large message");parts.write(data);if(fin){listener.text(new String(parts.toByteArray(),StandardCharsets.UTF_8));parts=null;}}
                else throw new IOException("Unsupported opcode");
            }
        } catch(Exception ignored){} finally{close();}
    }
    private void writeLoop(){
        try{
            while(!stopped.get()){
                Frame f=q.poll(15,TimeUnit.SECONDS);
                if(f==null)f=new Frame(9,new byte[0]);
                byte[] data=f.bytes;int n=data.length;byte[] mask=new byte[4];random.nextBytes(mask);
                ByteArrayOutputStream buf=new ByteArrayOutputStream(n+8);buf.write(0x80|f.op);
                if(n<126)buf.write(0x80|n);else{buf.write(0xfe);buf.write(n>>8);buf.write(n&255);}
                buf.write(mask);for(int i=0;i<n;i++)buf.write(data[i]^mask[i&3]);
                out.write(buf.toByteArray());out.flush();
            }
        }catch(Exception ignored){}finally{close();}
    }
    void close(){
        if(!stopped.compareAndSet(false,true))return;ready=false;q.clear();
        // TLS close may write close_notify and block in Conscrypt; never do that on the UI thread.
        // Close the underlying transport off-main to unblock its reader and writer.
        Socket s=rawSocket;
        if(s!=null)new Thread(()->{try{s.close();}catch(IOException ignored){}},"UNO relay close").start();
        if(writer!=null)writer.interrupt();
        listener.closed();
    }
}
