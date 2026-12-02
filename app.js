o import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './supabase-config.js';
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const $ = id => document.getElementById(id);
let currentUser = null, activeConversation = null, realtimeChannel = null;
const modal = $('modalBackdrop');
function toast(message){const t=$('toast');t.textContent=message;t.classList.remove('hidden');clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>t.classList.add('hidden'),3500)}
function showModal(){modal.classList.remove('hidden')}
function hideModal(){modal.classList.add('hidden')}
function setProfile(name){$('profileName').textContent=name;$('profileInitial').textContent=(name||'?').charAt(0).toUpperCase()}
function setStatus(text,ok=false){$('connectionStatus').innerHTML=`<i style="background:${ok?'#42dfa1':'#ffc66d'}"></i> ${text}`}
async function register(){const username=$('username').value.trim(),email=$('email').value.trim(),password=$('password').value;if(!username||!email||password.length<6)return toast('Fenoy ny username, email ary mot de passe (6 caractères farafahakeliny).');const {data,error}=await supabase.auth.signUp({email,password,options:{data:{username,display_name:username}}});if(error)return toast(error.message);if(data.session){currentUser=data.user;hideModal();await startApp()}else toast('Jereo ny email-nao hanamarinana ny kaonty, dia midira.');}
async function login(){const email=$('email').value.trim(),password=$('password').value;if(!email||!password)return toast('Ampidiro ny email sy mot de passe.');const {data,error}=await supabase.auth.signInWithPassword({email,password});if(error)return toast(error.message);currentUser=data.user;hideModal();await startApp()}
$('enterBtn').addEventListener('click',register);$('loginBtn').addEventListener('click',login);$('modalClose').addEventListener('click',()=>{if(currentUser)hideModal()});
async function startApp(){if(!currentUser){showModal();return}setStatus('Mifandray',true);const {data:profile}=await supabase.from('profiles').select('username,display_name').eq('id',currentUser.id).maybeSingle();setProfile(profile?.display_name||profile?.username||currentUser.email?.split('@')[0]||'User');await loadConversations();}
async function loadConversations(){const {data:members,error}=await supabase.from('conversation_members').select('conversation_id').eq('user_id',currentUser.id);if(error){toast('Tsy afaka maka ny resaka: '+error.message);return}const ids=(members||[]).map(x=>x.conversation_id);const list=$('conversationList');list.innerHTML='';if(!ids.length){list.innerHTML='<div class="empty-search">Mbola tsy manana resaka ianao. Tsindrio “Hanomboka resaka”.</div>';return}const {data:convs}=await supabase.from('conversations').select('id,title,is_group,created_at').in('id',ids).order('created_at',{ascending:false});for(const c of convs||[]){const b=document.createElement('button');b.className='conversation';b.innerHTML=`<div class="contact-avatar avatar-blue">${(c.title||'C').charAt(0).toUpperCase()}</div><div class="conversation-copy"><div class="conversation-line"><strong></strong></div><p>Tsindrio hanokatra ny resaka</p></div>`;b.querySelector('strong').textContent=c.title||'Resaka manokana';b.addEventListener('click',()=>openConversation(c.id,c.title||'Resaka'));list.append(b)}if(convs?.length)await openConversation(convs[0].id,convs[0].title||'Resaka');}
async function openConversation(id,title){activeConversation=id;$('activeContact').textContent=title;$('activeContactStatus').textContent='Resaka manokana';$('messages').innerHTML='';if(realtimeChannel)await supabase.removeChannel(realtimeChannel);await loadMessages();realtimeChannel=supabase.channel('messages-'+id).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:`conversation_id=eq.${id}`},payload=>renderMessage(payload.new)).subscribe();}
async function renderMessage(m) {
  if ($('messages').querySelector(`[data-message-id="${m.id}"]`)) return;

  const row = document.createElement('div');
  row.className = 'message-row ' + (m.sender_id === currentUser.id ? 'mine' : 'theirs');
  row.dataset.messageId = m.id;

  const stack = document.createElement('div');
  stack.className = 'message-stack';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';

  if (
    (m.message_type === 'image' || m.message_type === 'audio') &&
    (m.body || '').startsWith('storage:')
  ) {
    const path = m.body.slice(8);
    const { data, error } = await supabase
      .storage.from('chat-attachments')
      .createSignedUrl(path, 3600);

    if (!error && data?.signedUrl) {
      if (m.message_type === 'audio') {
        const audio = document.createElement('audio');
        audio.controls = true;
        audio.preload = 'metadata';
        audio.src = data.signedUrl;
        audio.style.cssText = 'display:block;width:min(260px,65vw)';
        bubble.append(audio);
      } else {
        const img = document.createElement('img');
        img.src = data.signedUrl;
        img.alt = 'Sary nalefa tao amin’ny CHAT US';
        img.loading = 'lazy';
        img.style.cssText = 'display:block;max-width:min(240px,65vw);max-height:300px;border-radius:10px;object-fit:contain';
        bubble.append(img);
      }
    } else {
      bubble.append(document.createTextNode('Tsy afaka mampiseho ilay rakitra.'));
    }
  } else {
    bubble.append(document.createTextNode(m.body || ''));
  }

  const meta = document.createElement('small');
  meta.textContent = new Date(m.sent_at || m.created_at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
  });

  bubble.append(meta);
  stack.append(bubble);

  if (m.sender_id !== currentUser.id) {
    const av = document.createElement('div');
    av.className = 'message-avatar';
    av.textContent = 'U';
    row.append(av);
  }

  row.append(stack);
  $('messages').append(row);
  $('messages').scrollTop = $('messages').scrollHeight;
}
async function loadMessages(){const {data,error}=await supabase.from('messages').select('*').eq('conversation_id',activeConversation).order('created_at',{ascending:true}).limit(100);if(error){toast(error.message);return}for(const m of data||[])renderMessage(m)}
async function sendMessage(){const body=$('messageInput').value.trim();if(!body)return;if(!currentUser)return showModal();if(!activeConversation)return toast('Manomboha resaka aloha.');$('sendBtn').disabled=true;const {error}=await supabase.from('messages').insert({conversation_id:activeConversation,sender_id:currentUser.id,body,message_type:'text',sent_at:new Date().toISOString()});$('sendBtn').disabled=false;if(error)return toast('Tsy voaray ny hafatra: '+error.message);$('messageInput').value=''}
$('sendBtn').addEventListener('click',sendMessage);$('messageInput').addEventListener('keydown',e=>{if(e.key==='Enter')sendMessage()});
async function startDirectChat(user){if(!user||user.id===currentUser?.id)return toast('Tsy afaka manomboka resaka amin’ny kaontinao ianao.');const {data:conversationId,error}=await supabase.rpc('create_direct_conversation',{target_user:user.id});if(error)return toast('Tsy afaka mamorona resaka: '+error.message);$('userSearchResults').classList.add('hidden');$('searchInput').value='';await loadConversations();await openConversation(conversationId,user.display_name||user.username||'Resaka manokana');}
async function newChat(){if(!currentUser)return showModal();const username=prompt('Ampidiro ny username an’ilay olona tianao hiresahana:');if(!username?.trim())return;const clean=username.trim().replace(/[%,()]/g,'');const {data:user,error}=await supabase.from('profiles').select('id,username,display_name').ilike('username',clean).maybeSingle();if(error)return toast('Tsy afaka mikaroka mpampiasa: '+error.message);if(!user)return toast('Tsy hita ilay username. Hamarino ny fanoratana sy ny compte.');await startDirectChat(user);}
let userSearchTimer=null;
async function searchPeopleAndChats(raw){const q=raw.trim();document.querySelectorAll('.conversation').forEach(c=>c.classList.toggle('hidden',!!q&&!c.textContent.toLowerCase().includes(q.toLowerCase())));const box=$('userSearchResults');if(q.length<2){box.classList.add('hidden');box.innerHTML='';return}box.classList.remove('hidden');box.innerHTML='<div class="user-search-empty">Mitady mpampiasa...</div>';const safe=q.replace(/[%,()]/g,' ').trim();if(!safe){box.innerHTML='<div class="user-search-empty">Ampidiro username.</div>';return}const pattern='%'+safe+'%';const {data:users,error}=await supabase.from('profiles').select('id,username,display_name').or(`username.ilike.${pattern},display_name.ilike.${pattern}`).neq('id',currentUser.id).limit(12);box.innerHTML='';if(error){box.innerHTML='';const msg=document.createElement('div');msg.className='user-search-empty';msg.textContent='Tsy afaka mikaroka: '+error.message+' | Alefaso ao amin’ny Supabase ny FIX_PROFILES_SEARCH.sql.';box.append(msg);return}if(!users?.length){box.innerHTML='<div class="user-search-empty">Tsy nahitana mpampiasa. Hamarino ny username sy ny compte faharoa.</div>';return}for(const user of users){const b=document.createElement('button');b.className='user-search-result';const av=document.createElement('div');av.className='contact-avatar avatar-blue';av.textContent=(user.display_name||user.username||'?').charAt(0).toUpperCase();const copy=document.createElement('div');copy.className='user-search-result-copy';const name=document.createElement('strong');name.textContent=user.display_name||user.username||'Mpampiasa';const handle=document.createElement('small');handle.textContent=user.username?'@'+user.username:'Mpampiasa CHAT US';copy.append(name,handle);const action=document.createElement('small');action.textContent='Message →';action.style.color='#7dcaff';b.append(av,copy,action);b.addEventListener('click',()=>startDirectChat(user));box.append(b)}}
$('newChatBtn').addEventListener('click',newChat);$('addConversation').addEventListener('click',newChat);$('contactsNav').addEventListener('click',()=>toast('Hanomboka resaka: ampiasao ny bokotra “Hanomboka resaka” ary ampidiro username.'));$('scheduledNav').addEventListener('click',()=>toast('Mbola tsy misy fandefasana automatique ny hafatra voalahatra.'));$('profileMenu').addEventListener('click',async()=>{await supabase.auth.signOut();currentUser=null;activeConversation=null;setProfile('Guest User');showModal();toast('Nivoaka tamin’ny kaonty ianao.')});$('settingsBtn').addEventListener('click',()=>toast('Fikirana fototra: tantano amin’ny kaontinao Supabase ny email sy ny mot de passe.'));
$('emojiBtn').addEventListener('click',()=>$('emojiTray').classList.toggle('hidden'));document.querySelectorAll('#emojiTray button').forEach(b=>b.addEventListener('click',()=>{$('messageInput').value+=b.textContent;$('messageInput').focus()}));
$('attachBtn').addEventListener('click',()=>{if(!currentUser)return showModal();if(!activeConversation)return toast('Manomboha resaka aloha vao mandefa sary.');$('photoInput').click()});
$('photoInput').addEventListener('change',async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;if(!file.type.startsWith('image/'))return toast('Sary ihany no azo alefa amin’izao.');if(file.size>20*1024*1024)return toast('Lehibe loatra ilay sary. 20 MB farafahabetsany.');if(!currentUser||!activeConversation)return toast('Midira ary sokafy aloha ny resaka.');const ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';const path=`${currentUser.id}/${activeConversation}/${Date.now()}-${crypto.randomUUID()}.${ext}`;const btn=$('attachBtn');btn.disabled=true;toast('Ampidirina ny sary...');const {error:uploadError}=await supabase.storage.from('chat-attachments').upload(path,file,{contentType:file.type,upsert:false});if(uploadError){btn.disabled=false;return toast('Tsy tafakatra ny sary: '+uploadError.message)}const {error:insertError}=await supabase.from('messages').insert({conversation_id:activeConversation,sender_id:currentUser.id,body:'storage:'+path,message_type:'image',sent_at:new Date().toISOString()});btn.disabled=false;if(insertError){await supabase.storage.from('chat-attachments').remove([path]);return toast('Tsy voatahiry ny hafatra: '+insertError.message)}toast('Tafandefa ny sary.');});
$// 
// CHAT US - VOCAL RECORDING
let voiceRecorder = null;
let voiceChunks = [];
let voiceBlob = null;
let voiceStream = null;

$('voiceBtn').addEventListener('click', async () => {
  if (!currentUser || !activeConversation) {
    return toast('Midira ary sokafy aloha ny resaka.');
  }

  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    return toast('Tsy mahazaka fandraisam-peo ity navigateur ity.');
  }

  if (voiceRecorder?.state === 'recording') {
    voiceRecorder.stop();
    return;
  }

  try {
    voiceStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    voiceChunks = [];

    voiceRecorder = new MediaRecorder(voiceStream);

    voiceRecorder.ondataavailable = e => {
      if (e.data.size > 0) voiceChunks.push(e.data);
    };

    voiceRecorder.onstop = () => {
      voiceBlob = new Blob(voiceChunks, {
        type: voiceRecorder.mimeType || 'audio/webm'
      });

      voiceStream.getTracks().forEach(track => track.stop());

      const preview = document.createElement('div');
      preview.id = 'voicePreview';
      preview.style.cssText =
        'padding:10px;background:#172b45;border-radius:12px;margin:8px 0';

      const player = document.createElement('audio');
      player.controls = true;
      player.src = URL.createObjectURL(voiceBlob);

      const send = document.createElement('button');
      send.textContent = 'Alefa';
      send.onclick = sendVoiceMessage;

      const cancel = document.createElement('button');
      cancel.textContent = 'Foana';
      cancel.onclick = () => {
        voiceBlob = null;
        URL.revokeObjectURL(player.src);
        preview.remove();
      };

      preview.append(player, send, cancel);
      $('composer').after(preview);
    };

    voiceRecorder.start();
    toast('Mandrakitra feo... Tsindrio indray ny mikrô rehefa vita.');
  } catch (error) {
    console.error(error);
    toast('Tsy afaka mampiasa ny microphone.');
  }
});

