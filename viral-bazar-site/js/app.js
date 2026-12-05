/* সাইটের মূল জাভাস্ক্রিপ্ট: ডিজাইন রেন্ডার, কার্ট, চেকআউট, অর্ডার, অ্যাডমিন, ভাষা */
(function(){
'use strict';
/* ---------- helpers ---------- */
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let LANG='bn';
const LOC=()=>LANG==='en'?'en-GB':'bn-BD';
const bn={format:n=>new Intl.NumberFormat(LANG==='en'?'en-US':'bn-BD').format(n)};
const fmt=n=>'৳'+bn.format(Math.round(+n||0));
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
LANG=lsGet('vb_lang','bn')==='en'?'en':'bn';
const rnd=n=>{const a=new Uint32Array(n);crypto.getRandomValues(a);return a};
const uid=()=>[...rnd(3)].map(x=>x.toString(36)).join('').slice(0,12);
const safeUrl=u=>/^https:\/\/[^\s"'<>]+$/i.test(u||'')?u:'';
const safeImg=u=>/^(\/_blob\/[a-f0-9]{32}|data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+)$/.test(u||'')?u:'';
const clone=o=>JSON.parse(JSON.stringify(o));
function merge(a,b){const o=Array.isArray(a)?[...a]:{...a};for(const k in b){if(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a&&a[k]&&typeof a[k]==='object'&&!Array.isArray(a[k]))o[k]=merge(a[k],b[k]);else o[k]=b[k]}return o}
const getPath=(o,p)=>p.split('.').reduce((x,k)=>x==null?x:x[k],o);
function setPath(o,p,v){const ks=p.split('.');let x=o;ks.slice(0,-1).forEach(k=>{x=x[k]=x[k]||{}});x[ks[ks.length-1]]=v}
const waNum=n=>{let d=String(n||'').replace(/\D/g,'');if(d.startsWith('01'))d='88'+d;return d};
const normPhone=n=>{let d=String(n||'').replace(/\D/g,'');if(d.startsWith('88'))d=d.slice(2);return d};
const validPhone=n=>/^01[3-9]\d{8}$/.test(normPhone(n));
const validEmail=e=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e||'');
let toastT;function toast(m){let t=$('.toast');if(!t){t=document.createElement('div');t.className='toast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{t.hidden=true},2600)}


const EN={'অর্ডার নাও':'Order now','স্টক আউট':'Out of stock','চেকআউট':'Checkout','আপনার তথ্য':'Your details','অর্ডার সারসংক্ষেপ':'Order summary','সাবটোটাল':'Subtotal','ডেলিভারি চার্জ (সারা বাংলাদেশ)':'Delivery charge (all Bangladesh)','ডেলিভারি চার্জ চেকআউটে যোগ হবে।':'Delivery charge is added at checkout.','সারা বাংলাদেশে ডেলিভারি চার্জ':'Delivery charge all over Bangladesh','সারা বাংলাদেশে ডেলিভারি ফ্রি।':'Free delivery all over Bangladesh.','বা তার বেশি অর্ডারে ডেলিভারি ফ্রি।':'or more: free delivery.','ফ্রি':'Free','অর্ডার নিশ্চিত করুন':'Confirm order','প্রাপকের নাম':'Recipient name','মোবাইল নম্বর':'Mobile number','জেলা':'District','পুরো ঠিকানা':'Full address','নোট (ঐচ্ছিক)':'Note (optional)','বাসা/রাস্তা, থানা, এলাকা':'House/road, thana, area','আপনার নাম লিখুন।':'Enter your name.','সঠিক মোবাইল নম্বর দিন':'Enter a valid mobile number','জেলা বাছুন।':'Select your district.','পুরো ঠিকানা লিখুন (বাসা/রাস্তা, থানা)।':'Enter your full address (house/road, thana).','নাম, মোবাইল নম্বর, জেলা ও ঠিকানা — সবগুলো বাধ্যতামূলক।':'Name, mobile number, district and address are all required.','এখন স্টকে নেই। পণ্যটি সরিয়ে আবার চেষ্টা করুন।':'is out of stock now. Remove it and try again.','কিছু পণ্যের দাম এখনও নির্ধারিত নয়। অর্ডারের পর আমরা দাম জানিয়ে কনফার্ম করব।':'Some prices are not set yet. We will confirm the price after you order.','কার্টে কোনো পণ্য নেই':'No items in cart','ডেলিভারি:':'Delivery:','কমান':'Decrease','বাড়ান':'Increase','সহজ অর্ডার':'Easy ordering','লগইন ছাড়াই নাম, নম্বর ও ঠিকানা দিয়ে অর্ডার করুন।':'Order with just your name, number and address — no login.','পছন্দের পণ্য':'Pick your products','ছবি দেখে পছন্দ করুন, কার্টে যোগ করুন।':'Browse the photos and add to cart.','দাম জানতে মেসেজ করুন':'Message us for price','হোয়াটসঅ্যাপে অর্ডার করুন':'Order on WhatsApp',
"ভাইরাল বাজার লোগো":"Viral Bazar logo","ভাইরাল বাজার ফেসবুক পেজ":"Viral Bazar Facebook Page","ভাইরাল বাজার":"Viral Bazar",
"প্রধান মেনু":"Main menu","মেনু খুলুন":"Open menu","ভাষা / Language":"Language","অ্যাডমিন প্যানেল":"Admin panel","অ্যাডমিন পাসওয়ার্ড":"Admin password","শুধু দোকানের অ্যাডমিন প্রবেশ করতে পারবেন।":"Only the shop admin can enter.","প্রবেশ করুন":"Enter","পাসওয়ার্ড ভুল, অথবা এই অ্যাকাউন্টে অ্যাডমিন অনুমতি নেই।":"Wrong password, or this account has no admin permission.","প্রথমবার: নিজের অ্যাডমিন পাসওয়ার্ড বানান। কমপক্ষে ১০ অক্ষর, অক্ষর ও সংখ্যা দুটোই থাকতে হবে।":"First time: create your admin password. At least 10 characters, with both letters and numbers.","নতুন অ্যাডমিন পাসওয়ার্ড":"New admin password","পাসওয়ার্ড আবার লিখুন":"Re-enter password","পাসওয়ার্ড সেট করুন":"Set password","পাসওয়ার্ড দুটি মেলেনি।":"The passwords do not match.","পাসওয়ার্ড কমপক্ষে ১০ অক্ষর হতে হবে এবং অক্ষর ও সংখ্যা দুটোই থাকতে হবে।":"The password must be at least 10 characters with both letters and numbers.","অনেকবার ভুল হয়েছে। ১০ মিনিট পরে আবার চেষ্টা করুন।":"Too many wrong attempts. Try again in 10 minutes.","হিরো ছবি":"hero image","হিরো":"Hero",
"পণ্য":"Products","ফেসবুক ও QR":"Facebook & QR","ফেসবুকে যান":"Visit on Facebook","ফেসবুক":"Facebook","যোগাযোগ করুন":"Contact us","যোগাযোগ":"Contact",
"কার্ট খালি।":"Your cart is empty.","পণ্য যোগ করুন।":"Add some products.","কার্টে যোগ করুন":"Add to cart","কার্টে যোগ হয়েছে":"Added to cart","আপনার কার্ট":"Your cart","কার্ট":"Cart",
"হোয়াটসঅ্যাপে কথা বলুন":"Chat on WhatsApp","হোয়াটসঅ্যাপে মেসেজ":"Message on WhatsApp","প্রশ্ন বা অর্ডার নিয়ে সাহায্য লাগলে হোয়াটসঅ্যাপে লিখুন।":"Need help with a question or an order? Write to us on WhatsApp.","কল করুন":"Call","কপি":"Copy",
"যাচাই করা অ্যাকাউন্ট":"Verified accounts","ইমেইল ও ফোন যাচাইয়ের পর অর্ডার করা যায়।":"You can order after your email and phone are verified.",
"পাসওয়ার্ডে সুরক্ষিত":"Password protected","নিজের পাসওয়ার্ড দিয়ে লগইন, অর্ডারের ইতিহাস অ্যাকাউন্টে।":"Log in with your own password. Your order history stays in your account.",
"সরাসরি হোয়াটসঅ্যাপ":"Direct WhatsApp","অর্ডারের পর বা আগে সরাসরি কথা বলুন।":"Talk to us directly, before or after you order.",
"আমাদের পণ্য":"Our products","নমুনা পণ্য দেখানো হচ্ছে।":"Showing sample products.","পছন্দের পণ্য কার্টে যোগ করুন।":"Add the products you like to your cart.","নমুনা":"Sample","সব পণ্য":"All products","এই ক্যাটাগরিতে এখন কোনো পণ্য নেই।":"There are no products in this category right now.","ক্যাটাগরি":"Category",
"আমাদের ফেসবুকে থাকুন":"Stay with us on Facebook","QR কোড স্ক্যান করুন অথবা বাটনে ক্লিক করুন।":"Scan the QR code or click the button.","QR সেভ করুন":"Save QR","QR কোড":"QR code","কোনো লিংক যোগ করা হয়নি।":"No links have been added.",
"ওয়েবসাইট ডিজাইন অ্যান্ড ডেভেলপড বাই":"Website designed and developed by","ফাউন্ডার":"Founder",
"লগইন / সাইন আপ":"Log in / Sign up","আমার অ্যাকাউন্ট":"My account","বন্ধ করুন":"Close","প্রতিটি":"each","কমান":"Decrease","বাড়ান":"Increase","সরান":"Remove","মোট":"Total",
"অর্ডার করতে এগিয়ে যান":"Proceed to order","অর্ডারের জন্য লগইন করা ও ইমেইল-ফোন যাচাই করা অ্যাকাউন্ট লাগবে।":"You need a logged-in account with a verified email and phone to place an order.",
"অর্ডার নিশ্চিত করুন":"Confirm your order","প্রাপকের নাম":"Recipient name","মোবাইল নম্বর":"Mobile number","পুরো ঠিকানা":"Full address","বাসা/রাস্তা, থানা, জেলা":"House/road, thana, district","নোট (ঐচ্ছিক)":"Note (optional)","অর্ডার জমা দিন":"Place order",
"নাম, সঠিক মোবাইল নম্বর (০১XXXXXXXXX) ও পুরো ঠিকানা দিন।":"Enter your name, a valid mobile number (01XXXXXXXXX) and your full address.",
"অর্ডার জমা হয়েছে":"Order placed","আপনার অর্ডার নম্বর":"Your order number","। আমরা শীঘ্রই যোগাযোগ করব।":". We will contact you soon.","আমরা শীঘ্রই যোগাযোগ করব।":"We will contact you soon.",
"অর্ডার এই ব্রাউজারে সংরক্ষিত হয়েছে, কিন্তু দোকানের তালিকায় পৌঁছায়নি। নিচের বাটনে হোয়াটসঅ্যাপে পাঠিয়ে দিন।":"Your order is saved in this browser but did not reach the shop's list. Please send it on WhatsApp with the button below.",
"অর্ডার হোয়াটসঅ্যাপে পাঠান":"Send order on WhatsApp","কেনাকাটা চালিয়ে যান":"Continue shopping",
"ইমেইল ও ফোন যাচাই":"Verify email & phone","ইমেইল ও ফোনে কোড পাঠানোর কথা:":"Codes are to be sent to your email and phone:",
"ডেমো মোড: ইমেইল-SMS পাঠানোর সার্ভার এখানে যুক্ত নেই, তাই কোড এখানেই দেখাচ্ছে।":"Demo mode: no email/SMS server is connected here, so the codes are shown on screen.",
"ইমেইল কোড":"Email code","ফোন কোড":"Phone code","যাচাই করুন":"Verify","নতুন অ্যাকাউন্ট":"New account","লগইন করুন":"Log in","লগইন":"Log in","সাইন আপ":"Sign up","পুরো নাম":"Full name","ইমেইল বা মোবাইল নম্বর":"Email or mobile number","ইমেইল":"Email","পাসওয়ার্ড":"Password",
"কমপক্ষে ৮ অক্ষর, অক্ষর ও সংখ্যা দুটোই থাকতে হবে।":"At least 8 characters, with both letters and numbers.","অ্যাকাউন্ট খুলুন":"Create account","০১XXXXXXXXX":"01XXXXXXXXX",
"নাম লিখুন।":"Enter your name.","সঠিক ইমেইল দিন।":"Enter a valid email.","সঠিক মোবাইল নম্বর দিন (০১XXXXXXXXX)।":"Enter a valid mobile number (01XXXXXXXXX).",
"পাসওয়ার্ড কমপক্ষে ৮ অক্ষর হতে হবে এবং অক্ষর ও সংখ্যা দুটোই থাকতে হবে।":"Your password must be at least 8 characters with both letters and numbers.",
"এই ইমেইল বা ফোন দিয়ে আগেই অ্যাকাউন্ট আছে। লগইন করুন।":"An account already exists with this email or phone. Please log in.",
"অনেকবার ভুল হয়েছে। আবার চেষ্টা করুন":"Too many wrong attempts. Try again in","মিনিট পরে।":"minutes.",
"ইমেইল/ফোন বা পাসওয়ার্ড ঠিক নেই।":"Incorrect email/phone or password.","কোডের মেয়াদ শেষ। নতুন কোড দেওয়া হয়েছে।":"The code has expired. A new code has been issued.",
"অনেকবার ভুল কোড দেওয়া হয়েছে। আবার লগইন করে নতুন কোড নিন।":"Too many wrong codes. Log in again to get a new code.","কোড মেলেনি। আবার দেখে লিখুন।":"The code does not match. Please check and try again.",
"কিছু একটা ভুল হয়েছে। আবার চেষ্টা করুন।":"Something went wrong. Please try again.",
"স্বাগতম, ":"Welcome, ","আমার অর্ডার":"My orders","এখনও কোনো অর্ডার নেই।":"You have no orders yet.","যাচাই বাকি":"Not verified","যাচাই করা":"Verified","লগআউট হয়েছে":"Logged out","লগআউট":"Log out",
"নম্বর কপি হয়েছে":"Number copied","নম্বর সিলেক্ট হয়েছে, কপি করুন":"Number selected, please copy it",
"এই ভিউতে ডাউনলোড চালু নেই। QR স্ক্রিনশট নিন।":"Downloads are not available in this view. Take a screenshot of the QR.",
"লাইভ ডেটা এখনও পাওয়া যায়নি। কিছুক্ষণ পরে দেখুন।":"Live data is not available yet. Please check again shortly."
};
Object.assign(EN,{'ডিফল্ট সাজানো':'Default order','নতুন আগে':'Newest first','দাম: কম থেকে বেশি':'Price: low to high','দাম: বেশি থেকে কম':'Price: high to low','ছাড়':'off','হোয়াটসঅ্যাপে জিজ্ঞাসা করুন':'Ask on WhatsApp','এর পণ্য কিনলে ডেলিভারি ফ্রি!':'more to get free delivery!','আর ':'Add ','অভিনন্দন! এই অর্ডারে ডেলিভারি ফ্রি।':'Great! Delivery is free on this order.','একটু অপেক্ষা করুন। আপনার আগের অর্ডার এইমাত্র পাঠানো হয়েছে।':'Please wait a moment. Your previous order was just sent.','এক ঘণ্টায় অনেক বেশি অর্ডার করা হয়েছে। পরে চেষ্টা করুন বা হোয়াটসঅ্যাপে জানান।':'Too many orders in one hour. Please try later or tell us on WhatsApp.','আমাদের টিম':'Our team','টিমের ছবি যোগ করুন':'Add team photos','আরও যোগ করুন':'Add more','নাম':'Name','হিরো ছবি':'Hero image','টিম সম্পাদনা':'Edit team','হোয়াটসঅ্যাপ:':'WhatsApp:','পণ্য খুঁজুন':'Search products','কোনো পণ্য পাওয়া যায়নি।':'No products found.','দ্রুত লিংক':'Quick links','যোগাযোগ':'Contact','পছন্দের ভাইরাল পণ্য, সারা বাংলাদেশে হোম ডেলিভারি।':'Viral products you love, home delivery across Bangladesh.','উপরে যান':'Back to top','হোয়াটসঅ্যাপে মেসেজ করুন':'Message on WhatsApp','সারা বাংলাদেশে ডেলিভারি':'Delivery all over Bangladesh'});
let ENKEYS=null;
const HAS_BN=/[ঀ-৿]/;
function trs(v){
  if(LANG!=='en'||!v||!HAS_BN.test(v))return v;
  if(!ENKEYS)ENKEYS=Object.keys(EN).sort((a,b)=>b.length-a.length);
  let o=v;for(const k of ENKEYS){if(o.includes(k))o=o.split(k).join(EN[k])}return o;
}
function trEl(el){
  ['placeholder','aria-label','alt','title'].forEach(a=>{const v=el.getAttribute&&el.getAttribute(a);if(v&&HAS_BN.test(v)){const t=trs(v);if(t!==v)el.setAttribute(a,t)}});
}
function trDom(root){
  if(LANG!=='en'||!root||root.nodeType!==1)return;
  if(root.closest('[translate=no]'))return;
  trEl(root);root.querySelectorAll('[placeholder],[aria-label],[alt],[title]').forEach(el=>{if(!el.closest('[translate=no]'))trEl(el)});
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),ns=[];while(w.nextNode())ns.push(w.currentNode);
  for(const n of ns){const p=n.parentElement;if(!p||/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName)||p.closest('[translate=no]'))continue;const v=n.nodeValue;if(HAS_BN.test(v)){const t=trs(v);if(t!==v)n.nodeValue=t}}
}
new MutationObserver(ms=>{
  if(LANG!=='en')return;
  for(const m of ms)for(const n of m.addedNodes){
    if(n.nodeType===3){const p=n.parentElement;if(p&&!p.closest('[translate=no]')&&!(layerKind==='wide'&&p.closest('#sheet'))){const t=trs(n.nodeValue);if(t!==n.nodeValue)n.nodeValue=t}}
    else if(n.nodeType===1){if(layerKind==='wide'&&n.closest('#sheet'))continue;trDom(n)}
  }
}).observe(document.body,{childList:true,subtree:true});
const lx=(o,k)=>(LANG==='en'&&o&&o[k+'En'])?o[k+'En']:(o&&o[k])||'';

/* ---------- defaults ---------- */
const DEFAULTS={
  shopName:'ভাইরাল বাজার',shopNameEn:'Viral Bazar',
  tagline:'আপনার পছন্দের ভাইরাল পণ্য এক জায়গায়',
  announcement:'',announcementEn:'',
  whatsapp:'01325252615',
  hero:{title:'ভাইরাল পণ্য, এখন হাতের নাগালে',sub:'পছন্দের পণ্য বেছে নিন, সহজে ও নিরাপদে অর্ডার করুন।',cta:'এখনই অর্ডার করুন',titleEn:'Viral products, now within reach',subEn:'Pick your favourite products and order easily and safely.',ctaEn:'Order now',desktop:'',mobile:''},
  team:[],
  social:[{id:'fb1',label:'ভাইরাল বাজার ফেসবুক পেজ',labelEn:'Viral Bazar Facebook Page',url:'https://www.facebook.com/share/1FdVyRBbYb/'}],
  integrations:{metaPixel:'',tiktokPixel:'',ga4:'',sheetsWebhook:'',telegram:''},
  categories:[{id:'c1',name:'ইলেকট্রনিক্স',nameEn:'Electronics'},{id:'c2',name:'হোম ও কিচেন',nameEn:'Home & Kitchen'}],
  delivery:{charge:130,free:false,freeMin:0},
  credit:{dev:'MD HASAN MAHMUD',founder:'MD SHAMIM HAWLADAR'}
};
const str=(v,n)=>typeof v==='string'?v.slice(0,n):'';
function cleanSettings(x){
  const d=DEFAULTS,o=merge(d,x&&typeof x==='object'?x:{}),h=o.hero||{},i=o.integrations||{},c=o.credit||{};
  o.shopName=str(o.shopName,60)||d.shopName;o.shopNameEn=str(o.shopNameEn,60);o.tagline=str(o.tagline,120);o.announcement=str(o.announcement,160);o.announcementEn=str(o.announcementEn,160);o.whatsapp=str(o.whatsapp,20);
  o.hero={title:str(h.title,100),sub:str(h.sub,260),cta:str(h.cta,30),titleEn:str(h.titleEn,100),subEn:str(h.subEn,260),ctaEn:str(h.ctaEn,30),desktop:safeImg(h.desktop)?h.desktop:'',mobile:safeImg(h.mobile)?h.mobile:''};
  o.team=(Array.isArray(o.team)?o.team:[]).slice(0,12).map(m=>({id:str(m&&m.id,20)||uid(),name:str(m&&m.name,60),nameEn:str(m&&m.nameEn,60),role:str(m&&m.role,60),roleEn:str(m&&m.roleEn,60),photo:safeImg(m&&m.photo)?m.photo:''}));
  o.social=(Array.isArray(o.social)?o.social:[]).slice(0,12).map(l=>({id:str(l&&l.id,20)||uid(),label:str(l&&l.label,60),labelEn:str(l&&l.labelEn,60),url:str(l&&l.url,300)}));
  o.categories=(Array.isArray(o.categories)?o.categories:[]).slice(0,30).map(k=>({id:str(k&&k.id,20)||uid(),name:str(k&&k.name,40),nameEn:str(k&&k.nameEn,40)}));
  o.integrations={metaPixel:str(i.metaPixel,40),tiktokPixel:str(i.tiktokPixel,40),ga4:str(i.ga4,40),sheetsWebhook:str(i.sheetsWebhook,300),telegram:str(i.telegram,60)};
  o.credit={dev:str(c.dev,80),founder:str(c.founder,80)};
  const dv=o.delivery||{};o.delivery={charge:Math.min(100000,Math.max(0,Math.round(+dv.charge)||0)),free:dv.free===true,freeMin:Math.min(10000000,Math.max(0,Math.round(+dv.freeMin)||0))};
  return o;
}
function cleanProduct(p){
  const n=v=>Math.min(1e7,Math.max(0,+v||0));
  return {id:str(p.id,40),category:str(p.category,20),name:str(p.name,80),nameEn:str(p.nameEn,80),price:n(p.price),oldPrice:n(p.oldPrice),desc:str(p.desc,200),descEn:str(p.descEn,200),image:safeImg(p.image)?p.image:'',active:p.active!==false,soldOut:p.soldOut===true,createdAt:+p.createdAt||0};
}
const SAMPLES=[
  {id:'s1',category:'c1',name:'ওয়্যারলেস ইয়ারবাড',nameEn:'Wireless Earbuds',price:1250,oldPrice:1650,desc:'নমুনা পণ্য।',descEn:'Sample product.',image:'',active:true,sample:true},
  {id:'s2',category:'c1',name:'স্মার্ট ফিটনেস ওয়াচ',nameEn:'Smart Fitness Watch',price:2190,oldPrice:2800,desc:'নমুনা পণ্য।',descEn:'Sample product.',image:'',active:true,sample:true},
  {id:'s3',category:'c2',name:'পোর্টেবল ব্লেন্ডার',nameEn:'Portable Blender',price:1450,oldPrice:0,desc:'নমুনা পণ্য।',descEn:'Sample product.',image:'',active:true,sample:true},
  {id:'s4',category:'c2',name:'মিনি কিচেন চপার',nameEn:'Mini Kitchen Chopper',price:690,oldPrice:850,desc:'নমুনা পণ্য।',descEn:'Sample product.',image:'',active:true,sample:true}
];
const STATUSES=['নতুন','কনফার্মড','শিপড','ডেলিভারড','বাতিল'];

/* ---------- state ---------- */
const S={settings:clone(DEFAULTS),products:[],orders:[],events:[]};
let db=null,assets=null,dl=null,userCap=null,isAdmin=false,platformAdmin=false,platformUid=null;
let cart=lsGet('vb_cart',[]);
let accounts=lsGet('vb_accounts',[]);
let me=null;
{const sr=lsGet('vb_session',null);const sv=sr&&(typeof sr==='string'?sr:(Date.now()-sr.t<7*864e5?sr.id:null));if(sv){me=accounts.find(a=>a.id===sv)||null;if(me)lsSet('vb_session',{id:me.id,t:Date.now()})}}
let shopSort='def',qvQty=1,restoreData=null,dirtyUntil=0,adminTab='dash',layerKind='',shopCat='all',adminCat='all',menuOpen=false;
const ADMIN_ACTS=new Set(['adminlock','admin','atab','clearimg','socadd','socdel','tmadd','tmdel','tmmove','bkdl','restoredo','pubdl','padd','psamples','pdel','pedit','pnew','pstock','pvis','pdelask','pdel2','csv','acat','catadd','catdel']);

const isVerified=()=>!!(me&&me.verifiedEmail&&me.verifiedPhone);
let booting=true,dbMode=false;
const prods=()=>booting?[]:(S.products.length||dbMode?S.products:SAMPLES).filter(p=>isAdmin||p.active!==false);
const waLink=(text)=>`https://wa.me/${waNum(S.settings.whatsapp)}${text?'?text='+encodeURIComponent(text):''}`;

/* ---------- tracking (ready for Meta/TikTok/GA when the real site has them) ---------- */
function track(name,data){
  const ev={name,data:data||{},t:new Date()};S.events.unshift(ev);S.events=S.events.slice(0,30);
  try{(window.dataLayer=window.dataLayer||[]).push({event:name,...ev.data})}catch(e){}
  try{if(window.fbq)window.fbq('track',name,ev.data);if(window.ttq)window.ttq.track(name,ev.data);if(window.gtag)window.gtag('event',name,ev.data)}catch(e){}
  if(layerKind==='wide'&&adminTab==='integrations')renderAdminBody();
}

/* ---------- persistence ---------- */
let wq=Promise.resolve(),stmr;
function setSaved(t){const el=$('#savebar');if(el)el.textContent=t}
function commitSettings(){
  if(!isAdmin)return;
  dirtyUntil=Date.now()+3500;clearTimeout(stmr);setSaved('সংরক্ষণ হচ্ছে…');
  stmr=setTimeout(()=>{wq=wq.then(async()=>{
    try{if(db)await db.doc('site/settings').set(clone(S.settings));else persistLocal();setSaved('সংরক্ষিত। সাইটে এখনই দেখা যাচ্ছে।')}
    catch(e){setSaved('সংরক্ষণ হয়নি ('+(e&&e.code||'error')+')')}
  })},450);
}
function persistLocal(){const B=window.__VB_STATIC;if(B)lsSet('vb_static_edit',{v:B.v,settings:S.settings,products:S.products});else{lsSet('vb_settings',S.settings);lsSet('vb_products',S.products)}}
async function saveProduct(p){
  if(!isAdmin)return;
  const i=S.products.findIndex(x=>x.id===p.id);if(i<0)S.products.push(p);else S.products[i]=p;
  renderProducts();
  try{if(db)await db.collection('products').doc(p.id).set(clone(p));else persistLocal();setSaved('পণ্য সংরক্ষিত')}catch(e){toast('পণ্য সংরক্ষণ হয়নি')}
}
async function deleteProduct(id){
  if(!isAdmin)return;
  S.products=S.products.filter(p=>p.id!==id);renderProducts();
  try{if(db)await db.collection('products').doc(id).delete();else persistLocal()}catch(e){toast('মুছতে সমস্যা হয়েছে')}
}

/* ---------- render: public site ---------- */
function renderSite(){
  const s=S.settings;
  document.title=lx(s,'shopName')||'ভাইরাল বাজার';
  const an=$('#announce');const ann=lx(s,'announcement');an.hidden=!ann;an.textContent=ann;
  renderHero();renderTrust();renderProducts();renderFollow();renderContact();renderFooter();renderAccountBtn();renderCartN();polish();
}
function teamHtml(){
  const T=S.settings.team||[];if(!T.length&&!isAdmin)return '';
  const card=m=>`<figure class="tm"><div class="tp">${m.photo?`<img src="${esc(m.photo)}" alt="${esc(lx(m,'name'))}" loading="lazy">`:`<span translate="no">${esc((lx(m,'name')||'?').trim().charAt(0))}</span>`}</div><figcaption><b translate="no">${esc(lx(m,'name')||'নাম')}</b><span translate="no">${esc(lx(m,'role'))}</span></figcaption></figure>`;
  const nav=T.length>2?`<span class="tnav"><button data-act="tmscroll" data-d="-1" aria-label="আগের">‹</button><button data-act="tmscroll" data-d="1" aria-label="পরের">›</button></span>`:'';
  const add=isAdmin?`<button class="tm tadd" data-act="admin" data-tab="team"><div class="tp"><span>+</span></div><figcaption><b>${T.length?'আরও যোগ করুন':'টিমের ছবি যোগ করুন'}</b></figcaption></button>`:'';
  return `<aside class="team" aria-label="আমাদের টিম"><div class="team-h"><b>আমাদের টিম</b>${nav}</div><div class="tscroll" tabindex="0">${T.map(card).join('')}${add}</div></aside>`;
}
function renderHero(){
  $('#hero').setAttribute('aria-label',trs('হিরো'));
  const h=S.settings.hero,d=safeImg(h.desktop),m=safeImg(h.mobile),any=d||m;
  const pic=any?`<picture>${d?`<source media="(min-width:760px)" srcset="${esc(d)}">`:''}<img class="bg" src="${esc(m||d)}" alt="${esc(lx(S.settings,'shopName'))} হিরো ছবি" fetchpriority="high"></picture>`:'';
  $('#hero').innerHTML=`<div class="hero-card${(S.settings.team||[]).length||isAdmin?' has-team':''}">${isAdmin?`<div class="hero-empty">${editPill('hero','হিরো ছবি')}${editPill('team','টিম সম্পাদনা')}</div>`:''}${pic}
    <div class="hero-in"><div class="hero-copy"><span class="kick"><i></i>${esc(deliveryNote()||'সারা বাংলাদেশে ডেলিভারি')}</span><h1 translate="no">${esc(lx(h,'title'))}</h1><p translate="no">${esc(lx(h,'sub'))}</p>
    <div class="hero-cta"><button class="btn btn-primary" translate="no" data-go="products">${esc(lx(h,'cta')||'অর্ডার করুন')}</button><a class="btn btn-ghost" href="${esc(waLink(''))}" target="_blank" rel="noopener">হোয়াটসঅ্যাপে কথা বলুন</a></div></div>${teamHtml()}</div></div>`;
}
function renderTrust(){
  const ic=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  $('#trust').innerHTML=[
    [ic('<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.500-7-10V6z"/><path d="M9 12l2 2 4-4"/>'),'সহজ অর্ডার','লগইন ছাড়াই নাম, নম্বর ও ঠিকানা দিয়ে অর্ডার করুন।'],
    [ic('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>'),'পছন্দের পণ্য','ছবি দেখে পছন্দ করুন, কার্টে যোগ করুন।'],
    [ic('<path d="M4 5h16v11H9l-5 4z"/>'),'সরাসরি হোয়াটসঅ্যাপ','অর্ডারের পর বা আগে সরাসরি কথা বলুন।']
  ].map(x=>`<div class="rv">${x[0]}<p><b>${x[1]}</b><span>${x[2]}</span></p></div>`).join('');
}
let shopQ='',edId='';
const pen='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9M16.500 3.500a2.100 2.100 0 013 3L7 19l-4 1 1-4z"/></svg>';
const editPill=(tab,label)=>isAdmin?`<button class="epill" data-act="admin" data-tab="${tab}">${pen}${label}</button>`:'';
function renderProducts(){
  const cats=S.settings.categories||[],all=prods(),sample=!booting&&!dbMode&&!S.products.length;
  const used=cats.filter(c=>c.name&&all.some(p=>p.category===c.id));
  if(shopCat!=='all'&&!used.some(c=>c.id===shopCat))shopCat='all';
  const list=all.filter(p=>shopCat==='all'||p.category===shopCat);
  if(shopSort==='lo')list.sort((a,b)=>(+a.price||0)-(+b.price||0));else if(shopSort==='hi')list.sort((a,b)=>(+b.price||0)-(+a.price||0));else if(shopSort==='new')list.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  $('#products').innerHTML=`<div class="sec-head"><div><h2>আমাদের পণ্য</h2><p>${sample?'নমুনা পণ্য দেখানো হচ্ছে।':'পছন্দের পণ্য কার্টে যোগ করুন।'} ${deliveryNote()}</p></div>
  ${isAdmin?`<div class="abar"><b>অ্যাডমিন মোড চালু</b><button class="btn btn-sm btn-primary" data-act="pnew">+ নতুন পণ্য</button><button class="btn btn-sm" data-act="admin" data-tab="categories">ক্যাটাগরি</button><button class="btn btn-sm" data-act="admin" data-tab="products">সব পণ্য</button><button class="btn btn-sm" data-act="admin" data-tab="orders">অর্ডার</button></div>`:''}<label class="sbox"><span class="sr">পণ্য খুঁজুন</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.500-3.500"/></svg><input type="search" id="q" value="${esc(shopQ)}" placeholder="পণ্য খুঁজুন" autocomplete="off"></label>
  <label class="ssel"><span class="sr">সাজান</span><select id="sortsel">${[['def','ডিফল্ট সাজানো'],['new','নতুন আগে'],['lo','দাম: কম থেকে বেশি'],['hi','দাম: বেশি থেকে কম']].map(o=>`<option value="${o[0]}"${o[0]===shopSort?' selected':''}>${o[1]}</option>`).join('')}</select></label></div>
  ${used.length?`<div class="chips" role="group" aria-label="ক্যাটাগরি">${[{id:'all',name:'সব পণ্য'},...used].map(c=>`<button class="chip" aria-pressed="${c.id===shopCat}" data-act="cat" data-id="${esc(c.id)}">${c.id==='all'?esc(c.name):`<span translate="no">${esc(lx(c,'name'))}</span>`}</button>`).join('')}</div>`:''}
  ${booting?`<div class="grid" aria-busy="true">${'<div class="card sk"><div class="ph"></div><div class="bd"><i></i><i class="s"></i><i class="b"></i></div></div>'.repeat(8)}</div>`:list.length?`<div class="grid">${list.map(p=>{const im=safeImg(p.image);return `<article class="card rv${p.soldOut?' so':''}">
    <div class="ph">${isAdmin&&S.products.some(x=>x.id===p.id)?`<div class="ad"><button data-act="pedit" data-id="${esc(p.id)}">${pen}সম্পাদনা</button><button data-act="pstock" data-id="${esc(p.id)}">${p.soldOut?'স্টকে আনুন':'স্টক আউট'}</button><button data-act="pvis" data-id="${esc(p.id)}">${p.active===false?'দেখান':'লুকান'}</button></div>`:''}${p.active===false?'<span class="tag so-tag">লুকানো</span>':''}${+p.oldPrice>+p.price&&+p.price>0&&!p.soldOut?`<span class="tag off">-${bn.format(Math.round((1-p.price/p.oldPrice)*100))}%</span>`:''}${p.soldOut?'<span class="tag so-tag">স্টক আউট</span>':p.sample?'<span class="tag">নমুনা</span>':''}${im?`<img translate="no" class="qvt" data-act="qv" data-id="${esc(p.id)}" src="${esc(im)}" alt="${esc(lx(p,'name'))}" loading="lazy">`:`<span translate="no">${esc((lx(p,'name')||'?').trim().charAt(0))}</span>`}</div>
    <div class="bd"><h3 translate="no" class="qvt" data-act="qv" data-id="${esc(p.id)}" data-q="${esc((p.name||'')+' '+(p.nameEn||'')+' '+(p.desc||'')).toLowerCase()}">${esc(lx(p,'name'))}</h3><p class="ds" translate="no">${esc(lx(p,'desc'))}</p>
    ${+p.price>0?`<div class="price"><b>${fmt(p.price)}</b>${+p.oldPrice>+p.price?`<s>${fmt(p.oldPrice)}</s>`:''}</div>`:'<div class="price"><b style="font-size:.95rem">দাম জানতে মেসেজ করুন</b></div>'}
    ${p.soldOut?'<button class="btn" disabled>স্টক আউট</button>':`<div class="btns"><button class="btn btn-primary" data-act="buy" data-id="${esc(p.id)}">অর্ডার নাও</button><button class="btn" data-act="add" data-id="${esc(p.id)}">কার্টে যোগ করুন</button></div>`}</div></article>`}).join('')}</div>`:'<div class="empty">এই ক্যাটাগরিতে এখন কোনো পণ্য নেই।</div>'}
  <div class="empty" id="noq" hidden>কোনো পণ্য পাওয়া যায়নি।</div>`;
polish();
}
function renderFollow(){
  const links=(S.settings.social||[]).filter(l=>safeUrl(l.url));
  $('#follow').innerHTML=`<div class="sec-head"><div><h2>আমাদের ফেসবুকে থাকুন</h2><p>QR কোড স্ক্যান করুন অথবা বাটনে ক্লিক করুন।</p></div>${editPill('social','লিংক সম্পাদনা')}</div>
  <div class="follow">${links.length?links.map(l=>`<div class="fcard rv"><div class="qr">${window.qrSvg?window.qrSvg(l.url,4,2):''}</div>
    <div><h3 translate="no">${esc(lx(l,'label')||'Facebook')}</h3><p translate="no">${esc(l.url)}</p>
    <div class="row"><a class="btn btn-primary btn-sm" href="${esc(l.url)}" target="_blank" rel="noopener">ফেসবুকে যান</a><button class="btn btn-sm" data-act="qrdl" data-id="${esc(l.id)}">QR সেভ করুন</button></div></div></div>`).join(''):'<div class="empty">কোনো লিংক যোগ করা হয়নি।</div>'}</div>`;
}
function renderContact(){
  const num=S.settings.whatsapp;
  $('#contact').innerHTML=`<div class="contact"><div><h2>যোগাযোগ করুন</h2>${editPill('general','নম্বর ও তথ্য সম্পাদনা')}<p>প্রশ্ন বা অর্ডার নিয়ে সাহায্য লাগলে হোয়াটসঅ্যাপে লিখুন।</p>
  <div class="numrow"><span id="numTxt">${esc(num)}</span><button class="btn btn-sm" data-act="copynum">কপি</button></div></div>
  <div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn btn-wa" href="${esc(waLink(''))}" target="_blank" rel="noopener">হোয়াটসঅ্যাপে মেসেজ</a><a class="btn" href="tel:${esc(waNum(num).replace(/^88/,'+88'))}">কল করুন</a></div></div>`;
}
function renderAccountBtn(){renderMenu()}
function renderFooter(){
  const s=S.settings,c=s.credit||{},nm=esc(lx(s,'shopName')||'ভাইরাল বাজার');
  $('#foot').innerHTML=`<div class="wrap"><div class="fgrid"><div><h4 translate="no">${nm}</h4><p>পছন্দের ভাইরাল পণ্য, সারা বাংলাদেশে হোম ডেলিভারি।</p></div>
  <div><h4>দ্রুত লিংক</h4><a href="#" data-go="products">পণ্য</a><a href="#" data-go="follow">ফেসবুক ও QR</a><a href="#" data-go="contact">যোগাযোগ</a></div>
  <div><h4>যোগাযোগ</h4><a href="${esc(waLink(''))}" target="_blank" rel="noopener">হোয়াটসঅ্যাপ: <span translate="no">${esc(s.whatsapp||'')}</span></a></div></div>
  <div class="fbase"><div>© <span translate="no">${nm}</span></div><div class="credit">${c.dev?`<span>ওয়েবসাইট ডিজাইন অ্যান্ড ডেভেলপড বাই <b translate="no">${esc(c.dev)}</b></span>`:''}${c.founder?`<span>ফাউন্ডার: <b translate="no">${esc(c.founder)}</b></span>`:''}</div></div></div>`;
}
function renderMenu(){
  const m=$('#menu');if(!m)return;
  const it=(a,l)=>`<button class="mi" role="menuitem" ${a}>${l}</button>`;
  let h=it('data-go="products"','পণ্য')+it('data-go="follow"','ফেসবুক ও QR')+it('data-go="contact"','যোগাযোগ');
  h+='<hr>'+it('data-act="adminentry"','অ্যাডমিন প্যানেল'+(isAdmin?'':' <small>পাসওয়ার্ড</small>'));
  m.innerHTML=h;
}
function toggleMenu(){if(menuOpen){closeMenu();return}menuOpen=true;$('#menu').hidden=false;$('#btnMenu').setAttribute('aria-expanded','true')}
function closeMenu(){menuOpen=false;const m=$('#menu');if(m)m.hidden=true;const b=$('#btnMenu');if(b)b.setAttribute('aria-expanded','false')}
let lastN=-1;
function renderCartN(){const n=cart.reduce((a,c)=>a+c.qty,0),b=$('#cartN');b.textContent=bn.format(n);if(lastN>=0&&n>lastN){b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump')}lastN=n}

/* ---------- header & language ---------- */
function renderHeader(){
  menuOpen=false;
  $('#top').innerHTML=`<div class="wrap bar">
    <a class="brand" href="#" data-act="home" aria-label="ভাইরাল বাজার"><span class="logo-chip"><img src="data:image/jpeg;base64,/9j/4AAQSkZJRgABAgAB2wHcAAD//gAQTGF2YzYwLjMxLjEwMgD/2wBDAAgICAkICQsLCwsLCw0MDQ0NDQ0NDQ0NDQ0ODg4REREODg4NDQ4OEBARERITEhERERETExQUFBgYFxccHB0iIin/xADMAAABBAMBAAAAAAAAAAAAAAAABQYBBwQCCAMBAAIDAQEBAAAAAAAAAAAAAAABBAMCBQYHEAACAQMBBAYECQcICQMCBgMBAgMABBEFEiExBiIHURNBYYEyFHFSgqGRQnKysSNzYhWiwZIzwpPSg1MkQ9MXY5TD0UWEFkTwJVY0VeGVs4VG1FR08REAAQMCBAIHBQUECQUBAQAAAQACAwQREgUxIUFRcQYTYYEiMrGh0ZEUckIjwVIVgkSS0uEW8EMzU+JUk6JihMIklP/AABEIAL4BpAMBIgACEQADEQD/2gAMAwEAAhEDEQA/ALlqamir1GUUVNFCEUUUUIRRU0UIUUVNFCFFTRU0JqKmpxRQmooqcUUIUVNTUjiM0ISLquv6RouwL27jheT1IgGkmfzWKINIR54xXjpnM+i6tObe2ux7RjPs80ctvMR2rHOiMw+rmq65fvkj1zmK/uEWS+i1A2+0294LQbSoIs+qpK7JI7APGndrlqnMtkDH+HeQYmsrgYEsUydJQH9YK3BhnFQn1bWSYCp8dBJJEJBodr8ulPbFRSZompjWNMt7vGy7qUnT+znjOxKnocHHlilSpgNxdQXAtcQdQbKAMmkebmLQbeUwy6rp8cgbZKNcRbQbsI2tx99N7nnUbqG1s9LspO6u9XuRaq6nDxQf40q9mAQM8QCcVkWVhy/pVn7FHp1s8eNlu9ijlkm7WldlLMzcTvwOAxVE1QyG1zqr4KaSe+EE2TwBV1DKwZWGVZSCrA8CCNxFTVa9X84j1DmHTLdnawsbpTaB2Ld1tlw8Sk/RBXcPT41ZhFXNOIA81S5uEkHgtKK2qK0sqKKmihC1oraooSWtFTijFCFFFTRQkorQ1vWtMIWlTU4qaLoUYoqaKLoWtRW1FO6FrU0VNF0lFFTUU0KDWtbGtaELWipoppIxRiiihFlkVNFTVa2oqK2qMUIUVNFTQhRRU1NCFrU1NFCaitqKmhCipoopIUVNFFCEUVNGKEKkebbM6BzZbakpC2urj2W644WUgDbbHxJAe1Wp16NHLG7d7JjZYrsjIAIPnvrM6w9GOr8vXKoMy249pixx2ot5A8ym0KZeka77bY2d3kl5EVJgOPfR9Bz8bAb41cnMWYcMltNiu/k8hkEkF/ULjpTv0qT9EcyXliTi21dTf2fwVukAW6hXzYYlx2U+8VW+uwXF7pSXsStHdaW4v7Y8GZoRmSI+OzJHkHzApZ1zmaG25VfWLY//AFNunsi8T31x0UXHajZz9U1MpJu0i6Fza2AxTEc01bZ35h5u1HUU322kRnT7Qk9Brh89864zwBf0FaztRu206Ge4lHRjRpCQQR0RnHb5cK9dIsl5d0a0sSD32z3ty3i1xL0pCSeOzuT3LTM55upH09LaFtqS8njtwBxOTkj0kKD765k7vqKlrRzAXao2mko3yED0k+PBOjqqtZE0ie8k9e/uZZ2J4kA7A/WDn01aVJOh6emmadbWqDCwxRxj4qgE+k7/AE0r13ALBeZJuSea1orbFRimkoqKmpoQtaK2qKaFrRW1RQhRUVtWtCFrUVtUUJIoqaihJFRU0UIWtRU0UIRRRRQhRRU0UwhaUVNFaQtKK3qKElpRU0U0LJoqamq1tRijFTRQhRRU1NCFFFTRQhRRU0UkIqaKr3mfnKbTZHs7SF0mG5p5kKqPOFWHT+sej5GqpZWQtxO0U2hoJ8xnEMIBceZAAHMp9tcwJMkDSxrLICUiLAOwHEheJrIrmSS6uJZ/aHlkaba2u9LHb2hwIbiMeGOFWvyvzot7sWeoMEn9WOc4Czdiv4LJ2Hg3vqJBmDJX4SMP6e/pXoM06p1NBTtmjd29h+KALFveBxarBd1jVnYhVUFmY8AAMkn3VW191gR+3QRWSA24mQTzON8ibWG7tfAY37R3nsqy+NUvzjywdLmN5bJ/dZm6Sj/AkPh5I30ew7q3WvmYwOj0B83Oyi9XIMuqal0VX6nNIhubMxEce/krq3HeOB3j3UCm9yrqH6R0W1kJy8a9xJ27UW7f71waUdS1ew0a2e5vZ44I41LdJgHfH0Y19Z2bgABxqUx4exrhxAK4lRA6nnkidqx5afAr1v5ba3tne5lihixgvK6onuyxA39lc9cu3Nnp2t6hpcU8U0BnaazkRtpWBG9FPwtjG7tQ1YHKttecwTSa9q8LM0z502KQB4rW0+i0ce8K7+LkbRAz41lc5ctaVdxx30g9luIXXZuoFw437u8VR0wD27x21BqZmvD2EG36u9TKNjopY3tIv+nuSjpt9G0giffndjyPEfNTJsuW9ZS8s9Nu4gNG0m+ubyGXbDC4yQ9vFs52gELHO7G9x4U+YLSztztqAW45zu/9e+lL2pJosPg53YqDBKYmubcXI2XSq4WzyNe1rrA+bZIt5dq21tYYcTnBqtdPhOt87W8IXEOnK1ywA6PekAqf3mj/AHaf1/Yrk927b95U7x8/EUj9VNoJY9Wv36U0t88TP+bGoYAeWXPzCrKBmKZznfdHtSzSQMpmMZcB538FbarsgDsFTuHHdXsVPZTF571o6TpRiQ4nvCYUxxWPH4j/ADdEebV13vEbC48AuJS07qqeOFur3AX5DiU1358uIdZnkX8ax2u7WHh0E3d6h8HbeewjAq1LG9g1K1juYCTHIMrkFT5gg+IO7sql+UOVn1h1u7pClkp6IO5rhh4L/qx9JvHgKu+NVjRURQqqAqqowFA4ADsqJR9uQ5zz5Sbgcd/yXe6xDLInRQ0rfxY2hsr2+g2HHm7mVvWPcXNvaqrTyxwhmCKZGCgseCjPjWFrGtWeiWxnuG3nIjiHryt2KOztbgKorWdZu9cuDNcN0RujiH8OJewDxPax3mtVVY2nFvU7ly6VRk2QT5s7ESYoRe8ltTyYDr3roiiqY5b5wutOZLW6El1bkhUxlpovqeLr+bx7KudSGVWGcMARkEHBHiDvB8jVtPUMqG3b4jkoea5TPlU3Zy2cHbse3Rw6NR4qKKmipC5SitTW1RTQtKnFTRQkoqK2ooQtaitqKELWtThQSSABxJOAPeaxdQv7fTLaS5uH2Y0HpY+CqPFj4Cqj1HVb3mCKa7upWstLhONhN5kbwRRkd7KfEnoLUeaobFtbE46N/MngF1ctymSuvI5whhabOkcL3P6WNG7ndysO85t0SyJVroSsOKwqZf1h0PlrBTnvQ2OCblPNoTj9Uk/JVbaVy1NzC3f/AIlhYjKxBDt3Nxg+ttN0F82ChfAA07peQ7SO2Kxtcq3hJLJ3vhwYbK9H3cKj46x7cTezty338V1HU+QU8vYS/Vk8ZMTbA97Re3vT/sdTsdTXatLiObHFVPTX6yHDD5qzsVzBcrqeg6h+EZVaJmyI2xJGUGSYj4gr0gN4I8Ku/k/mlOYrQrKVF3Cql9ncs0Z3CZB4b+jIv0W8iKugqDJYOFj3aG3DuK5+Z5W2kc4xPL2ixIdbEGu9LgRs5h5p31FbVFS1xVFRU0Uwha1FbUVpJZNFFTVa2ooqanFCFrRW1FJNRRU0UJqKmiikhTWJeWVpqEXdXUEc6djjOPNTxB8waxdS1RdMUMbS/usgn+6W7T49+CMGq81PrUt9PJB0TVVI8blBbA/OHNI2Ox3C0xz2ODmEtI0INivbV+r4Hak0yXB49xMd3uSX+kPTVZX9pdaZL3V5by27+G2vRbzRxlW96mnGvXTL3y50iIQ/SAuXMuPImML6CtPay6weTuYofZ7xhb7e4w38YEefKUbUXp2lNQJaGF+7PIe7RepoetVfTgMntUM083rt08fFI/KPPQjKWGqSZTIWC7beV7EnPweyTw+l21bs8EN1A8UirLFKpVl4qysP/WCKqrV+ri1u4/adFuEAbeIXcSQt+SmXOPc2R50naDzLqXKUy6brcMyWpOI3cEmDzjYZEkPaASV8OytRvki8kou3QO4eKj1cFNXE1NC7BJ6nQ+l19bs7+hZOpX1x1d2uqRpmRLhVk02RhlRMW2CH8NqNTtEH1tkdtNJtPgsrGK7vwdR1K7USSS3OJ1iaVBIEVJNqMBFZcnZJLHdgCrc5y0peZuW7mG3ZZWZFubVlIId4+kApGfXXK+mqVhvDqekW0+/bi7u0uVPFJ4U2Y38hNCB8dGrFSHQwfhnYG/QFblLocyzVn1bRicAHX0e9vE95HvT/ANO5mvLW2gzsd0yBYWHRUd2AGixwV08F8VIIpzWXM8N7LsOVAVRljjDHyqqtNmhKSWNycW9yV6XAwTL6kynwx6r9qnyry1RL7RChlh72Jy4SVWKudg4ZSN6l1PkNoYbga57C57btd9oHmunmdFHSVLmSRgNdcxSNFrtPDpGity9htL8sbe4ME2yRlMGNj4badvmuDWDEt1JcCFYXHdevnAH5pznGG7aYmj3uHSWFzKjNxDYwexweBHiONWxaO80Wdrc3wWwR5ZrOHG7zC3QoTiaePyHE06Yt7dCwZLeUowdlzg5wvb5ns7arHlGLmGHT5rOO5OlWTXs5FxFD3t/evuVo7VWOyEQJ05tyrn1qtW6lghhlaVm7pOi4By8jt6sMZ+G/j8EbzVaatrk0zvHEQmV7t2j3Kka8LaD4MS/SI3yNvNSI5BStc4/e0HFKDLpc3kaxo8rD5naDfgi9stFjdhcXWrXMw4yNq7vMD/VwNAD5bRxWBp+njUOaNL0+8ub69tZbV7mAXUm3MsQ22ETsPolkOSOIxWmlWUV3K73D91aWqGe7l8EhTeQPz39VB4k07eQbaXXtYveZ54u5hINlpsPgkCAISPJVATPi5epFK6Spu5/ovsOaM5gpclcyKlcfqMP4kl/QCNAN7E+xWukaRIqIoRVAVVUYVQOAAHACm7zHzNZ8u2+1IRLcOD3NuD0m/Of4MY8T48BWNzVzbb6CncQAXN/JujgXpCPPB5Au/wCqg3t7qr3T+Rtb5huGvtXme2Ep2m2htXLjwAT1YlA3ANwH0alSSu9EYu7nwauTR0UZtUVjsEWoafXL0DWyaV3qt9rl53sxkuJ5DhI0UkKPBI0GcKP/APtPjReQtQvQsl8fYojv2NzTsPd6qfGyfKnEdV5L5HjMYngE4GGWL+83jnsdlzse5igpn3HXUi3OLfStu3HjLPsTN5gIrIvuy3vqM2hYTilOMney61R1onEYhomiCNowh1he3cOHtVuaZoGmaQB7NbqH8ZX6cp+MeHxcCliq90TrFtNaIA0nWIyfpR2zXMX78f7VqwQcgHeMjODuIz2jwNdBjWtFmiw5BeYmllneXyvc9x1LiSUVFTRWlStaitq1ppIorEmuTF6sE8x7I1X73ZB8tJUuoa42620geRuLuJf1Y9s/LWHPDeZ6AVfHTSS6FjRzc9rR7ynBU4zTImj54uM4fTLJfI7ZHxmV6wrLlbXrm+gn1HWluoIpVeSCKWQh9npBCAFQAnGcjhVfbEmwjd0nZSjl8bGF0lVALA+VmJ5PdsLe9WEd3HA99AGeFVBzdqo1C8lIJa3tG9niAYqsk53yvlSMhcbI9FMv2yRfUkmj90z4++okuYtjeW4L243/AKl3aLqlLWU7JTP2ZcLkFtw3pN/nsntzHcS8ya/DpcLEQwyd2ccNpd80p+qAQvu86xdftBqeu6foNuDHa2yjbVeAGztux/O2MDJ+kTSBoFzcW9/dX6XJhSziTvBsq7ztO/8ACG2CAWx0m4gVtHrl3a6pPqcXd99Nt5212wFcg4xkeAAqJ27B5pL3ldc9zOAXdbl07yYaYN7OjhMcdzYOqD6nn4q+LW0itYkRFChFCqo4KoGAo91ZW4jBqnU6yb9P4lnbS/VZ0J+VhWWnWnAn8bSrj+rlVvkZF++upHVwOFg63hZeNqshzKAl0keO+5LXB10m9YdubC9huouixjEqn8+3fI+TA91IQf8A7S5otp4eha3SRXiIOAt7rAni9yHpqPDAr35q5qs+aEja2huIfZ45lcThQSXAxs7LNkbqRebNc0vVIOXjaTd5LbWZtrpdh0Mbd3GMHaUAja2sEEio7LF89uDmub02U+oxMp8sMg3dDJDJ3tDyBfoXS53VFI2kazp99ZWpS9tJJDbwbaieIuH7pdoFdrIIOcjFLPnuI8t9dEEELy7mlpIsdlFRW1a1pYUUUUYpoWVRU1NYW1FFFFJNFFTRSTsooxU0UJqKmiooSRUMNsYbDDsYBh8x3VjXl9aafF3t1MsSeGclmPYiKC7HyUE1XurdYN1FldJ0DVL0+E81tPDD71QRmVh79ii4RZPC75V5f1DPtGl2UhP0hCqP+9GEb5aaV91R8tXWTCLuyJ/spS6D4swf7VVXq/P/AD0xPe99pq/BitDDu+vKjP8ArU025v5jkOW1fUG/6mUD5lYVi61ZXDH1Z69oUhl0PmBojx7uRXiVvJwhljb40dLA1DmqGI2vMHL8er2/0p7Du5W+sbcnefNRGapqx6wOZLNgRqN24HhI4uFPvW4D/Iwq0tA61obgrHqcAXtuLYHd5yWzEvjtMTP9WjYpguaQRsRoRsU6OWZNOgnMOmXrpA5JfS75ZIbm2b4VuJgsmM+snSU8Q1V1zXpS8s8wyvjY0zXQQxHq29yG2g3lsSYcf6t2FXtDLZapBHPE0F3C42o5Bsyp6Cc4I8eBFI/NWgQ8yaRPZPgORtwOf8OZPUb3H1W/NJo7MFpbwVv1Enatlv52kHFxuOJXP5ZlLxyDZeNijjzG75jTvsLuDWLB9OvmwMACU7zEQNmK5H5P1Jh9KIg/RpkRmaWFzMpW808i2voz6xRDsRz+eMd257Qp8az7dzE6yIeHzEHiD5EbjXAe00kp5H2L6jA+HrFloxWErBrxa8fFZPL+k3ml397BOCrQvszDiuBwkHDKkb1YfRNWda3ckYEETbLMpYysv4UUajLys2cYUcN+84FIFnI+qJFJaja1C0QIseQGu7Xh3ZJI2pLfPRyelH7q8Nd1GOxR7KDZLsQbx0OVlmH+Ep/sYjx+G9XuLf8ANJuOHw+K8xFR1ElR9FhIe0+e42Df19B4d6w9e1szuIoCwijBEWfWw3rTyf66b9VN1NhSzskaKXd2Coo4sxOAB6a8Hk9Z3OTxJ7TStaXP/b2nNrMihry52oNHhI2jtnc93seKx5wnaxqOyN1VL3ceQC9ZVT03V+gs0DHbYcXO5lKN3ZSajeW3KFi/0ludcuUwcMm/uAeGzCMDHjKQPCrnmW00LS47eK4t9NhijEUckpX8NAOMasR3kh9PS3kGm5yDyweXtPMt10tQvT3127b3UtvWHa8dnOX7XJ7KfJt4DL3xiiMn9oUUuPcxGR6K77GBjQ0bAbL5TNUSTzOlkOJ7nFxJ33VaW12lqzty/oN9qdzISX1K/BtonY8X765CyMPKNUHZWBecrc88x5Gp61bWEDcbay2yuOxtnu9r40jVb5yajFaDQBZVvkfIcTiXHmd1U9h1RcvW2DdSXd63jtOIY/3Yxt/r09rDlfQdMx7LplnER9Puld/35NtvlpwlT2Vrst2H5q1sq91AJAwDgdnh81FasQnrFV+sQPvoDAjIIIPAggg+4jdQkt62xWorAm00zEkXuoRZ8I5gB6AUNIkjQXW2NafU7D4E+xZkqz4/D7sH88OR+qRSPPba/J/CurCL/pZmPyzY+SvKbl2eT1dZ1dP61D/uxSTPybfS+rzBqQ+sSfsutUvLz9x3g4BdGBlM3WoiH24HPW8+kc2SZxrVvH9S0C/8TSLPypzVPnb5ib3AzIP1CK1uOr7V5M7OvTN9f2gfdMaQrjq05gPq6jBL9aS4X71ao5a4/wCHJ/PddRk0TfTV0n/8wb7Qouer/V5T+Lrds2f7WWb+Uxp0SheQeVu4SRZLy4kaNHUEd5czfTAO/ZijGRnsHbTY0Pq41S31e1m1D2eS2hfvWCSly7JvRdkqNxfGfIUm8268NW5nZEbatdHDRoOKyXR/iN6HAT3Ie2ntFG99i02sLm+qzd1dWU9MJGztc4OdgYGjbfh70m3rd2sVsDkQL0z8KZ98hPaQej6KRrmJ5UGycFXVxvIzsnOySN4z21kbRYkk5JOT7zW2K4XaEPxL6iKRn0vYG9nNsSDY3OpB4G+i9557VlVLW2a2Te8neSiaWWQ/DcIi7CAYjULu3niaxWO6gjFebHFD3GR2IpwwRUkIjZewvu43cSdSTxKxmrxbPhXqSK8mZe0fPVrbrmzOHMKQreyTybJwzmEN8KQIp2R45ww+evC6tnspGtp4oxJD0JFIBIYDeMj/AI1l2esXuktI1ndSQd7jbC7JDFeDYZWAdfBxhh20izXPeOzu7OzEszMSzMxOSSTvJJ4mprWgjy4rnc/JecklkEn4oiwsa5rLbkguxXIOwXqLeCaWJQgTb287J7BuIzT05SuZ9L13TUS4m7m4n9nmRnJjYSKQvRJ2chsYPGmPaSBr2AA8Ef5c04DN7NJb3I/8e5t5v3JVJ+SjG6KaIXNja/zTFNT1mWV8nZsxsLg11tMLGnZdQ4xUV6kht44HePca867i+brWipxU4oQvehmVFZ3ZUVQWZmICqBvJJO4AeJNFUx1o8ySxTW+i2qtI8irNNGoLd6zkiGJlXeyjBkZPpHZB3ZrBKtCW9a6y7CyytlEtwPC4ncw27ecShWnmH5yqqnwamNP1sakT0Z7ZB2RWLMB8aa4BPzUjWXVnzLqp7+7aK029/wDeHZpf5uINs+4kY7KW16nLs+tqcPotpT98grFyVuwXivWxqPjcn/8AL4f/AOyKyU62bvxuF9OnL/JvRUjqdlH/ADKM/wDSyf59bf6HpP8A7hEf+mm/ZPRujZey9bM3jcQH62nyj7N6a2/0tzjxsW99tdr90zUytZ5Y0LQ2aKfWraWZeMFvbzyup7HIm2EPkzZ8qTNJ0vQ9Vuo7b9IC0eVgkZuLeURszbgu2kzhcncNrA86EWVjHrgnX/xrGT3G7T71agdc7j1tLhb6tzKPtQV5P1M3PhqNr/Nz/wDE1jt1M6h4ajZ/uT/0TT3RYJUXrqgBBbR2z2rdDd7swVkf6a7I+tpNyPdcxn74xTbPU3q3hf2B/n/8qqov7U2N3cWrOkhglkiLpnYYxsVJXIBxkbsilcosF0lonWfp3MGo2+nLp92j3LFFZmikQHZJ6S7js7t/Z2U49W5B5e1sMZrBYZGz+PbDuJAe07A7tvjIa5q5V5b1TmK5lGnTJBJbIsjSNI8WNs7ICtGpbJ39m6n8Or3njw1cei+vP6FO6VuSQeb+rnUuWFa6iJvbEHfMq7MkOTu79BnA8Ntej24quskbxuI4Y41YeqaZrGmh4rzmq03gq8A1C8nYg7irRxxvx4EMKYjwW6nAvI381jmx+sin5KymnJy3znqfLdz3kLd5E5HfwMT3c48wPVk7JV6XwsirfTrk0I+tY6ivu7hv94Ko2y0qzvCF/S1jAx8J1uYx+/3JQek09IuqnWJ41livNPkRxlXR5WVh2hliIPoNMEoIWbruqafq90/M2jQyg2+xDq9lMqq01vKNgT4RmBjb+FI30WCNScRHC0bQsZLW4XvbWQ8ShO+N+ySM9Fx2jzp08tdXeuaLqUdw09hNAyvBdQEzFZ7aUbMkZHdY3jeueDAGkXW9Ffk66ltLlZZtEu5du2uFG3JYzHgfrAdGRN3eoAR0hUWpp+3ZbiNCuzkuauyypDtY3bPb+a8Yp5IHEkTtG671ZSQwPaCK8JCW3nfWQNPvxGJIoWv4D6lzZgzxuPPYy6N2q4Vh2V6Q6PqF2C80Z021TfNd3gMEaL44D4Z27FUEk1xRTT4sGF2vgvpZzjLGxmo7aLdvdjty5rEsLaG8klmunMVhZL315KOJGejCnbJK3QQceJpPt+aY5teGtX1sjw2q7Gn2hJEUOxuiUBVbIjGXJxvfBpXe1bmzZ0nRQ9vpFk23PeSqdq7uSMd66jGTjdFFnoLvOKa3MOh2egXaWtxdXE790smIoURVVicDLSk5OMndXcp4RCy3HivmWb5m/M6gv3DBsxv5qxJuuWcfwrG2+MZm/lJSXL1y66f4dtYL74pT989I3JPKel823V1Gz30KW0SSFleEli7bIXfFu8T48KtaHqk5Zj9f22b684X/APTRakbrkbBVlJ1t81yerJZxfUtl/ls1Js3WXzfL/wAzZPycMCfdHV7Q9WnKcX/Lg/5Sedv94BSnFyRyzD6ukWPxo9v7ZaixRsuYpeduaJ/X1i++LMU+xs0ly69rM38TUr9/rXMx+966b5y0zSdI5X1SaGxs4W9nMaMlvErBpWWMEELkHpVygRQmsyMX+oOqJ7Tcu5ChQZJCWPAeNdCxcwW/I+lWOh28LajqiQh5bdGPdwyy9NjNJv2QC25F34Gd1euj3H/afV7HeAATezGWMEDpT3Un4We3G0px2Cq30m0vLyQQxB57y9cvPIT+JK7dJtpvBBxPhVE8/YNFhdztmjmurlOVnM5X4nCOKIY5ZDo1qc83MfNV221PrtlpYP8AgWtuJinkW2XbPvevL23V29bnO8+LauP2ilMdXWu+JtB/Wn9iVkJ1c6z4y2g+O5/3dQjNW/6a9GMv6sAb1njc/wBFIve3zetzrqQ91vN+ySoK3J4876n/ADFz/mU5F6t9V8bm0HpkP8ivQdW2peN3a/NIf2Cn2ld/pj+/iqnUXVj/AJr/AAH+xNQwTn/+b6l/NXf+ZWhtZ/8A5tqP83ef5lPNerW8PrX1uPdG5/aK2/0Z3PjqEXohb+nTx1v+mPn/AFqs0vVkfxkx/d/2JgtBcjhzpf8A83e/5lJUGg2dsCF11DtEszexXOST4nJq1P8ARhIeOop6ID/mVP8Aov7dRPogH+ZSd9Y8WdG0jvP9atg/s5TPD4qyoa4bXDTff9xViNNsxx1o/FsZv2yCshbDTPpateN9SyA+1cirKXqwg+lqEp90Kf0jWUnVnYDje3R9yxj9hqrsKg/4UX9/FTP2rlDf4+vd0A/0VV4s9CHrXeqyfVht0++V6nuOWl4x6vL75oE+yjVbK9W2kj1ri7b4yD7krNj6v9BQdJJ5PrSt/J2a0Kep5QjwVL85ya3+ZmL/AN635hU4snLEf/KbuT8pfEfYjFZK6loEfqcv25/K3M7/APCrVPV5oGSdm493fHA+TNT/ANicuJxic/WuH/4in2FT+qIeA+CX7VyI6x1z+lz/AOmqq/T9kn8LQtIX60TyfaaobmWQjC6bo6DsFkh+81bUfJvLG0FECM3gO/ck+jbzXtdcp8s29tI0trBCoU5kLsuzu47Rbj2U+wqbX7Vo/v0LAzbIg4N+gmcSR6jc79L91z9dra3EouVtIreZc7XcZWNxj+zJIU/VOPKsS5USW0oH0oyR82RWZLhFkI3gbWPcOFYMRzAg7UHyiufjc8hzjctcAvWmCCFr4ImBjZYXvIHMiy6X0W6F7pGnXAOe9tIG9JQZ+WlGmX1d3HtHK1kCcmAz25/q5Wx+qRT2xXqWm4B7l8WeML3DkSPkVrRW2KMU1lelM3TNBRuZdZ1e4jDSF7e3tGYZ7uJbaMyOmeBZjsZHDBHjT0qETBOPGq1ak/U9UsNEs3u72VYIU3ZxlnY8EjUdJ3Pgoqjta62NVnZl0yGKxhGcSSqJrlh2kH8KP3YYjtpL5z1yXmDUZJQxNpbvJBZJ9HZRtmS482lcEA+CDApiC3a5ngtxuM80UIP5Rwv7ayStWXQvV3NzJqts+p6rfyS282VtbdooV2gDgzkrGrBcgqgHHeTuxSZ1oc5SaRCuk2MhjurhNq4lQ4aGBtwRSN6vJ2jeq++rYtLWKzgit4lCxwosSAcAsa7IHzCuPudJ5bnmbVnlztC7lTf4LGdhB7goFM7BCbBJNOPlzl/UNcv7eK2hlKGVO8n2W7qJFYFmZ8bOQOAzkndTeXAIyMjO8cM+Wa6QPWnyvpulwpYW07yJGqx2Yj7mOIheDyHo7IPEoGJ41lNWHrvMGlct2i3N/N3YbdHGo25pmHgiDj5scKPE0xbDrd5evLlYZoLuzR22RPKI3jGeBk7tiyjtOGx41QGvcwX/ADHfPeXsm0x6KIu6OGPwjjXwUfOTvNItO6Vl3BeTx2trNc5BSKF5toHIKqhbIPYQN1cQTSNNK8jes7M597HJroCHW5G6q3lkb8RYn09W8SO+7pfT3Zx6K58oKAugepu2SHT9TvHIUPMke0eASCMuxJ7Bt7/dTL5z6xb/AF2eW1sZHtNPViqiMlJbkA+vMw6Wy3ERjAA45NWRydpU3/YMkMW6a9trxl8OlMGVPnAXfXNssUkEjRyKyOjFXVhhlYHBBB4EGhCytP0291a5W2s4JLmZ+CIMnHizHgqjxZiAO2rAXql5oZAxFkpxnYa5G17sqhT9amDpuqahpM/fWNxNbS+rtRMQWGQdkjgwyB0SCDXZuizXl1pdjLeJsXMlvC86AYxIyAtu8PMeHCgIXHOr6HqWg3Ps1/bvBJjaXOGV1+EjqSrD3Hd405OSec7zle+jVnaSwlcC5tycqAxx30Q+jIvHd6w3Gn51y6jZSnT7GNkkuoGlll2cEwo6qFjY+BYja2eOAD41R8ML3EscUY2nkdY1A8WY4A+c0k13UCrAFTlWAII8QRkEVgahZ211bypcpE8DKe9WYL3RX8/b6IHn4VXvMnWJZcqQx6fAgvr+GGKORMlYYSEA/Fcb2bx2F9JFUJrnNeucySf326kdCehbx5SBewLEu4nzbabzrV1myfetwck6PcSNpus6jazb8x6Y5niz2d4zxge7vWxTJudWsJXDy/pPVCvqi/utmLP5yRF5CPISr76VdE6uNe1jYeSIWEDY/EuQVcg+KQj8Q+W1sjzpparZpp2o3doknfLbzSQiTGzt92xXaxk4yR2msrStnq3vLzW9aczFI7aytX7m1gQQ20bSsqjZjXcWxtdN9pz4mmT1hXQuuaNQ2TlYXS3X+qQKf1s1Y/U9brDZ6tfNuAeNM/mxRtI32hVIXtw15dXFw3rTyySn3u5b9tCSvjqZtNmw1G5xvlnSIHyiTa+96zOcOtKDSJZLHSUjurmPKy3L9K3hfxVFB/FZfE5CA9tNQa1Lyt1f2UNu2xd6s1wwcbmjhLEPIvY2zsIp8NrPhVYaHo9xr2pQWMG5pW6TkZEaKMvI3ko+c7qd0WTiHWRzcJ+9/Skh352O7h7r3d33ezinhf8AXFqM+lQRWsEdtfnaFzcbIeMKANloEbOGfftbWQuN2c7sTmrq2h0XSXvbaeZmtwrTLNs4dSQpKbKjZIJBwc5HjVZ6Rpk+sahb2UHrzuFyeCjiznyVQTSTStfc38walaTWl5qE1zBOUZ0l2W3owYbJxld43gbqQbeFrmeKFd7SyJGPe7Bf206ecuV05VvLeBLhrhZoO9yyBGUhipGASMHGRUch2P6Q5n0yMjKpN3ze6FS/3gUIVv8AWQVttN0XSY9yvMHZRw7qziCj0bTD5qZmk6rcaJerdwJG7qrKBICVwwweBBpb58ufa+aGjG9bC0ihH5SYmV/TgqKSdL0a81q59ntUDNjadmOEjX4TH9g3muPWSPdUtazct0tzX0bq5TU8OTTS1OERzl2Mu2GAbJxydZOunhFZL8Rz98lLmla5zzrGGgt7SOI/400LRx48svtN8UGnHonImm6XsyTgXlwN+1IPw0P5kfD0tk0qa1zPpPL64uZx3mOjbx9OZviD1R5tgVLjjmAxSykdwXArKzLXv7HL6Bkh0xva436G/FKunR30UI9tuI7iU7yY4hFGvkoyxPvJpi89c03+iXFrBZPGjPG8spZFc42gq42uHBqe+k6h+lLC3vBG0IuIxIqMQWVTwyRuyRvqjedJG1TmqS3Tfsm3tF95xtfK5rdQ4tiGE7kgA8VEyWmZPmDu3Y0siZI97beXyjTlqrv0Ka6udKs5rpg08sKSSEKFGX6Q6I3DAIFVRzBzRrY1q8t7K6lSKKTukjjjRjlFAY+ozHpZq48pZWhPBIIvmWNP+ApkdX0CyWV1qDqDNd3UrF8b9nOdkHwGSTRM1z8EbXlpO5PHYLOXzQU5qauSnZO1pDGRu9GJ7iR8gFXP6f5pknW39uvFmdlRYyqo5ZtwGNgHfVz6VazaNp7Sajfy3MgXvJ5p5Pw48DeqDcFUdvFqbcSJd8+zmTB9ktF7odjFV3+8bZpT5y0jU9ctrazs2RInl2rlnbZAVR0cjiwzvIHiBVcLHRiR2J0hBIbc8lLzKogq5KSERQ0bHxsklc1o+9vra9gOHNZttqFhzVp0/slxMqbbRd5GWhmjdeDr9IZ3Fc7iOIqu7zk3nBZiINXkniz0Xe6mjbH5y9Lf24NKM3Ld9yZZvqOmXbzyRgNdwSIO4miHEqi9IMnENnOM05eVOZZ+ZIZpHsvZliKpt95trI5GSFGyDuGMk9tWbSENkBa+3AqMMdG2WakMc1Niw3kYLtPC7Xb9FtVSGvx8wcv3Xs15e3JLIJEdLiYxuvjskkbwdxHhXRHLysmi6dtszN7JAzMxLMS0YJJJ3k76q/rWurac6dpyANdGXvMjjHHJ+GFP5Rt+PzatO8kGnaTM3AW1o+P6uLA+6iJojdJuSAFmundVU9JeNrHOJvhaG4t7X2XNWqX1xdX93L7RPiS4lZR3j4AMhwAM44eFOTRORNY1nZlneSztzg7cpYyuPzIiQfS2B76fHIHLVh+j4NUnjE1xPtOhfesQDEDZXhtHGdo7+ynFzTzfZ8sxqHR57iVSYYVBVT+c8hGyqjsGW8qpjg27SRxsd7Lp1eakOFJRQtxt8heWi5LdjhGniV66HynpOgdO3iLz4wbiU7cpzxAPBAexQKQusi57vR4Yv7a5T5kVm+/FYnIGt6pzHd6nd3sv4cYhihgTowxbRdjsjiWwBlmJNJnWjcfi6dBngs0p9JVR+2rZ3AUzi3YEWChZXBK/OoGTHE9j8buO4F7KqLyTYtpT+bj568ot0Uf1V+6sPVZNm0I+Eyj9tZEbdBPqr91coMwwg83H3Be9fUB2ZSM/RAz/ALnFW91WTZ07Urf+xvi4+rNErfepq0qpnqum2dS1eD+0gtpwPNGZD9oVc1ehgdiiYe4L5RmUXZVtQ3lI72qKKKKuUJe9JHMN29homp3Kbnhs7h0PY3dkA+gnNLFJGv2hv9H1C1X1p7WeJfrMh2flxVasXMojV7GyZeBto/3gTt/rZpKZjZzwXQG17NNFPjt7pw2Pko0jUFhT2W4yqZOyx/w34MrdikjPkaWprYEZ3EHx4gg9hG4isLa6mt54ruGOeJg0cyLKjDeCsg2gfmNUL1l8j3st9Jq+nwtcLMAbqGMbUiOox3qoN7KwA2sZIbfwNTyhzrJy0gsL5JbnTwSYZIxtzWeTkoU4yQ53jHSXwzwq57HX9F1VA9pqFpMD4CVVkH1o3Kup94rWqWi4rZGQ7LKykbiCCD8xpZ0vlnWtZcLaWUzqeMjKY4V8zI+F+XNdgXE2lw5knuLJMby0kkAPzsc0yNe6y+XNIjZbaX9J3AB2I7c/gg/nzY2APqbRpWRdVJrvJlpypoLT30wn1C6dIrdEJWKLBDSOoOGkIUbJYgKCwwKrQGlnX+YL/mS+a7vHy3qxxrujhj8I418B2niTvNZ/KHL0vMOqRw7J9niKyXLeAjzuTPwpD0QOzJ8KSaefMaPpPV/oNi3Re7ma6ceWGkAI/rEqpeJwPHcKtzrfuR+ktOsl3LbWm3sjgDK5A/VjFVxy/aG/1nT7bGe9uYVP1dsFv1QaEK/9X5vj5Ds9G0/2L2oPaIZPxe6KKgVOj0GBJba44FMnVuceSdcfvbzRbwyHjIpiV/TJHLGzfGzXj1wbf6assjo+wrs+/vpM/sqpKaFallzVyZo8gmsdAuJZk3o9zMp2T2gsZse8AGvHWOtXmLUUaO2MWmxHd/dwTNj8s+WHvQLVZgU5dFtOXLkr+k9QvLQ53rHah0/nQ7sP5qkhN8mSeTJLyySNxOXd2Y+lmJPpNXn1dcgzW9xHqmpR7Dp0re3b1kP9rKPBvgJxHE76d3KWh8oxYfSZrO4l/tTMs118z4aP4qLVkIiwjZAxTCS5S6x9DvrDmG+unhkNvdSmeKYKTH0wMoW4KynIwfDfTJ0/ULrS7qO7tZO6miOUfZVsfFcMp3eVdLc8dYFhy9N7DHbi+uyoaVGbZhhDbwJCAxZyN+wMYGMmqng1Hlvm26W1vdOi0a5nOzDe2TEQ963qrcQN0cMd20CD7qSad3L3W4j7MOsW6xtjddwA7JYDd3sW8jJ3bSHG/wBXFUZcTNcTyzN60kjyH3uxJ++lfmHl6+5bvmtbtRw2opV/hzJnG0h+RlO9TSFQhX7y2/6I6tNQuvVadbsr4b5SLdaoUb9w91XnzV/7X1caVacGuDahh8Vp2/WxVO6Jam91Wxtxv725gQ+4yDPyUIT46xrZrF9CszuW30mFQPDa2jt/KN9NTQuYLjl1ruW1VRcT2/cRzHjb7TqWdAQQWIGBngd9X11ncqTa3ZwXVmm3cWgYCMcZYW3si/nqRtKPHeONc1SxPC5SRGjdTgq6lWB7CDgihCsLlfmnUtQvk0jU7ibULHU2FtNHO7OyGQ9GSKTO2jK2DuOPKro5d5C0vl+7a5gSVpCCoeV9sop4hAFUDPid5xVU9WnKV3d6nBqdxE8Vtbnbh2wVM0v0SoO8ovEtwJwBXS+N4FMJFctdbF37RzO8QO61t4IvjEGQ/bpS6nbQSa1dXTcLe22c9hlcfyVamDzXe/pDmHVLjiHu5gv1UYov6qirJ5DY6Vyhr2ojc8hMER8S3diNMfHl+SkTxWmtLi1o1cQB0kpLubv9I399en/yrqaRfyYbZj/UUVZ3VlJH3uoR7u8KwuO0oCwPzEj56qSFe6RUH0VA+YVmQzz27iSCaWCReDxMUYeWQeHlXnmz4Kkynfc/JfXKnKTPkzaJhDHBjLE6Yhub9JXUV5A9zbyxJNJbtIhVZY8d5GT9JdoEZ9Fc58x8p6lo1xtSk3SXEgVbobTF3c4AlySyuc+JwfA05NH6w9Rsiseor7bDwMqgLcKO3dhX9xwfOrftLuw1uzSeFo7iCTBGRnDKQcMp9VlPgd4NdW8NY0Wcbjh8QvCsGYdW5j2kTS19xe1wfsu1B7ltZwpYWUMPBYIUT0RoB+yqH5ZVtZ5ujuGGQbme7b3LtFfl2aubmm79g0O/mBwe5ZF+tJ0B8pqt+rGz2ry8uT/hQpEp83bJ+RaU3mlhZy83yWsr/Cy3M6s6uaImnved/arB5xu/Y+X71gcGRBCvvlIX7s0n9XrhtAQD6M84Pv2s/cRSR1mXnd2dlag/xZWkYeUa4HytST1bawkNzc6bI2O/xPb5O4uoxIg8yoVh24NBlH1gb/4W8TuhlC49XXzAXJqMZ+w0YVvzdc3XLXM9vq0KbaTRqGU7lkCjYkjz4HZ2WXz30vr1l6LJEO7ivHnbCpbiLpNIdwQOGKbzuz8lPHU9Ls9Ytjb3cQljJyPBlbwZGG9T5ikPSeS9F0a5FzDHJJKvqNM+33fmgwAD57zVmCVrzgLcLjc31B7lC+qoZ6Znbsl7eFmBpYbNe0aYjwslXVZimiXctwojIs5WlTO0Fbujlc7s4O7PjSZyjYjS+XrNW6JaEXEp/OkG2c+4YHopq9Y3MCCJNFgfMlwye1EH+HEWGIz+c53kfBHnT91j+7aJe7H+HZyhceURFbuC5x/Q235qjs5WU8TD5W1MuIDub5R7TZc/2cr8xc32875PtF+jgH6MMTbSr7giCrp55uPZuW9QOcF0WIf1jqv3E1VfV1aibmCJj/gQTSekgIPtU++s+Yx6JFEP8a6jHoRWb9gqNC49hI88SV2sxib+1qOmbsI2xD33SByRzzp9hYxabqBaAxFhFPgtEUZiwDkb0Kk4zjGKtS6tNN5gstiVYbu3lGVZSGH1o3Xgw8CDmqa5Q5Fh1q09uvpJVidmEMURClwpwXZiDgZyAB2ZpU1KyuurqaG+02aWbT5ZAlxaSttbzvypxgEgHZbAORg5BrcT3iMY2jDbxt3qLX09LJWPbSyuE+InCR5S/UhruB/NPvlblpOWY7yFJe9Se471CRhxHsKoR/AkHO8caqvrIn73Xtj+xt4l9LZY/eKvWyu4b62huYTtRzxrIh/NYZGfPtrm/m259q5g1FwcgTGMe6MBP2Vmts2EAaEiyv6th82Zvkk3c2N2InmbBMHWn6EKdrE1mq2APcKTtV/EvYY+wLn0nNZuKjOA7GIdxPzXbikc/Mq940DmRj9wJ99Xdx3XNEa//wCRZ3EXpQrIPuNdA1y/yldC25o0g7WSbkxkDedmWNkOQPDfvrqE11KT/JA5Lxmd2+vkIIOKx252WtFTRUlcmy9xWrrtKRUitqwtrl/rA5ZfR9RkvoUPsd3IWbA3W9w29lbsSQ9JDw4jwpiR3Vxb/wAKRlHweKn4p3V2PqOnQ30LxyRpIrqVeN1DI6nwYH/0PCqL17qxdHaTSZgo4+yXLYx5Qz8COwSY+sayQtXVXtq914iI/Fx9xrAlvXlOWSLPbsb/AJzSrqHLut6cf7zp13GPhiMyRn3SR7SH56QjFJnGw+ezZOaSa1LluOPmAqKW9O5b1vVGC2un3Uufpd2yxj3yOFQek1ZmidVDsVk1e6CjcfZbQiSQ+Tzkd2nns7ZoQqy0Ll/UOYbr2e0jzjBlmbIhgT4cjeHkvrMdwFdScq8tWmgWSwQDIHSklYYeeTG+RuweCL9FfPNKulaJaabbpb20EdtAm8RIOLfDkY9KR+1mJNLeyFpgLJXI/WNee2c16ic5WFkt1/qY1U/rbVZXVhZe180W7EZFvHNMffs7A+V6a/MUV1FrWoC6VkmN1Ozhs5O1ISGGeKkHIPiKtjqZ09zNf3zKdnEdvG2OJyXfHu6GaE1cesaFZazF3d1bw3CjgJFyR5o25lPmpFVRq/VJZSZaxnltG/s5R30PuDbpF9O1V6YqcA+FMi6V1x5rHJGvaMGeW1M8K/41t+KmO1gBtp8ZRTQru17NH3gbJ7RTB5h5D0XVgzzW6wyn/wAi3KxSZ7WGO7f4y586zotC50F1ykrshDKSrDeCDgj3Eb6tPkjn/WrXUbOwup3vbW4ljg2Zjtyxd42yGjlPT3EjKsSMcMUna11capYFnspYtRjH0Y2VbkDzgLHaP5Mt7q9uTNAbT9Ut9S1kNp9vbvtxJcI6yzzL6uzFs7ewh6TORjIAFZL2gXuLK1sEr3BjY3ucdGhpuegWSV1g6dd2HMl+86tsXUzTwyHOy6P4A9qeqR4YpE5f0q51rU7a1t0Zi0il2GcRxqwLSMfAAfOdwrpDU+ZOVL+Pu7j+9px2HtTIue0d4Bg+YrAsuZ+WtJBFlYSRg7yIYIYQx/O6WT6arNRANZG/NTWZNmcnppJvFtvalXn/AJZOvaIywxh7qDEtvncxIxtxgkj+Ivbu2gK5ytOU9curxLb9H3cZLqHaSF0RFJ3szsAuAN/H3V0DN1kQsCE052H58wH2VNJEnPs+cx2NuvZtSSN/Rqs1tOPv36AVLZ1azd/8Ph+05o/NevWTy9f6no+nR2MZmNo5LRAgMymMKGUHAJXHDjg7qZPIHJmrRa5b3l7avbRW206iTAd5CpVcJnawM7RJAG6nJNz5rM/RWK0HkImf73Neacw81zfwElGf7Gz/AGlGrP10R0Dz0NV46rV49clNH9qUK8iquuywzWBJo9vM200cbHwLRqzD3Egmqh77nqff/wC5AfUEY+ytebWnNr/xridPyt9FF98wp/WX0hkPgl/Z0M9eY0Tf37+xXjFbLAN3z16EqOLKPeQKoF9P1Aj8bVbFO3vNWh/ZKaxTp8P+Jrujr77/AG/shqX1Up0p3+JWf2Nl7fXm1P8AutJ/NI+s9WuopfTG0ubOWF5HZTLMI5EDNnDgg5x2qTnspy6nax6FytpujpPFPI9y09wY2DD8PL+ByBtsoGeOzSU9lo49fmHR/Q87/ZhNeHc8vrx5isB9W3u2+6IVh8tS9paISLi17hS6SiyWlnildmTZOzcHYezO9uCTa2zWfs8uf/I7X/ZLz/Lqdjl3/wCR2nptLz/Lrn/Rz/oPuXsv7S5T/wAkfyv+CwhTy5L5hg0C8mW6kZLW5XeQGZY5lO59lcnpLkEgdlN9YdBPDmPTvjRXa/fEa9hY6S/q8xaKfrSyp9qKnFBVQvDmsO3RuolfmuR5lTvgkqm2dxs67TzF2p6c682afq1mllYyGcGRZJZNllQBPVQbQBJJ3ndgYry5I5k0bRLSeC8kaCWSbvNsxsyMuyAoygbBG/cRTUXR7Z/4etaE/wD1yL9sCvYcs3cv8K50ub8nf2zfyquxVYm7UxHSwHILnNjyE5d9C2uABf2jn3sS7vuLWXrznzBba/fxva7Rht4zGrsCveMWyzBTvC8AM76Z+3IjK8btG6MHR0OGRhwZSOBp1vybr+MpZ96P9VNA/wB0lJc3LmvQ+tpV98WLb+wTVLmTveXljgT3aLrU9RlVNSNpmVML2Nbh3eDe+t06tP6z9TtYhHeWcV4yjHfI5hZvN12WXPaRj3V56j1natdxmO0tobLaGO9LGaQfVyFQHzINMeSw1KL19Ov199tL/RrDMdyDj2S7/mJP6NSe1qbWsfkuR9BkQkxh8Z3vbFt8tEO8rs8jO0krkuzscsz8ckneTmujpuZNIm5eW4uLqJVurQr3e0DKXaPZZBGDtFg2Rw99c6pa6hIejYXze63l/o1mx6Hrb700i+Of9Sy/eBREZo8XkLsXNYzKPLq0wf8A6mRCE8LbjbYctEo8ucwScuXpuUhWdWjMToW2SVJByrYOCCOw5pQ5r5yl5mihhFqttFC5k3v3js5Gzx2VAABO7xpJXlfmWThpNwPrFF+9hWQvJXNMn/gIv1p4h9zGstZU4MFjhPBblqMmdUtqjI0ytAs654CwNtLp58k87abp+nLp+oyezmAv3UpVmSRGYts9AEhlJPEYIpE545vg1/urSy2zbRN3jyMpXvpMYXZU79lRnecZJ8qTB1fcztxhtE98+fsqayo+rXmB/WnsI/jSt90dSMNQ6PBhXMbJk8VYantSXFxcG8A48Uj2PN2u6dZ+xW94Y4BkJ0FZ4weIRyCyjs7PCkQyhQ0srdEZZmJ3sePjxJNWCnVdqm7b1G1X6sEjfey1mp1SwSsGvdQubgA/w40WBPnPeH5sVj6SWUgPNmjvv8lc7PcvoxI+mjxSv5CwJ5uP5KkrV5b++ZooZZ5XOI4YlLN2eA3ADxqytJ6vNRvir6lN7Mh3+zW+GlI7Hl3qvxdqrj0jlrTtHi7u1gigXx2B03+vIcu3pNOFY0QYUAV0GwMBBtpsO5eVkzGpe1zcZaHOLnW2LnHiTqmtoXK+naIB7LbRQnxfG1K31pWy5+fFOmiipFrLnm5UUVNFCLr1ooorC2orzkhjlHSGa9KKEJOOngH8N2T3Ej7q8jYS/wBqf20r1pIyxIXkZUUcWYhVHvJwKWyYBOwuSk5bDPruze8k1nxQxxeqoppahzxodjlVmN04+jbjaGfyhwnymmXe9Y9/LkWlvDbjwaTMr/N0UHzGo76qCPV1z3brsUmQ5lWWLIS1p+9J5B79/crpxWBc6lp9nn2i7t4vJ5FB+bOa57uuYNXvz/eL2dh8ENsJ+6myKTCRxJ9J/wDxqE/MwNmMJ6T8F6KDqU+16ipa3mGNv73W9it/Vtc5SuD+MIr4jh/dRNjyDSKB8tJac9WGnR93Y6aVQblUmOFB7kjU4qr+/izgHaPYoLH5hSjBpWrXv8DT7ph8J07pf3pNkVV9XVyeltuhvxU4dX8hoxeefHb9Ulvc2yd0/WNqsn8KC1h94eQ/KwHyUky86cwTf+YY/wAlHGny7JPy1tByPrsw25WtLRBxZ3L7I89kbA9LViT2XKulH/3DmH2hxxisEVzns2kEoHpYVrs66TVxHjZZNb1XpPRDHIRyYX+9y8J9a1WcfiX9239c4HyEUlNPJK2GlkkJ8C7OfvJrJn5u5Ss8ix0O4vmHCTULllX393GWB926kybrI1lQVsYNN0tfD2W0j2x/WS94c+e6mKCV3rlPvKjv610MO1PQt6SGN9gJS1BoWrXe+Gwu3Hwu6ZV/efZHy1lSaBeR9K+u9Ps8DGbu/i2wB4bId29FVrecwa9qzYuNQvrkn6HeyFfRGhC/JUW3LGvXu+HTb18/SaJ0U/GkCj5avbQRjVzz4rmy9ba1xvHDTxHgcOIjxKfzry5an+8cwQOfFbS2uLj5mKony14tr3J1v6o1m9I7Ft7ZD87O3yUj23VtzJP68Vvb/lriPPzRd4fkpwW3VLdNj2jU4I+0Qwyyn537kVa2jgH3AendQJeseay61Lm9zA1vsF0lvzro0Z/u/L6t2NdXs0h9KxrGPlrFfrBvFP8Ad9L0W391oZW+eaR/uqwbbqk0lcd7d6jMfzFhhB+cSml+36suWov/AAJpz2z3Up+SLuhVwhY3RjR4LnSV9XL66iZ3TI74qlZesPmd9yXqW47Le2tovlWLa+Wkybm3mS53Pq2oNnwFxKvyIwrpy35N0W3/AIWkacvm8AlPzzGSlmHSI4P4UVtD+Sghj+wgNbwqMXk6knpJXIIGvagdw1O6z/8A7EuftVlx8pcy3G9dJ1E+bW8qj53Arr72KTxmf94/8akaen0iT7zTssXXJ8fV9zVJ/wAsdPyksCfalBrPj6s+Zm4w2sf1rqL+QWrqUWEI8K9BaQj6NOyLrmFOqzX29aWwT+udvsxVlJ1Taq3rX1kvuEzfyBXS/cRj6Iqe6QfRFFkXXN69UV546lAPdBIfvYV7r1Qy/S1Mei2b9stdFbC9gqdkdgosi656HVAPHUn9FsP82vQdUCeOpS/7Mv8Am10DgeVGBRZF1z//AKII/wD7lL/sy/5lQep9fDUpP9mH+bXQWPKtWRXGCN3pH3UWRfmqDTqnuYd8Oszxn82Fl+zOKzoeROaLQ/3fme9T/aMfN35HyVb82lWUvriUe64nX7pBSJPonL2fxLmSM+eoTL9qWq3Fw4DxNlJjjhfq+QdEeL/6TSg0rrAtfV5hhmA8Li1DfOShb5aV4bjnuH+L+gbof9VbsfSAy/JXrJy5ys//ADJ1/wD3DP2mNJ8vKfKx/wCcuvvuoW+8VUZXj7rP+oPgp0dFSP1mqR/6rz7HJxQarroI9o0uz+tBqSH9WaGP7VYfMVje67DB7NrUuhNEW7xUliYShsYLNFMpyvh0sbzuppz8octeHMKr73gb9opIm5M5dPDme2X6wjP+9FITvP3W/wA4KtdltKBcTznpppB7UlczDmrkiewu49eutRt5ySsjO5hZ0OTFIjSSIysu8HO8Z7KdNrzzzzq9uk+ncuQNDJkpKTIyNg4JBaWIHBBFZp5fs9T5PvNEttTttVltdq5tGi2Q8TAlkjIDvuY7aA9jYpp9WOrTT2l3pL6pPpgtdu7jKRwOTGcCZfx4pCuw2Gwo+k1Xg3AK5ErOzeW77aXFrjoKVJ9f6zfbbSye2sLSa974wLsQb+5XafLNJLs4HbxrG1kdZmnWFxf3mq28EMCgssJh22LMFVUEdvvJJAHSrbWLnTxreiyDmbV7rD3ayzrH+JbK0O7uBHZjJkPRbCv0eyvLmSXTL5LCzi1Xma+Nzew98k6XWz7PHl5XjhNrH3ki4GzshivHFaVaUo+TufruNHuOZnh2kVioluMpkZw2yqLu8d9N3kNdZ1DmxlXV7u9tNOMjTTGWYwzrvRVCSORiRuGfogmsjnD9C2GkO0B5le6uGEVu2oS30cZ3guwWXYD7K7tnZxlhVmcg8tjl3Q4kkTF1dYuLntDMOhF/VruI+FmhCeoqaKK2sIqKmimktaKKKaS9aKKKwtqKxru9tbCEz3M0cEa8Wc4HuHiT5DJps8zc3WugL3SgT3bDKwg9FAeDykcB2LxNUbe6pqfMN3mQzXkp9SKJSyxjsRF6Kjz+c1FmqRH5WjE7kOHSu3QZLJVNE0zxTw/qds532QfarM1jrIALR6XDnw9onHypFn5WPoqur7Vb/VG27y5lm8mbCD6qDCD0Clmw5H1q8AMxhsVPg572b9xOiD72FPSw6utMiwbg3F63+sbu4/3I8fKxqG6GqqPUcI5LvxV+SZTtDH2zx9+2I36Tp4KnO8Ta2Vy7eCoCzfMKWrTl/XL7BisXjU/TuCIR8zYb5Kvyz0K0sl2YIIYB2RRqp9JAyfSaUltI18M1bHl7B6nEqLUdb6p9xDGyMd+5VLWnV9fS4N1fJH+Zbxlz+++yPkNOyw6vdIiIMkU103bPISP3E2V++s/mPnbSOXG9nAa9vj6tnbDbkB8O9YZEfu3vjgtV1dt1ic37iP0JZt/h7bW5Kn4WM3MnpAXyqS2nhZo0Lhz5vX1N8c77HgDYe5WDfalypymhWaezt3Uf/T2yI9wT2bEeWB83IHnVY6v1u3DkppNjHAvATXf40x8xEpES+nbpW0zqks1Ie+up7tuLLEO5jJ82O1If1asbTOT9J0sD2axtoSPp7Akk/nJNp/lq4Dlsuc5xdqSendc3TpznzY21Kuo3qnhtBo7cfVB2IV9ApXsuq3XLjBnktbQHwLmVx8WMFf1q6cWyQcSTXusMa8FFFlm6o6w6pNPTHtNzd3J8RGEgT7pG+UU8rLq80C1xs6bC5H0py8x9PeMV+SrDwBW1OyLpDttFgtRiGOGAdkUaR/YArNFhH4kt6az6imhYos4V+jXsIox9EV6UUIUAAeFTRRQhTUUUUIRRRRQhFFFFCEUUUUIRRRRQkooqaKEIqKKmhCK0eNH9ZFb6yg/eK3qKE7kaGyTZ9K02QEvY20vl3MW0fnA++mxeady3Dnv9FuVHwo7aQj54nNPmpqp8TXcG/wAoKlw1ksJ9cp+zK5vsVQ3FvyA2Q63kB+rcKfmYGkuXRuQpvV1G+i+KT9qE1dksEM4xLFHIOx0VvvBpFuOVtDus7djCCfGMGM/qEVHdTO+6IvFpHsK7EWbwHaWTMG/ZmY8fJ7Qq/wCW7blfl/UlubTW5nMimFopYsK4cjZyyouCGwQaZPNVne8jc5JqthCWhnZrqJQG7s95kTwMV8Mkn3MMVa111daTNvhlubc+GGWQD0MM/LW/PN/quhcrvLYuzTx9xFJcBAXjj4PMFO0ASQBn6O1mrIRK24e1o5YTcKFmb6KUsfTSzSONw8StDXDlu3Yqpb3rM1m+vtOvP0TAr6e87xri4ZWM8RjO1vB3DeMeNec3WJzHdara6kdMiMlpDNDDH3N0Y178jbk9fa28KFznGPCnt1Ucw61rP6Qhv5ZbqKERvHPJvZZGJBi28dIEdLByVx504esvWdW0XQRLpzPE0lwkUs6DpQxlWOVO/ZLMAu14eG81euUmDoQ1rrA5otL7V7Yw2umoJNgRSRwbQbKIBKSWZ3wz7z0Vq/6qTqo17W9Zgv01CWa6hgMXc3E3Sfbba24u8O9wAA2/JX01bhphIrWiiitJKKmioppKaKM0ZppLekTXNQubOARWULXF5PlYEA6Kds0hPRVE7Sd5wKW6jAqtwJFr271dE4MeHFofbfCdD09yqiy6v++lNxq9w91LIdt4o2ITaP8AaS+u/wAXZFWBZaPa2MYjghit0H0Y1Cj043k+ZzSuABU1hkTIxsPHir6muqKs3keSODRs0DkANl5JCicBXrRRViiqaxrqBrmIxiaWENuZoSFk2fEK5BKE/CXpDwIrJooQkTT9B07SwRZ2sNvtb2kVdqZyeLPM+1K5PiWY0qLbRqc4yfOsipoSWoAHCpqcUUIWtFbVFCFFFTUUJoooooQiipxU4oQtaK2ooSWtFbVFCFFFTRQmoooooQiiiihCKKKKEkVFTUUIRU1FTQmioqaihCKKKKEIooooSRUMoYEEAgjBBGQR2EHjU0UIXjFBDbrsQxxxLx2Y0VFz24UAVs6LIpR1V1YYZWAZSOwg5BHvr0qKELyhhigQRxRpEg4Iiqij3KoAr0qaihCiiiihCKKKKaFFFTRQkv/Z" alt="ভাইরাল বাজার লোগো" width="130" height="59"></span></a>
    <nav class="nav" aria-label="প্রধান মেনু"><a href="#" data-go="products">পণ্য</a><a href="#" data-go="follow">ফেসবুক</a><a href="#" data-go="contact">যোগাযোগ</a></nav>
    <div class="actions">
      <div class="lang" role="group" aria-label="ভাষা / Language"><button data-act="lang" data-l="bn" aria-pressed="${LANG==='bn'}" translate="no" lang="bn">বাংলা</button><button data-act="lang" data-l="en" aria-pressed="${LANG==='en'}" translate="no" lang="en">EN</button></div>
      <button class="btn btn-sm btn-primary" data-act="cart">কার্ট <span class="badge" id="cartN">0</span></button>
      <div class="menuwrap">
        <button class="kebab" id="btnMenu" data-act="menu" aria-haspopup="menu" aria-expanded="false" aria-controls="menu" aria-label="মেনু খুলুন"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg></button>
        <div class="menu" id="menu" role="menu" hidden></div>
      </div>
    </div>
  </div>`;
  renderMenu();renderCartN();
}
function setLang(l){
  if(l!==LANG&&(l==='bn'||l==='en')){
    LANG=l;lsSet('vb_lang',l);document.documentElement.lang=l;
    if(layerKind!=='wide')closeLayer();
    renderHeader();renderSite();
    toast(l==='en'?'Language: English':'ভাষা: বাংলা');
  }
}

/* ---------- layer ---------- */
function showLayer(kind,html){
  const L=$('#layer');layerKind=kind;L.className='layer'+(kind==='wide'?' wide':kind==='center'?' center':kind==='full'?' full':'');L.hidden=false;
  $('#sheet').innerHTML=html;document.documentElement.style.overflow='hidden';$('#sheet').scrollTop=0;
}
function closeLayer(){$('#layer').hidden=true;layerKind='';edId='';$('#sheet').innerHTML='';document.documentElement.style.overflow=''}
const head=(t)=>`<div class="sh-head"><h2>${t}</h2><button class="x" data-act="close" aria-label="বন্ধ করুন">×</button></div>`;

/* ---------- cart & checkout ---------- */
const saveCart=()=>{lsSet('vb_cart',cart);renderCartN()};
function addToCart(id){
  const p=prods().find(x=>x.id===id);if(!p||p.soldOut)return;
  const c=cart.find(x=>x.id===id);if(c)c.qty++;else cart.push({id,name:p.name,nameEn:p.nameEn||'',price:+p.price,qty:1});
  saveCart();track('AddToCart',{content_name:p.name,value:+p.price,currency:'BDT'});toast('কার্টে যোগ হয়েছে');
}
function freeBar(sub){
  const D=S.settings.delivery||{},m=+D.freeMin||0;if(D.free===true||m<=0||!(sub>0))return '';
  const left=m-sub,pc=Math.min(100,Math.round(sub/m*100));
  return `<div class="fbar"><div>${left>0?`আর <b>${fmt(left)}</b> এর পণ্য কিনলে ডেলিভারি ফ্রি!`:'অভিনন্দন! এই অর্ডারে ডেলিভারি ফ্রি।'}</div><div class="ft"><i style="width:${pc}%"></i></div></div>`;
}
function openCart(){
  const total=cart.reduce((a,c)=>a+c.price*c.qty,0);
  showLayer('drawer',head('আপনার কার্ট')+(cart.length?`${cart.map(c=>`<div class="row-item"><div><b translate="no">${esc(lx(c,'name'))}</b><div class="hint">${fmt(c.price)} প্রতিটি</div></div><b>${fmt(c.price*c.qty)}</b>
    <div class="qty"><button data-act="qty" data-id="${esc(c.id)}" data-d="-1" aria-label="কমান">−</button><span>${bn.format(c.qty)}</span><button data-act="qty" data-id="${esc(c.id)}" data-d="1" aria-label="বাড়ান">+</button></div>
    <button class="btn btn-sm btn-danger" data-act="rm" data-id="${esc(c.id)}">সরান</button></div>`).join('')}
    ${freeBar(total)}<div class="total"><span>মোট</span><span>${fmt(total)}</span></div>
    <button class="btn btn-primary" style="width:100%" data-act="checkout">অর্ডার করতে এগিয়ে যান</button>
    <p class="hint" style="margin-top:10px">ডেলিভারি চার্জ চেকআউটে যোগ হবে।</p>`:'<div class="empty">কার্ট খালি। পণ্য যোগ করুন।</div>'));
}
const DISTRICTS=[['ঢাকা','Dhaka'],['গাজীপুর','Gazipur'],['নারায়ণগঞ্জ','Narayanganj'],['নরসিংদী','Narsingdi'],['মানিকগঞ্জ','Manikganj'],['মুন্সীগঞ্জ','Munshiganj'],['কিশোরগঞ্জ','Kishoreganj'],['টাঙ্গাইল','Tangail'],['ফরিদপুর','Faridpur'],['গোপালগঞ্জ','Gopalganj'],['মাদারীপুর','Madaripur'],['রাজবাড়ী','Rajbari'],['শরীয়তপুর','Shariatpur'],
['চট্টগ্রাম','Chattogram'],['কক্সবাজার',"Cox's Bazar"],['কুমিল্লা','Cumilla'],['ব্রাহ্মণবাড়িয়া','Brahmanbaria'],['চাঁদপুর','Chandpur'],['নোয়াখালী','Noakhali'],['ফেনী','Feni'],['লক্ষ্মীপুর','Lakshmipur'],['খাগড়াছড়ি','Khagrachhari'],['রাঙ্গামাটি','Rangamati'],['বান্দরবান','Bandarban'],
['রাজশাহী','Rajshahi'],['বগুড়া','Bogura'],['পাবনা','Pabna'],['সিরাজগঞ্জ','Sirajganj'],['নাটোর','Natore'],['নওগাঁ','Naogaon'],['চাঁপাইনবাবগঞ্জ','Chapainawabganj'],['জয়পুরহাট','Joypurhat'],
['খুলনা','Khulna'],['যশোর','Jashore'],['সাতক্ষীরা','Satkhira'],['বাগেরহাট','Bagerhat'],['কুষ্টিয়া','Kushtia'],['মাগুরা','Magura'],['নড়াইল','Narail'],['চুয়াডাঙ্গা','Chuadanga'],['মেহেরপুর','Meherpur'],['ঝিনাইদহ','Jhenaidah'],
['বরিশাল','Barishal'],['ভোলা','Bhola'],['পটুয়াখালী','Patuakhali'],['পিরোজপুর','Pirojpur'],['ঝালকাঠি','Jhalokati'],['বরগুনা','Barguna'],
['সিলেট','Sylhet'],['মৌলভীবাজার','Moulvibazar'],['হবিগঞ্জ','Habiganj'],['সুনামগঞ্জ','Sunamganj'],
['রংপুর','Rangpur'],['দিনাজপুর','Dinajpur'],['গাইবান্ধা','Gaibandha'],['কুড়িগ্রাম','Kurigram'],['লালমনিরহাট','Lalmonirhat'],['নীলফামারী','Nilphamari'],['পঞ্চগড়','Panchagarh'],['ঠাকুরগাঁও','Thakurgaon'],
['ময়মনসিংহ','Mymensingh'],['জামালপুর','Jamalpur'],['নেত্রকোণা','Netrokona'],['শেরপুর','Sherpur']];
function deliveryFor(sub){const D=S.settings.delivery||{};if(D.free===true)return 0;const m=+D.freeMin||0;if(m>0&&sub>=m)return 0;return Math.max(0,+D.charge||0)}
function deliveryNote(){const D=S.settings.delivery||{};if(D.free===true)return 'সারা বাংলাদেশে ডেলিভারি ফ্রি।';return 'সারা বাংলাদেশে ডেলিভারি চার্জ '+fmt(+D.charge||0)+'।'+((+D.freeMin>0)?' '+fmt(D.freeMin)+' বা তার বেশি অর্ডারে ডেলিভারি ফ্রি।':'')}
const imgFor=id=>{const p=S.products.concat(SAMPLES).find(x=>x.id===id);return p&&safeImg(p.image)?p.image:''};
let CK={items:[],fromCart:true};
function ckTotals(){const sub=CK.items.reduce((a,c)=>a+c.price*c.qty,0);const del=deliveryFor(sub);return{sub,del,total:sub+del,unpriced:CK.items.some(c=>!(+c.price>0))}}
function ckSummaryHtml(){
  const t=ckTotals();
  return CK.items.map(c=>{const im=imgFor(c.id);return `<div class="it"><div>${im?`<img translate="no" src="${esc(im)}" alt="">`:''}</div><div><b translate="no">${esc(lx(c,'name'))}</b><div class="qty" style="margin-top:6px"><button type="button" data-act="ckqty" data-id="${esc(c.id)}" data-d="-1" aria-label="কমান">−</button><span>${bn.format(c.qty)}</span><button type="button" data-act="ckqty" data-id="${esc(c.id)}" data-d="1" aria-label="বাড়ান">+</button></div></div><b>${+c.price>0?fmt(c.price*c.qty):'—'}</b></div>`}).join('')+
  `<div class="ln"><span>সাবটোটাল</span><span>${fmt(t.sub)}</span></div>
  <div class="ln"><span>ডেলিভারি চার্জ (সারা বাংলাদেশ)</span><span>${t.del?fmt(t.del):'ফ্রি'}</span></div>
  <div class="ln gt"><span>মোট</span><span>${fmt(t.total)}</span></div>
  ${t.unpriced?'<p class="hint">কিছু পণ্যের দাম এখনও নির্ধারিত নয়। অর্ডারের পর আমরা দাম জানিয়ে কনফার্ম করব।</p>':''}
  ${(!t.del&&!(S.settings.delivery||{}).free)||(S.settings.delivery||{}).free?'':''}`;
}
function buyNow(id){
  const p=prods().find(x=>x.id===id);if(!p||p.soldOut)return;
  track('AddToCart',{content_name:p.name,value:+p.price,currency:'BDT'});
  startCheckout([{id:p.id,name:p.name,nameEn:p.nameEn||'',price:+p.price,qty:1}],false);
}
function startCheckout(items,fromCart){
  const list=(items||cart).filter(c=>{const cur=prods().find(p=>p.id===c.id);return !(cur&&cur.soldOut)}).map(c=>({...c}));
  if(!list.length){toast('কার্টে কোনো পণ্য নেই');return}
  CK={items:list,fromCart:items?!!fromCart:true};
  track('InitiateCheckout',{value:list.reduce((a,c)=>a+c.price*c.qty,0),currency:'BDT'});
  const en=LANG==='en',fl=(k,label,inner,hint)=>`<label class="fld" data-f="${k}"><span>${label} <em class="req">*</em></span>${inner}<small class="e" hidden></small></label>`;
  showLayer('full',`<div class="sh-head"><h2>চেকআউট</h2><button class="x" data-act="close" aria-label="বন্ধ করুন">×</button></div>
  <div class="ckgrid"><form id="ckform" novalidate><div class="panel"><h3 style="margin-bottom:12px">আপনার তথ্য</h3><div id="ckmsg"></div>
    ${fl('name','প্রাপকের নাম','<input type="text" id="ckName" autocomplete="name" maxlength="60">')}
    ${fl('phone','মোবাইল নম্বর','<input type="tel" id="ckPhone" autocomplete="tel" inputmode="tel" maxlength="16" placeholder="01XXXXXXXXX">')}
    ${fl('dist','জেলা',`<select id="ckDist" translate="no"><option value="">${en?'Select district':'জেলা বাছুন'}</option>${DISTRICTS.map(d=>`<option value="${esc(d[0])}">${esc(en?d[1]:d[0])}</option>`).join('')}</select>`)}
    ${fl('addr','পুরো ঠিকানা','<textarea id="ckAddr" maxlength="300" placeholder="বাসা/রাস্তা, থানা, এলাকা"></textarea>')}
    <label class="fld"><span>নোট (ঐচ্ছিক)</span><input type="text" id="ckNote" maxlength="200"></label>
    <input type="text" id="ckHp" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">
    <button class="btn btn-primary" style="width:100%" type="submit" id="ckBtn">অর্ডার নিশ্চিত করুন</button></div></form>
  <aside class="panel cksum ckside"><h3 style="margin-bottom:6px">অর্ডার সারসংক্ষেপ</h3><div id="cksum">${ckSummaryHtml()}</div><p class="hint" style="margin-top:8px">${deliveryNote()}</p></aside></div>`);
}
async function placeOrder(){
  const g=id=>(($('#'+id)||{}).value||''),m=$('#ckmsg');
  const name=g('ckName').trim(),phone=g('ckPhone').trim(),dist=g('ckDist'),addr=g('ckAddr').trim(),note=g('ckNote').trim();
  const errs={};
  if(name.length<2)errs.name='আপনার নাম লিখুন।';
  if(!validPhone(phone))errs.phone='সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)।';
  if(!DISTRICTS.some(d=>d[0]===dist))errs.dist='জেলা বাছুন।';
  if(addr.length<8)errs.addr='পুরো ঠিকানা লিখুন (বাসা/রাস্তা, থানা)।';
  $$('#ckform .fld[data-f]').forEach(f=>{const k=f.dataset.f,e=f.querySelector('.e'),bad=!!errs[k];f.classList.toggle('bad',bad);if(e){e.hidden=!bad;e.textContent=bad?trs(errs[k]):''}});
  if(Object.keys(errs).length){m.innerHTML='<div class="msg err">'+trs('নাম, মোবাইল নম্বর, জেলা ও ঠিকানা — সবগুলো বাধ্যতামূলক।')+'</div>';const f=$('#ckform .fld.bad input, #ckform .fld.bad select, #ckform .fld.bad textarea');if(f)f.focus();return}
  if(g('ckHp'))return;
  {const rec=lsGet('vb_myorders',[]),last=rec[0]&&new Date(rec[0].createdAt).getTime()||0;
   if(Date.now()-last<20000){m.innerHTML='<div class="msg err">'+trs('একটু অপেক্ষা করুন। আপনার আগের অর্ডার এইমাত্র পাঠানো হয়েছে।')+'</div>';return}
   if(rec.filter(o=>Date.now()-new Date(o.createdAt).getTime()<3600000).length>=8){m.innerHTML='<div class="msg err">'+trs('এক ঘণ্টায় অনেক বেশি অর্ডার করা হয়েছে। পরে চেষ্টা করুন বা হোয়াটসঅ্যাপে জানান।')+'</div>';return}}
  const lines=[];
  for(const c of CK.items){const cur=prods().find(p=>p.id===c.id);
    if(cur&&cur.soldOut){m.innerHTML='<div class="msg err"><span translate="no">'+esc(lx(cur,'name'))+'</span> '+trs('এখন স্টকে নেই। পণ্যটি সরিয়ে আবার চেষ্টা করুন।')+'</div>';return}
    lines.push({id:c.id,name:cur?cur.name:c.name,nameEn:(cur?cur.nameEn:c.nameEn)||'',price:cur?+cur.price:+c.price,qty:Math.min(99,Math.max(1,c.qty|0))})}
  const subtotal=lines.reduce((a,c)=>a+c.price*c.qty,0),delivery=deliveryFor(subtotal),total=subtotal+delivery;
  const btn=$('#ckBtn');if(btn){btn.disabled=true}
  const order={id:'VB'+Date.now().toString(36).toUpperCase(),createdAt:new Date().toISOString(),
    customer:{id:'guest',name,email:'',phone:normPhone(phone)},ship:{name,phone:normPhone(phone),district:dist,address:addr,note},
    items:lines,subtotal,delivery,total,status:STATUSES[0]};
  let saved=false;
  if(db){try{const k=platformUid;if(!k)throw 0;const ref=db.doc('orders/'+k),cur=await ref.get(),list=cur.exists?(cur.data().orders||[]):[];await ref.set({uid:k,orders:[order,...list].slice(0,150)});saved=true}catch(e){saved=false}}
  else{const all=lsGet('vb_orders',[]);all.unshift(order);saved=lsSet('vb_orders',all.slice(0,300));S.orders=all}
  const mine=lsGet('vb_myorders',[]);mine.unshift(order);lsSet('vb_myorders',mine.slice(0,50));
  sendWebhook(order);track('Purchase',{value:total,currency:'BDT',order_id:order.id});
  if(CK.fromCart){cart=[];saveCart()}
  const msg=`নতুন অর্ডার #${order.id}\nনাম: ${name}\nফোন: ${normPhone(phone)}\nজেলা: ${dist}\nঠিকানা: ${addr}\n${lines.map(i=>`- ${i.name} × ${i.qty}${i.price>0?' = '+fmt(i.price*i.qty):''}`).join('\n')}\nডেলিভারি: ${delivery?fmt(delivery):'ফ্রি'}\nমোট: ${fmt(total)}${note?'\nনোট: '+note:''}`;
  showLayer('drawer',head('অর্ডার জমা হয়েছে')+`<div class="msg ${saved?'ok':'err'}">${saved?'আপনার অর্ডার নম্বর <b>#'+esc(order.id)+'</b>। আমরা শীঘ্রই যোগাযোগ করব।':'অর্ডার এই ব্রাউজারে সংরক্ষিত হয়েছে, কিন্তু দোকানের তালিকায় পৌঁছায়নি। নিচের বাটনে হোয়াটসঅ্যাপে পাঠিয়ে দিন।'}</div>
    <a class="btn btn-wa" style="width:100%" href="${esc(waLink(msg))}" target="_blank" rel="noopener">অর্ডার হোয়াটসঅ্যাপে পাঠান</a>
    <button class="btn" style="width:100%;margin-top:10px" data-act="close">কেনাকাটা চালিয়ে যান</button>`);
}
async function sendWebhook(o){
  const u=safeUrl(S.settings.integrations.sheetsWebhook);if(!u)return;
  try{await fetch(u,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain'},body:JSON.stringify(o)})}catch(e){}
}

/* ---------- auth (browser-side demo of the real flow) ---------- */
const enc=new TextEncoder(),hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function hashPw(pw,salt,it){const k=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:it||120000,hash:'SHA-256'},k,256))}
const code6=()=>String(100000+rnd(1)[0]%900000);
const mkPending=id=>({id,e:code6(),p:code6(),exp:Date.now()+600000,tries:0});
let A={mode:'login',next:null,pending:null,msg:''};
function openAuth(mode,next){A={mode,next:next||null,pending:A.pending,msg:''};if(mode==='verify'&&me&&!A.pending)A.pending=mkPending(me.id);renderAuth(true)}
function renderAuth(first){
  const msg=A.msg?`<div class="msg err" role="alert">${esc(A.msg)}</div>`:'';
  let body='';
  if(A.mode==='verify'){
    const acct=accounts.find(a=>a.id===A.pending?.id);
    body=`${head('ইমেইল ও ফোন যাচাই')}<p class="hint" style="margin-bottom:12px">ইমেইল ও ফোনে কোড পাঠানোর কথা: ${esc(acct?acct.email:'')}, ${esc(acct?acct.phone:'')}</p>
    <div class="demo">ডেমো মোড: ইমেইল-SMS পাঠানোর সার্ভার এখানে যুক্ত নেই, তাই কোড এখানেই দেখাচ্ছে।<br>ইমেইল কোড <b>${esc(A.pending.e)}</b> &nbsp; ফোন কোড <b>${esc(A.pending.p)}</b></div>${msg}
    <form id="authform" data-mode="verify" novalidate><label class="fld"><span>ইমেইল কোড</span><input type="text" id="cE" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></label>
    <label class="fld"><span>ফোন কোড</span><input type="text" id="cP" inputmode="numeric" maxlength="6"></label>
    <button class="btn btn-primary" style="width:100%" type="submit">যাচাই করুন</button></form>`;
  }else{
    const su=A.mode==='signup';
    body=`${head(su?'নতুন অ্যাকাউন্ট':'লগইন')}<div class="seg" role="tablist"><button role="tab" aria-selected="${!su}" data-act="authmode" data-m="login">লগইন</button><button role="tab" aria-selected="${su}" data-act="authmode" data-m="signup">সাইন আপ</button></div>${msg}
    <form id="authform" data-mode="${A.mode}" novalidate>
    ${su?`<label class="fld"><span>পুরো নাম</span><input type="text" id="aName" autocomplete="name" maxlength="60"></label>
    <label class="fld"><span>ইমেইল</span><input type="email" id="aEmail" autocomplete="email" maxlength="120"></label>
    <label class="fld"><span>মোবাইল নম্বর</span><input type="tel" id="aPhone" autocomplete="tel" maxlength="16" placeholder="০১XXXXXXXXX"></label>`
    :`<label class="fld"><span>ইমেইল বা মোবাইল নম্বর</span><input type="text" id="aId" autocomplete="username" maxlength="120"></label>`}
    <label class="fld"><span>পাসওয়ার্ড</span><input type="password" id="aPw" maxlength="72" autocomplete="${su?'new-password':'current-password'}">${su?'<small>কমপক্ষে ৮ অক্ষর, অক্ষর ও সংখ্যা দুটোই থাকতে হবে।</small>':''}</label>
    <button class="btn btn-primary" style="width:100%" type="submit">${su?'অ্যাকাউন্ট খুলুন':'লগইন করুন'}</button></form>`;
  }
  showLayer('center',body);
  Object.entries(A.vals||{}).forEach(([id,v])=>{const e=$('#'+id);if(e)e.value=v});
  const f=$('#authform input:not([value=""])');const g=$('#aPw')||$('#cE');if(first&&g&&A.vals&&Object.keys(A.vals).length)g.focus();else if(f&&first)f.focus();
}
async function authSubmit(){
  const mode=$('#authform').dataset.mode;A.msg='';
  A.vals={};['aName','aEmail','aPhone','aId'].forEach(id=>{const e=$('#'+id);if(e)A.vals[id]=e.value});
  try{
    if(mode==='signup'){
      const name=$('#aName').value.trim(),email=$('#aEmail').value.trim().toLowerCase(),phone=normPhone($('#aPhone').value),pw=$('#aPw').value;
      if(name.length<2)A.msg='নাম লিখুন।';else if(!validEmail(email))A.msg='সঠিক ইমেইল দিন।';else if(!validPhone(phone))A.msg='সঠিক মোবাইল নম্বর দিন (০১XXXXXXXXX)।';
      else if(pw.length<8||!/[A-Za-z]/.test(pw)||!/\d/.test(pw))A.msg='পাসওয়ার্ড কমপক্ষে ৮ অক্ষর হতে হবে এবং অক্ষর ও সংখ্যা দুটোই থাকতে হবে।';
      else if(accounts.some(a=>a.email===email||a.phone===phone))A.msg='এই ইমেইল বা ফোন দিয়ে আগেই অ্যাকাউন্ট আছে। লগইন করুন।';
      if(A.msg)return renderAuth();
      const salt=uid()+uid(),acct={id:uid()+uid(),name,email,phone,salt,it:210000,hash:await hashPw(pw,salt,210000),verifiedEmail:false,verifiedPhone:false,createdAt:Date.now()};
      accounts.push(acct);lsSet('vb_accounts',accounts);A.pending=mkPending(acct.id);A.mode='verify';return renderAuth(true);
    }
    if(mode==='login'){
      const L=lsGet('vb_lock',{n:0,until:0});
      if(Date.now()<L.until){A.msg='অনেকবার ভুল হয়েছে। আবার চেষ্টা করুন '+bn.format(Math.ceil((L.until-Date.now())/60000))+' মিনিট পরে।';return renderAuth()}
      const id=$('#aId').value.trim().toLowerCase(),pw=$('#aPw').value;
      const acct=accounts.find(a=>a.email===id||a.phone===normPhone(id));
      const h=await hashPw(pw,acct?acct.salt:'x',acct?acct.it:120000);
      if(!acct||acct.hash!==h){L.n++;if(L.n>=5){L.until=Date.now()+300000;L.n=0}lsSet('vb_lock',L);A.msg='ইমেইল/ফোন বা পাসওয়ার্ড ঠিক নেই।';return renderAuth()}
      lsSet('vb_lock',{n:0,until:0});
      if(!(acct.verifiedEmail&&acct.verifiedPhone)){A.pending=mkPending(acct.id);A.mode='verify';return renderAuth(true)}
      me=acct;lsSet('vb_session',{id:acct.id,t:Date.now()});return afterAuth();
    }
    if(mode==='verify'){
      const P=A.pending;if(!P){A.mode='login';return renderAuth()}
      if(Date.now()>P.exp){A.pending=mkPending(P.id);A.msg='কোডের মেয়াদ শেষ। নতুন কোড দেওয়া হয়েছে।';return renderAuth(true)}
      if($('#cE').value.trim()!==P.e||$('#cP').value.trim()!==P.p){
        P.tries++;if(P.tries>=5){A.pending=null;A.mode='login';A.msg='অনেকবার ভুল কোড দেওয়া হয়েছে। আবার লগইন করে নতুন কোড নিন।';return renderAuth()}
        A.msg='কোড মেলেনি। আবার দেখে লিখুন।';return renderAuth()}
      const acct=accounts.find(a=>a.id===P.id);acct.verifiedEmail=acct.verifiedPhone=true;lsSet('vb_accounts',accounts);
      me=acct;lsSet('vb_session',{id:acct.id,t:Date.now()});A.pending=null;return afterAuth();
    }
  }catch(e){A.msg='কিছু একটা ভুল হয়েছে। আবার চেষ্টা করুন।';renderAuth()}
}
function afterAuth(){A.vals={};renderAccountBtn();toast('স্বাগতম, '+me.name);const n=A.next;A.next=null;if(n)n();else closeLayer()}
function openAccount(){
  if(!me)return openAuth('login');
  const mine=lsGet('vb_myorders',[]).filter(o=>o.customer.id===me.id);
  showLayer('drawer',head('আমার অ্যাকাউন্ট')+`<div class="panel"><b>${esc(me.name)}</b><div class="hint">${esc(me.email)} · ${esc(me.phone)}</div><span class="pill" style="margin-top:8px">${isVerified()?'যাচাই করা':'যাচাই বাকি'}</span></div>
  <h3 style="margin-bottom:8px">আমার অর্ডার</h3>${mine.length?mine.map(o=>`<div class="orow"><div class="top2"><b>#${esc(o.id)}</b><span>${esc(fmt(o.total))}</span></div><div class="hint">${new Date(o.createdAt).toLocaleString(LOC())} · ${o.items.map(i=>'<span translate="no">'+esc(lx(i,'name'))+'</span> × '+bn.format(i.qty)).join(', ')}</div></div>`).join(''):'<div class="empty">এখনও কোনো অর্ডার নেই।</div>'}
  <button class="btn" style="margin-top:16px;width:100%" data-act="logout">লগআউট</button>`);
}

/* ---------- admin gate (password is a second lock on top of the platform's editor permission) ---------- */
let adminUntil=0,adminBusy=false,ordersSub=false;
const strongPw=p=>p.length>=10&&/[A-Za-z]/.test(p)&&/\d/.test(p);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function getSec(){if(db){try{const x=await db.doc('site/security').get();return x.exists?x.data():null}catch(e){return null}}return lsGet('vb_adminpw',null)}
async function putSec(o){if(db)await db.doc('site/security').set(o);else lsSet('vb_adminpw',o)}
function unlockAdmin(){
  if(!platformAdmin)return;isAdmin=true;adminUntil=Date.now()+1800000;renderMenu();renderSite();
  if(db&&!ordersSub){ordersSub=true;db.collection('orders').onSnapshot(q=>{S.orders=flattenOrders(q);if(layerKind==='wide'&&adminTab==='orders')refreshOrders()},()=>{})}
}
function adminLock(silent){isAdmin=false;if(layerKind==='wide'||layerKind==='center'&&edId||$('#pendbody'))closeLayer();renderMenu();renderSite();if(silent!==true)toast('অ্যাডমিন প্যানেল লক হয়েছে')}
function touchAdmin(){if(isAdmin)adminUntil=Date.now()+1800000}
document.addEventListener('click',touchAdmin,true);document.addEventListener('input',touchAdmin,true);
setInterval(()=>{if(isAdmin&&Date.now()>adminUntil)adminLock(true)},20000);
async function adminEntry(){
  if(isAdmin&&Date.now()<adminUntil){openAdmin();return}
  isAdmin=false;let mode='login';
  if(platformAdmin){const sec=await getSec();if(!sec)mode='setup'}
  renderAdminGate(mode,'');
}
function renderAdminGate(mode,msg){
  const m=msg?`<div class="msg err" role="alert">${esc(msg)}</div>`:'';
  showLayer('center',head('অ্যাডমিন প্যানেল')+(mode==='setup'
   ?`<p class="hint" style="margin-bottom:12px">প্রথমবার: নিজের অ্যাডমিন পাসওয়ার্ড বানান। কমপক্ষে ১০ অক্ষর, অক্ষর ও সংখ্যা দুটোই থাকতে হবে।</p>${m}<form id="adminform" data-mode="setup" novalidate><label class="fld"><span>নতুন অ্যাডমিন পাসওয়ার্ড</span><input type="password" id="apw" maxlength="72" autocomplete="new-password"></label><label class="fld"><span>পাসওয়ার্ড আবার লিখুন</span><input type="password" id="apw2" maxlength="72" autocomplete="new-password"></label><button class="btn btn-primary" style="width:100%" type="submit">পাসওয়ার্ড সেট করুন</button></form>`
   :`<p class="hint" style="margin-bottom:12px">শুধু দোকানের অ্যাডমিন প্রবেশ করতে পারবেন।</p>${m}<form id="adminform" data-mode="login" novalidate><label class="fld"><span>অ্যাডমিন পাসওয়ার্ড</span><input type="password" id="apw" maxlength="72" autocomplete="current-password"></label><button class="btn btn-primary" style="width:100%" type="submit">প্রবেশ করুন</button></form>`));
  const f=$('#apw');if(f)f.focus();
}
async function adminSubmit(){
  if(adminBusy)return;adminBusy=true;
  try{
    const mode=$('#adminform').dataset.mode,pw=$('#apw').value;
    if(mode==='setup'){
      if(!platformAdmin){renderAdminGate('login','পাসওয়ার্ড ভুল, অথবা এই অ্যাকাউন্টে অ্যাডমিন অনুমতি নেই।');return}
      if(!strongPw(pw)){renderAdminGate('setup','পাসওয়ার্ড কমপক্ষে ১০ অক্ষর হতে হবে এবং অক্ষর ও সংখ্যা দুটোই থাকতে হবে।');return}
      if(pw!==$('#apw2').value){renderAdminGate('setup','পাসওয়ার্ড দুটি মেলেনি।');return}
      const salt=uid()+uid(),it=310000;await putSec({salt,it,hash:await hashPw(pw,salt,it),t:Date.now()});
      unlockAdmin();openAdmin();return;
    }
    const L=lsGet('vb_alock',{n:0,until:0});
    if(Date.now()<L.until){renderAdminGate('login','অনেকবার ভুল হয়েছে। ১০ মিনিট পরে আবার চেষ্টা করুন।');return}
    await sleep(700);
    let ok=false;
    if(platformAdmin){const sec=await getSec();ok=!!(sec&&sec.hash===await hashPw(pw,sec.salt,sec.it))}
    else await hashPw(pw,'x',310000);
    if(!ok){L.n++;if(L.n>=5){L.until=Date.now()+600000;L.n=0}lsSet('vb_alock',L);renderAdminGate('login','পাসওয়ার্ড ভুল, অথবা এই অ্যাকাউন্টে অ্যাডমিন অনুমতি নেই।');return}
    lsSet('vb_alock',{n:0,until:0});unlockAdmin();openAdmin();
  }finally{adminBusy=false}
}
async function changeAdminPw(){
  const cur=$('#pwCur').value,n1=$('#pwNew').value,n2=$('#pwNew2').value,m=$('#pwMsg');
  if(!strongPw(n1)){m.textContent='নতুন পাসওয়ার্ড কমপক্ষে ১০ অক্ষর, অক্ষর ও সংখ্যা মিলিয়ে হতে হবে।';return}
  if(n1!==n2){m.textContent='নতুন পাসওয়ার্ড দুটি মেলেনি।';return}
  const sec=await getSec();
  if(!sec||sec.hash!==await hashPw(cur,sec.salt,sec.it)){m.textContent='বর্তমান পাসওয়ার্ড ঠিক নেই।';return}
  try{const salt=uid()+uid(),it=310000;await putSec({salt,it,hash:await hashPw(n1,salt,it),t:Date.now()});m.textContent='পাসওয়ার্ড বদলেছে।';['pwCur','pwNew','pwNew2'].forEach(i=>{$('#'+i).value=''})}catch(e){m.textContent='সংরক্ষণ হয়নি।'}
}

/* ---------- admin ---------- */
const ATABS=[['dash','ড্যাশবোর্ড'],['general','সাধারণ ও ক্রেডিট'],['hero','হিরো ছবি'],['team','টিম মেম্বার'],['categories','ক্যাটাগরি'],['products','পণ্য'],['orders','অর্ডার'],['social','ফেসবুক ও লিংক'],['integrations','ইন্টিগ্রেশন'],['security','নিরাপত্তা']];
function openAdmin(tab){
  if(!isAdmin)return;adminTab=tab||adminTab;
  showLayer('wide','<div class="sh-head"><h2>অ্যাডমিন প্যানেল</h2><div style="display:flex;gap:8px"><button class="btn btn-sm" data-act="adminlock">লক করুন</button><button class="x" data-act="close" aria-label="বন্ধ করুন">×</button></div></div>'+`<p class="hint" style="margin:-8px 0 12px">এখানে যা বদলাবেন সাথে সাথে লাইভ সাইটে দেখা যাবে। কোড আপলোড লাগবে না।</p>
  <div class="tabs" role="tablist">${ATABS.map(t=>`<button role="tab" data-act="atab" data-t="${t[0]}" aria-selected="${t[0]===adminTab}">${t[1]}</button>`).join('')}</div><div id="abody"></div><div class="savebar" id="savebar" role="status">পরিবর্তন নিজে থেকেই সংরক্ষিত হয়।</div>`);
  renderAdminBody();
}
const fld=(label,path,o={})=>{const v=esc(getPath(S.settings,path)||'');return `<label class="fld"><span>${label}</span>${o.area?`<textarea maxlength="400" data-path="${path}" placeholder="${esc(o.ph||'')}">${v}</textarea>`:`<input type="${o.type||'text'}" maxlength="300" data-path="${path}" value="${v}" placeholder="${esc(o.ph||'')}" autocomplete="off">`}${o.hint?`<small>${o.hint}</small>`:''}</label>`};
function renderAdminBody(){
  const el=$('#abody');if(!el)return;
  const Ly=$('#layer');if(Ly&&layerKind==='wide')Ly.classList.toggle('full',adminTab==='orders');
  $$('.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===adminTab));
  const s=S.settings;let h='';
  if(adminTab==='general')h=`<div class="panel"><h3>দোকানের তথ্য</h3>${fld('দোকানের নাম','shopName')}${fld('দোকানের নাম (English)','shopNameEn')}${fld('উপরের ঘোষণা বার','announcement',{hint:'খালি রাখলে বারটি দেখাবে না। যেমন: ঈদ অফার চলছে।'})}${fld('ঘোষণা বার (English)','announcementEn')}</div>
  <div class="panel"><h3>যোগাযোগ</h3>${fld('হোয়াটসঅ্যাপ/ফোন নম্বর','whatsapp',{type:'tel',hint:'০১৩… লিখলেই চলবে, হোয়াটসঅ্যাপ লিংক নিজে বানাবে।'})}</div>
  <div class="panel"><h3>ডেলিভারি চার্জ</h3>${fld('ডেলিভারি চার্জ (৳), সারা বাংলাদেশ','delivery.charge',{type:'number',hint:'ডিফল্ট ১৩০ টাকা। এই টাকাই চেকআউটে যোগ হবে।'})}
  <label style="display:flex;gap:8px;align-items:center;margin:4px 0 14px"><input type="checkbox" data-pathc="delivery.free" ${s.delivery&&s.delivery.free?'checked':''}> সব অর্ডারে ডেলিভারি ফ্রি করুন</label>
  ${fld('এত টাকা বা বেশি অর্ডারে ডেলিভারি ফ্রি (৳)','delivery.freeMin',{type:'number',hint:'খালি বা ০ রাখলে এই সুবিধা বন্ধ থাকবে।'})}</div>
  <div class="panel"><h3>ফুটার ক্রেডিট</h3>${fld('ডিজাইন অ্যান্ড ডেভেলপড বাই','credit.dev')}${fld('ফাউন্ডার','credit.founder')}</div>`;
  if(adminTab==='hero')h=`<div class="panel"><h3>হিরো ছবি</h3><p class="hint" style="margin-bottom:12px">দুই রকম ছবি দিন। ছবি নিজে থেকে মাপমতো কেটে ও ছোট করে সাইটে বসবে, তাই মোবাইলেও দ্রুত খুলবে।</p>
  <div class="two"><div class="upl"><b>ডেস্কটপ ছবি</b><div class="pv d">${safeImg(s.hero.desktop)?`<img src="${esc(s.hero.desktop)}" alt="">`:'ছবি নেই'}</div><span class="hint">সেরা মাপ ১৯২০×৮০০ (চওড়া)</span>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><span class="btn btn-sm filebtn">ছবি বাছুন<input type="file" accept="image/*" data-up="hero.desktop" aria-label="ডেস্কটপ হিরো ছবি"></span>${s.hero.desktop?'<button class="btn btn-sm btn-danger" data-act="clearimg" data-p="hero.desktop">সরান</button>':''}</div></div>
  <div class="upl"><b>মোবাইল ছবি</b><div class="pv m">${safeImg(s.hero.mobile)?`<img src="${esc(s.hero.mobile)}" alt="">`:'ছবি নেই'}</div><span class="hint">সেরা মাপ ১০৮০×১২০০ (প্রায় চৌকো)</span>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><span class="btn btn-sm filebtn">ছবি বাছুন<input type="file" accept="image/*" data-up="hero.mobile" aria-label="মোবাইল হিরো ছবি"></span>${s.hero.mobile?'<button class="btn btn-sm btn-danger" data-act="clearimg" data-p="hero.mobile">সরান</button>':''}</div></div></div>
  <p class="hint" id="upmsg" style="margin-top:10px">একটি ছবি দিলে সেটাই দুই জায়গায় চলবে।</p></div>
  <div class="panel"><h3>হিরো লেখা</h3>${fld('বড় শিরোনাম','hero.title')}${fld('বড় শিরোনাম (English)','hero.titleEn')}${fld('ছোট বর্ণনা','hero.sub',{area:1})}${fld('ছোট বর্ণনা (English)','hero.subEn',{area:1})}${fld('বাটনের লেখা','hero.cta')}${fld('বাটনের লেখা (English)','hero.ctaEn')}</div>`;
  if(adminTab==='products')h=productsAdmin();
  if(adminTab==='orders')h=ordersAdmin();
  if(adminTab==='social')h=`<div class="panel"><h3>ফেসবুক ও সোশ্যাল লিংক</h3><p class="hint" style="margin-bottom:10px">প্রতিটি লিংকের জন্য সাইটে আলাদা QR কোড ও বাটন তৈরি হয়। শুধু https:// লিংক চলবে।</p>
  ${(s.social||[]).map((l,i)=>`<div class="panel" style="background:var(--surface)"><label class="fld"><span>নাম</span><input type="text" data-soc="${i}" data-k="label" value="${esc(l.label)}"></label><label class="fld"><span>নাম (English)</span><input type="text" data-soc="${i}" data-k="labelEn" value="${esc(l.labelEn||'')}"></label><label class="fld"><span>লিংক</span><input type="url" data-soc="${i}" data-k="url" value="${esc(l.url)}" placeholder="https://www.facebook.com/…">${l.url&&!safeUrl(l.url)?'<small style="color:var(--accent-2)">লিংকটি https:// দিয়ে শুরু হতে হবে।</small>':''}</label><button class="btn btn-sm btn-danger" data-act="socdel" data-i="${i}">মুছুন</button></div>`).join('')}
  <button class="btn btn-sm btn-primary" data-act="socadd">+ নতুন ফেসবুক লিংক যোগ করুন</button></div>`;
  if(adminTab==='integrations')h=`<div class="panel"><h3>অ্যাড ও ট্র্যাকিং প্ল্যাটফর্ম</h3><p class="hint" style="margin-bottom:10px">আইডি বসিয়ে রাখুন। সাইট নিজের ডোমেইনে চালু হলে এই আইডিতে ইভেন্ট যাবে।</p>
  <div class="two">${fld('Meta (Facebook) Pixel ID','integrations.metaPixel')}${fld('TikTok Pixel ID','integrations.tiktokPixel')}${fld('Google Analytics (GA4) ID','integrations.ga4',{ph:'G-XXXXXXX'})}${fld('Telegram চ্যাট আইডি','integrations.telegram')}</div></div>
  <div class="panel"><h3>অর্ডার ডেটা অন্য জায়গায় পাঠান</h3>${fld('Google Sheets / Webhook লিংক','integrations.sheetsWebhook',{type:'url',hint:'প্রতিটি নতুন অর্ডার এই লিংকে JSON হিসেবে যাবে। যেমন Google Apps Script লিংক।'})}</div>
  <div class="panel"><h3>এই সেশনের লাইভ ইভেন্ট</h3>${S.events.length?S.events.slice(0,10).map(e=>`<div class="ev"><b>${esc(e.name)}</b><span class="hint">${e.t.toLocaleTimeString(LOC())}</span></div>`).join(''):'<p class="hint">সাইটে পণ্য কার্টে দিলে বা অর্ডার করলে এখানে ইভেন্ট দেখাবে (PageView, AddToCart, InitiateCheckout, Purchase)।</p>'}</div>`;
  if(adminTab==='dash')h=dashAdmin();
  if(adminTab==='team')h=teamAdmin();
  if(adminTab==='categories')h=categoriesAdmin();
  if(adminTab==='security')h=securityAdmin();
  if(adminTab==='general')h+=(window.__VB_STATIC?publishPanel():'')+backupPanel();
  el.innerHTML=h;
}
function categoriesAdmin(){
  const cats=S.settings.categories||[],src=S.products.length?S.products:SAMPLES;
  return `<div class="panel"><h3>পণ্যের ক্যাটাগরি</h3><p class="hint" style="margin-bottom:12px">ক্যাটাগরি বানালে সাইটে পণ্যের উপরে ট্যাব আকারে দেখাবে। পণ্যের ট্যাবে গিয়ে প্রতিটি পণ্যের ক্যাটাগরি ঠিক করুন।</p>
  ${cats.map(c=>`<div class="catrow"><div class="two" style="grid-template-columns:1fr 1fr"><input type="text" maxlength="40" data-cat="${esc(c.id)}" value="${esc(c.name)}" aria-label="ক্যাটাগরির নাম"><input type="text" maxlength="40" data-catn="${esc(c.id)}" value="${esc(c.nameEn||'')}" placeholder="English" aria-label="ক্যাটাগরির নাম (English)"></div><span class="hint">${bn.format(src.filter(p=>p.category===c.id).length)} পণ্য</span><button class="btn btn-sm btn-danger" data-act="catdel" data-id="${esc(c.id)}">মুছুন</button></div>`).join('')}
  <div class="catrow" style="margin-top:12px"><div class="two" style="grid-template-columns:1fr 1fr"><input type="text" id="newCat" maxlength="40" placeholder="নতুন ক্যাটাগরির নাম"><input type="text" id="newCatEn" maxlength="40" placeholder="English name"></div><button class="btn btn-sm btn-primary" data-act="catadd">যোগ করুন</button></div></div>`;
}
function securityAdmin(){
  const li=(t,d)=>`<li><b>${t}</b><span>${d}</span></li>`;
  return `<div class="panel"><h3>অ্যাডমিন পাসওয়ার্ড বদলান</h3>
  <form id="pwform" novalidate><label class="fld"><span>বর্তমান পাসওয়ার্ড</span><input type="password" id="pwCur" maxlength="72" autocomplete="current-password"></label>
  <div class="two"><label class="fld"><span>নতুন পাসওয়ার্ড</span><input type="password" id="pwNew" maxlength="72" autocomplete="new-password"></label><label class="fld"><span>আবার লিখুন</span><input type="password" id="pwNew2" maxlength="72" autocomplete="new-password"></label></div>
  <button class="btn btn-sm btn-primary" type="submit">পাসওয়ার্ড বদলান</button> <span class="hint" id="pwMsg" role="status"></span></form>
  <p class="hint" style="margin-top:10px">পাসওয়ার্ড ভুলে গেলে Claude-কে বলুন, আপনার মালিকের অ্যাকাউন্ট থেকে রিসেট করে দেবে।</p></div>
  <div class="panel"><h3>চালু থাকা সুরক্ষা</h3><ul class="sec-list">
  ${li('অ্যাডমিন পাসওয়ার্ড: দ্বিতীয় তালা','প্যানেল সবাই খুলতে চাইতে পারে, কিন্তু ঢুকতে লাগে অ্যাডমিন পাসওয়ার্ড এবং প্ল্যাটফর্মের এডিট অনুমতি, দুটোই। পাসওয়ার্ড শুধু হ্যাশ হয়ে রাখা থাকে, ৫ বার ভুলে ১০ মিনিট লক, ৩০ মিনিট কাজ না করলে নিজে থেকে লক হয়।')}
  ${li('সাইট বদলানো শুধু অ্যাডমিন','পণ্য, ছবি, লেখা ও সেটিং বদলানোর অনুমতি প্ল্যাটফর্ম নিজে যাচাই করে। ভিজিটর এসব অপশন দেখতেও পায় না, বদলাতেও পারে না।')}
  ${li('অর্ডার ও কাস্টমারের তথ্য গোপন','অর্ডারের তালিকা শুধু অ্যাডমিন দেখতে পায়। ক্রেতা শুধু নিজের অর্ডার লিখতে পারে।')}
  ${li('পাসওয়ার্ড হ্যাশ করা','পাসওয়ার্ড সরাসরি রাখা হয় না (PBKDF2)। কমপক্ষে ৮ অক্ষর, অক্ষর ও সংখ্যা লাগে।')}
  ${li('ইনপুট ও লিংক ফিল্টার','সব লেখা নিরাপদভাবে দেখানো হয়। লিংক শুধু https://, ছবি শুধু নির্দিষ্ট ধরনের। অর্ডারের দাম সবসময় সাইটের বর্তমান দাম থেকে নেওয়া হয়।')}</ul></div>
  <div class="panel"><h3>আপনার করণীয়</h3><ul class="sec-list todo">
  ${li('Editor দেওয়ার আগে ভাবুন','শেয়ার মেনুতে যাকে Editor করবেন সে এই প্যানেলের সব ক্ষমতা পাবে। শুধু বিশ্বাসযোগ্য কাউকে দিন।')}
  ${li('নিজের claude.ai অ্যাকাউন্ট সুরক্ষিত রাখুন','অ্যাডমিন অধিকার আপনার ওই অ্যাকাউন্টের সাথে বাঁধা। শক্ত পাসওয়ার্ড দিন এবং অন্যকে লগইন দেবেন না।')}</ul></div>`;
}
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
function teamAdmin(){
  const T=S.settings.team||[];
  return `<div class="panel"><h3>টিম মেম্বার</h3><p class="hint" style="margin-bottom:12px">হিরো সেকশনে টিমের ছবি, নাম ও পদবি দেখাবে। ছবি নিজে থেকে পোর্ট্রেট (৩:৪) মাপে কাটা হবে, তাই মুখ মাঝখানে রেখে ছবি দিন। সর্বোচ্চ ১২ জন।</p>
  ${T.map((m,i)=>`<div class="prow"><div class="upl"><div class="pv tm34">${safeImg(m.photo)?`<img src="${esc(m.photo)}" alt="">`:'ছবি নেই'}</div><span class="btn btn-sm filebtn">ছবি বাছুন<input type="file" accept="image/*" data-tup="${i}" aria-label="টিম মেম্বারের ছবি"></span></div>
  <div><label class="fld"><span>নাম</span><input type="text" maxlength="60" data-tm="${i}" data-k="name" value="${esc(m.name)}"></label><label class="fld"><span>নাম (English)</span><input type="text" maxlength="60" data-tm="${i}" data-k="nameEn" value="${esc(m.nameEn||'')}"></label>
  <div class="two"><label class="fld"><span>পদবি</span><input type="text" maxlength="60" data-tm="${i}" data-k="role" value="${esc(m.role)}" placeholder="যেমন: ফাউন্ডার"></label><label class="fld"><span>পদবি (English)</span><input type="text" maxlength="60" data-tm="${i}" data-k="roleEn" value="${esc(m.roleEn||'')}" placeholder="e.g. Founder"></label></div>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-sm" data-act="tmmove" data-i="${i}" data-d="-1" ${i?'':'disabled'}>↑ উপরে</button><button class="btn btn-sm" data-act="tmmove" data-i="${i}" data-d="1" ${i<T.length-1?'':'disabled'}>↓ নিচে</button><button class="btn btn-sm btn-danger" data-act="tmdel" data-i="${i}">সরান</button></div></div></div>`).join('')}
  ${T.length<12?'<button class="btn btn-sm btn-primary" data-act="tmadd" style="margin-top:12px">+ নতুন টিম মেম্বার</button>':''}<p class="hint" id="tmmsg" style="margin-top:8px"></p></div>`;
}
function prodForm(p,ed){
  const cats=S.settings.categories||[];
  return `<div class="prow" data-pid="${esc(p.id)}"><div class="upl"><div class="pv p">${safeImg(p.image)?`<img src="${esc(p.image)}" alt="">`:'ছবি নেই'}</div><span class="btn btn-sm filebtn">ছবি<input type="file" accept="image/*" data-pup="${esc(p.id)}" aria-label="পণ্যের ছবি"></span></div>
  <div><label class="fld"><span>নাম</span><input type="text" maxlength="80" data-pf="name" value="${esc(p.name)}"></label>
  <label class="fld"><span>নাম (English)</span><input type="text" maxlength="80" data-pf="nameEn" value="${esc(p.nameEn||'')}"></label>
  <label class="fld"><span>ক্যাটাগরি</span><select data-pf="category"><option value="">ক্যাটাগরি ছাড়া</option>${cats.map(c=>`<option value="${esc(c.id)}"${c.id===p.category?' selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
  <div class="two"><label class="fld"><span>দাম (৳)</span><input type="number" min="0" max="10000000" data-pf="price" value="${esc(p.price)}"></label><label class="fld"><span>আগের দাম (ঐচ্ছিক)</span><input type="number" min="0" max="10000000" data-pf="oldPrice" value="${esc(p.oldPrice||'')}"></label></div>
  <label class="fld"><span>বর্ণনা</span><textarea maxlength="200" data-pf="desc">${esc(p.desc)}</textarea></label>
  <label class="fld"><span>বর্ণনা (English)</span><textarea maxlength="200" data-pf="descEn">${esc(p.descEn||'')}</textarea></label>
  <label style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><input type="checkbox" data-pf="active" ${p.active!==false?'checked':''}> সাইটে দেখান</label>
  <label style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><input type="checkbox" data-pf="soldOut" ${p.soldOut?'checked':''}> স্টক আউট <small class="hint">(সাইটে "স্টক আউট" দেখাবে, অর্ডার বন্ধ থাকবে)</small></label>
  ${ed?`<button class="btn btn-sm btn-danger" data-act="pdelask" data-id="${esc(p.id)}">পণ্য মুছুন</button>`:`<button class="btn btn-sm btn-danger" data-act="pdel" data-id="${esc(p.id)}">পণ্য মুছুন</button>`}</div></div>`;
}
function productsAdmin(){
  const cats=S.settings.categories||[];
  const list=S.products.filter(p=>adminCat==='all'||(adminCat==='none'?!cats.some(c=>c.id===p.category):p.category===adminCat));
  const chips=[{id:'all',name:'সব'},...cats,{id:'none',name:'ক্যাটাগরি ছাড়া'}].map(c=>`<button class="chip" aria-pressed="${c.id===adminCat}" data-act="acat" data-id="${esc(c.id)}">${esc(c.name)}</button>`).join('');
  return `<div class="panel"><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;align-items:center;margin-bottom:12px"><h3 style="margin:0">পণ্যের তালিকা</h3><button class="btn btn-sm btn-primary" data-act="padd">+ নতুন পণ্য</button></div>
  <div class="chips" role="group" aria-label="ক্যাটাগরি ফিল্টার">${chips}</div>
  ${S.products.length?'':`<div class="msg">এখন সাইটে নমুনা পণ্য দেখাচ্ছে। নিজের পণ্য যোগ করলে নমুনা সরে যাবে।<br><button class="btn btn-sm" style="margin-top:8px" data-act="psamples">নমুনাগুলো নিজের তালিকায় নিয়ে সম্পাদনা করুন</button></div>`}
  ${S.products.length&&!list.length?'<div class="empty">এই ক্যাটাগরিতে কোনো পণ্য নেই।</div>':''}
  ${list.map(p=>prodForm(p)).join('')}</div>`;
}
let ordQ='',ordF='all';
const ST_COL=['#d97706','#2563eb','#7c3aed','#16a34a','#dc2626'];
const stCol=st=>ST_COL[Math.max(0,STATUSES.indexOf(st))];
const ordSort=()=>[...S.orders].sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
function ordFiltered(){const q=ordQ.trim().toLowerCase();return ordSort().filter(o=>(ordF==='all'||o.status===ordF)&&(!q||[o.id,o.ship.name,o.ship.phone,o.ship.district,o.ship.address].join(' ').toLowerCase().includes(q)))}
function ordStatsHtml(){
  const o=S.orders,today=new Date().toDateString(),valid=o.filter(x=>x.status!=='বাতিল');
  return [['মোট অর্ডার',bn.format(o.length)],['নতুন (অপেক্ষায়)',bn.format(o.filter(x=>x.status===STATUSES[0]).length)],['আজকের অর্ডার',bn.format(o.filter(x=>new Date(x.createdAt).toDateString()===today).length)],['মোট বিক্রয় (বাতিল বাদে)',fmt(valid.reduce((a,x)=>a+(+x.total||0),0))]].map(x=>`<div class="ostat"><b>${x[1]}</b><span>${x[0]}</span></div>`).join('');
}
function ordChipsHtml(){
  return [['all','সব',S.orders.length],...STATUSES.map(st=>[st,st,S.orders.filter(o=>o.status===st).length])].map(c=>`<button class="chip" aria-pressed="${c[0]===ordF}" data-act="ofil" data-id="${esc(c[0])}">${esc(c[1])} <small>${bn.format(c[2])}</small></button>`).join('');
}
const NEXT_ST={'নতুন':['কনফার্মড','✓ অর্ডার কনফার্ম করুন'],'কনফার্মড':['শিপড','শিপড হিসেবে মার্ক করুন'],'শিপড':['ডেলিভারড','ডেলিভারড হিসেবে মার্ক করুন']};
function ordActions(x){
  const st=x.status,a=(to,label,cls,flex)=>`<button class="btn ${cls}" ${flex?'style="flex:1 1 auto"':''} data-act="onext" data-id="${esc(x.id)}" data-uid="${esc(x._k||'')}" data-to="${esc(to)}">${label}</button>`;
  let h='';
  if(st==='নতুন')h+=a('কনফার্মড','✓ অর্ডার কনফার্ম করুন','btn-primary',1);
  if(st==='কনফার্মড')h+=a('শিপড','শিপড হিসেবে মার্ক করুন','btn-primary',1);
  if(st==='নতুন'||st==='কনফার্মড'||st==='শিপড')h+=a('ডেলিভারড','✓ ডেলিভারড','btn-sm btn-ok',st==='শিপড');
  if(st!=='ডেলিভারড'&&st!=='বাতিল')h+=a('বাতিল','✕ বাতিল','btn-sm btn-danger',0);
  else h+=a('কনফার্মড','আবার খুলুন (কনফার্মড)','btn-sm',0);
  return `<div style="display:flex;gap:8px;flex-wrap:wrap">${h}</div>`;
}
function ordListHtml(){
  const L=ordFiltered();
  if(!S.orders.length)return '<div class="empty">এখনও কোনো অর্ডার আসেনি। অর্ডার এলে এখানে সুন্দর করে সাজানো দেখাবে।</div>';
  if(!L.length)return '<div class="empty">এই ফিল্টারে কোনো অর্ডার পাওয়া যায়নি।</div>';
  return `<div class="ogrid">${L.map(x=>{const c=stCol(x.status),sub=x.subtotal??x.total,del=+x.delivery||0,ph=normPhone(x.ship.phone);return `<article class="ocard" style="--c:${c}">
    <div class="oh"><div><b class="oid">#${esc(x.id)}</b><div class="hint">${esc(new Date(x.createdAt).toLocaleString(LOC(),{dateStyle:'medium',timeStyle:'short'}))}</div></div>
      <div style="display:flex;gap:6px;align-items:center"><span class="badge">${esc(x.status)}</span><select data-ost="${esc(x.id)}" data-uid="${esc(x._k||'')}" aria-label="স্ট্যাটাস বদলান" style="width:auto;min-height:34px;padding:4px 8px">${STATUSES.map(st=>`<option${st===x.status?' selected':''}>${st}</option>`).join('')}</select></div></div>
    <div class="ocust"><b>${esc(x.ship.name)}</b> · <a href="tel:+88${esc(ph)}">${esc(x.ship.phone)}</a><div class="hint">${x.ship.district?'<b>'+esc(x.ship.district)+'</b> · ':''}${esc(x.ship.address)}${x.ship.note?'<br>নোট: '+esc(x.ship.note):''}</div></div>
    <div class="oitems">${x.items.map(i=>{const im=imgFor(i.id);return `<div class="oit"><div>${im?`<img src="${esc(im)}" alt="">`:''}</div><span>${esc(i.name)} × ${bn.format(i.qty)}</span><b>${+i.price>0?fmt(i.price*i.qty):'—'}</b></div>`}).join('')}</div>
    <div class="otot"><div><span>সাবটোটাল</span><span>${fmt(sub)}</span></div><div><span>ডেলিভারি</span><span>${del?fmt(del):'ফ্রি'}</span></div><div class="g"><span>মোট</span><span>${fmt(x.total)}</span></div></div>
    ${ordActions(x)}
    <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-sm btn-wa" href="${esc('https://wa.me/'+waNum(x.ship.phone)+'?text='+encodeURIComponent('আপনার অর্ডার #'+x.id+' সম্পর্কে'))}" target="_blank" rel="noopener">হোয়াটসঅ্যাপ</a><a class="btn btn-sm" href="tel:+88${esc(ph)}">কল করুন</a></div></article>`}).join('')}</div>`;
}
function refreshOrders(){const pb=$('#pendbody');if(pb)pb.innerHTML=pendHtml();const a=$('#ordstats'),b=$('#ordchips'),c=$('#ordlist');if(a)a.innerHTML=ordStatsHtml();if(b)b.innerHTML=ordChipsHtml();if(c)c.innerHTML=ordListHtml()}
function ordersAdmin(){
  return `<div class="panel"><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;align-items:center;margin-bottom:14px"><h3 style="margin:0">অর্ডার হিস্টোরি</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-sm btn-primary" data-act="pendsheet">পেন্ডিং অর্ডার শিট${S.orders.some(o=>o.status===STATUSES[0])?' ('+bn.format(S.orders.filter(o=>o.status===STATUSES[0]).length)+')':''}</button>${dl?'<button class="btn btn-sm" data-act="csv">CSV ডাউনলোড</button><button class="btn btn-sm" data-act="csvcust">কাস্টমার হিস্টোরি CSV</button>':''}</div></div>
  <div class="ostats" id="ordstats">${ordStatsHtml()}</div>
  <input type="text" data-oq value="${esc(ordQ)}" placeholder="অর্ডার নম্বর, নাম, ফোন বা জেলা দিয়ে খুঁজুন" aria-label="অর্ডার খুঁজুন" style="margin-bottom:12px">
  <div class="chips" id="ordchips" role="group" aria-label="স্ট্যাটাস ফিল্টার">${ordChipsHtml()}</div>
  <div id="ordlist">${ordListHtml()}</div></div>`;
}

/* ---------- images ---------- */
async function processImage(file,w,h){
  const bmp=await createImageBitmap(file);
  const r=Math.max(w/bmp.width,h/bmp.height),sw=w/r,sh=h/r,sx=(bmp.width-sw)/2,sy=(bmp.height-sh)/2;
  const ow=Math.min(w,Math.round(sw)),oh=Math.round(ow*h/w);
  const c=document.createElement('canvas');c.width=ow;c.height=oh;c.getContext('2d').drawImage(bmp,sx,sy,sw,sh,0,0,ow,oh);
  let b=await new Promise(res=>c.toBlob(res,'image/webp',.82));
  if(!b||b.type!=='image/webp')b=await new Promise(res=>c.toBlob(res,'image/jpeg',.82));
  return b;
}
const blobToData=b=>new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(f.result);f.onerror=rej;f.readAsDataURL(b)});
async function storeImage(blob){
  if(assets){const r=await assets.upload(blob);return '/_blob/'+r.id}
  if(blob.size>600000)throw new Error('big');
  return blobToData(blob);
}
async function handleHeroUpload(input){
  if(!isAdmin)return;
  const path=input.dataset.up,f=input.files&&input.files[0];if(!f)return;
  const [w,h]=path==='hero.desktop'?[1920,800]:[1080,1200],m=$('#upmsg');
  try{m.textContent='ছবি তৈরি হচ্ছে…';const b=await processImage(f,w,h);const u=await storeImage(b);
    setPath(S.settings,path,u);if(path==='hero.desktop'&&!S.settings.hero.mobile||path==='hero.mobile'&&!S.settings.hero.desktop){/* one image serves both until the second is set */}
    renderHero();commitSettings();renderAdminBody();$('#upmsg').textContent='ছবি বসেছে ('+Math.round(b.size/1024)+' KB)।';}
  catch(e){m.textContent='ছবি আপলোড হয়নি। ছোট বা অন্য ছবি দিয়ে আবার চেষ্টা করুন।'}
}
async function handleTeamUpload(input){
  if(!isAdmin)return;const m=S.settings.team[+input.dataset.tup],f=input.files&&input.files[0];if(!m||!f)return;
  try{toast('ছবি তৈরি হচ্ছে…');const b=await processImage(f,600,800);m.photo=await storeImage(b);commitSettings();renderHero();renderAdminBody();toast('ছবি বসেছে')}
  catch(e){toast('ছবি আপলোড হয়নি। ছোট বা অন্য ছবি দিয়ে চেষ্টা করুন।')}
}
async function handleProductUpload(input){
  if(!isAdmin)return;
  const id=input.dataset.pup,f=input.files&&input.files[0],p=S.products.find(x=>x.id===id);if(!f||!p)return;
  try{const b=await processImage(f,800,800);const u=await storeImage(b);await saveProduct({...p,image:u});if(edId&&layerKind==='center')openProdEditor(edId);else renderAdminBody()}catch(e){toast('ছবি আপলোড হয়নি')}
}

/* ---------- events ---------- */
document.addEventListener('click',async e=>{
  if(menuOpen&&!e.target.closest('.menuwrap'))closeMenu();
  const g=e.target.closest('[data-go]');if(g){e.preventDefault();closeMenu();closeLayer();const t=$('#'+g.dataset.go);t&&t.scrollIntoView({behavior:'smooth',block:'start'});return}
  if(e.target.id==='layer'){closeLayer();return}
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act,d=el.dataset;
  if(a!=='menu')closeMenu();
  if(ADMIN_ACTS.has(a)&&!isAdmin)return;
  if(a==='menu')toggleMenu();
  else if(a==='adminentry')adminEntry();
  else if(a==='adminlock')adminLock();
  else if(a==='lang')setLang(d.l);
  else if(a==='cat'){shopCat=d.id;renderProducts()}
  else if(a==='acat'){adminCat=d.id;renderAdminBody()}
  else if(a==='catadd'){const inp=$('#newCat'),n=((inp&&inp.value)||'').trim().slice(0,40);if(!n)return;S.settings.categories=[...(S.settings.categories||[]),{id:uid(),name:n,nameEn:(($('#newCatEn')||{}).value||'').trim().slice(0,40)}].slice(0,30);commitSettings();renderProducts();renderAdminBody()}
  else if(a==='catdel'){S.settings.categories=(S.settings.categories||[]).filter(c=>c.id!==d.id);for(const p of S.products.filter(p=>p.category===d.id))await saveProduct({...p,category:''});commitSettings();renderProducts();renderAdminBody()}
  else if(a==='home'){e.preventDefault();window.scrollTo({top:0,behavior:'smooth'})}
  else if(a==='close')closeLayer();
  else if(a==='add')addToCart(d.id);
  else if(a==='buy')buyNow(d.id);
  else if(a==='ckqty'){const c=CK.items.find(x=>x.id===d.id);if(c){c.qty=Math.min(99,c.qty+(+d.d));if(c.qty<1)CK.items=CK.items.filter(x=>x!==c);if(!CK.items.length){closeLayer();return}const sm=$('#cksum');if(sm)sm.innerHTML=ckSummaryHtml()}}
  else if(a==='ofil'){ordF=d.id;refreshOrders()}
  else if(a==='pendsheet'){if(isAdmin)openPending()}
  else if(a==='pendback'){if(isAdmin)openAdmin('orders')}
  else if(a==='csvpend'){if(isAdmin&&dl)exportPendingCsv()}
  else if(a==='csvcust'){if(isAdmin&&dl)exportCustomerCsv()}
  else if(a==='onext'){if(!isAdmin)return;await changeStatus(d.id,d.uid,d.to);toast(d.to==='বাতিল'?'অর্ডার বাতিল হয়েছে':'অর্ডারের স্ট্যাটাস: '+d.to)}
  else if(a==='cart')openCart();
  else if(a==='qty'){const c=cart.find(x=>x.id===d.id);if(c){c.qty+=+d.d;if(c.qty<1)cart=cart.filter(x=>x!==c);saveCart();openCart()}}
  else if(a==='rm'){cart=cart.filter(x=>x.id!==d.id);saveCart();openCart()}
  else if(a==='checkout')startCheckout();
  else if(a==='acct')openAccount();
  else if(a==='authmode'){A.mode=d.m;A.msg='';renderAuth(true)}
  else if(a==='logout'){me=null;lsSet('vb_session',null);renderAccountBtn();closeLayer();toast('লগআউট হয়েছে')}
  else if(a==='copynum'){try{await navigator.clipboard.writeText(S.settings.whatsapp);toast('নম্বর কপি হয়েছে')}catch(x){const r=document.createRange();r.selectNodeContents($('#numTxt'));const s=getSelection();s.removeAllRanges();s.addRange(r);toast('নম্বর সিলেক্ট হয়েছে, কপি করুন')}}
  else if(a==='qrdl'){const l=S.settings.social.find(x=>x.id===d.id);if(l&&dl&&window.qrSvg){try{await dl.save({filename:'viral-bazar-qr.svg',data:window.qrSvg(l.url,10,4)})}catch(x){}}else toast('এই ভিউতে ডাউনলোড চালু নেই। QR স্ক্রিনশট নিন।')}
  else if(a==='admin')openAdmin(d.tab);
  else if(a==='atab'){adminTab=d.t;renderAdminBody()}
  else if(a==='clearimg'){setPath(S.settings,d.p,'');renderHero();commitSettings();renderAdminBody()}
  else if(a==='socadd'){S.settings.social=[...(S.settings.social||[]),{id:uid(),label:'ফেসবুক পেজ',labelEn:'Facebook page',url:''}];commitSettings();renderAdminBody();renderFollow()}
  else if(a==='socdel'){S.settings.social.splice(+d.i,1);commitSettings();renderAdminBody();renderFollow()}
  else if(a==='padd'){await saveProduct({id:uid(),category:(S.settings.categories||[]).some(c=>c.id===adminCat)?adminCat:'',name:'নতুন পণ্য',price:0,oldPrice:0,desc:'',image:'',active:true,createdAt:Date.now()});renderAdminBody()}
  else if(a==='pnew'){const p={id:uid(),category:shopCat!=='all'?shopCat:'',name:'নতুন পণ্য',price:0,oldPrice:0,desc:'',image:'',active:true,createdAt:Date.now()};await saveProduct(p);openProdEditor(p.id)}
  else if(a==='pedit')openProdEditor(d.id);
  else if(a==='pstock'){const p=S.products.find(x=>x.id===d.id);if(p){await saveProduct({...p,soldOut:!p.soldOut});toast(p.soldOut?'স্টক আউট করা হয়েছে':'স্টকে আনা হয়েছে')}}
  else if(a==='pvis'){const p=S.products.find(x=>x.id===d.id);if(p){await saveProduct({...p,active:p.active===false});toast(p.active===false?'সাইটে দেখানো হচ্ছে':'সাইটে লুকানো হয়েছে')}}
  else if(a==='pdelask'){el.dataset.act='pdel2';el.textContent='নিশ্চিত? আবার চাপুন';el.classList.add('btn-primary');setTimeout(()=>{if(el.isConnected){el.dataset.act='pdelask';el.textContent='পণ্য মুছুন';el.classList.remove('btn-primary')}},4000)}
  else if(a==='pdel2'){await deleteProduct(d.id);closeLayer();toast('পণ্য মুছে ফেলা হয়েছে')}
  else if(a==='tmadd'){S.settings.team=[...(S.settings.team||[]),{id:uid(),name:'',nameEn:'',role:'',roleEn:'',photo:''}].slice(0,12);commitSettings();renderHero();renderAdminBody()}
  else if(a==='tmdel'){S.settings.team.splice(+d.i,1);commitSettings();renderHero();renderAdminBody()}
  else if(a==='tmmove'){const T=S.settings.team,i=+d.i,j=i+ +d.d;if(T[j]){[T[i],T[j]]=[T[j],T[i]];commitSettings();renderHero();renderAdminBody()}}
  else if(a==='tmscroll'){const sc=$('.tscroll');sc&&sc.scrollBy({left:+d.d*(sc.clientWidth*.8),behavior:'smooth'})}
  else if(a==='qv')openQuickView(d.id);
  else if(a==='qvq'){qvQty=Math.min(99,Math.max(1,qvQty+ +d.d));const n=$('#qvn');if(n)n.textContent=bn.format(qvQty)}
  else if(a==='qvbuy'){const p=prods().find(x=>x.id===d.id);if(p&&!p.soldOut){track('AddToCart',{content_name:p.name,value:+p.price,currency:'BDT'});startCheckout([{id:p.id,name:p.name,nameEn:p.nameEn||'',price:+p.price,qty:qvQty}],false)}}
  else if(a==='qvadd'){for(let i=0;i<qvQty;i++)addToCart(d.id);closeLayer()}
  else if(a==='bkdl')backupDownload();
  else if(a==='pubdl')publishData();
  else if(a==='restoredo')restoreApply();
  else if(a==='psamples'){for(const p of SAMPLES)await saveProduct({...p,id:uid(),sample:false,desc:'',descEn:'',createdAt:Date.now()});renderAdminBody()}
  else if(a==='pdel'){await deleteProduct(d.id);renderAdminBody()}
  else if(a==='csv')exportCsv();
});
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='authform')authSubmit();if(e.target.id==='ckform')placeOrder();if(e.target.id==='adminform')adminSubmit();if(e.target.id==='pwform')changeAdminPw()});
let rt;
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset.oq!==undefined){if(!isAdmin)return;ordQ=t.value;const l=$('#ordlist');if(l)l.innerHTML=ordListHtml();return}
  if(!isAdmin&&(t.dataset.tm!==undefined||t.dataset.path||t.dataset.soc!==undefined||t.dataset.cat||t.dataset.catn))return;
  if(t.dataset.tm!==undefined){const m=S.settings.team[+t.dataset.tm];if(m){m[t.dataset.k]=t.value.slice(0,60);commitSettings();clearTimeout(rt);rt=setTimeout(renderHero,300)}}
  else if(t.dataset.path){setPath(S.settings,t.dataset.path,t.value);commitSettings();clearTimeout(rt);rt=setTimeout(renderSite,200)}
  else if(t.dataset.soc!==undefined){S.settings.social[+t.dataset.soc][t.dataset.k]=t.value.trim();commitSettings();clearTimeout(rt);rt=setTimeout(renderFollow,400)}
  else if(t.dataset.catn){const c=(S.settings.categories||[]).find(x=>x.id===t.dataset.catn);if(c){c.nameEn=t.value.slice(0,40);commitSettings();clearTimeout(rt);rt=setTimeout(renderProducts,300)}}
  else if(t.dataset.cat){const c=(S.settings.categories||[]).find(x=>x.id===t.dataset.cat);if(c){c.name=t.value.slice(0,40);commitSettings();clearTimeout(rt);rt=setTimeout(renderProducts,300)}}
});
document.addEventListener('change',async e=>{
  const t=e.target;
  if(!isAdmin)return;
  if(t.dataset.pmode!==undefined){pendMode=t.value;const pb=$('#pendbody');if(pb)pb.innerHTML=pendHtml();return}
  if(t.dataset.pathc){setPath(S.settings,t.dataset.pathc,t.checked);commitSettings();renderProducts();return}
  if(t.dataset.up)handleHeroUpload(t);
  else if(t.dataset.pup)handleProductUpload(t);
  else if(t.dataset.tup!==undefined)handleTeamUpload(t);
  else if(t.dataset.pf){const row=t.closest('[data-pid]'),p=S.products.find(x=>x.id===row.dataset.pid);if(!p)return;const k=t.dataset.pf;
    const v=(k==='active'||k==='soldOut')?t.checked:(k==='price'||k==='oldPrice')?Math.max(0,+t.value||0):t.value;await saveProduct({...p,[k]:v})}
  else if(t.dataset.ost)changeStatus(t.dataset.ost,t.dataset.uid,t.value);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(menuOpen){closeMenu();const b=$('#btnMenu');b&&b.focus()}else if(!$('#layer').hidden)closeLayer()}});

