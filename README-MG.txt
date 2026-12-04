CHAT US — LE GENTIL COMPANY
VERSION NOUVELLE — SOURCE CODE

ZAVA-DEHIBE:
1. Ity ZIP ity dia source code vaovao ho an'ny site CHAT US.
2. Tsy afaka manolo mivantana ny site ao amin'ny kaontinao Netlify/GitHub ny ZIP raha tsy ianao no manao upload/deploy.
3. Mampiasa ilay Supabase project efa misy: hzhthnxfluitcyppqhrw.
4. Tsy misy service_role secret ao anatin'ity ZIP ity.

ALOHA NY DEPLOY:
- Sokafy supabase-config.js.
- Apetraho eo amin'ny SUPABASE_PUBLISHABLE_KEY ny publishable/anon key an'ilay project efa nampiasainao.
- Aza mampiasa service_role key.

FILES:
- index.html : pejy sy layout
- style.css : design responsive
- app.js : login, recherche username, chat, image, voice recording
- supabase-config.js : Supabase URL/key
- service-worker.js : cache control
- manifest.webmanifest : PWA metadata

DATABASE REQUIREMENTS:
Ity version ity dia miankina amin'ireo tables efa nisy:
profiles(id, username, display_name)
conversations(id, title, is_group, created_at)
conversation_members(conversation_id, user_id)
messages(id, conversation_id, sender_id, body, message_type, sent_at, created_at)
RPC function: create_direct_conversation(target_user uuid)
Storage bucket: chat-attachments (private), misy policies ahafahan'ny mpikambana ao amin'ny conversation mamaky/mampakatra.

FANAMARIHANA:
- Ny fandraisam-peo dia mila HTTPS sy permission microphone.
- Mila manana policy Supabase marina ny profiles, conversations, conversation_members, messages ary storage.
- Ny ZIP dia tsy manaporofo fa efa mandeha ny backend; mila test amin'ny kaonty roa.
