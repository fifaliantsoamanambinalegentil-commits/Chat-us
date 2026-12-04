import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './supabase-config.js';

const $ = id => document.getElementById(id);
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
let currentUser = null, activeConversation = null, realtimeChannel = null;
let searchTimer = null, recorder = null, audioChunks = [], audioBlob = null, audioStream = null;

function toast(message) {
  const el = $('toast'); el.textContent = message; el.classList.remove('hidden');
  clearTimeout(window.__toastTimer); window.__toastTimer = setTimeout(() => el.classList.add('hidden'), 3600);
}
function showAuth() { $('modalBackdrop').classList.remove('hidden'); }
function hideAuth() { $('modalBackdrop').classList.add('hidden'); }
function setStatus(message, online=false) { $('connectionStatus').textContent = message; $('connectionStatus').style.color = online ? '#45dfa4' : '#91a7bf'; }
function setProfile(name) { $('profileName').textContent = name; $('profileInitial').textContent = (name || '?').slice(0,1).toUpperCase(); }
function validConfig() { return SUPABASE_PUBLISHABLE_KEY && !SUPABASE_PUBLISHABLE_KEY.includes('APETRAHO'); }

async function register() {
  const username = $('username').value.trim(), email = $('email').value.trim(), password = $('password').value;
  if (!username || !email || password.length < 6) return toast('Fenoy ny username sy email; 6 caractères farafahakeliny ny mot de passe.');
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { username, display_name: username } } });
  if (error) return toast(error.message);
  if (data.session) { currentUser = data.user; hideAuth(); await startApp(); }
  else toast('Jereo ny email-nao hanamarinana ny kaonty, dia midira.');
}
async function login() {
  const email = $('email').value.trim(), password = $('password').value;
  if (!email || !password) return toast('Ampidiro ny email sy mot de passe.');
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return toast(error.message);
  currentUser = data.user; hideAuth(); await startApp();
}
async function logout() {
  await supabase.auth.signOut(); currentUser = null; activeConversation = null;
  if (realtimeChannel) await supabase.removeChannel(realtimeChannel);
  $('messages').innerHTML = ''; $('conversationList').innerHTML = '';
  $('messageInput').disabled = true; $('sendBtn').disabled = true; setProfile('Guest'); showAuth(); setStatus('Tsy mifandray');
}
async function startApp() {
  if (!currentUser) return showAuth();
  $('messageInput').disabled = false; $('sendBtn').disabled = false;
  setProfile(currentUser.user_metadata?.display_name || currentUser.user_metadata?.username || currentUser.email);
  setStatus('Mifandray', true);
  await upsertProfile(); await loadConversations();
}
async function upsertProfile() {
  const username = currentUser.user_metadata?.username || currentUser.email?.split('@')[0];
  const display_name = currentUser.user_metadata?.display_name || username;
  const { error } = await supabase.from('profiles').upsert({ id: currentUser.id, username, display_name }, { onConflict: 'id' });
  if (error) console.warn('Profile update:', error.message);
}
async function loadConversations() {
  const list = $('conversationList'); list.innerHTML = '<div class="muted">Ampidirina...</div>';
  const { data: memberships, error } = await supabase.from('conversation_members').select('conversation_id').eq('user_id', currentUser.id);
  if (error) { list.innerHTML = ''; return toast('Tsy afaka maka resaka: ' + error.message); }
  const ids = (memberships || []).map(x => x.conversation_id);
  if (!ids.length) { list.innerHTML = '<div class="empty">Mbola tsy manana resaka ianao. Mitadiava username etsy ambony.</div>'; return; }
  const { data: conversations, error: convError } = await supabase.from('conversations').select('id,title,is_group,created_at').in('id', ids).order('created_at', { ascending: false });
  if (convError) return toast(convError.message);
  list.innerHTML = '';
  for (const conv of conversations || []) {
    const btn = document.createElement('button'); btn.className = 'conversation';
    const avatar = document.createElement('div'); avatar.className = 'contact-avatar'; avatar.textContent = (conv.title || 'C').slice(0,1).toUpperCase();
    const copy = document.createElement('div'); copy.className = 'conversation-copy';
    const name = document.createElement('strong'); name.textContent = conv.title || 'Resaka';
    const small = document.createElement('small'); small.textContent = 'Sokafy ny resaka';
    copy.append(name, small); btn.append(avatar, copy);
    btn.addEventListener('click', () => openConversation(conv.id, conv.title || 'Resaka'));
    list.append(btn);
  }
  if (conversations?.length) await openConversation(conversations[0].id, conversations[0].title || 'Resaka');
}
async function openConversation(id, title) {
  activeConversation = id; $('activeContact').textContent = title; $('contactAvatar').textContent = (title || 'C').slice(0,1).toUpperCase();
  $('activeContactStatus').textContent = 'Resaka manokana'; $('messages').innerHTML = '';
  document.querySelectorAll('.conversation').forEach(x => x.classList.remove('active'));
  if (realtimeChannel) await supabase.removeChannel(realtimeChannel);
  await loadMessages();
  realtimeChannel = supabase.channel('chat-' + id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${id}` }, payload => renderMessage(payload.new)).subscribe();
}
async function signedUrl(path) {
  const { data, error } = await supabase.storage.from('chat-attachments').createSignedUrl(path, 3600);
  if (error) throw error; return data.signedUrl;
}
async function renderMessage(message) {
  if ($('messages').querySelector(`[data-message-id="${CSS.escape(String(message.id))}"]`)) return;
  const row = document.createElement('div'); row.className = 'message-row ' + (message.sender_id === currentUser.id ? 'mine' : 'theirs'); row.dataset.messageId = message.id;
  const bubble = document.createElement('div'); bubble.className = 'bubble';
  if ((message.message_type === 'image' || message.message_type === 'audio') && (message.body || '').startsWith('storage:')) {
    try {
      const url = await signedUrl(message.body.slice(8));
      if (message.message_type === 'audio') { const audio = document.createElement('audio'); audio.controls = true; audio.preload = 'metadata'; audio.src = url; bubble.append(audio); }
      else { const img = document.createElement('img'); img.src = url; img.alt = 'Sary nalefa'; img.loading = 'lazy'; bubble.append(img); }
    } catch { bubble.textContent = 'Tsy afaka mampiseho ilay rakitra.'; }
  } else bubble.append(document.createTextNode(message.body || ''));
  const time = document.createElement('small'); time.textContent = new Date(message.sent_at || message.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); bubble.append(time);
  row.append(bubble); $('messages').append(row); $('messages').scrollTop = $('messages').scrollHeight;
}
async function loadMessages() {
  const { data, error } = await supabase.from('messages').select('*').eq('conversation_id', activeConversation).order('created_at', { ascending: true }).limit(100);
  if (error) return toast('Tsy afaka maka hafatra: ' + error.message);
  for (const message of data || []) await renderMessage(message);
}
async function sendMessage() {
  const body = $('messageInput').value.trim(); if (!body) return;
  if (!currentUser) return showAuth(); if (!activeConversation) return toast('Mitadiava olona ary sokafy aloha ny resaka.');
  $('sendBtn').disabled = true;
  const { error } = await supabase.from('messages').insert({ conversation_id: activeConversation, sender_id: currentUser.id, body, message_type: 'text', sent_at: new Date().toISOString() });
  $('sendBtn').disabled = false;
  if (error) return toast('Tsy voaray: ' + error.message);
  $('messageInput').value = ''; $('messageInput').focus();
}
async function searchUsers(query) {
  const box = $('userSearchResults'); query = query.trim();
  if (query.length < 2) { box.classList.add('hidden'); box.innerHTML = ''; return; }
  box.classList.remove('hidden'); box.innerHTML = '<div class="muted">Mitady...</div>';
  const safe = query.replace(/[%,()]/g, ' ').trim();
  const { data, error } = await supabase.from('profiles').select('id,username,display_name').or(`username.ilike.%${safe}%,display_name.ilike.%${safe}%`).neq('id', currentUser.id).limit(15);
  box.innerHTML = '';
  if (error) { box.innerHTML = '<div class="muted">Tsy afaka mikaroka. Hamarino ny RLS policy profiles.</div>'; return; }
  if (!data?.length) { box.innerHTML = '<div class="muted">Tsy nahitana username.</div>'; return; }
  for (const user of data) {
    const btn = document.createElement('button'); btn.className = 'user-result';
    const avatar = document.createElement('div'); avatar.className = 'contact-avatar'; avatar.textContent = (user.display_name || user.username || '?').slice(0,1).toUpperCase();
    const copy = document.createElement('div'); const name = document.createElement('strong'); name.textContent = user.display_name || user.username;
    const handle = document.createElement('small'); handle.textContent = '@' + user.username; copy.append(name, handle); btn.append(avatar, copy);
    btn.addEventListener('click', () => createDirectChat(user)); box.append(btn);
  }
}
async function createDirectChat(user) {
  if (!currentUser) return showAuth();
  const { data: conversationId, error } = await supabase.rpc('create_direct_conversation', { target_user: user.id });
  if (error) return toast('Tsy afaka mamorona resaka: ' + error.message);
  $('userSearchResults').classList.add('hidden'); $('searchInput').value = '';
  await loadConversations(); await openConversation(conversationId, user.display_name || user.username);
}
async function uploadFile(file, type) {
  if (!currentUser || !activeConversation) return toast('Midira ary sokafy aloha ny resaka.');
  const max = type === 'image' ? 20 * 1024 * 1024 : 25 * 1024 * 1024;
  if (file.size > max) return toast('Lehibe loatra ilay rakitra.');
  const ext = (file.name.split('.').pop() || (type === 'audio' ? 'webm' : 'jpg')).replace(/[^a-z0-9]/gi, '').toLowerCase();
  const path = `${currentUser.id}/${activeConversation}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
  toast(type === 'image' ? 'Ampidirina ny sary...' : 'Alefa ny hafatra vocale...');
  const { error: uploadError } = await supabase.storage.from('chat-attachments').upload(path, file, { contentType: file.type || (type === 'audio' ? 'audio/webm' : 'image/jpeg'), upsert: false });
  if (uploadError) return toast('Tsy tafakatra: ' + uploadError.message);
  const { error } = await supabase.from('messages').insert({ conversation_id: activeConversation, sender_id: currentUser.id, body: 'storage:' + path, message_type: type, sent_at: new Date().toISOString() });
  if (error) { await supabase.storage.from('chat-attachments').remove([path]); return toast('Tsy voatahiry: ' + error.message); }
  toast(type === 'image' ? 'Tafandefa ny sary.' : 'Tafandefa ny hafatra vocale.');
}
async function toggleRecording() {
  if (!currentUser || !activeConversation) return toast('Midira ary sokafy aloha ny resaka.');
  if (recorder?.state === 'recording') { recorder.stop(); $('voiceBtn').classList.remove('recording'); return; }
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast('Tsy mahazaka fandraisam-peo ity navigateur ity.');
  try {
    audioStream = await navigator.mediaDevices.getUserMedia({ audio: true }); audioChunks = [];
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(x => MediaRecorder.isTypeSupported?.(x));
    recorder = mime ? new MediaRecorder(audioStream, { mimeType: mime }) : new MediaRecorder(audioStream);
    recorder.ondataavailable = event => { if (event.data.size) audioChunks.push(event.data); };
    recorder.onerror = () => toast('Nisy olana nandritra ny fandraisam-peo.');
    recorder.onstop = () => {
      audioBlob = new Blob(audioChunks, { type: recorder.mimeType || 'audio/webm' });
      audioStream?.getTracks().forEach(track => track.stop()); audioStream = null;
      showVoicePreview();
    };
    recorder.start(); $('voiceBtn').classList.add('recording'); toast('Mandrakitra feo... Tsindrio indray ny mikrô rehefa vita.');
  } catch (error) { console.error(error); toast('Tsy nahazo alalana hampiasa microphone. Omeo alalana ao amin’ny navigateur.'); }
}
function showVoicePreview() {
  const box = $('voicePreview'); box.innerHTML = ''; box.classList.remove('hidden');
  const player = document.createElement('audio'); player.controls = true; player.src = URL.createObjectURL(audioBlob);
  const send = document.createElement('button'); send.textContent = 'Alefa'; send.onclick = async () => { send.disabled = true; await uploadFile(new File([audioBlob], `voice-${Date.now()}.webm`, { type: audioBlob.type || 'audio/webm' }), 'audio'); box.classList.add('hidden'); box.innerHTML = ''; audioBlob = null; URL.revokeObjectURL(player.src); };
  const cancel = document.createElement('button'); cancel.textContent = 'Foana'; cancel.onclick = () => { URL.revokeObjectURL(player.src); audioBlob = null; box.classList.add('hidden'); box.innerHTML = ''; };
  box.append(player, send, cancel);
}
$('enterBtn').addEventListener('click', register);
$('loginBtn').addEventListener('click', login);
$('profileMenu').addEventListener('click', logout);
$('sendBtn').addEventListener('click', sendMessage);
$('messageInput').addEventListener('keydown', event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendMessage(); } });
$('messageInput').addEventListener('input', () => { $('messageInput').style.height = 'auto'; $('messageInput').style.height = Math.min($('messageInput').scrollHeight, 120) + 'px'; });
$('searchInput').addEventListener('input', event => { clearTimeout(searchTimer); searchTimer = setTimeout(() => searchUsers(event.target.value), 300); });
$('attachBtn').addEventListener('click', () => { if (!activeConversation) return toast('Sokafy aloha ny resaka.'); $('photoInput').click(); });
$('photoInput').addEventListener('change', async event => { const file = event.target.files?.[0]; event.target.value = ''; if (file && file.type.startsWith('image/')) await uploadFile(file, 'image'); });
$('voiceBtn').addEventListener('click', toggleRecording);
$('emojiBtn').addEventListener('click', () => $('emojiTray').classList.toggle('hidden'));
document.querySelectorAll('#emojiTray button').forEach(btn => btn.addEventListener('click', () => { $('messageInput').value += btn.textContent; $('messageInput').focus(); }));
$('mobileMenu').addEventListener('click', () => $('sidebar').classList.add('open'));
$('mobileClose').addEventListener('click', () => $('sidebar').classList.remove('open'));
$('newChatBtn').addEventListener('click', () => { $('searchInput').focus(); toast('Soraty eo ambony ny username tadiavinao.'); });
supabase.auth.onAuthStateChange((_event, session) => {
  currentUser = session?.user || null;
  if (currentUser) { hideAuth(); startApp(); } else { setProfile('Guest'); showAuth(); }
});
if (!validConfig()) toast('Ampidiro ao amin’ny supabase-config.js ny publishable key Supabase-nao.');