async function changeStatus(id,k,val){
  if(!isAdmin)return;
  const o=S.orders.find(x=>x.id===id);if(!o)return;o.status=val;
  try{
    if(db){const ref=db.doc('orders/'+k),cur=await ref.get(),list=(cur.data()?.orders||[]).map(x=>x.id===id?{...x,status:val}:x);await ref.set({uid:k,orders:list})}
    else{const all=lsGet('vb_orders',[]).map(x=>x.id===id?{...x,status:val}:x);lsSet('vb_orders',all)}
    setSaved('স্ট্যাটাস বদলেছে');refreshOrders()
  }catch(e){setSaved('স্ট্যাটাস সংরক্ষণ হয়নি');refreshOrders()}
}
const csvQ=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
const csvSave=(name,rows)=>dl.save({filename:name,data:'﻿'+rows.map(r=>r.map(csvQ).join(',')).join('\n')}).catch(()=>{});
const fd=v=>{const d=new Date(v);if(isNaN(d))return String(v||'');const p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes())};
const itemsTxt=o=>(o.items||[]).map(i=>i.name+' x'+i.qty).join('; ');
const ORD_HEAD=['অর্ডার','তারিখ','নাম','ফোন','জেলা','ঠিকানা','পণ্য','সাবটোটাল','ডেলিভারি','মোট','স্ট্যাটাস'];
const ordRow=o=>[o.id,fd(o.createdAt),o.ship.name,o.ship.phone,o.ship.district||'',o.ship.address,itemsTxt(o),o.subtotal??o.total,o.delivery||0,o.total,o.status];
function exportCsv(){csvSave('orders.csv',[ORD_HEAD,...ordSort().map(ordRow)])}
function exportPendingCsv(){csvSave('pending-orders.csv',[ORD_HEAD,...pendList().map(ordRow)])}
function exportCustomerCsv(){
  const g={};
  ordSort().reverse().forEach(o=>{const k=normPhone(o.ship.phone)||o.id;(g[k]=g[k]||[]).push(o)});
  const keys=Object.keys(g).sort((a,b)=>String(g[b][g[b].length-1].createdAt).localeCompare(String(g[a][g[a].length-1].createdAt)));
  const rows=[['কাস্টমারের ফোন','কাস্টমারের নাম','সব সময়ে মোট অর্ডার','মোট কেনা (বাতিল বাদে)','প্রথম অর্ডার','সর্বশেষ অর্ডার','কত নম্বর অর্ডার','অর্ডার','তারিখ','জেলা','ঠিকানা','পণ্য','সাবটোটাল','ডেলিভারি','মোট','স্ট্যাটাস']];
  for(const k of keys){const L=g[k],spent=L.filter(o=>o.status!=='বাতিল').reduce((a,o)=>a+(+o.total||0),0),last=L[L.length-1];
    L.forEach((o,n)=>rows.push([normPhone(o.ship.phone),last.ship.name,L.length,spent,fd(L[0].createdAt),fd(last.createdAt),n+1,o.id,fd(o.createdAt),o.ship.district||'',o.ship.address,itemsTxt(o),o.subtotal??o.total,o.delivery||0,o.total,o.status]))}
  csvSave('customer-order-history.csv',rows);
}
let pendMode='new';
const pendList=()=>ordSort().filter(o=>pendMode==='new'?o.status===STATUSES[0]:[STATUSES[0],STATUSES[1],STATUSES[2]].includes(o.status)).reverse();
function pendHtml(){
  const L=pendList(),sum=L.reduce((a,o)=>a+(+o.total||0),0);
  if(!L.length)return '<div class="empty">কোনো পেন্ডিং অর্ডার নেই। 🎉</div>';
  const btn=(o,to,label,cls)=>`<button class="btn btn-sm ${cls}" data-act="onext" data-id="${esc(o.id)}" data-uid="${esc(o._k||'')}" data-to="${esc(to)}">${label}</button>`;
  return `<div class="twrap"><table class="otable"><thead><tr><th>#</th><th>অর্ডার</th><th>তারিখ</th><th>কাস্টমার</th><th>জেলা ও ঠিকানা</th><th>পণ্য</th><th class="r">মোট</th><th>স্ট্যাটাস</th><th>অ্যাকশন</th></tr></thead><tbody>${L.map((o,n)=>{const ph=normPhone(o.ship.phone),nx=NEXT_ST[o.status];return `<tr style="--c:${stCol(o.status)}"><td>${bn.format(n+1)}</td><td><b>#${esc(o.id)}</b></td><td>${esc(new Date(o.createdAt).toLocaleString(LOC(),{dateStyle:'medium',timeStyle:'short'}))}</td><td><b>${esc(o.ship.name)}</b><br><a href="tel:+88${esc(ph)}">${esc(o.ship.phone)}</a></td><td>${o.ship.district?'<b>'+esc(o.ship.district)+'</b><br>':''}${esc(o.ship.address)}${o.ship.note?'<br><span class="hint">নোট: '+esc(o.ship.note)+'</span>':''}</td><td>${(o.items||[]).map(i=>esc(i.name)+' × '+bn.format(i.qty)).join('<br>')}</td><td class="r"><b>${fmt(o.total)}</b></td><td><span class="badge">${esc(o.status)}</span></td><td><div class="acts">${nx?btn(o,nx[0],nx[0]==='কনফার্মড'?'✓ কনফার্ম':'→ '+nx[0],'btn-primary'):''}${btn(o,'ডেলিভারড','✓ ডেলিভারড','btn-ok')}${btn(o,'বাতিল','✕ বাতিল','btn-danger')}<a class="btn btn-sm btn-wa" href="${esc('https://wa.me/'+waNum(o.ship.phone)+'?text='+encodeURIComponent('আপনার অর্ডার #'+o.id+' সম্পর্কে'))}" target="_blank" rel="noopener">হোয়াটসঅ্যাপ</a></div></td></tr>`}).join('')}</tbody><tfoot><tr><td colspan="6"><b>মোট ${bn.format(L.length)}টি অর্ডার</b></td><td class="r"><b>${fmt(sum)}</b></td><td colspan="2"></td></tr></tfoot></table></div>`;
}
function openPending(){
  showLayer('full',`<div class="sh-head"><h2>পেন্ডিং অর্ডার শিট</h2><div style="display:flex;gap:8px"><button class="btn btn-sm" data-act="pendback">← অর্ডার হিস্টোরি</button><button class="x" data-act="close" aria-label="বন্ধ করুন">×</button></div></div>
  <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:12px"><label class="fld" style="margin:0;min-width:240px"><span>কোন অর্ডার দেখাবে</span><select data-pmode><option value="new"${pendMode==='new'?' selected':''}>শুধু নতুন (কনফার্মের অপেক্ষায়)</option><option value="open"${pendMode==='open'?' selected':''}>সব অসম্পন্ন (নতুন + কনফার্মড + শিপড)</option></select></label>${dl?'<button class="btn btn-sm" data-act="csvpend" style="align-self:end">এই শিট CSV ডাউনলোড</button>':''}</div>
  <div id="pendbody">${pendHtml()}</div>`);
}
function flattenOrders(q){
  const all=[];q.docs.forEach(d=>{((d.data()||{}).orders||[]).forEach(o=>all.push({...o,_k:d.id}))});
  all.sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));return all;
}


