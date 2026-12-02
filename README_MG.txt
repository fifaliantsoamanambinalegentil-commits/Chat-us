CHAT US — LE GENTIL COMPANY
FONOSANA HO ANDROID (CAPACITOR)

ZAVA-DEHIBE:
Ity dia source project vonona hampidirina ao amin'ny Capacitor. TSY APK efa voa-build izy ity. Mila Android SDK + Gradle + build environment vao afaka mamokatra APK. Tsy misy Android SDK ao amin'ny tontolo namoronana ity ZIP ity, ka tsy hilaza aho hoe efa APK.

EFA MISY:
- Supabase Auth: inscription sy login email/password.
- Profil fototra.
- Mitady username ary mamorona conversation privée.
- Mandefa/maka hafatra texte sy sary (hatramin'ny 20 MB).
- Realtime ho an'ny hafatra vaovao.
- Interface responsive.

MBOLA TSY VITA:
- Vocal.
- Push notifications.
- Hafatra voalahatra mandeha ho azy.
- Presence online/offline marina.
- Fitsapana amin'ny kaonty roa sy fanamarinana policies.

FOMBA BUILD APK (amin'ny ordinateur misy Android Studio):
1. Extract-o ity ZIP ity.
2. Ao amin'ny dossier, alefaso: npm install
3. Alefaso: npx cap add android
4. Alefaso: npx cap sync android
5. Alefaso: npx cap open android
6. Ao Android Studio: Build > Build Bundle(s) / APK(s) > Build APK(s).

FANAMARIHANA NETLIFY:
Ny index.html, app.js, style.css, supabase-config.js ary assets/ dia ao amin'ny root. Raha hanao deploy amin'ny Netlify dia upload-o ny votoatin'ity dossier ity, fa tsy ny ZIP mihitsy.

SUPABASE:
Ny supabase-config.js dia mitahiry Project URL sy publishable key ihany. Aza asiana service_role/secret key.


FANDefasana SARY (NAMPIDIRINA AO AMIN'ITY VERSION ITY)
- Ny bokotra + dia manokatra ny safidy sary amin'ny téléphone.
- Sary ihany no tohanana amin'izao, hatramin'ny 20 MB.
- Ampidirina ao amin'ny Supabase Storage bucket chat-attachments (private).
- Ny lalana ao amin'ny storage dia tehirizina ao amin'ny body miaraka amin'ny message_type='image'.
- Mila mandeha ny bucket sy ny Storage policies efa noforoninao.
- Tsy mbola tafiditra ny vocal, notifications, scheduled messages, na APK voa-build.
- Rehefa avy manavao ny fichiers ao amin'ny Netlify dia andramo amin'ny kaonty roa samy hafa.

FANITSIANA RECHERCHE (01 DES 2026)
- Ny champ “Mitadiava olona na resaka...” dia mikaroka username sy display_name ao amin'ny profiles.
- Mipoitra ny valin'ny recherche rehefa manoratra tarehintsoratra 2 farafahakeliny.
- Tsindrio ny valiny iray mba hamoronana resaka privée amin'ny RPC create_direct_conversation.
- Raha miseho ny hafatra momba ny permission Profiles, dia mila SELECT policy ho an'ny authenticated users amin'ny profiles. Aza manokatra SELECT ho an'ny anon/public.

FANAMARIHANA FANAMPINY — FIX RECHERCHE
1. Misy ao amin'ity ZIP ity ny FIX_PROFILES_SEARCH.sql.
2. Sokafy Supabase > SQL Editor > New query.
3. Adikao ao ny votoatin'ilay fichier FIX_PROFILES_SEARCH.sql ary tsindrio Run.
4. Avy eo alefaso any Netlify ny votoatin'ny dossier CHAT_US_ANDROID_PROJECT (tsy ny ZIP).
5. Andramo mitady username rehefa tafiditra amin'ny kaonty CHAT US.

Ity policy ity dia mamela ny mpampiasa efa tafiditra (authenticated) hamaky ny lisitry ny profiles
mba hahafahan'ny recherche miasa. Tsy manome alalana ny anon/public izy.