async function sendVoiceMessage() {
  if (!voiceBlob || !currentUser || !activeConversation) return;

  const sendButton = document.querySelector('#voicePreview button');

  if (sendButton) {
    sendButton.disabled = true;
    sendButton.textContent = 'Alefa...';
  }

  try {
    const path =
      `${currentUser.id}/${activeConversation}/${Date.now()}.webm`;

    const { error: uploadError } = await supabase.storage
      .from('chat-attachments')
      .upload(path, voiceBlob, {
        contentType: voiceBlob.type || 'audio/webm'
      });

    if (uploadError) throw uploadError;

    const { error: messageError } = await supabase
      .from('messages')
      .insert({
        conversation_id: activeConversation,
        sender_id: currentUser.id,
        body: 'storage:' + path,
        message_type: 'audio',
        sent_at: new Date().toISOString()
      });

    if (messageError) throw messageError;

    const preview = $('voicePreview');
    if (preview) {
      const player = preview.querySelector('audio');
      if (player) URL.revokeObjectURL(player.src);
      preview.remove();
    }

    voiceBlob = null;
    toast('Voix envoyé !');
  } catch (error) {
    console.error(error);
    toast('Tsy tafavoaka ny hafatra vocale.');
    if (sendButton) {
      sendButton.disabled = false;
      sendButton.textContent = 'Alefa';
    }
  }
}

// SEARCH
$('searchInput').addEventListener('input', e => {
  clearTimeout(userSearchTimer);
  const value = e.target.value;
  userSearchTimer = setTimeout(
    () => searchPeopleAndChats(value),
    350
  );
});

// MOBILE MENU
$('mobileMenu').addEventListener('click', () => {
  $('sidebar').classList.toggle('open');
});

// AUTH STATE
supabase.auth.onAuthStateChange((_event, session) => {
  if (!session) {
    currentUser = null;
  }
});

// SERVICE WORKER
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('service-worker.js')
      .catch(error => console.error(error));
  });
}
      