/* ---------- v11 polish: reveal, search, sticky offsets, floating buttons ---------- */
let rvIO=null,polishInit=false;
function applySearch(){
  const q=shopQ.trim().toLowerCase(),cards=document.querySelectorAll('#products .card');let n=0;
  cards.forEach(c=>{const h=c.querySelector('h3'),hit=!q||(h&&h.dataset.q||'').includes(q);c.hidden=!hit;if(hit)n++});
  const e=$('#noq');if(e)e.hidden=!(q&&cards.length&&!n);
}
function polish(){
  applySearch();
  const els=document.querySelectorAll('.rv:not(.in)');
  const calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(calm||!('IntersectionObserver' in window)){els.forEach(e=>e.classList.add('in'));return}
  document.documentElement.classList.add('rvon');
  if(!rvIO)rvIO=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){en.target.classList.add('in');rvIO.unobserve(en.target)}}),{rootMargin:'0px 0px -6% 0px',threshold:.05});
  els.forEach((e,i)=>{e.style.transitionDelay=Math.min(i%8,7)*45+'ms';rvIO.observe(e)});
  setTimeout(()=>document.querySelectorAll('.rv:not(.in)').forEach(e=>{const r=e.getBoundingClientRect();if(r.top<innerHeight)e.classList.add('in')}),1200);
  if(!polishInit){polishInit=true;initFab()}
}
function initFab(){
  const f=document.createElement('div');f.className='fab';
  f.innerHTML=`<button class="up" id="toTop" hidden aria-label="উপরে যান"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button><a class="wa" id="fabWa" target="_blank" rel="noopener" aria-label="হোয়াটসঅ্যাপে মেসেজ করুন"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 00-8.600 15.100L2 22l5-1.300A10 10 0 1012 2zm0 18.200a8.200 8.200 0 01-4.200-1.200l-.3-.2-3 .8.8-2.900-.2-.3A8.200 8.200 0 1112 20.200zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8-.2-.1-.4-.1-.6.100l-.8 1c-.1.200-.3.200-.5.100a6.700 6.700 0 01-3.300-2.900c-.2-.4.200-.4.700-1.300.1-.2 0-.3 0-.5l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.300 3 3 0 00-.9 2.200c0 1.300.9 2.600 1 2.700.1.200 1.800 2.800 4.400 3.900 1.600.7 2.300.8 3.100.6.500-.1 1.500-.6 1.700-1.200.2-.6.2-1.100.1-1.200z"/></svg></button>`.replace('<a class="wa" id="fabWa"','<a class="wa" id="fabWa" href="#"');
  document.body.appendChild(f);
  const wa=f.querySelector('#fabWa'),up=f.querySelector('#toTop'),top=$('#top');
  wa.addEventListener('click',e=>{e.preventDefault();window.open(waLink(''),'_blank','noopener')});
  up.addEventListener('click',()=>scrollTo({top:0,behavior:'smooth'}));
  const onS=()=>{const y=scrollY;up.hidden=y<700;top&&top.classList.toggle('scrolled',y>8);const h=top&&top.offsetHeight;if(h)document.documentElement.style.setProperty('--hh',h+'px')};
  addEventListener('scroll',onS,{passive:true});addEventListener('resize',onS);onS();
}
document.addEventListener('input',e=>{if(e.target&&e.target.id==='q'){shopQ=e.target.value;applySearch()}});


