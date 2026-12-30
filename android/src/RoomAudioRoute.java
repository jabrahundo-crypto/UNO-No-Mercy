package com.jabrahundo.onupowerhouse;

import android.media.*;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;

/** Main-thread owner of the communication route for one foreground room. */
final class RoomAudioRoute {
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final AudioManager audio;
    private final AudioFocusRequest focus;
    private boolean active, granted, selected, modeSet, priorSpeaker;
    private int priorMode;
    private String choice = "auto";
    private final Runnable apply = this::apply;
    private final Runnable report = this::report;
    private Runnable removeListener;
    private final AudioDeviceCallback devices = new AudioDeviceCallback() {
        @Override public void onAudioDevicesAdded(AudioDeviceInfo[] added) { refresh(); }
        @Override public void onAudioDevicesRemoved(AudioDeviceInfo[] removed) { refresh(); }
    };

    RoomAudioRoute(AudioManager manager) {
        audio = manager;
        focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
            .setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
            .setAcceptsDelayedFocusGain(true)
            .setOnAudioFocusChangeListener(change -> {
                if (active) focused(change == AudioManager.AUDIOFOCUS_GAIN);
            }, handler).build();
    }

    void start() {
        active = true;
        try { audio.registerAudioDeviceCallback(devices, handler); } catch (RuntimeException ignored) {}
        if (Build.VERSION.SDK_INT >= 31) {
            try { removeListener = Modern.observe(audio, handler, report); } catch (RuntimeException ignored) {}
        }
        requestFocus();
    }

    private void requestFocus() {
        boolean ok = false;
        try { ok = audio.requestAudioFocus(focus) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED; }
        catch (RuntimeException ignored) {}
        focused(ok);
    }

    private void focused(boolean on) {
        granted = on;
        if (on) apply(); else releaseRoute();
        RoomBridge b = RoomBridge.active;
        if (b != null) b.audioFocus(on);
        report();
    }

    void choose(String value) {
        if (!active || !("auto".equals(value) || "speaker".equals(value) || "earpiece".equals(value))) return;
        choice = value;
        if (granted) apply(); else requestFocus();
    }

    // Recheck after capture begins, audio hardware changes or the activity resumes.
    void refresh() {
        if (!active) return;
        handler.removeCallbacks(apply);
        handler.postDelayed(apply, 250);
    }

    private static boolean external(int type) {
        return type == AudioDeviceInfo.TYPE_WIRED_HEADSET || type == AudioDeviceInfo.TYPE_WIRED_HEADPHONES ||
            type == AudioDeviceInfo.TYPE_USB_HEADSET || type == AudioDeviceInfo.TYPE_USB_DEVICE ||
            type == AudioDeviceInfo.TYPE_BLUETOOTH_SCO || type == AudioDeviceInfo.TYPE_HEARING_AID ||
            type == AudioDeviceInfo.TYPE_BLE_HEADSET || type == AudioDeviceInfo.TYPE_BLE_SPEAKER;
    }

    private void apply() {
        if (!active || !granted) return;
        try {
            if (!modeSet) {
                priorMode = audio.getMode();
                if (Build.VERSION.SDK_INT < 31) priorSpeaker = audio.isSpeakerphoneOn();
                modeSet = true;
            }
            if (audio.getMode() != AudioManager.MODE_IN_CALL) {
                audio.setMode(AudioManager.MODE_IN_COMMUNICATION);
                if (Build.VERSION.SDK_INT >= 31) {
                    selected = Modern.select(audio, choice, selected);
                } else {
                    boolean headset = false;
                    for (AudioDeviceInfo d : audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
                        if (external(d.getType()) || d.getType() == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP) headset = true;
                    }
                    boolean speaker = "speaker".equals(choice) || ("auto".equals(choice) && !headset);
                    audio.setSpeakerphoneOn(speaker);
                    selected = true;
                }
            }
        } catch (RuntimeException ignored) { /* Keep the room connected if a device rejects the request. */ }
        handler.removeCallbacks(report);
        handler.postDelayed(report, 400);
    }

    private void report() {
        if (!active) return;
        String actual = granted ? "system" : "paused";
        if (granted) try {
            if (Build.VERSION.SDK_INT >= 31) actual = Modern.current(audio);
            else if (audio.isSpeakerphoneOn()) actual = "speaker";
        } catch (RuntimeException ignored) {}
        RoomBridge b = RoomBridge.active;
        if (b != null) b.routeChanged(choice, actual);
    }

    private void releaseRoute() {
        handler.removeCallbacks(apply);
        handler.removeCallbacks(report);
        if (selected) try {
            if (Build.VERSION.SDK_INT >= 31) audio.clearCommunicationDevice();
            else audio.setSpeakerphoneOn(priorSpeaker);
        } catch (RuntimeException ignored) {}
        if (modeSet) try {
            // Never assume ownership of another app's active call.
            if (audio.getMode() != AudioManager.MODE_IN_CALL)
                audio.setMode(priorMode == AudioManager.MODE_IN_COMMUNICATION || priorMode == AudioManager.MODE_IN_CALL
                    ? AudioManager.MODE_NORMAL : priorMode);
        } catch (RuntimeException ignored) {}
        selected = modeSet = false;
    }

    void close() {
        active = false;
        handler.removeCallbacksAndMessages(null);
        try { audio.unregisterAudioDeviceCallback(devices); } catch (RuntimeException ignored) {}
        if (removeListener != null) try { removeListener.run(); } catch (RuntimeException ignored) {}
        releaseRoute();
        try { audio.abandonAudioFocusRequest(focus); } catch (RuntimeException ignored) {}
    }

    // Keep references to API 31 listener classes out of the legacy class loader.
    private static final class Modern {
        static Runnable observe(AudioManager audio, Handler handler, Runnable report) {
            AudioManager.OnCommunicationDeviceChangedListener l = device -> report.run();
            audio.addOnCommunicationDeviceChangedListener(handler::post, l);
            return () -> audio.removeOnCommunicationDeviceChangedListener(l);
        }
        static boolean select(AudioManager audio, String choice, boolean selected) {
            AudioDeviceInfo speaker = null, ear = null, headset = null;
            AudioDeviceInfo current = audio.getCommunicationDevice();
            for (AudioDeviceInfo d : audio.getAvailableCommunicationDevices()) {
                int t = d.getType();
                if (t == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) speaker = d;
                else if (t == AudioDeviceInfo.TYPE_BUILTIN_EARPIECE) ear = d;
                else if (external(t) && (headset == null || (current != null && d.getId() == current.getId()))) headset = d;
            }
            AudioDeviceInfo target = "earpiece".equals(choice) ? ear :
                ("auto".equals(choice) && headset != null ? headset : speaker);
            if (target != null) {
                if (selected && current != null && current.getId() == target.getId()) return true;
                if (audio.setCommunicationDevice(target)) return true;
            }
            if (selected) audio.clearCommunicationDevice();
            return false;
        }
        static String current(AudioManager audio) {
            AudioDeviceInfo d = audio.getCommunicationDevice();
            if (d == null) return "system";
            int t = d.getType();
            if (t == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) return "speaker";
            if (t == AudioDeviceInfo.TYPE_BUILTIN_EARPIECE) return "earpiece";
            return external(t) ? "headset" : "system";
        }
    }
}
