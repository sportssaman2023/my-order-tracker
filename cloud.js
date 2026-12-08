// Shared data layer for the Order Tracker.
// With Supabase configured (config.js), data lives in the shared SQL database and a copy is
// cached on the phone for fast start and offline viewing. Without it, everything stays in
// this phone's localStorage exactly as before ("local mode").
(function(){
const cfg=window.APP_CONFIG||{};
const enabled=!!(cfg.SUPABASE_URL&&cfg.SUPABASE_ANON_KEY&&window.supabase);
const sb=enabled?window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;

// Local-mode keys (also where older versions of the app kept data on the phone).
const LOCAL={orders:'sports-saman-order-tracker-v3',reviews:'sports-saman-google-review-records-v1',courier:'sports-saman-courier-checks-v1',pickup:'sports-saman-courier-pickup-pin-v1',reviewLink:'sports-saman-google-review-link-v1'};
const CACHE_KEY='sports-saman-cloud-cache-v1', MIGRATED_KEY='sports-saman-local-data-uploaded-v1';
const readJSON=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}};

// --- row mapping: app objects (camelCase) <-> SQL rows (snake_case) ----------------------
const orderToRow=o=>({id:o.id,order_id:o.orderId,order_date:o.date||null,customer_order_number:o.customerOrderNumber??null,product:o.product||null,name:o.name,address:o.address||null,landmark:o.landmark||null,pin:o.pin||null,city:o.city||null,state:o.state||null,mobile:o.mobile||null,email:o.email||null,size:o.size||null,amount:Number(o.amount)||0,type:o.type||null,platform:o.platform||null,payment:o.payment||null,status:o.status||'Ordered',label_saved:o.labelSaved!==false,printed:!!o.printed});
const rowToOrder=r=>({id:r.id,orderId:r.order_id,date:r.order_date,createdAt:Date.parse(r.created_at)||0,customerOrderNumber:r.customer_order_number,product:r.product||'',name:r.name||'',address:r.address||'',landmark:r.landmark||'',pin:r.pin||'',city:r.city||'',state:r.state||'',mobile:r.mobile||'',email:r.email||'',size:r.size||'',amount:Number(r.amount)||0,type:r.type||'',platform:r.platform||'',payment:r.payment||'',status:r.status,labelSaved:r.label_saved,printed:r.printed,createdBy:r.created_by_email,updatedBy:r.updated_by_email});
const rowToReview=r=>({id:r.id,name:r.name||'',mobile:r.mobile||'',orderId:r.order_id||'',status:r.status,note:r.note||'',date:r.created_at,createdBy:r.created_by_email});
const reviewToRow=x=>({name:x.name||null,mobile:x.mobile||null,order_id:x.orderId||null,status:x.status,note:x.note||null,...(x.date?{created_at:x.date}:{})});
const rowToCheck=r=>({id:r.id,courier:r.courier,result:r.result,pickup:r.pickup,delivery:r.delivery,note:r.note||'',date:r.created_at,createdBy:r.created_by_email});
const checkToRow=x=>({courier:x.courier,result:x.result,pickup:x.pickup,delivery:x.delivery,note:x.note||null,...(x.date?{created_at:x.date}:{})});

// --- state -------------------------------------------------------------------------------
const state={orders:[],reviews:[],checks:[],settings:{},online:true,user:null};
const listeners=new Set();
const emit=()=>listeners.forEach(fn=>{try{fn()}catch(e){console.error(e)}});

function loadLocal(){
 state.orders=readJSON(LOCAL.orders,[]);
 state.reviews=readJSON(LOCAL.reviews,[]);
 state.checks=readJSON(LOCAL.courier,[]);
 state.settings={pickup_pin:localStorage.getItem(LOCAL.pickup)||'',google_review_link:localStorage.getItem(LOCAL.reviewLink)||''};
}
function saveLocal(){
 localStorage.setItem(LOCAL.orders,JSON.stringify(state.orders));
 localStorage.setItem(LOCAL.reviews,JSON.stringify(state.reviews));
 localStorage.setItem(LOCAL.courier,JSON.stringify(state.checks));
 localStorage.setItem(LOCAL.pickup,state.settings.pickup_pin||'');
 localStorage.setItem(LOCAL.reviewLink,state.settings.google_review_link||'');
}
const cacheOwner=()=>state.user?.email||'';
function saveCache(){try{localStorage.setItem(CACHE_KEY,JSON.stringify({owner:cacheOwner(),at:Date.now(),orders:state.orders,reviews:state.reviews,checks:state.checks,settings:state.settings}))}catch(e){}}
function loadCache(){const c=readJSON(CACHE_KEY,null);if(!c||c.owner!==cacheOwner())return false;Object.assign(state,{orders:c.orders||[],reviews:c.reviews||[],checks:c.checks||[],settings:c.settings||{}});return true}
const sortOrders=()=>state.orders.sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.createdAt||0)-(a.createdAt||0));

