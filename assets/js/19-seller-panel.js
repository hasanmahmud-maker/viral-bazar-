/* ============================================================
   Viral Bazar — 19-seller-panel.js
   Seller order inbox + Telegram alerts panel (Confirm/Cancel/Packed/Delivered).
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */

      /* ===== Seller order inbox + Telegram alerts (Daraz-style processing) =====
         New server orders are created by the create-order Edge Function, which
         sends the Telegram alert with Confirm/Cancel/Packed/Delivered buttons
         and logs every attempt in seller_notifications. This layer adds the
         matching Seller Panel: action queue, notification inbox, Telegram
         connection/test, live refresh while the panel is open, and status
         actions that call admin-order-action with the payload it expects.
         The bot token is never asked for or stored in this page. */
      (function(){
        function T(bn, en){ return lang === "bn" ? bn : en; }
        function escS(v){ return String(v == null ? "" : v).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
        var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        var state = {
          filter: "action", query: "", notifications: null, notifErr: "",
          telegram: null, telegramErr: "", telegramMsg: "", telegramBusy: "",
          chatId: "", setupOpen: null, busyId: "", arm: "", armTimer: null,
          actionErr: "", seenIds: null, ordersLoading: false, ordersQueued: false,
          notifLoading: false, telegramLoading: false,
          fraudPhone: "", fraudBusy: "", fraudResult: null, fraudErr: "",
          fraudByPhone: {},
          lastNotifLoad: 0, lastTelegramLoad: 0, previewRead: {}, searchTimer: null
        };
        function resetState(){
          state.filter = "action"; state.query = ""; state.notifications = null; state.notifErr = "";
          state.telegram = null; state.telegramErr = ""; state.telegramMsg = ""; state.telegramBusy = "";
          state.chatId = ""; state.setupOpen = null; state.busyId = ""; state.arm = ""; state.actionErr = "";
          state.seenIds = null; state.lastNotifLoad = 0; state.lastTelegramLoad = 0; state.previewRead = {};
          state.fraudPhone = ""; state.fraudBusy = ""; state.fraudResult = null; state.fraudErr = ""; state.fraudByPhone = {};
        }

        /* ---- normalise server order shapes (order_status / total_amount / order_items) ---- */
        function normalizeOrder(o){
          if (!o || typeof o !== "object") return o;
          if (o.order_status && !o.status) o.status = o.order_status;
          if (o.total == null && o.total_amount != null) o.total = Number(o.total_amount);
          if (o.delivery == null && o.delivery_charge != null) o.delivery = Number(o.delivery_charge);
          if (!o.courier && o.courier_provider) o.courier = o.courier_provider;
          if (!o.courier_tracking_id && (o.courier_tracking_code || o.courier_consignment_id))
            o.courier_tracking_id = o.courier_tracking_code || o.courier_consignment_id;
          if (Array.isArray(o.items)) o.items.forEach(function(it){
            if (!it.name_en) it.name_en = it.product_name || it.name || "";
            if (!it.name_bn) it.name_bn = it.product_name || it.name || it.name_en || "";
            if (it.price == null && it.unit_price != null) it.price = Number(it.unit_price);
            if (it.qty == null && it.quantity != null) it.qty = it.quantity;
          });
          return o;
        }
        function normalizeAll(){
          (adminOrders || []).forEach(normalizeOrder);
          (orders || []).forEach(normalizeOrder);
        }
        normStatus = function(o){
          var st = String((o && (o.order_status || o.status)) || "Pending");
          var map = { new:"Pending", pending:"Pending", confirmed:"Confirmed", packed:"Packed",
            dispatched:"Shipped", shipped:"Shipped", delivered:"Delivered",
            cancelled:"Cancelled", canceled:"Cancelled", returned:"Returned", "sent via whatsapp":"Pending" };
          if (map[st.toLowerCase()]) st = map[st.toLowerCase()];
          return (STATUS_STEPS.indexOf(st) > -1 || st === "Cancelled" || st === "Returned") ? st : "Pending";
        };
        orderItemsText = function(o){
          normalizeOrder(o);
          var items = o.items || o.order_items || [];
          if (!items.length) return "—";
          return items.map(function(it){
            var nm = lang === "bn" ? (it.name_bn || it.product_name || it.name || "") : (it.name_en || it.product_name || it.name || "");
            if (!nm) return "";
            var qty = it.qty || it.quantity || 1;
            var variant = it.variant || it.colour_en || it.colour || "";
            return nm + (variant ? " (" + variant + (it.size ? ", " + s("size_lbl") + ": " + it.size : "") + ")" : (it.size ? " (" + s("size_lbl") + ": " + it.size + ")" : "")) + (qty > 1 ? " ×" + qty : "");
          }).filter(Boolean).join(", ") || "—";
        };
        function orderCode(o){ return String(o.order_code || o.id || ""); }
        function orderWhen(o){ return o.created_at || o.date || ""; }
        function isServerOrder(o){ return UUID_RE.test(String(o.id || "")) || /^#ORD-/i.test(orderCode(o)) || !!o.server; }
        function findOrder(id){
          return (adminOrders || []).filter(function(o){ return orderCode(o) === String(id) || String(o.id || "") === String(id); })[0] ||
            (orders || []).filter(function(o){ return String(o.id || "") === String(id); })[0] || null;
        }
        function actionCount(){
          return (adminOrders || []).filter(function(o){
            return ["Pending","Confirmed","Packed","Shipped"].indexOf(normStatus(o)) > -1;
          }).length;
        }
        function countStatus(st){
          return (adminOrders || []).filter(function(o){ return normStatus(o) === st; }).length;
        }
        function dhakaKey(d){
          try {
            return new Intl.DateTimeFormat("en-CA", { timeZone:"Asia/Dhaka", year:"numeric", month:"2-digit", day:"2-digit" }).format(d);
          } catch(e){ return d.toDateString(); }
        }
        function isTodayDhaka(iso){
          if (!iso) return false;
          var d = new Date(iso);
          return !isNaN(d.getTime()) && dhakaKey(d) === dhakaKey(new Date());
        }
        function ageText(iso){
          var d = new Date(iso);
          if (!iso || isNaN(d.getTime())) return "";
          var mins = Math.max(0, Math.floor((Date.now() - d.getTime()) / 60000));
          if (mins < 1) return T("এইমাত্র", "just now");
          if (mins < 60) return bnDigits(mins) + T(" মিনিট আগে", " min ago");
          var hrs = Math.floor(mins / 60), rem = mins % 60;
          if (hrs < 24) return bnDigits(hrs) + T(" ঘণ্টা", "h") + (rem ? " " + bnDigits(rem) + T(" মিনিট", "m") : "") + T(" আগে", " ago");
          return bnDigits(Math.floor(hrs / 24)) + T(" দিন আগে", " days ago");
        }
        function dateTimeText(iso){
          var d = new Date(iso);
          if (!iso || isNaN(d.getTime())) return "";
          try {
            return bnDigits(d.toLocaleString(lang === "bn" ? "bn-BD" : "en-GB",
              { day:"numeric", month:"short", hour:"numeric", minute:"2-digit" }));
          } catch(e){ return fmtDate(iso); }
        }
        function ageClass(o){
          var st = normStatus(o), d = new Date(orderWhen(o));
          if (isNaN(d.getTime())) return "";
          var mins = (Date.now() - d.getTime()) / 60000;
          if (st === "Pending" && mins > 120) return "bad";
          if (st === "Pending" && mins > 30) return "warn";
          if ((st === "Confirmed" || st === "Packed") && mins > 1440) return "warn";
          return "";
        }
        function errText(r){
          if (!r) return T("অজানা ত্রুটি", "Unknown error");
          if (r.netErr) return T("সার্ভারে পৌঁছানো যায়নি: ", "Could not reach the server: ") + r.netErr;
          var d = r.data || {};
          var e = d.error || d.message || "";
          if (e && typeof e === "object") e = e.message || JSON.stringify(e);
          return String(e || (r.status ? "HTTP " + r.status : T("অজানা ত্রুটি", "Unknown error")));
        }

        /* ---- notification inbox data ---- */
        function demoNotifications(){
          if (!admPreview) return [];
          var ev = { Pending:"new_order", Confirmed:"order_confirmed", Packed:"order_packed",
            Shipped:"order_shipped", Delivered:"order_delivered", Cancelled:"order_cancelled", Returned:"order_returned" };
          return (adminOrders || []).slice(0, 5).map(function(o){
            var st = normStatus(o), id = "demo-" + orderCode(o);
            return {
              id: id, order_id: null, channel: "telegram", event_type: ev[st] || "new_order",
              title: eventLabel(ev[st] || "new_order") + " " + orderCode(o),
              body: T("ডেমো নোটিফিকেশন", "Demo notification") + " · " + statusLabel(st) + " · " + taka(orderTotal(o)),
              status: "preview", created_at: orderWhen(o),
              read_at: state.previewRead[id] ? new Date().toISOString() : null,
              payload: { order_code: orderCode(o) }
            };
          });
        }
        function notificationRows(){
          if (admPreview) return demoNotifications();
          return Array.isArray(state.notifications) ? state.notifications : [];
        }
        function unreadCount(){
          if (admPreview) return demoNotifications().filter(function(n){ return !n.read_at; }).length;
          if (Array.isArray(state.notifications))
            return state.notifications.filter(function(n){ return !n.read_at; }).length;
          return pendingCount();
        }
        function eventLabel(ev){
          var map = {
            new_order:["নতুন অর্ডার","New order"], order_confirmed:["অর্ডার কনফার্ম","Order confirmed"],
            order_packed:["অর্ডার প্যাক হয়েছে","Order packed"], order_shipped:["অর্ডার পাঠানো হয়েছে","Order shipped"],
            order_delivered:["ডেলিভারি হয়েছে","Order delivered"], order_cancelled:["অর্ডার বাতিল","Order cancelled"],
            order_returned:["অর্ডার ফেরত","Order returned"], test:["Telegram test","Telegram test"]
          };
          var v = map[ev];
          return v ? T(v[0], v[1]) : String(ev || T("নোটিফিকেশন","Notification"));
        }
        function notifStatusLabel(st){
          if (st === "sent") return T("পাঠানো হয়েছে","Sent");
          if (st === "failed") return T("যায়নি","Failed");
          if (st === "skipped") return T("বাদ পড়েছে","Skipped");
          if (st === "preview") return "DEMO";
          return T("অপেক্ষায়","Queued");
        }
        function latestNotifForOrder(o){
          var code = orderCode(o);
          return notificationRows().filter(function(n){
            return (o.id && n.order_id && String(n.order_id) === String(o.id)) ||
              (n.payload && String(n.payload.order_code || "") === code);
          })[0] || null;
        }

        /* ---- nav item + bell badge ---- */
        NAV_ICONS.seller = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';
        NAV_GROUPS.forEach(function(g){
          var idx = -1;
          g.items.forEach(function(it, i){ if (it.v === "orders") idx = i; });
          if (idx > -1 && !g.items.some(function(it){ return it.v === "seller"; })){
            g.items.splice(idx + 1, 0, { v:"seller", bn:"সেলার অর্ডার ইনবক্স", en:"Seller Orders", perm:"orders.view", icon:"seller", badge:"pending" });
          }
        });
        var origRenderAdmChrome = renderAdmChrome;
        renderAdmChrome = function(){
          origRenderAdmChrome();
          if (!adminToken && !admPreview) return;
          normalizeAll();
          var unread = unreadCount();
          var bd = document.getElementById("admBellBdg");
          if (bd){ bd.textContent = bnDigits(unread); bd.style.display = unread > 0 ? "flex" : "none"; }
          var bell = document.getElementById("admBell");
          if (bell) bell.setAttribute("aria-label",
            T("সেলার নোটিফিকেশন", "Seller notifications") + (unread ? " (" + bnDigits(unread) + ")" : ""));
          var btn = document.querySelector('#admNav [data-view="seller"]');
          if (btn){
            var cnt = btn.querySelector(".cnt"), ac = actionCount();
            if (ac > 0){
              if (!cnt){ cnt = document.createElement("span"); cnt.className = "cnt"; btn.appendChild(cnt); }
              cnt.textContent = bnDigits(ac);
            } else if (cnt) cnt.remove();
          }
        };
        var origAdmGo = admGo;
        admGo = function(view){
          if (view !== "seller"){ origAdmGo(view); return; }
          if (!hasPerm("orders.view")){ showToast(T("এই অংশের অনুমতি নেই — orders.view permission লাগবে", "No permission — orders.view is required")); return; }
          admView = "seller";
          var sb = document.getElementById("admSidebar");
          if (sb) sb.classList.remove("open");
          renderAdmChrome(); renderAdmView();
          var body = document.getElementById("adminBody");
          if (body) body.scrollTop = 0;
          loadSellerData(false);
        };

        /* ---- load orders (+items) with new-order detection ---- */
        function shouldRenderView(){
          if (["seller","dashboard","orders","refunds","courier"].indexOf(admView) < 0) return false;
          var ae = document.activeElement, body = document.getElementById("adminBody");
          if (ae && body && body.contains(ae) && /INPUT|TEXTAREA|SELECT/.test(ae.tagName || "")) return false;
          return true;
        }
        function detectNewOrders(){
          var keys = (adminOrders || []).map(function(o){ return String(o.id || orderCode(o)); });
          if (!state.seenIds){
            state.seenIds = {};
            keys.forEach(function(k){ state.seenIds[k] = true; });
            return;
          }
          var fresh = (adminOrders || []).filter(function(o){
            return normStatus(o) === "Pending" && !state.seenIds[String(o.id || orderCode(o))];
          });
          keys.forEach(function(k){ state.seenIds[k] = true; });
          if (!fresh.length || !adminIsOpen()) return;
          showToast(T("নতুন অর্ডার এসেছে: ", "New order arrived: ") +
            fresh.map(function(o){ return orderCode(o); }).join(", "));
          if (window.Notification && Notification.permission === "granted"){
            fresh.slice(0, 3).forEach(function(o){
              try {
                new Notification(T("Viral Bazar — নতুন অর্ডার ", "Viral Bazar — new order ") + orderCode(o), {
                  body: orderCustName(o) + " · " + taka(orderTotal(o)) + " · COD"
                });
              } catch(e){}
            });
          }
        }
        loadAdminOrders = function(){
          if (admPreview){ normalizeAll(); renderAdmChrome(); renderAdmView(); return; }
          if (!adminToken){
            adminOrders = orders.slice(); normalizeAll(); renderAdmChrome(); renderAdmView(); return;
          }
          if (state.ordersLoading){ state.ordersQueued = true; return; }
          state.ordersLoading = true;
          sbRest("GET", "orders?select=*&order=created_at.desc&limit=200")
          .then(function(r){
            if (r.ok && Array.isArray(r.data)){
              adminOrders = r.data; admRemoteNote = "";
              return sbRest("GET", "order_items?select=*&order=created_at.desc&limit=1000")
                .then(function(ri){
                  if (ri.ok && Array.isArray(ri.data)){
                    var byOrder = {};
                    ri.data.forEach(function(it){
                      if (!byOrder[it.order_id]) byOrder[it.order_id] = [];
                      byOrder[it.order_id].push(it);
                    });
                    adminOrders.forEach(function(o){
                      if (byOrder[o.id]) o.items = byOrder[o.id].slice().reverse();
                    });
                  }
                })
                .catch(function(){});
            }
            adminOrders = orders.slice();
            admRemoteNote = T("সার্ভার থেকে অর্ডার পড়া যায়নি — এই ডিভাইসে করা অর্ডারগুলো দেখানো হচ্ছে।",
              "Could not read orders from the server — showing orders placed on this device.");
          })
          .catch(function(){
            adminOrders = orders.slice();
            admRemoteNote = T("সার্ভারের সাথে যোগাযোগ হয়নি — এই ডিভাইসের অর্ডার দেখানো হচ্ছে।",
              "Could not reach the server — showing this device's orders.");
          })
          .then(function(){
            state.ordersLoading = false;
            normalizeAll(); detectNewOrders(); renderAdmChrome();
            if (shouldRenderView()) renderAdmView();
            loadSellerData(false);
            if (state.ordersQueued){ state.ordersQueued = false; loadAdminOrders(); }
          });
        };

        /* ---- load notifications + Telegram status ---- */
        function loadNotifications(force){
          if (admPreview || !adminToken || state.notifLoading) return;
          if (!force && Date.now() - state.lastNotifLoad < 15000) return;
          state.notifLoading = true; state.lastNotifLoad = Date.now();
          sbRest("GET", "seller_notifications?select=*&order=created_at.desc&limit=50")
          .then(function(r){
            if (r.ok && Array.isArray(r.data)){ state.notifications = r.data; state.notifErr = ""; }
            else state.notifErr = errText(r);
          })
          .catch(function(err){ state.notifErr = String((err && err.message) || err); })
          .then(function(){
            state.notifLoading = false; renderAdmChrome();
            if (admView === "seller" && shouldRenderView()) renderAdmView();
          });
        }
        function loadTelegramStatus(force){
          if (admPreview || !adminToken || state.telegramLoading) return;
          if (!hasPerm("orders.manage")) return;
          if (!force && Date.now() - state.lastTelegramLoad < 30000) return;
          state.telegramLoading = true; state.lastTelegramLoad = Date.now();
          osFetch("/telegram-setup", { action:"status" }, adminToken)
          .then(function(r){
            if (r.ok && r.data && r.data.success !== false){ state.telegram = r.data; state.telegramErr = ""; }
            else { state.telegram = null; state.telegramErr = errText(r); }
          })
          .catch(function(err){ state.telegram = null; state.telegramErr = String((err && err.message) || err); })
          .then(function(){
            state.telegramLoading = false;
            if ((admView === "seller" || admView === "dashboard") && shouldRenderView()) renderAdmView();
          });
        }
        function loadSellerData(force){
          loadNotifications(force);
          loadTelegramStatus(force);
        }

        /* ---- dashboard action alert ---- */
        function sellerDashboardAlertHTML(){
          normalizeAll();
          var pending = (adminOrders || []).filter(function(o){ return normStatus(o) === "Pending"; })
            .sort(function(a, b){ return String(orderWhen(a)).localeCompare(String(orderWhen(b))); });
          var tgOff = !admPreview && adminToken && state.telegram && !state.telegram.configured && hasPerm("orders.manage");
          if (!pending.length && !tgOff) return "";
          var title, sub;
          if (pending.length){
            title = bnDigits(pending.length) + T("টি নতুন অর্ডার আপনার সিদ্ধান্তের অপেক্ষায়", " new order(s) waiting for your decision");
            sub = T("সবচেয়ে পুরোনোটি ", "Oldest: ") + orderCode(pending[0]) + " · " + ageText(orderWhen(pending[0])) +
              (admPreview ? T(" · ডেমো ডেটা", " · demo data") :
                tgOff ? T(" · Telegram alert এখনো connect হয়নি", " · Telegram alerts are not connected yet") : "");
          } else {
            title = T("Telegram order alert এখনো connect হয়নি", "Telegram order alerts are not connected yet");
            sub = T("Connect করলে নতুন অর্ডার এলেই ফোনে instant notification ও Confirm/Cancel বাটন পাবেন।",
              "Once connected, every new order sends an instant phone alert with Confirm/Cancel buttons.");
          }
          return '<div class="seller-alert"><div><strong>' + escS(title) + '</strong><span>' + escS(sub) + '</span></div>' +
            '<button type="button" class="adm-btn" data-act="nav" data-view="seller">' +
            T("সেলার ইনবক্স খুলুন", "Open Seller Inbox") + '</button></div>';
        }
        var origVDashboard = vDashboard;
        /* Greeting + KPIs first; the fraud checker sits below the
           dashboard instead of pushing it off the first screen. */
        vDashboard = function(){ return sellerDashboardAlertHTML() + origVDashboard() + fraudCardHTML(); };

        /* ---- Telegram setup card ---- */
        function checkRow(label, ok, detail){
          return '<div class="seller-check"><strong>' +
            (ok === null ? '<span>—</span> ' : ok ? '<span class="ok">✓</span> ' : '<span class="no">✕</span> ') +
            escS(label) + '</strong>' + escS(detail || "") + '</div>';
        }
        function telegramCardHTML(){
          var tg = state.telegram, canManage = hasPerm("orders.manage");
          var pill, pillCls = "";
          if (admPreview) pill = T("প্রিভিউ — আসল অবস্থা লগইনের পর", "Preview — real status after login");
          else if (!canManage) pill = T("orders.manage permission লাগবে", "orders.manage permission required");
          else if (state.telegramLoading && !tg) pill = T("অবস্থা যাচাই হচ্ছে…", "Checking status…");
          else if (state.telegramErr) { pill = T("অবস্থা পড়া যায়নি", "Status unavailable"); pillCls = " bad"; }
          else if (tg && tg.configured) { pill = T("Telegram alert চালু আছে", "Telegram alerts are live"); pillCls = " live"; }
          else if (tg) pill = T("Setup বাকি আছে", "Setup still needed");
          else pill = T("অবস্থা এখনো জানা যায়নি", "Status not checked yet");
          var bot = tg && tg.bot && /^[A-Za-z0-9_]{5,}$/.test(String(tg.bot.username || "")) ? tg.bot.username : "";
          var checks = "";
          if (tg){
            checks = '<div class="seller-checks">' +
              checkRow("TELEGRAM_BOT_TOKEN", !!tg.token_configured,
                tg.token_configured ? T("Supabase secret-এ আছে", "Set in Supabase secrets") : T("Supabase secret-এ বসাতে হবে", "Add it in Supabase secrets")) +
              checkRow("TELEGRAM_WEBHOOK_SECRET", !!tg.webhook_secret_configured,
                tg.webhook_secret_configured ? T("Supabase secret-এ আছে", "Set in Supabase secrets") : T("নিজের বানানো লম্বা random মান বসান", "Add a long random value you invent")) +
              checkRow("TELEGRAM_CHAT_ID", !!tg.chat_configured,
                tg.chat_configured ? bnDigits(tg.chat_count || 1) + T("টি seller chat যুক্ত", " seller chat(s) linked") : T("Bot-এ /start পাঠিয়ে chat ID নিন", "Send /start to the bot to get the chat ID")) +
              checkRow(T("Bot", "Bot"), bot ? true : null,
                bot ? "@" + bot : T("Token ঠিক হলে bot-এর নাম এখানে দেখাবে", "The bot name appears here once the token works")) +
              checkRow("Webhook", tg.webhook && tg.webhook.url ? true : (tg.token_configured ? false : null),
                tg.webhook && tg.webhook.url ? tg.webhook.url : T("Connect Telegram চাপলে webhook বসবে", "Press Connect Telegram to register the webhook")) +
              '</div>' +
              (tg.webhook && tg.webhook.last_error_message
                ? '<p class="seller-msg err">' + T("Telegram-এর শেষ webhook error: ", "Last Telegram webhook error: ") + escS(tg.webhook.last_error_message) + '</p>' : "");
          }
          var open = state.setupOpen === true || (state.setupOpen === null && !(tg && tg.configured));
          var busy = state.telegramBusy;
          return '<section class="adm-card seller-telegram">' +
            '<div class="seller-telegram-head"><div><h3>' + T("Telegram seller alert", "Telegram seller alerts") + '</h3>' +
            '<p>' + T("নতুন অর্ডার এলেই আপনার Telegram-এ customer, মোবাইল, ঠিকানা, পণ্য ও COD মোটসহ instant notification যাবে। সেখান থেকেই Confirm, Cancel, Packed, Delivered বা Returned করা যাবে। Bot-এ /pending ও /today command-ও কাজ করবে।",
              "Every new order sends an instant Telegram alert with the customer, phone, address, products and COD total. Confirm, Cancel, Packed, Delivered or Returned right from the alert. The /pending and /today bot commands work too.") + '</p></div>' +
            '<span class="seller-status-pill' + pillCls + '">' + escS(pill) + '</span></div>' +
            checks +
            (state.telegramErr && !admPreview ? '<p class="seller-msg err">' + escS(state.telegramErr) + '</p>' : "") +
            (state.telegramMsg ? '<p class="seller-msg">' + escS(state.telegramMsg) + '</p>' : "") +
            '<details id="sellerSetupDetails"' + (open ? " open" : "") + '>' +
            '<summary style="cursor:pointer;font-weight:700;color:var(--vb-primary);margin-top:14px">' +
            T("একবারের setup — ধাপে ধাপে", "One-time setup — step by step") + '</summary>' +
            '<ol class="seller-steps">' +
            '<li>' + T("আপনার নিজের Telegram অ্যাকাউন্ট থেকে ", "From your own Telegram account, open ") +
              '<a href="https://t.me/BotFather" target="_blank" rel="noreferrer">@BotFather</a>' +
              T(" খুলে <code>/newbot</code> পাঠান। নাম দিন <strong>Viral Bazar Seller Bot</strong>, username বেছে নিন যেমন <code>ViralBazarSellerBot</code> (শেষে bot থাকতে হবে)। শুধু ফোন নম্বর দিয়ে অন্য কেউ আপনার হয়ে বট তৈরি করে পাঠাতে পারবে না — বটটা আপনার অ্যাকাউন্ট থেকেই তৈরি করতে হবে।",
                " and send <code>/newbot</code>. Name it <strong>Viral Bazar Seller Bot</strong> and choose a username such as <code>ViralBazarSellerBot</code> (it must end in bot). Nobody can create the bot for you from a phone number alone — it must be created from your own account.") + '</li>' +
            '<li>' + T("BotFather একটি token দেবে। <strong>Token chat, screenshot বা এই পেজে কখনো বসাবেন না।</strong> Supabase Dashboard → Edge Functions → Secrets-এ রাখুন: <code>TELEGRAM_BOT_TOKEN</code> = সেই token, <code>TELEGRAM_WEBHOOK_SECRET</code> = নিজের বানানো লম্বা random মান, আর চাইলে <code>ADMIN_URL</code> = এই seller panel-এর ঠিকানা।",
              "BotFather returns a token. <strong>Never paste the token in chat, a screenshot, or this page.</strong> Put it only in Supabase Dashboard → Edge Functions → Secrets: <code>TELEGRAM_BOT_TOKEN</code> = that token, <code>TELEGRAM_WEBHOOK_SECRET</code> = a long random value you invent, and optionally <code>ADMIN_URL</code> = this seller panel address.") + '</li>' +
            '<li>' + T("নতুন bot-টি খুলে <code>/start</code> পাঠান। Bot আপনার <strong>chat ID</strong> ও <strong>user ID</strong> জানিয়ে দেবে। সেগুলোও Supabase Secrets-এ রাখুন: <code>TELEGRAM_CHAT_ID</code> ও <code>TELEGRAM_ADMIN_USER_IDS</code>।",
              "Open the new bot and send <code>/start</code>. It replies with your <strong>chat ID</strong> and <strong>user ID</strong>. Add those to Supabase Secrets too: <code>TELEGRAM_CHAT_ID</code> and <code>TELEGRAM_ADMIN_USER_IDS</code>.") + '</li>' +
            '<li>' + T("তারপর নিচের <strong>Connect Telegram</strong> চাপুন, <strong>Test alert পাঠান</strong> দিয়ে যাচাই করুন, শেষে একটি ছোট test order করে দেখুন alert আসে কি না।",
              "Then press <strong>Connect Telegram</strong> below, verify with <strong>Send test alert</strong>, and finally place one small test order to confirm the alert arrives.") + '</li>' +
            '</ol></details>' +
            '<div class="seller-setup-actions">' +
            '<div class="seller-chat-field"><label for="sellerChatId">' +
              T("Chat ID (শুধু প্রথম test-এর জন্য, secret-এ না থাকলে)", "Chat ID (first test only, if not in secrets yet)") + '</label>' +
              '<input id="sellerChatId" type="text" inputmode="numeric" autocomplete="off" placeholder="-1001234567890" value="' + escS(state.chatId) + '" /></div>' +
            '<button type="button" class="adm-btn ghost" data-seller-telegram="status"' + (busy ? " disabled" : "") + '>' +
              T("অবস্থা যাচাই", "Check status") + '</button>' +
            '<button type="button" class="adm-btn" data-seller-telegram="connect"' + (busy || (!admPreview && !canManage) ? " disabled" : "") + '>' +
              (busy === "connect" ? T("Connect হচ্ছে…", "Connecting…") : T("Connect Telegram", "Connect Telegram")) + '</button>' +
            '<button type="button" class="adm-btn ghost" data-seller-telegram="test"' + (busy || (!admPreview && !canManage) ? " disabled" : "") + '>' +
              (busy === "test" ? T("পাঠানো হচ্ছে…", "Sending…") : T("Test alert পাঠান", "Send test alert")) + '</button>' +
            (bot ? '<a class="adm-btn ghost" style="text-decoration:none" target="_blank" rel="noreferrer" href="https://t.me/' + escS(bot) + '">' +
              T("Bot খুলুন", "Open bot") + ' @' + escS(bot) + '</a>' : "") +
            '</div></section>';
        }

        /* ---- order queue cards ---- */
        function waCustomerLink(o){
          var digits = orderCustPhone(o).replace(/[^0-9]/g, "");
          if (/^01[0-9]{9}$/.test(digits)) digits = "88" + digits;
          var msg = T("আসসালামু আলাইকুম, Viral Bazar থেকে আপনার অর্ডার ", "Hello, this is Viral Bazar about your order ") +
            orderCode(o) + T(" সম্পর্কে যোগাযোগ করছি।", ".");
          return "https://wa.me/" + digits + "?text=" + encodeURIComponent(msg);
        }
        function flowHTML(st){
          if (st === "Cancelled" || st === "Returned")
            return '<div class="seller-flow"><span class="done">' + escS(statusLabel(st)) + '</span></div>';
          var idx = STATUS_STEPS.indexOf(st);
          return '<div class="seller-flow">' + STATUS_STEPS.map(function(x, i){
            return (i ? '<i>→</i>' : "") + '<span class="' + (i <= idx ? "done" : "") + '">' + escS(statusLabel(x)) + '</span>';
          }).join("") + '</div>';
        }
        function statusBtn(o, status, label, cls){
          var id = orderCode(o), armed = state.arm === id + "|" + status;
          var busy = state.busyId === id;
          return '<button type="button" class="adm-btn ' + cls + '" data-seller-status="' + escS(status) +
            '" data-id="' + escS(id) + '"' + (busy ? " disabled" : "") + '>' +
            (busy ? T("প্রসেস হচ্ছে…", "Processing…") :
              armed ? T("নিশ্চিত? আবার চাপুন", "Sure? Press again") : escS(label)) + '</button>';
        }
        function orderCardHTML(o){
          normalizeOrder(o);
          var st = normStatus(o), id = orderCode(o), canManage = hasPerm("orders.manage");
          var c = o.customer || {};
          var address = [o.address || c.address, o.area || c.area, o.district || c.district].filter(Boolean).join(", ");
          var note = o.notes || o.note || c.note || "";
          var items = Array.isArray(o.items) ? o.items : [];
          var delivery = o.delivery != null ? Number(o.delivery) : Number(o.delivery_charge || 0);
          var subtotal = o.subtotal != null ? Number(o.subtotal) : Math.max(0, Number(orderTotal(o)) - delivery);
          var notif = latestNotifForOrder(o);
          var pay = o.payment_status === "collected" ? T("COD সংগ্রহ হয়েছে", "COD collected") :
            o.payment_status === "not_collected" ? T("COD সংগ্রহ হয়নি", "COD not collected") :
            T("ডেলিভারির সময় টাকা (COD)", "Cash on delivery");
          var actions = "";
          if (canManage || admPreview){
            if (st === "Pending")
              actions += statusBtn(o, "Confirmed", T("অর্ডার কনফার্ম করুন", "Confirm order"), "") +
                statusBtn(o, "Cancelled", T("বাতিল করুন", "Cancel"), "seller-danger");
            else if (st === "Confirmed")
              actions += statusBtn(o, "Packed", T("প্যাক হয়েছে", "Mark packed"), "") +
                statusBtn(o, "Cancelled", T("বাতিল করুন", "Cancel"), "seller-danger");
            else if (st === "Packed")
              actions += '<button type="button" class="adm-btn" data-seller-courier="' + escS(id) + '">' +
                  T("কুরিয়ারে পাঠান", "Dispatch via courier") + '</button>' +
                statusBtn(o, "Shipped", T("নিজে পাঠিয়েছি", "Mark shipped"), "ghost") +
                statusBtn(o, "Cancelled", T("বাতিল করুন", "Cancel"), "seller-danger");
            else if (st === "Shipped")
              actions += statusBtn(o, "Delivered", T("ডেলিভারি হয়েছে", "Mark delivered"), "") +
                statusBtn(o, "Returned", T("ফেরত এসেছে", "Mark returned"), "seller-danger");
            else if (st === "Delivered")
              actions += statusBtn(o, "Returned", T("ফেরত এসেছে", "Mark returned"), "seller-danger");
          }
          var phone = orderCustPhone(o);
          actions += (phone ? '<a class="adm-btn ghost" href="tel:+88' + escS(phone.replace(/[^0-9]/g, "").replace(/^880/, "")) + '">' +
              T("কল করুন", "Call") + '</a>' +
            '<a class="adm-btn ghost" target="_blank" rel="noreferrer" href="' + escS(vbSafeUrl(waCustomerLink(o))) + '">WhatsApp</a>' : "") +
            (phone ? '<button type="button" class="adm-btn ghost" data-fraud-order="' + escS(id) + '"' +
              (state.fraudBusy === normalizePhone(phone) ? " disabled" : "") + '>' +
              (state.fraudBusy === normalizePhone(phone) ? T("চেক হচ্ছে…", "Checking…") : T("ফ্রড চেক", "Fraud Check")) + '</button>' : "") +
            '<button type="button" class="adm-btn ghost" data-seller-invoice="' + escS(id) + '">' + T("ইনভয়েস", "Invoice") + '</button>' +
            '<button type="button" class="adm-btn ghost" data-seller-invoice-pdf="' + escS(id) + '">' + T("ইনভয়েস PDF", "Invoice PDF") + '</button>' +
            '<button type="button" class="adm-btn ghost" data-seller-label="' + escS(id) + '">' + T("লেবেল", "Label") + '</button>';
          return '<article class="adm-card seller-order">' +
            '<div class="seller-order-head"><div><span class="seller-order-code">' + escS(id) + '</span>' +
            '<span class="seller-order-time">' + escS(dateTimeText(orderWhen(o))) +
            ' · <span class="seller-age ' + ageClass(o) + '">' + escS(ageText(orderWhen(o))) + '</span>' +
            ' · ' + (isServerOrder(o) ? T("Server order", "Server order") : T("এই ডিভাইসের অর্ডার", "This device's order")) +
            '</span></div><span class="pill ' + st + '">' + escS(statusLabel(st)) + '</span></div>' +
            '<div class="seller-order-grid">' +
            '<div class="seller-block"><h4>' + T("কাস্টমার", "Customer") + '</h4><p><strong>' + escS(orderCustName(o)) + '</strong><br>' +
              escS(phone || "—") + (orderCustEmail(o) ? '<br><span class="muted">' + escS(orderCustEmail(o)) + '</span>' : "") +
              '<br>' + escS(address || "—") +
              (note ? '<br><span class="muted">' + T("নোট: ", "Note: ") + escS(note) + '</span>' : "") + '</p></div>' +
            '<div class="seller-block"><h4>' + T("পণ্য", "Products") + '</h4>' +
              (items.length ? '<ul class="seller-items">' + items.map(function(it){
                  var nm = lang === "bn" ? (it.name_bn || it.product_name || it.name || "") : (it.name_en || it.product_name || it.name || "");
                  var qty = it.qty || it.quantity || 1;
                  var variant = [it.variant || it.colour_en || it.colour || "", it.size ? s("size_lbl") + ": " + it.size : "", it.sku || ""].filter(Boolean).join(" · ");
                  return '<li><span>' + escS(nm) + ' × ' + bnDigits(qty) +
                    (variant ? '<small>' + escS(variant) + '</small>' : "") + '</span>' +
                    '<span class="amt">' + taka(Number(it.price || it.unit_price || 0) * qty) + '</span></li>';
                }).join("") + '</ul>'
              : '<p class="muted">' + T("পণ্যের বিবরণ এখনো লোড হয়নি — Refresh চাপুন।", "Product details have not loaded yet — press Refresh.") + '</p>') + '</div>' +
            '<div class="seller-block"><h4>' + T("টাকার হিসাব", "Payment") + '</h4><div class="seller-totals">' +
              '<div><span>' + T("পণ্যের দাম", "Subtotal") + '</span><span>' + taka(subtotal) + '</span></div>' +
              '<div><span>' + T("ডেলিভারি চার্জ", "Delivery") + '</span><span>' + taka(delivery) + '</span></div>' +
              '<div class="grand"><span>COD</span><span>' + taka(orderTotal(o)) + '</span></div>' +
              '<div><span>' + escS(pay) + '</span></div>' +
              (o.courier || o.courier_tracking_id
                ? '<div><span>' + T("কুরিয়ার", "Courier") + '</span><span>' + escS([o.courier, o.courier_tracking_id].filter(Boolean).join(" · ")) + '</span></div>' : "") +
              '<div><span>Telegram</span><span>' + (notif
                  ? escS(notifStatusLabel(notif.status)) + " · " + escS(ageText(notif.created_at))
                  : T("log নেই", "no log yet")) + '</span></div>' +
              '</div></div></div>' +
            flowHTML(st) +
            (!canManage && !admPreview
              ? '<p class="seller-msg">' + T("অর্ডার প্রসেস করতে orders.manage permission লাগবে।", "Processing orders requires the orders.manage permission.") + '</p>' : "") +
            '<div class="seller-actions">' + actions + '</div>' + fraudOrderReportHTML(o) + '</article>';
        }
        function queueHTML(){
          var q = state.query.trim().toLowerCase();
          var list = (adminOrders || []).filter(function(o){
            var st = normStatus(o);
            if (state.filter === "action" && ["Pending","Confirmed","Packed","Shipped"].indexOf(st) < 0) return false;
            if (state.filter === "closed" && st !== "Cancelled" && st !== "Returned") return false;
            if (["Pending","Confirmed","Packed","Shipped","Delivered"].indexOf(state.filter) > -1 && st !== state.filter) return false;
            if (q){
              var hay = [orderCode(o), orderCustName(o), orderCustPhone(o), o.address || "",
                o.district || "", orderItemsText(o)].join(" ").toLowerCase();
              if (hay.indexOf(q) < 0) return false;
            }
            return true;
          });
          list.sort(function(a, b){
            var x = String(orderWhen(a)), y = String(orderWhen(b));
            return state.filter === "action" ? x.localeCompare(y) : y.localeCompare(x);
          });
          if (!list.length){
            return '<div class="seller-empty">' +
              (q ? T("এই খোঁজে কোনো অর্ডার পাওয়া যায়নি।", "No orders match this search.") :
                state.filter === "action"
                  ? T("এখন কোনো অর্ডার প্রসেস করা বাকি নেই। নতুন অর্ডার এলেই এখানে সবার আগে দেখা যাবে।",
                      "Nothing needs processing right now. New orders appear here first.")
                  : T("এই অবস্থায় কোনো অর্ডার নেই।", "No orders in this state.")) + '</div>';
          }
          return list.map(orderCardHTML).join("");
        }
        function inboxHTML(){
          var rows = notificationRows(), unread = unreadCount();
          var body;
          if (!admPreview && state.notifications === null && !state.notifErr)
            body = '<div class="seller-empty">' + T("Notification log লোড হচ্ছে…", "Loading the notification log…") + '</div>';
          else if (!admPreview && state.notifErr && !rows.length)
            body = '<div class="seller-empty">' + T("Notification log পড়া যায়নি: ", "Could not read the notification log: ") +
              escS(state.notifErr) + '<br><button type="button" class="adm-btn ghost sm" style="margin-top:10px" data-seller-notif-retry="1">' +
              T("আবার চেষ্টা করুন", "Try again") + '</button></div>';
          else if (!rows.length)
            body = '<div class="seller-empty">' + T("এখনো কোনো seller alert log নেই। নতুন অর্ডার এলে Telegram alert-এর অবস্থা এখানে দেখা যাবে।",
              "No seller alert log yet. When a new order arrives, its Telegram alert status appears here.") + '</div>';
          else body = rows.slice(0, 20).map(function(n){
            var code = n.payload && n.payload.order_code ? String(n.payload.order_code) : "";
            return '<button type="button" class="seller-notif' + (n.read_at ? "" : " unread") +
              '" data-seller-notif="' + escS(n.id) + '" data-code="' + escS(code) + '">' +
              '<span class="dot" aria-hidden="true"></span><span class="seller-notif-main"><strong>' +
              escS(n.title || eventLabel(n.event_type)) + '</strong><span>' +
              escS([n.body || "", dateTimeText(n.created_at), ageText(n.created_at)].filter(Boolean).join(" · ")) +
              (n.error ? '<br>' + escS(n.error) : "") + '</span></span>' +
              '<span class="seller-notif-status ' + escS(n.status || "") + '">' + escS(notifStatusLabel(n.status)) + '</span></button>';
          }).join("");
          return '<section class="adm-card"><div class="seller-notif-head"><h3>' +
            T("Notification inbox", "Notification inbox") +
            (unread ? ' <span class="cnt" style="background:var(--vb-primary);color:#fff;border-radius:9999px;padding:2px 8px;font-size:11px">' + bnDigits(unread) + '</span>' : "") +
            (admPreview ? ' <span class="demo-tag">Demo</span>' : "") + '</h3>' +
            (unread ? '<button type="button" class="adm-btn ghost sm" data-seller-notif-all="1">' +
              T("সব পড়া হয়েছে", "Mark all read") + '</button>' : "") + '</div>' + body + '</section>';
        }

        /* ---- Steadfast fraud checker ----
           POST /functions/v1/fraud-check {phone} with the admin Bearer JWT
           (osFetch adds apikey + Authorization). Steadfast keys live only
           in Supabase secrets — never in this page. The verdict is
           guidance from the ratios/reports, not a guarantee. */
        function fraudNum(obj, keys){
          if (!obj) return null;
          for (var i = 0; i < keys.length; i++){
            var v = obj[keys[i]];
            if (v !== undefined && v !== null && v !== "" && !isNaN(Number(v))) return Number(v);
          }
          return null;
        }
        function fraudRatio(v){
          if (v === null || v === undefined || isNaN(Number(v))) return null;
          var n = Number(v);
          if (n <= 1) n = n * 100;
          return Math.max(0, Math.min(100, Math.round(n * 10) / 10));
        }
        function fraudParse(data){
          data = data || {};
          var sf = data.steadfast || data.report || data.steadfast_report || {};
          var local = data.local_orders || data.local || {};
          var cats = sf.fraud_categories || sf.categories || data.fraud_categories || [];
          if (cats && !Array.isArray(cats) && typeof cats === "object")
            cats = Object.keys(cats).map(function(k){ return k + (cats[k] > 1 ? " ×" + cats[k] : ""); });
          return {
            phone: data.phone || "",
            deliveryRatio: fraudRatio(fraudNum(sf, ["delivery_ratio","deliveryRatio","success_ratio","delivered_ratio","delivery_success_ratio"])),
            cancelRatio: fraudRatio(fraudNum(sf, ["cancellation_ratio","cancel_ratio","cancellationRatio","returned_ratio","return_ratio"])),
            delivered: fraudNum(sf, ["total_delivered","delivered","delivered_count","delivered_parcels","success_count"]),
            cancelled: fraudNum(sf, ["total_cancelled","cancelled","canceled","cancelled_count","cancelled_parcels","returned","returned_count"]),
            totalParcels: fraudNum(sf, ["total_parcels","total_orders","total","parcel_count","order_count"]),
            volumeBand: sf.volume_band || sf.volumeBand || sf.volume || "",
            totalReports: fraudNum(sf, ["total_reports","fraud_reports","report_count","reports","fraud_report_count"]),
            categories: Array.isArray(cats) ? cats : [],
            local: local
          };
        }
        function fraudVerdict(r){
          var reports = r.totalReports || 0;
          var hasHistory = r.deliveryRatio !== null || r.cancelRatio !== null ||
            (r.totalParcels !== null && r.totalParcels > 0) || reports > 0;
          if (!hasHistory) return { cls: "warn",
            bn: "Steadfast-এ এই নম্বরের আগের ইতিহাস পাওয়া যায়নি — নতুন কাস্টমার হিসেবে কল করে যাচাই করে পাঠান।",
            en: "No Steadfast history for this number — treat as a new customer, call to verify before sending." };
          if (reports > 0 && ((r.cancelRatio !== null && r.cancelRatio >= 50) || (r.deliveryRatio !== null && r.deliveryRatio < 50)))
            return { cls: "bad",
              bn: "ঝুঁকিপূর্ণ — অগ্রিম ডেলিভারি চার্জ নিন, তারপর পাঠান।",
              en: "Risky — take the delivery charge in advance, then send." };
          if (reports >= 3 || (r.cancelRatio !== null && r.cancelRatio >= 40) || (r.deliveryRatio !== null && r.deliveryRatio < 60))
            return { cls: "bad",
              bn: "ঝুঁকিপূর্ণ — অগ্রিম ডেলিভারি চার্জ নিন, তারপর পাঠান।",
              en: "Risky — take the delivery charge in advance, then send." };
          if (reports === 0 && r.deliveryRatio !== null && r.deliveryRatio >= 80 &&
              (r.cancelRatio === null || r.cancelRatio <= 20))
            return { cls: "good",
              bn: "ভালো ইতিহাস — পাঠানো যায়।",
              en: "Good history — safe to send." };
          return { cls: "warn",
            bn: "সতর্ক থাকুন — কল করে নিশ্চিত হয়ে তারপর পাঠান।",
            en: "Be careful — call and confirm before sending." };
        }
        function fraudLocalHTML(local){
          var rows = [];
          if (Array.isArray(local)){
            local.forEach(function(o){ rows.push([o.status || o.order_status || "—", o.count || 1]); });
          } else if (local && typeof local === "object"){
            Object.keys(local).forEach(function(k){
              if (typeof local[k] === "number") rows.push([k, local[k]]);
            });
          }
          if (!rows.length)
            return '<p class="fraud-sub"><strong>' + T("Viral Bazar-এ আগের অর্ডার", "Previous Viral Bazar orders") + ':</strong> ' +
              T("এই নম্বরে আগে কোনো অর্ডার নেই।", "No previous orders from this number.") + '</p>';
          var total = rows.reduce(function(sum, r){ return sum + Number(r[1] || 0); }, 0);
          return '<p class="fraud-sub"><strong>' + T("Viral Bazar-এ আগের অর্ডার", "Previous Viral Bazar orders") +
            ' (' + bnDigits(total) + '):</strong></p><div class="fraud-chips">' +
            rows.map(function(r){
              return '<span>' + escS(statusLabel(normStatus({ status: r[0] }))) + ' · ' + bnDigits(r[1]) + '</span>';
            }).join("") + '</div>';
        }
        function fraudReportHTML(data){
          var r = fraudParse(data);
          var v = fraudVerdict(r);
          function stat(label, value, sub){
            return '<div class="fraud-stat"><span>' + escS(label) + '</span><strong>' + escS(value) + '</strong>' +
              (sub ? '<small>' + escS(sub) + '</small>' : "") + '</div>';
          }
          var dash = "—";
          return '<div class="fraud-report" role="status">' +
            '<p class="fraud-verdict ' + v.cls + '">' + escS(T(v.bn, v.en)) +
              '<small>' + T("Steadfast ইতিহাস দেখে পরামর্শ — নিশ্চয়তা নয়।", "Guidance from Steadfast history — not a guarantee.") +
              (r.phone ? " · " + escS(r.phone) : "") + '</small></p>' +
            '<div class="fraud-grid">' +
              stat(T("ডেলিভারি সফল", "Delivery ratio"), r.deliveryRatio === null ? dash : bnDigits(r.deliveryRatio) + "%",
                r.delivered !== null ? bnDigits(r.delivered) + T("টি ডেলিভারি হয়েছে", " delivered") : "") +
              stat(T("বাতিল / ফেরত", "Cancellation ratio"), r.cancelRatio === null ? dash : bnDigits(r.cancelRatio) + "%",
                r.cancelled !== null ? bnDigits(r.cancelled) + T("টি বাতিল/ফেরত", " cancelled/returned") : "") +
              stat(T("মোট পার্সেল (Steadfast)", "Total parcels (Steadfast)"),
                r.totalParcels === null ? dash : bnDigits(r.totalParcels),
                r.volumeBand ? T("ভলিউম: ", "Volume: ") + String(r.volumeBand) : "") +
              stat(T("ফ্রড রিপোর্ট", "Fraud reports"),
                r.totalReports === null ? dash : bnDigits(r.totalReports),
                r.totalReports ? T("সতর্ক থাকুন", "Be careful") : T("রিপোর্ট নেই", "No reports")) +
            '</div>' +
            (r.categories.length
              ? '<p class="fraud-sub"><strong>' + T("রিপোর্টের ধরন", "Report categories") + ':</strong></p><div class="fraud-chips">' +
                r.categories.map(function(c){ return '<span>' + escS(c) + '</span>'; }).join("") + '</div>'
              : "") +
            fraudLocalHTML(r.local) +
            '</div>';
        }
        function fraudCardHTML(){
          var busy = state.fraudBusy === "card";
          return '<section class="adm-card fraud-card">' +
            '<div class="fraud-head"><div><h3>' + T("Steadfast ফ্রড চেকার", "Steadfast Fraud Checker") + '</h3>' +
            '<p>' + T("কাস্টমারের মোবাইল নম্বর দিয়ে এক ক্লিকে দেখুন Steadfast-এ তার আগের ডেলিভারি ইতিহাস কেমন — ভালো হলে পাঠান, ঝুঁকি থাকলে অগ্রিম ডেলিভারি চার্জ নিন।",
                      "One click shows a customer's Steadfast delivery history by mobile number — send if it looks good, take advance delivery charge if it looks risky.") + '</p></div></div>' +
            '<div class="fraud-form"><div class="fraud-field"><label for="fraudPhone">' +
              T("কাস্টমারের মোবাইল নম্বর", "Customer mobile number") + '</label>' +
              '<input id="fraudPhone" type="tel" inputmode="tel" autocomplete="off" placeholder="01XXXXXXXXX" value="' + escS(state.fraudPhone) + '" /></div>' +
              '<button type="button" class="adm-btn" data-fraud-check="1"' + (busy ? " disabled" : "") + '>' +
              (busy ? T("চেক হচ্ছে…", "Checking…") : T("ফ্রড চেক করুন", "Fraud Check")) + '</button></div>' +
            (state.fraudErr ? '<p class="fraud-err">' + escS(state.fraudErr) + '</p>' : "") +
            (state.fraudResult ? fraudReportHTML(state.fraudResult) : "") +
            '</section>';
        }
        function fraudOrderReportHTML(o){
          var phone = normalizePhone(orderCustPhone(o) || "");
          if (!phone) return "";
          var entry = state.fraudByPhone[phone];
          if (!entry) return "";
          if (entry.busy) return '<p class="seller-msg">' + T("Steadfast ফ্রড চেক হচ্ছে…", "Running Steadfast fraud check…") + '</p>';
          if (entry.err) return '<p class="fraud-err">' + escS(entry.err) + '</p>';
          if (entry.data) return fraudReportHTML(entry.data);
          return "";
        }
        function runFraudCheck(rawPhone, orderId){
          var phone = normalizePhone(rawPhone || "");
          var fromCard = !orderId;
          function fail(msg){
            if (fromCard){ state.fraudErr = msg; state.fraudResult = null; }
            else state.fraudByPhone[phone] = { err: msg };
            state.fraudBusy = "";
            renderAdmView();
          }
          if (!validPhone(phone)){
            fail(T("সঠিক মোবাইল নম্বর দিন (01 দিয়ে শুরু, ১১ ডিজিট)।", "Enter a valid mobile number (11 digits starting with 01)."));
            return;
          }
          if (admPreview){
            fail(T("এটি ডিজাইন প্রিভিউ — আসল Steadfast ফ্রড চেক করতে অ্যাডমিন হিসেবে লগইন করুন।", "Design preview — log in as admin to run a real Steadfast fraud check."));
            return;
          }
          if (!adminToken){
            fail(T("লগইন শেষ হয়ে গেছে — আবার অ্যাডমিন লগইন করে চেষ্টা করুন।", "Your login has expired — log in as admin again and retry."));
            return;
          }
          state.fraudBusy = fromCard ? "card" : phone;
          if (fromCard){ state.fraudErr = ""; state.fraudResult = null; }
          else state.fraudByPhone[phone] = { busy: true };
          renderAdmView();
          osFetch("/fraud-check", { phone: phone }, adminToken)
          .then(function(r){
            state.fraudBusy = "";
            if (r.netErr){
              fail(T("সার্ভারে পৌঁছানো যায়নি — ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন। (", "Could not reach the server — check your connection and retry. (") + r.netErr + ")");
              return;
            }
            if (r.status === 401 || r.status === 403){
              fail(T("লগইন শেষ হয়ে গেছে বা অনুমতি নেই — আবার অ্যাডমিন লগইন করে চেষ্টা করুন।", "Login expired or not permitted — log in as admin again and retry."));
              return;
            }
            if (r.status === 429){
              fail(T("আজকের ফ্রড চেকের সীমা শেষ — কিছুক্ষণ পরে আবার চেষ্টা করুন।", "Fraud-check limit reached — try again later."));
              return;
            }
            if (!r.ok || !r.data || r.data.success === false){
              fail(T("ফ্রড চেক করা যায়নি: ", "Fraud check failed: ") + errText(r));
              return;
            }
            if (fromCard){ state.fraudResult = r.data; state.fraudErr = ""; }
            else state.fraudByPhone[phone] = { data: r.data };
            renderAdmView();
          })
          .catch(function(err){
            fail(T("সার্ভারে পৌঁছানো যায়নি — ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।", "Could not reach the server — check your connection and retry."));
          });
        }
        function vSeller(){
          normalizeAll();
          var today = (adminOrders || []).filter(function(o){ return isTodayDhaka(orderWhen(o)); });
          var todayCod = today.filter(function(o){
            var st = normStatus(o); return st !== "Cancelled" && st !== "Returned";
          }).reduce(function(sum, o){ return sum + Number(orderTotal(o) || 0); }, 0);
          var tabs = [
            ["action", T("কাজ বাকি", "Action needed"), actionCount()],
            ["Pending", statusLabel("Pending"), countStatus("Pending")],
            ["Confirmed", statusLabel("Confirmed"), countStatus("Confirmed")],
            ["Packed", statusLabel("Packed"), countStatus("Packed")],
            ["Shipped", statusLabel("Shipped"), countStatus("Shipped")],
            ["Delivered", statusLabel("Delivered"), countStatus("Delivered")],
            ["closed", T("বাতিল / ফেরত", "Cancelled / Returned"), countStatus("Cancelled") + countStatus("Returned")],
            ["all", T("সব অর্ডার", "All orders"), (adminOrders || []).length]
          ];
          var browserBtn = "";
          if (window.Notification){
            browserBtn = Notification.permission === "granted"
              ? '<button type="button" class="adm-btn ghost sm" disabled>' + T("Browser alert চালু", "Browser alerts on") + '</button>'
              : '<button type="button" class="adm-btn ghost sm" data-seller-browser-alert="1">' +
                T("Browser alert চালু করুন", "Enable browser alerts") + '</button>';
          }
          return admPageHead(T("সেলার অর্ডার ইনবক্স", "Seller Orders"),
              T("Daraz-এর মতো order processing: নতুন অর্ডার সবার আগে, এক চাপে Confirm → Packed → Courier → Delivered। Telegram alert-এর log-ও এখানেই।",
                "Daraz-style order processing: new orders first, one tap from Confirm → Packed → Courier → Delivered, with the Telegram alert log beside the queue.")) +
            '<div class="seller-stats">' +
              '<div class="seller-stat"><span>' + T("কাজ বাকি আছে", "Action needed") + '</span><strong>' + bnDigits(actionCount()) + '</strong><small>' + T("Pending থেকে Shipped পর্যন্ত", "Pending through Shipped") + '</small></div>' +
              '<div class="seller-stat"><span>' + T("নতুন / Pending", "New / Pending") + '</span><strong>' + bnDigits(countStatus("Pending")) + '</strong><small>' + T("সিদ্ধান্তের অপেক্ষায়", "Waiting for a decision") + '</small></div>' +
              '<div class="seller-stat"><span>' + T("আজকের অর্ডার", "Orders today") + '</span><strong>' + bnDigits(today.length) + '</strong><small>' + T("Asia/Dhaka অনুযায়ী", "Asia/Dhaka") + '</small></div>' +
              '<div class="seller-stat"><span>' + T("আজকের COD মোট", "COD total today") + '</span><strong>' + taka(todayCod) + '</strong><small>' + T("বাতিল/ফেরত বাদে", "Excluding cancelled/returned") + '</small></div>' +
            '</div>' +
            telegramCardHTML() +
            fraudCardHTML() +
            (state.actionErr ? '<p class="seller-msg err" style="margin:0 0 12px">' + escS(state.actionErr) + '</p>' : "") +
            '<div class="seller-layout"><div class="seller-main" id="sellerQueue">' +
              '<div class="seller-toolbar"><div class="seller-tabs" role="group" aria-label="' + T("অর্ডারের অবস্থা", "Order state") + '">' +
              tabs.map(function(t){
                return '<button type="button" data-seller-filter="' + t[0] + '" aria-pressed="' +
                  (state.filter === t[0] ? "true" : "false") + '" class="' + (state.filter === t[0] ? "on" : "") + '">' +
                  escS(t[1]) + ' · ' + bnDigits(t[2]) + '</button>';
              }).join("") + '</div>' +
              '<div class="seller-tools"><div class="seller-search"><input id="sellerSearch" type="search" autocomplete="off" aria-label="' +
                T("অর্ডার খুঁজুন", "Search orders") + '" placeholder="' +
                T("অর্ডার নম্বর, নাম বা মোবাইল…", "Order code, name or mobile…") + '" value="' + escS(state.query) + '" /></div>' +
              browserBtn +
              '<button type="button" class="adm-btn ghost sm" data-seller-refresh="1">' + T("Refresh", "Refresh") + '</button></div></div>' +
              queueHTML() +
            '</div><aside class="seller-side">' + inboxHTML() + '</aside></div>';
        }
        var origRenderAdmView = renderAdmView;
        renderAdmView = function(){
          if (admView !== "seller"){ origRenderAdmView(); return; }
          var body = document.getElementById("adminBody");
          if (!body || (!adminToken && !admPreview)) return;
          if (!admPreview && adminProfile && adminProfile.is_admin === false && !isSuper()){
            origRenderAdmView(); return;
          }
          body.innerHTML = admBannerHTML() + (hasPerm("orders.view") ? vSeller() : admDeniedHTML());
        };

        /* ---- status processing ---- */
        function sellerSetStatus(id, status){
          if (admPreview){
            showToast(T("এটি ডিজাইন প্রিভিউ — অর্ডার প্রসেস করতে লগইন করুন।", "Design preview — log in to process orders."));
            return;
          }
          if (!hasPerm("orders.manage")){
            showToast(T("অর্ডার বদলানোর অনুমতি নেই — orders.manage permission লাগবে", "No permission — orders.manage is required"));
            renderAdmView(); return;
          }
          if (status === "Pending"){
            showToast(T("অর্ডার আবার Pending-এ ফেরানো যায় না।", "An order cannot be moved back to Pending."));
            renderAdmView(); return;
          }
          var destructive = status === "Cancelled" || status === "Returned";
          var key = String(id) + "|" + status;
          if (destructive && state.arm !== key){
            state.arm = key;
            if (state.armTimer) clearTimeout(state.armTimer);
            state.armTimer = setTimeout(function(){
              state.arm = "";
              if (admView === "seller") renderAdmView();
            }, 5000);
            renderAdmView(); return;
          }
          state.arm = "";
          var o = findOrder(id);
          if (!o){ showToast(T("অর্ডারটি পাওয়া যায়নি — Refresh করুন।", "Order not found — press Refresh.")); return; }
          state.busyId = String(id); state.actionErr = "";
          renderAdmChrome(); if (admView === "seller" || admView === "orders") renderAdmView();
          function done(ok, msg){
            state.busyId = "";
            if (ok){
              o.status = status; o.order_status = status;
              (orders || []).forEach(function(x){
                if (String(x.id) === String(o.id) || String(x.id) === orderCode(o)) x.status = status;
              });
              if (typeof saveOrders === "function") saveOrders();
              showToast(statusLabel(status) + T(" হয়েছে ✓", " ✓"));
              loadAdminOrders(); loadSellerData(true);
            } else {
              state.actionErr = msg;
              showToast(msg);
              renderAdmChrome(); renderAdmView();
            }
          }
          if (isServerOrder(o)){
            if (!adminToken){ done(false, T("আগে admin হিসেবে লগইন করুন।", "Log in as admin first.")); return; }
            var actionMap = { Confirmed:"confirm", Packed:"pack", Shipped:"ship",
              Delivered:"deliver", Cancelled:"cancel", Returned:"return" };
            var payload = { action: actionMap[status] };
            if (UUID_RE.test(String(o.id || ""))) payload.order_id = o.id;
            else payload.order_code = orderCode(o);
            osFetch("/admin-order-action", payload, adminToken)
            .then(function(r){
              if (r.ok && !(r.data && r.data.success === false)) done(true);
              else done(false, T("স্ট্যাটাস বদলানো যায়নি: ", "Could not change the status: ") + errText(r));
            })
            .catch(function(err){
              done(false, T("স্ট্যাটাস বদলানো যায়নি: ", "Could not change the status: ") + String((err && err.message) || err));
            });
          } else {
            done(true);
            showToast(T("এই ডিভাইসের অর্ডার আপডেট হয়েছে।", "This device's order was updated."));
          }
        }
        adminSetStatus = function(id, status){ sellerSetStatus(id, status); };

        /* ---- Telegram connect / test ---- */
        function telegramAction(action){
          if (admPreview){
            showToast(T("এটি ডিজাইন প্রিভিউ — Telegram connect করতে লগইন করুন।", "Design preview — log in to connect Telegram."));
            return;
          }
          if (action === "status"){ state.telegramErr = ""; loadTelegramStatus(true); renderAdmView(); return; }
          if (!hasPerm("orders.manage")){
            showToast(T("Telegram setup-এর জন্য orders.manage permission লাগবে", "Telegram setup requires orders.manage"));
            return;
          }
          var payload = { action: action };
          if (action === "test" && state.chatId.trim()){
            if (!/^-?[0-9]+$/.test(state.chatId.trim())){
              state.telegramMsg = T("Chat ID শুধু সংখ্যা হবে (group হলে সামনে - থাকতে পারে)।",
                "The chat ID must be numeric (groups may start with -).");
              renderAdmView(); return;
            }
            payload.chat_id = state.chatId.trim();
          }
          state.telegramBusy = action; state.telegramMsg = ""; state.telegramErr = "";
          renderAdmView();
          osFetch("/telegram-setup", payload, adminToken)
          .then(function(r){
            state.telegramBusy = "";
            if (action === "connect"){
              if (r.ok && r.data && r.data.connected)
                state.telegramMsg = T("Telegram connect হয়েছে ✓ এখন Test alert পাঠিয়ে যাচাই করুন।",
                  "Telegram connected ✓ Now send a test alert to verify.");
              else state.telegramErr = T("Connect হয়নি: ", "Connect failed: ") + errText(r);
            } else {
              var sent = !!(r.ok && r.data && r.data.success && r.data.test && r.data.test.sent);
              if (sent)
                state.telegramMsg = T("Test alert পাঠানো হয়েছে ✓ Telegram খুলে দেখুন। এরপর একটি ছোট test order করুন।",
                  "Test alert sent ✓ Check Telegram, then place one small test order.");
              else state.telegramErr = T("Test alert যায়নি: ", "Test alert failed: ") +
                ((r.data && r.data.test && r.data.test.reason) || errText(r));
            }
            renderAdmView();
            loadTelegramStatus(true); loadNotifications(true);
          })
          .catch(function(err){
            state.telegramBusy = "";
            state.telegramErr = String((err && err.message) || err);
            renderAdmView();
          });
        }

        /* ---- mark notifications read ---- */
        function markNotifRead(id){
          if (admPreview){
            state.previewRead[id] = true; renderAdmChrome(); return;
          }
          var n = (state.notifications || []).filter(function(x){ return String(x.id) === String(id); })[0];
          if (!n || n.read_at) return;
          var prev = n.read_at;
          n.read_at = new Date().toISOString(); renderAdmChrome();
          sbRest("PATCH", "seller_notifications?id=eq." + encodeURIComponent(id), { read_at: n.read_at })
          .then(function(r){
            if (!r.ok){ n.read_at = prev; renderAdmChrome(); if (admView === "seller") renderAdmView(); }
          })
          .catch(function(){ n.read_at = prev; renderAdmChrome(); });
        }
        function markAllRead(){
          if (admPreview){
            demoNotifications().forEach(function(n){ state.previewRead[n.id] = true; });
            renderAdmChrome(); renderAdmView(); return;
          }
          var prev = (state.notifications || []).map(function(n){ return n.read_at; });
          var now = new Date().toISOString();
          (state.notifications || []).forEach(function(n){ if (!n.read_at) n.read_at = now; });
          renderAdmChrome(); renderAdmView();
          sbRest("PATCH", "seller_notifications?read_at=is.null", { read_at: now })
          .then(function(r){
            if (!r.ok){
              (state.notifications || []).forEach(function(n, i){ n.read_at = prev[i]; });
              showToast(T("পড়া হয়েছে বলে সেভ করা যায়নি।", "Could not save the read state."));
              renderAdmChrome(); renderAdmView();
            }
          })
          .catch(function(){ loadNotifications(true); });
        }

        /* ---- events ---- */
        document.addEventListener("click", function(e){
          if (!e.target.closest) return;
          var filterBtn = e.target.closest("[data-seller-filter]");
          if (filterBtn){ state.filter = filterBtn.getAttribute("data-seller-filter"); renderAdmView(); return; }
          if (e.target.closest("[data-seller-refresh]")){
            showToast(T("অর্ডার refresh হচ্ছে…", "Refreshing orders…"));
            loadAdminOrders(); loadSellerData(true); return;
          }
          if (e.target.closest("[data-seller-browser-alert]")){
            if (!window.Notification){ showToast(T("এই browser-এ notification নেই।", "This browser has no notifications.")); return; }
            var p = Notification.requestPermission();
            if (p && p.then) p.then(function(){ renderAdmView(); });
            return;
          }
          var stBtn = e.target.closest("[data-seller-status]");
          if (stBtn){ sellerSetStatus(stBtn.getAttribute("data-id"), stBtn.getAttribute("data-seller-status")); return; }
          if (e.target.closest("[data-seller-courier]")){ admGo("courier"); return; }
          var inv = e.target.closest("[data-seller-invoice]");
          if (inv){ var o1 = findOrder(inv.getAttribute("data-seller-invoice")); if (o1) openInvoice(admOrderToInvoice(normalizeOrder(o1))); return; }
          var invPdf = e.target.closest("[data-seller-invoice-pdf]");
          if (invPdf){ var op = findOrder(invPdf.getAttribute("data-seller-invoice-pdf")); if (op) downloadInvoicePDF(admOrderToInvoice(normalizeOrder(op)), invPdf); return; }
          var lab = e.target.closest("[data-seller-label]");
          if (lab){
            var o2 = findOrder(lab.getAttribute("data-seller-label"));
            if (o2){
              invoiceOrder = admOrderToInvoice(normalizeOrder(o2));
              document.getElementById("invoiceBody").innerHTML = admLabelHTML(o2);
              document.getElementById("invoiceWrap").classList.add("show");
            }
            return;
          }
          if (e.target.closest("[data-fraud-check]")){
            var fp = document.getElementById("fraudPhone");
            state.fraudPhone = fp ? fp.value : state.fraudPhone;
            runFraudCheck(state.fraudPhone, null);
            return;
          }
          var fraudBtn = e.target.closest("[data-fraud-order]");
          if (fraudBtn){
            var fo = findOrder(fraudBtn.getAttribute("data-fraud-order"));
            if (fo) runFraudCheck(orderCustPhone(fo), fraudBtn.getAttribute("data-fraud-order"));
            return;
          }
          var tgBtn = e.target.closest("[data-seller-telegram]");
          if (tgBtn){ telegramAction(tgBtn.getAttribute("data-seller-telegram")); return; }
          if (e.target.closest("[data-seller-notif-retry]")){ loadNotifications(true); return; }
          if (e.target.closest("[data-seller-notif-all]")){ markAllRead(); return; }
          var notifBtn = e.target.closest("[data-seller-notif]");
          if (notifBtn){
            markNotifRead(notifBtn.getAttribute("data-seller-notif"));
            var code = notifBtn.getAttribute("data-code");
            if (code){
              state.query = code; state.filter = "all"; renderAdmView();
              var q = document.getElementById("sellerQueue");
              if (q && q.scrollIntoView) q.scrollIntoView({ behavior:"smooth", block:"start" });
            } else renderAdmView();
          }
        });
        document.addEventListener("input", function(e){
          if (e.target.id === "sellerChatId"){ state.chatId = e.target.value; return; }
          if (e.target.id === "fraudPhone"){ state.fraudPhone = e.target.value; return; }
          if (e.target.id !== "sellerSearch") return;
          state.query = e.target.value;
          clearTimeout(state.searchTimer);
          state.searchTimer = setTimeout(function(){
            renderAdmView();
            var input = document.getElementById("sellerSearch");
            if (input){ input.focus(); try { input.setSelectionRange(input.value.length, input.value.length); } catch(err){} }
          }, 250);
        });
        document.addEventListener("keydown", function(e){
          if (e.target && e.target.id === "fraudPhone" && e.key === "Enter"){
            e.preventDefault();
            state.fraudPhone = e.target.value;
            runFraudCheck(state.fraudPhone, null);
          }
        });
        document.addEventListener("toggle", function(e){
          if (e.target && e.target.id === "sellerSetupDetails") state.setupOpen = !!e.target.open;
        }, true);

        /* ---- lifecycle: load on open, poll while open, clear on logout ---- */
        var origRenderAdmin = renderAdmin;
        renderAdmin = function(){
          origRenderAdmin();
          if (adminToken && !admPreview) loadSellerData(false);
        };
        var origAdminLogout = adminLogout;
        adminLogout = function(){ origAdminLogout(); resetState(); };
        var origEnterPreview = enterAdminPreview;
        enterAdminPreview = function(){
          state.previewRead = {}; state.filter = "action"; state.query = "";
          origEnterPreview(); renderAdmChrome();
        };
        var origExitPreview = exitAdminPreview;
        exitAdminPreview = function(){ origExitPreview(); state.previewRead = {}; };
        setInterval(function(){
          if (!adminToken || admPreview || document.hidden || !adminIsOpen()) return;
          loadAdminOrders();
          loadSellerData(false);
        }, 45000);
        if (adminToken || admPreview) renderAdmChrome();
      })();
    