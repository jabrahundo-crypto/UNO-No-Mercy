# ONU Power House

A mobile card battle for 2–4 players. Six cards, four animal clans, a charge meter and one goal. Empty your hand before a rival lands a knockout.

## Android download

**[ONU Power House 1.0.0 · Android APK](https://github.com/jabrahundo-crypto/UNO-No-Mercy/raw/refs/heads/main/downloads/ONUPowerHouse-1.0.0.apk)**

Install the signed download above on each phone. The Android build workflow produces disposable test builds for developers. For future updates use only the original release signing key.

## ফোনে খেলুন

- **অফলাইনে খেলুন** বেছে নিন। আপনিসহ ২, ৩ বা ৪ জন নির্ধারণ করে ম্যাচ শুরু করুন। হোমে ফিরে এলে অসমাপ্ত অফলাইন ম্যাচ সেভ থাকে।
- **অনলাইনে খেলুন** থেকে একজন **Create Room** চাপুন। বন্ধুদের আট অক্ষরের কোডটি দিন। একই ভার্সনে **Join Room** দিয়ে তারা যুক্ত হলে হোস্ট খেলা শুরু করবেন। আলাদা ইন্টারনেট সংযোগ ব্যবহার করা যায়। **Quick Match** অন্য অপেক্ষমান খেলোয়াড় খোঁজে।
- খেলার সময় মাইকের চিহ্নে চাপ দিয়ে অনুমতি দিন। আবার চাপলে মাইক বন্ধ হবে। স্পিকারের চিহ্নে শব্দ ও আলাদা খেলোয়াড়ের ভয়েস নিয়ন্ত্রণ করা যায়। চ্যাটের বাটনে মেসেজ পাঠান।
- কার্ড দেখতে ডানে-বাঁয়ে সোয়াইপ করুন। একটি কার্ডে চাপলে তার ক্ষমতা দেখাবে। চাল দিতে ওপরে টানুন অথবা কার্ডটি বেছে **চাল দিন** চাপুন। সবুজ কিনারার কার্ডগুলো খেলা যাবে।
- আপডেট দেখতে হোমের সেটিংস খুলুন। নতুন স্থিতিশীল APK এলে সেখান থেকে ডাউনলোড করা যায়। ইনস্টল করতে Android-এর অনুমতি লাগবে।

## Rules

Match the active clan, number or move. A Shift or Supernova lets you pick the next clan. The first empty hand wins immediately. Reaching 22 cards knocks a player out. The last player standing also wins.

| Move | Effect |
| --- | --- |
| Spark, Surge, Fang, Blast, Supernova | Add 3, 5, 7, 9 or 12 cards to an attack. Stack any strength. |
| Mirror | Reverse the flow, increasing an incoming attack by one. |
| Freeze | Jump over the next active player. |
| Reverse | Change direction. |
| Sweep | Remove all remaining number cards of the same clan. |
| Shift | Set the next clan. |
| Charge | A number or a draw builds one bar. Spend three bars on a shield during an attack or boost any play with +3. A boosted Freeze attacks instead of skipping. |

An ordinary draw ends the turn. A stacked draw also ends the turn. The winner gains 30 points plus rivals' remaining cards, counting eliminated seats as 22 each.

## Build and test

The Android shell uses packaged assets at a secure WebView origin. It needs Android 8 or above and an up-to-date Android System WebView. Allow microphone access only if you want to talk. No camera, location, contacts or storage access is required.

- Run `node --test tests/*.test.js` for the rules tests. They include 3,000 seeded full matches.
- Install Chromium, Playwright Python and aiohttp for `python3 tests/rtc.py` and `python3 tests/mobile.py`. Both use loopback signaling. The RTC suite uses fake microphones and checks received audio at each seat. The UI suite saves screenshots to `out/screens`. It does not test carrier networks or Android runtime permission dialogs.
- Run `node scripts/portable.mjs` to create the portable HTML player in `out/`. For browser microphone use, open the game through HTTPS or localhost.
- Use JDK 17, Android platform 35 and build tools 35.0.0. Set `ANDROID_HOME` and run `bash scripts/build.sh`. GitHub Actions runs tests and builds an APK after pushes to main. Download the **ONU-Power-House-Android** artifact and extract its APK on the phone.

## Online operation and privacy

The hosting phone deals the cards, validates moves and broadcasts each guest's own hand. Keep the host app open in the foreground. A disconnected guest is replaced by AI after connection failure. The host leaving ends the room. This design is intended for casual games. A modified host can see the full game state.

Room pairing uses the public [PeerServer](https://peerjs.com/server/cloud) signaling protocol and browser WebRTC. Joining can reveal a network address to peers and connectivity services. The game attempts direct links and the public [PeerJS ICE defaults](https://github.com/peers/peerjs/blob/master/lib/util.ts). Restrictive firewalls, relay outages or shared-service limits can prevent connections. For a large audience, replace the broker and ICE configuration in web/room.js with a dedicated PeerServer and a TURN credential service. Never embed private relay passwords.

Voice starts off. The guest sends one mic track to the host, who forwards separate tracks to the other seats. The host and peers can hear unmuted audio. Do not share a room code publicly. In-game messages stay in memory until the room closes. Profile, local results and one offline match are kept on the device. Automatic update checks contact GitHub at launch and can be disabled in settings.

## Shipping Android updates

Use one dedicated signing key for all persistent releases. The build accepts a local PKCS12 via `ONU_KEY_FILE` and `ONU_KEY_PASSWORD`. In GitHub Actions, set the repository secrets `ONU_KEY_BASE64` and `ONU_KEY_PASSWORD` with the base64 PKCS12 and its password. Keep a secure backup outside this repository. Without these secrets, CI signs a test APK using a temporary key. Test APKs from different runs require uninstalling the previous app, which removes local data.

1. Increase both fields in web/version.js. Use a three-part version and an increasing integer version code.
2. Build, verify the signer fingerprint, and test the upgrade on an existing installation.
3. Create a stable GitHub release with a matching v-prefixed tag such as v1.0.1. Attach the signed APK named ONUPowerHouse-1.0.1.apk. Mark it as the latest stable release. The app checks the fixed repository and only opens matching asset URLs through the system browser.

## Credits

Original game interface and beast illustrations. The Barlow Condensed typeface is bundled under the SIL Open Font License in web/OFL.txt.