/* ---------- v13: admin editing from the home page ---------- */
function openProdEditor(id){
  const p=S.products.find(x=>x.id===id);if(!p||!isAdmin)return;edId=id;
  showLayer('center',`<div class="sh-head"><h2>পণ্য সম্পাদনা</h2><button class="x" data-act="close" aria-label="বন্ধ করুন">×</button></div>
  ${prodForm(p,true)}<div class="savebar" role="status">পরিবর্তন নিজে থেকেই সেভ হয়।<button class="btn btn-sm btn-primary" data-act="close">সম্পন্ন</button></div>`);
}

/* ---------- v15: quick view, dashboard, backup ---------- */
function openQuickView(id){
  const p=prods().find(x=>x.id===id);if(!p)return;qvQty=1;
  const im=safeImg(p.image),off=+p.oldPrice>+p.price&&+p.price>0;
  showLayer('center',`<div class="qv"><button class="x qvx" data-act="close" aria-label="বন্ধ করুন">×</button>
  <div class="qvi">${im?`<img src="${esc(im)}" alt="${esc(lx(p,'name'))}" translate="no">`:`<span translate="no">${esc((lx(p,'name')||'?').trim().charAt(0))}</span>`}</div>
  <div class="qvb"><h2 translate="no">${esc(lx(p,'name'))}</h2>${lx(p,'desc')?`<p class="hint" translate="no">${esc(lx(p,'desc'))}</p>`:''}
  ${+p.price>0?`<div class="price"><b>${fmt(p.price)}</b>${off?`<s>${fmt(p.oldPrice)}</s><span class="offt">${bn.format(Math.round((1-p.price/p.oldPrice)*100))}% ছাড়</span>`:''}</div>`:'<div class="price"><b style="font-size:1rem">দাম জানতে মেসেজ করুন</b></div>'}
  ${p.soldOut?'<button class="btn" disabled>স্টক আউট</button>':`<div class="qty qvq"><button data-act="qvq" data-d="-1" aria-label="কমান">−</button><span id="qvn">${bn.format(1)}</span><button data-act="qvq" data-d="1" aria-label="বাড়ান">+</button></div>
  <div class="btns"><button class="btn btn-primary" data-act="qvbuy" data-id="${esc(p.id)}">অর্ডার নাও</button><button class="btn" data-act="qvadd" data-id="${esc(p.id)}">কার্টে যোগ করুন</button></div>`}
  <a class="btn btn-wa btn-sm" style="margin-top:8px" href="${esc(waLink('এই পণ্যটি সম্পর্কে জানতে চাই: '+(p.name||'')))}" target="_blank" rel="noopener">হোয়াটসঅ্যাপে জিজ্ঞাসা করুন</a></div></div>`);
}
function dashAdmin(){
  const all=S.orders,ok=all.filter(o=>o.status!=='বাতিল'),day=86400000,now=Date.now();
  const rev=l=>l.reduce((a,o)=>a+(+o.total||0),0),within=(l,d)=>l.filter(o=>now-new Date(o.createdAt)<d*day);
  const days=[...Array(7)].map((_,i)=>{const d=new Date(now-(6-i)*day),k=d.toDateString(),l=ok.filter(o=>new Date(o.createdAt).toDateString()===k);return{lab:bn.format(d.getDate()),n:l.length,r:rev(l)}});
  const mx=Math.max(1,...days.map(d=>d.n));
  const top={};ok.forEach(o=>(o.items||[]).forEach(i=>{const k=i.name||'?';top[k]=(top[k]||0)+(+i.qty||0)}));
  const topL=Object.entries(top).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const dist={};ok.forEach(o=>{const k=(o.ship&&o.ship.district)||'—';dist[k]=(dist[k]||0)+1});
  const distL=Object.entries(dist).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const late=all.filter(o=>o.status===STATUSES[0]&&now-new Date(o.createdAt)>2*day).length;
  const cancel=all.length?Math.round(all.filter(o=>o.status==='বাতিল').length/all.length*100):0;
  const stat=(a,b,c)=>`<div class="ostat"><b>${a}</b><span>${b}</span>${c?`<small class="hint">${c}</small>`:''}</div>`;
  const lst=(l,u)=>l.length?`<ul class="sec-list">${l.map(x=>`<li><b translate="no">${esc(x[0])}</b><span>${bn.format(x[1])} ${u}</span></li>`).join('')}</ul>`:'<p class="hint">এখনও কোনো তথ্য নেই।</p>';
  return `<div class="panel"><h3>সারসংক্ষেপ</h3><div class="ostats">
   ${stat(bn.format(within(all,1).length),'আজকের অর্ডার (২৪ ঘণ্টা)',fmt(rev(within(ok,1)))+' বিক্রয়')}
   ${stat(fmt(rev(within(ok,7))),'গত ৭ দিনের বিক্রয়',bn.format(within(ok,7).length)+'টি অর্ডার')}
   ${stat(fmt(rev(within(ok,30))),'গত ৩০ দিনের বিক্রয়',bn.format(within(ok,30).length)+'টি অর্ডার')}
   ${stat(fmt(ok.length?rev(ok)/ok.length:0),'গড় অর্ডার মূল্য',bn.format(cancel)+'% বাতিল')}</div>
   ${late?`<div class="msg err" style="margin-top:12px">${bn.format(late)}টি নতুন অর্ডার ২ দিনের বেশি সময় ধরে কনফার্মের অপেক্ষায়। <button class="btn btn-sm" data-act="atab" data-t="orders">অর্ডার দেখুন</button></div>`:''}</div>
  <div class="panel"><h3>গত ৭ দিনের অর্ডার</h3><div class="bars" role="img" aria-label="গত ৭ দিনের অর্ডারের চার্ট">${days.map(d=>`<div class="bc"><small>${d.n?bn.format(d.n):''}</small><i style="height:${Math.max(4,d.n/mx*100)}%" title="${fmt(d.r)}"></i><span>${d.lab}</span></div>`).join('')}</div></div>
  <div class="two"><div class="panel"><h3>সবচেয়ে বেশি বিক্রি হওয়া পণ্য</h3>${lst(topL,'টি')}</div><div class="panel"><h3>সবচেয়ে বেশি অর্ডার যে জেলা থেকে</h3>${lst(distL,'টি অর্ডার')}</div></div>
  <div class="panel"><h3>স্টকের অবস্থা</h3><p class="hint">${bn.format(S.products.filter(p=>p.soldOut).length)}টি পণ্য স্টক আউট, ${bn.format(S.products.filter(p=>p.active===false).length)}টি লুকানো, ${bn.format(S.products.filter(p=>!(+p.price>0)).length)}টির দাম বসানো হয়নি।</p></div>`;
}
function publishPanel(){
  return `<div class="panel"><h3>লাইভ সাইটে প্রকাশ করুন</h3><p class="hint" style="margin-bottom:10px">এখানে আপনি যা বদলান (পণ্য, দাম, ছবি, নাম, টিম, সেটিংস) তা শুধু এই ব্রাউজারে দেখা যায়। সবার কাছে দেখাতে নিচের বাটনে নতুন <b>data.js</b> ফাইল নামান, তারপর হোস্টিংয়ের <b>js</b> ফোল্ডারে পুরনো <b>data.js</b>-এর জায়গায় আপলোড করুন (Cloudflare Pages বা GitHub-এ)। আপলোডের এক-দুই মিনিট পর সাইটে বদল দেখা যাবে।</p>
  <button class="btn btn-sm btn-primary" data-act="pubdl">নতুন data.js ডাউনলোড</button>
  <p class="hint" style="margin-top:10px">ক্রেতার অর্ডার হোয়াটসঅ্যাপে আসে। "অর্ডার" ট্যাবে শুধু এই ডিভাইসের অর্ডার দেখায়। অ্যাডমিন পাসওয়ার্ড এই ব্রাউজারে সংরক্ষিত থাকে; অন্য ফোন বা কম্পিউটারে একবার নতুন করে সেট করতে হবে, আর সেখানকার বদলও আলাদাভাবে ডাউনলোড করতে হবে।</p></div>`;
}
async function publishData(){
  const txt='/* পণ্য ও সেটিংসের ডেটা। এই ফাইলটি অ্যাডমিন প্যানেল থেকে তৈরি। */\nwindow.__VB_STATIC='+JSON.stringify({v:Date.now(),settings:S.settings,products:S.products})+';\n';
  try{await dl.save({filename:'data.js',data:txt});toast('data.js নামানো হয়েছে। এটি js ফোল্ডারে আপলোড করুন।')}catch(e){toast('ডাউনলোড হয়নি')}
}
function backupPanel(){
  return `<div class="panel"><h3>ব্যাকআপ ও পুনরুদ্ধার</h3><p class="hint" style="margin-bottom:10px">সব পণ্য, ছবির লিংক, টিম ও সাইটের সেটিংস একটি ফাইলে সেভ হবে। অর্ডার এতে থাকে না, অর্ডারের জন্য CSV ব্যবহার করুন।</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-sm btn-primary" data-act="bkdl">ব্যাকআপ ডাউনলোড</button><span class="btn btn-sm filebtn">ব্যাকআপ ফাইল বাছুন<input type="file" accept="application/json,.json" data-restore aria-label="ব্যাকআপ ফাইল"></span></div><div id="bkmsg" style="margin-top:10px"></div></div>`;
}
async function backupDownload(){
  if(!dl){toast('এই ভিউতে ডাউনলোড চালু নেই');return}
  const d=new Date().toISOString().slice(0,10);
  try{await dl.save({filename:'viral-bazar-backup-'+d+'.json',data:JSON.stringify({app:'viral-bazar',v:1,at:new Date().toISOString(),settings:S.settings,products:S.products},null,1)})}catch(e){}
}
function restorePick(input){
  const f=input.files&&input.files[0],m=$('#bkmsg');if(!f||!m)return;
  if(f.size>4e6){m.innerHTML='<div class="msg err">ফাইলটি অনেক বড়।</div>';return}
  const r=new FileReader();r.onload=()=>{try{const o=JSON.parse(r.result);if(o.app!=='viral-bazar'||!o.settings||!Array.isArray(o.products))throw 0;
    restoreData={settings:cleanSettings(o.settings),products:o.products.slice(0,500).map(cleanProduct).filter(p=>p.id&&p.name)};
    m.innerHTML=`<div class="msg">${bn.format(restoreData.products.length)}টি পণ্য ও সেটিংস ফিরিয়ে আনা হবে (একই আইডির পণ্য বদলে যাবে, বাকি পণ্য থেকে যাবে)। <button class="btn btn-sm btn-primary" data-act="restoredo" style="margin-top:8px">নিশ্চিত করুন</button></div>`}
    catch(e){restoreData=null;m.innerHTML='<div class="msg err">এটি সঠিক ব্যাকআপ ফাইল নয়।</div>'}};
  r.readAsText(f);
}
async function restoreApply(){
  if(!isAdmin||!restoreData)return;const m=$('#bkmsg');
  S.settings=restoreData.settings;commitSettings();renderSite();
  for(const p of restoreData.products)await saveProduct(p);
  restoreData=null;if(m)m.innerHTML='<div class="msg">ব্যাকআপ ফিরিয়ে আনা হয়েছে।</div>';toast('ব্যাকআপ ফিরিয়ে আনা হয়েছে');
}
document.addEventListener('change',e=>{const t=e.target;if(t.id==='sortsel'){shopSort=t.value;renderProducts()}else if(t.dataset&&t.dataset.restore!==undefined&&isAdmin)restorePick(t)});

