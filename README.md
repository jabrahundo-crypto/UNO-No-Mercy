# UNO Power House

Original mobile card battle for 2–6 players. Build your hand, strike with special cards, swap strategically and race to empty your hand.

## Android

[Stable signed Android releases](https://github.com/jabrahundo-crypto/UNO-No-Mercy/releases/latest). Install the same version on all phones before creating a room.

## 1.4.4

- রুমে স্পিকার আইকন চাপুন। **লাউডস্পিকার**, **ইয়ারপিস** অথবা **অটো** বেছে নিন। অটো মোডে সংযুক্ত হেডসেট অগ্রাধিকার পায়। কোন ডিভাইসে শব্দ যাচ্ছে তা ভয়েস চ্যাটে দেখুন। রুমে থাকাকালীন ভলিউম বাড়াতে ফোনের ভলিউম বোতাম ব্যবহার করুন।
- মাইক পাঠানো আর অন্যদের কথা শোনা আলাদাভাবে চালু বা বন্ধ করা যায়। কম জোরে বলা কথার আওয়াজ বাড়ানো হয়েছে। নীরব মাইকের জন্য অন্যদের কথা কমে যায় না।
- ম্যাচে **সব দেখুন** চাপলে হাতে থাকা সব কার্ড দেখা যায়। সবুজ টিক দেওয়া কার্ড থেকে বেছে নিন। হোম স্ক্রিনে **সব কার্ড** থেকে ৬৮টি ডিজাইন দেখা যায়।
- আগের অ্যাপ আনইনস্টল না করে আপডেট করুন। বন্ধুদের সঙ্গে খেলার আগে সবাই একই সংস্করণ ইনস্টল করে নিন।

## অনলাইনে খেলুন

- একই নতুন ভার্সন দুই ফোনে ইনস্টল করুন। Create Room চাপুন। ১৬ অক্ষরের গোপন কোডটি বন্ধুকে পাঠান। সে Join Room-এ কোড বসাবে।
- আলাদা Wi-Fi বা মোবাইল ডেটা চলবে। হোস্ট সব খেলোয়াড় যুক্ত হলে ম্যাচ শুরু করবেন। রুম থেকেই মাইক, স্পিকার ও লিখিত চ্যাট ব্যবহার করা যায়।
- নতুন রুমে এনক্রিপ্টেড WebSocket সংযোগ ব্যবহার হয়। হোস্ট গেম পরিচালনা করেন। সংযোগ সাময়িক বিচ্ছিন্ন হলে আগের আসনে ফেরানোর চেষ্টা করা হয়। হোস্টের স্পষ্ট প্রস্থান হলে অন্য একজনকে হোস্ট করার চেষ্টা হয়।
- Quick Match পরীক্ষামূলক পুরোনো WebRTC পদ্ধতি ব্যবহার করে, ২–৪ জন।
- ৭টি কার্ড দিয়ে শুরু। ২৫টি হলে বাদ। একই রং, সংখ্যা বা চিহ্ন মিলিয়ে চাল দিন। +২, +৪, +৬, +১০ পেনাল্টি সমান বা বড় মানে বাড়ানো যায়। ০ ও ৭-এর হাত বদল চালু রাখা বা বন্ধ করা যায়। এক কার্ড বাকি থাকলে UNO ডাকুন।
- অফলাইন গেম কম্পিউটারের বিরুদ্ধে ২–৬ জনের টেবিলে খেলা যায়।

## Gold Edition (1.4.0)

The new gold-crown brand and faceted card set are original artwork. New offline and friend-room matches support 2–6 seats and a custom 168-card balance (the existing 144 IDs stay stable; six additional cards per colour). Gold scoring: 30 base, number cards at their rank, coloured actions 15, wilds 40, 100 per opponent eliminated. Roulette publicly animates the revealed draw cards only. Legacy saved rounds and experimental Quick Match retain the previous 144-card balance and score. All players must update to the same Gold Edition for new private rooms: the new six-seat room state is versioned separately. The signed app still upgrades in place.

## Network and privacy

Friend rooms use the public Websocket Router at router.metapage.io. Phones make outbound TLS WebSocket connections on port 443. A SHA-256-derived channel identifier keeps the raw invite out of routing metadata; pairwise AES-GCM keys protect game snapshots and chat. Audio is live mono speech in encrypted short frames. A per-room audio key rotates as participants change. Other invited players and the host must be trusted. The shared relay sees connection metadata. It is best-effort public infrastructure with no uptime guarantee. For large-scale use deploy an owned relay service. Microphone permission is optional and mic starts off. Voice and chat are not recorded by the app. In the Android friend-room client, a notification-backed foreground service owns the TLS room socket and in-memory encrypted audio. If you keep the microphone on, voice can continue while the app is minimized. The quiet foreground-service notification is managed by Android; device notification and microphone privacy indicators cannot be guaranteed hidden. Tap the notification to return, mute the mic, or leave the room when visible. The microphone shuts off on room exit, host mute, audio focus loss or connection loss; it must be re-enabled after a reconnect. Force-stop or OS process termination ends voice. Browser and experimental Quick Match still require the app in the foreground.

## Build and tests

- node --test tests/*.test.js
- python3 tests/rtc.py and python3 tests/mobile.py exercise Chromium with synthetic mics and local network fixtures.
- The Internet room check workflow exercises two independently scheduled GitHub runners through the public relay.
- bash scripts/build.sh creates the Android APK with SDK platform and build tools 35.0.0, JDK 17 and Node.
- The original release key must be used so an existing installation upgrades in place.

## Shipping Android updates

Use one dedicated signing key for all persistent releases. The build accepts a local PKCS12 via `ONU_KEY_FILE` and `ONU_KEY_PASSWORD`. In GitHub Actions, set the repository secrets `ONU_KEY_BASE64` and `ONU_KEY_PASSWORD` with the base64 PKCS12 and its password. Keep a secure backup outside this repository. Without these secrets, CI signs a test APK using a temporary key. Test APKs from different runs require uninstalling the previous app, which removes local data.

1. Increase both fields in web/version.js. Use a three-part version and an increasing integer version code.
2. Build, verify the signer fingerprint, and test the upgrade on an existing installation.
3. Create a stable GitHub release with a matching v-prefixed tag such as v1.0.1. Attach the signed APK named UNOPowerHouse-<version>.apk. Also attach the same signed bytes with the historical ONUPowerHouse-<version>.apk name so older in-app update checkers can find it. Mark it as the latest stable release. The Android app downloads the matching stable asset inside the app, verifies its published SHA-256, APK identity, version and signing certificate, and requests Android installation confirmation. The standalone web player links to the APK.

## Credits

Original game interface and beast illustrations. The Barlow Condensed typeface is bundled under the SIL Open Font License in web/OFL.txt.