// Supabase returns at most 1000 rows per request, so read in pages.
async function selectAll(table,order){
 const out=[];for(let from=0;;from+=1000){
  let q=sb.from(table).select('*').range(from,from+999);order.forEach(([c,asc])=>{q=q.order(c,{ascending:asc})});
  const {data,error}=await q;if(error)throw error;out.push(...data);if(data.length<1000)return out;
 }
}
async function fetchAll(){
 const [o,r,c,s]=await Promise.all([
  selectAll('orders',[['order_date',false],['created_at',false]]),
  selectAll('review_records',[['created_at',false]]),
  selectAll('courier_checks',[['created_at',false]]),
  selectAll('settings',[['key',true]])
 ]);
 state.orders=o.map(rowToOrder);state.reviews=r.map(rowToReview);state.checks=c.map(rowToCheck);
 state.settings=Object.fromEntries(s.map(x=>[x.key,x.value]));
 state.online=true;saveCache();emit();
}
let refreshTimer=null,channel=null;
function scheduleRefresh(){clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>refresh(),400)}
async function refresh(){if(!enabled||!state.user)return;try{await fetchAll()}catch(e){state.online=false;emit()}}
function subscribe(){
 if(channel)return;
 channel=sb.channel('tracker-changes');
 ['orders','review_records','courier_checks','settings'].forEach(t=>channel.on('postgres_changes',{event:'*',schema:'public',table:t},scheduleRefresh));
 channel.subscribe();
}
function unsubscribe(){if(channel){sb.removeChannel(channel);channel=null}}

function fail(error){
 // Turn Supabase / network errors into a message for the person using the app.
 const msg=String(error?.message||error||'');
 if(/fetch|network|Failed to fetch|Load failed/i.test(msg))return new Error('No internet connection. Connect and try again; nothing was saved.');
 if(/row-level security|permission denied|42501/i.test(msg))return new Error('Your account is not on the team list, so it cannot save. Ask the owner to add your email.');
 if(/duplicate key|23505/i.test(msg))return new Error('An order with this Order ID already exists.');
 return new Error('Could not save to the shared database: '+msg);
}
async function run(promise){const {data,error}=await promise;if(error)throw fail(error);return data}