/* ---------- boot ---------- */
async function init(){
  document.documentElement.lang=LANG;renderHeader();renderSite();track('PageView');
  const C=window.claude;
  if(C&&C.use){
    try{db=await C.use('db')}catch(e){}
    try{assets=await C.use('assets')}catch(e){}
    try{dl=await C.use('downloads')}catch(e){}
    try{userCap=await C.use('user')}catch(e){}
    if(userCap){try{platformAdmin=!!(await userCap.canEdit())}catch(e){}try{platformUid=await userCap.id()}catch(e){}}
  }else{
    platformAdmin=!!window.__VB_STATIC||(location.protocol==='file:'&&lsGet('vb_admin',false)===true);
  }
  if(!dl)dl={save:async o=>{const b=new Blob([o.data],{type:'text/plain;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=o.filename;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(a.href)},1500)}};
  dbMode=!!db;
  if(db){
    let got=false;const tm=setTimeout(()=>{if(!got){booting=false;renderSite();toast('লাইভ ডেটা এখনও পাওয়া যায়নি। কিছুক্ষণ পরে দেখুন।')}},10000);
    db.doc('site/settings').onSnapshot(s=>{got=true;clearTimeout(tm);if(s.metadata&&s.metadata.hasPendingWrites)return;if(Date.now()<dirtyUntil)return;if(s.exists){S.settings=cleanSettings(s.data());renderSite()}},()=>{});
    db.collection('products').onSnapshot(q=>{if(q.metadata&&q.metadata.hasPendingWrites)return;got=true;booting=false;S.products=q.docs.map(d=>cleanProduct({id:d.id,...d.data()})).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0));renderProducts();if(layerKind==='wide'&&adminTab==='products'&&!document.activeElement.closest('.prow'))renderAdminBody()},()=>{});
  }else{
    const B=window.__VB_STATIC;
    if(B){const ed=lsGet('vb_static_edit',null),src=ed&&ed.v===B.v?ed:B;
      S.settings=cleanSettings(src.settings||{});S.products=(src.products||[]).map(cleanProduct).sort((x,y)=>(x.createdAt||0)-(y.createdAt||0));S.orders=lsGet('vb_orders',[])}
    else{S.settings=cleanSettings(lsGet('vb_settings',{}));S.products=lsGet('vb_products',[]).map(cleanProduct);S.orders=lsGet('vb_orders',[])}
  }
  if(!db)booting=false;
  renderSite();
}
init();
})();