// --- public API --------------------------------------------------------------------------
window.Store={
 enabled,
 get orders(){return state.orders},
 get reviews(){return state.reviews},
 get checks(){return state.checks},
 get online(){return state.online},
 get user(){return state.user},
 setting(k,d=''){return state.settings[k]||d},
 onChange(fn){listeners.add(fn)},

 // Start-up. Resolves to 'local', 'signed-out' or 'ready'.
 async init(){
  if(!enabled){loadLocal();return 'local'}
  sb.auth.onAuthStateChange((event,session)=>{
   if(event==='PASSWORD_RECOVERY')window.dispatchEvent(new CustomEvent('store:password-recovery'));
   if(event==='SIGNED_OUT'){state.user=null;unsubscribe();window.dispatchEvent(new CustomEvent('store:signed-out'))}
  });
  const {data:{session}}=await sb.auth.getSession();
  if(!session)return 'signed-out';
  return this._afterSignIn(session.user);
 },
 async _afterSignIn(user){
  state.user={id:user.id,email:(user.email||'').toLowerCase()};
  loadCache();emit();
  try{
   const {data:isMember,error}=await sb.rpc('is_member');
   if(error)throw error;
   if(!isMember){const email=state.user.email;await sb.auth.signOut();state.user=null;throw Object.assign(new Error('not-member'),{code:'not-member',email})}
   await fetchAll();
  }catch(e){
   if(e.code==='not-member')throw e;
   state.online=false;emit();          // offline: keep showing the cached copy
  }
  subscribe();
  return 'ready';
 },
 async signIn(email,password){
  const {data,error}=await sb.auth.signInWithPassword({email:email.trim(),password});
  if(error){
   if(/invalid login/i.test(error.message))throw new Error('Email or password is incorrect.');
   if(/fetch|network/i.test(error.message))throw new Error('No internet connection. Connect and try again.');
   throw new Error(error.message);
  }
  return this._afterSignIn(data.user);
 },
 async signOut(){unsubscribe();await sb.auth.signOut();state.user=null;state.orders=[];state.reviews=[];state.checks=[];state.settings={};emit()},
 async sendPasswordReset(email){const {error}=await sb.auth.resetPasswordForEmail(email.trim(),{redirectTo:location.origin+location.pathname});if(error)throw new Error(error.message)},
 async setNewPassword(password){const {error}=await sb.auth.updateUser({password});if(error)throw new Error(error.message)},
 refresh,

 // Orders
 async addOrder(o){
  if(!enabled){state.orders.unshift(o);saveLocal();emit();return o}
  const row=await run(sb.from('orders').insert(orderToRow(o)).select().single());
  const saved=rowToOrder(row);state.orders.unshift(saved);sortOrders();saveCache();emit();return saved;
 },
 async updateOrderStatus(id,status){
  const o=state.orders.find(x=>x.id===id);if(!o)return;
  if(!enabled){o.status=status;saveLocal();emit();return}
  const row=await run(sb.from('orders').update({status}).eq('id',id).select().single());
  Object.assign(o,rowToOrder(row));saveCache();emit();
 },
 // Edit any order fields except its id, Order ID and creation details.
 async updateOrder(id,changes){
  const o=state.orders.find(x=>x.id===id);if(!o)throw new Error('This order no longer exists. It may have been deleted by someone else.');
  const next={...o,...changes,id:o.id,orderId:o.orderId,createdAt:o.createdAt};
  if(!enabled){Object.assign(o,next);sortOrders();saveLocal();emit();return o}
  const {id:_id,order_id:_oid,...row}=orderToRow(next);
  const saved=await run(sb.from('orders').update(row).eq('id',id).select().maybeSingle());
  if(!saved)throw new Error('This order no longer exists. It may have been deleted by someone else.');
  Object.assign(o,rowToOrder(saved));sortOrders();saveCache();emit();return o;
 },
 async deleteOrder(id){
  if(enabled)await run(sb.from('orders').delete().eq('id',id));
  state.orders=state.orders.filter(x=>x.id!==id);enabled?saveCache():saveLocal();emit();
 },
 // Adds orders whose Order ID is not stored yet; returns how many were added.
 async importOrders(list){
  if(!enabled){const known=new Set(state.orders.map(x=>x.orderId));const fresh=list.filter(o=>!known.has(o.orderId));state.orders.push(...fresh);sortOrders();saveLocal();emit();return fresh.length}
  let added=0;
  for(let i=0;i<list.length;i+=500){
   const rows=await run(sb.from('orders').upsert(list.slice(i,i+500).map(orderToRow),{onConflict:'order_id',ignoreDuplicates:true}).select('id'));
   added+=rows.length;
  }
  await fetchAll();return added;
 },

 // Review records
 async addReview(x){
  if(!enabled){x.id=Date.now();state.reviews.unshift(x);saveLocal();emit();return}
  const row=await run(sb.from('review_records').insert(reviewToRow(x)).select().single());
  state.reviews.unshift(rowToReview(row));saveCache();emit();
 },
 async deleteReview(id){
  if(enabled)await run(sb.from('review_records').delete().eq('id',id));
  state.reviews=state.reviews.filter(x=>String(x.id)!==String(id));enabled?saveCache():saveLocal();emit();
 },

 // Courier checks
 async addCourierCheck(x){
  if(!enabled){state.checks.unshift(x);saveLocal();emit();return}
  const row=await run(sb.from('courier_checks').insert(checkToRow(x)).select().single());
  state.checks.unshift(rowToCheck(row));saveCache();emit();
 },

 // Settings: pickup_pin, google_review_link
 async setSetting(key,value){
  if(!enabled){state.settings[key]=value;saveLocal();emit();return}
  await run(sb.from('settings').upsert({key,value},{onConflict:'key'}));
  state.settings[key]=value;saveCache();emit();
 },

 // Data saved on this phone by older versions (before the shared database).
 localDataSummary(){
  if(!enabled||localStorage.getItem(MIGRATED_KEY))return null;
  const o=readJSON(LOCAL.orders,[]),r=readJSON(LOCAL.reviews,[]),c=readJSON(LOCAL.courier,[]);
  return (o.length||r.length||c.length)?{orders:o.length,reviews:r.length,checks:c.length}:null;
 },
 async uploadLocalData(){
  const o=readJSON(LOCAL.orders,[]),r=readJSON(LOCAL.reviews,[]),c=readJSON(LOCAL.courier,[]);
  const added=o.length?await this.importOrders(o.map(x=>({...x,id:x.id||crypto.randomUUID()}))):0;
  // Reviews and checks have no natural key: skip ones already uploaded (same time and content).
  const seenR=new Set(state.reviews.map(x=>Date.parse(x.date)+'|'+x.name+'|'+x.mobile));
  const newR=r.filter(x=>!seenR.has(Date.parse(x.date)+'|'+x.name+'|'+x.mobile));
  if(newR.length)await run(sb.from('review_records').insert(newR.map(reviewToRow)));
  const seenC=new Set(state.checks.map(x=>Date.parse(x.date)+'|'+x.delivery));
  const newC=c.filter(x=>!seenC.has(Date.parse(x.date)+'|'+x.delivery));
  if(newC.length)await run(sb.from('courier_checks').insert(newC.map(checkToRow)));
  const pin=localStorage.getItem(LOCAL.pickup),link=localStorage.getItem(LOCAL.reviewLink);
  if(pin&&!state.settings.pickup_pin)await this.setSetting('pickup_pin',pin);
  if(link&&!state.settings.google_review_link)await this.setSetting('google_review_link',link);
  localStorage.setItem(MIGRATED_KEY,new Date().toISOString());
  await fetchAll();
  return {orders:added,reviews:newR.length,checks:newC.length};
 },
 dismissLocalData(){localStorage.setItem(MIGRATED_KEY,'dismissed')}
};
})();
