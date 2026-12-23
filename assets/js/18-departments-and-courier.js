/* ============================================================
   Viral Bazar — 18-departments-and-courier.js
   Department media-grid rows + courier settings in admin.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */

      /* ===== Shop design behaviour: department rows + courier admin ===== */
      (function(){
        function bn(){ return document.documentElement.lang !== "en"; }
        function T(b, e){ return bn() ? b : e; }
        function esc2(v){ return String(v == null ? "" : v).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }

        /* ---- department media-grid rows ---- */
        var deptSig = "";
        function deptRowsHTML(){
          var rows = [];
          Object.keys(CATS).forEach(function(k){
            rows.push({ key:k, title:catLabel(k), items:PRODUCTS.filter(function(p){ return p.cat === k; }) });
          });
          var deals = PRODUCTS.filter(function(p){ return p.old_price && p.old_price > p.price; })
            .sort(function(a,b){ return (b.old_price-b.price) - (a.old_price-a.price); });
          var dealsOv = window.VB_TEXT_OVERRIDES && window.VB_TEXT_OVERRIDES.dept_deals;
          rows.push({ key:"deals", title:(dealsOv && (dealsOv.bn || dealsOv.en)) ? (bn() ? (dealsOv.bn || dealsOv.en) : (dealsOv.en || dealsOv.bn)) : T("অফার ও ট্রেন্ডিং","Offers & Trending"), items:deals });
          return rows.filter(function(r){ return r.items.length; }).map(function(r){
            var tiles = r.items.map(function(p){
              var thumbs = r.items.filter(function(x){ return x.id !== p.id && productCardImage(x); }).slice(0,3)
                .map(function(x){ return '<img src="' + esc2(vbSafeUrl(productCardImage(x))) + '" alt="' + esc2(pname(x)) + '" width="600" height="600" loading="lazy" decoding="async" />'; }).join("");
              return '<article class="dept-tile">' +
                '<button type="button" class="dt-media-btn" data-dept-qv="' + esc2(p.id) + '" aria-label="' + esc2(pname(p)) + '"><span class="dt-media" style="display:block">' + (productCardImage(p) ? '<img src="' + esc2(productCardImage(p)) + '" alt="' + esc2(pname(p)) + '" width="600" height="600" loading="lazy" decoding="async" />' : '<span class="ph">' + esc2(catLabel(p.cat)) + '</span>') + '</span></button>' +
                '<button type="button" class="dt-name-btn" data-dept-qv="' + esc2(p.id) + '"><span class="dt-name">' + esc2(pname(p)) + '</span></button>' +
                '<span class="dt-price">' + taka(p.price) + (p.old_price ? ' <span style="color:#7a6e68;text-decoration:line-through;font-weight:400">' + taka(p.old_price) + '</span>' : '') + '</span>' +
                '<span class="p-stock ' + stockInfo(p).cls + '" style="display:block">' + esc2(stockInfo(p).short) + '</span>' +
                '<span class="p-cta">' +
                  '<button type="button" class="p-add-btn" data-dept-add="' + esc2(p.id) + '" ' + (!p.in_stock ? "disabled" : "") + '>' + esc2(s("add_to_cart")) + '</button>' +
                  '<button type="button" class="buy-now-btn" data-dept-order="' + esc2(p.id) + '" ' + (!p.in_stock ? "disabled" : "") + '>' + esc2(s("buy_now")) + '</button>' +
                '</span>' +
                (thumbs ? '<span class="dt-thumbs">' + thumbs + '</span>' : '') + '</article>';
            }).join("");
            return '<div class="dept-row"><div class="dept-head"><h2>' + esc2(r.title) + '</h2>' +
              '<span class="dept-nav"><button type="button" data-dept-scroll="-1" aria-label="Previous">&#8249;</button>' +
              '<button type="button" data-dept-scroll="1" aria-label="Next">&#8250;</button></span></div>' +
              '<div class="dept-track">' + tiles + '</div></div>';
          }).join("");
        }
        function renderDept(){
          var host = document.getElementById("deptRows");
          if (!host) return;
          var sig = document.documentElement.lang + "|" + Object.keys(CATS).map(function(k){ return k + ":" + CATS[k].bn + ":" + CATS[k].en + ":" + (CATS[k].img || ""); }).join(",") + "|" + ((window.VB_TEXT_OVERRIDES && window.VB_TEXT_OVERRIDES.dept_deals) ? JSON.stringify(window.VB_TEXT_OVERRIDES.dept_deals) : "") + "|" + PRODUCTS.map(function(p){ return p.id + ":" + p.price + ":" + productCardImage(p) + ":" + (p.stock == null ? "" : p.stock) + ":" + (p.in_stock ? 1 : 0); }).join(",");
          if (sig === deptSig) return;
          deptSig = sig;
          host.innerHTML = deptRowsHTML();
          var deptSec = document.getElementById("deptSec");
          if (deptSec) deptSec.hidden = !host.innerHTML;
        }
        document.addEventListener("click", function(e){
          if (!e.target.closest) return;
          var dAdd = e.target.closest("[data-dept-add]");
          if (dAdd && !dAdd.disabled){ addToCart(dAdd.getAttribute("data-dept-add")); return; }
          var dOrd = e.target.closest("[data-dept-order]");
          if (dOrd && !dOrd.disabled){ buyNow(dOrd.getAttribute("data-dept-order"), 1); return; }
          var qv = e.target.closest("[data-dept-qv]");
          if (qv){ openQV(qv.getAttribute("data-dept-qv")); return; }
          var sc = e.target.closest("[data-dept-scroll]");
          if (sc){
            var track = sc.closest(".dept-row").querySelector(".dept-track");
            if (track) track.scrollBy({ left: Number(sc.getAttribute("data-dept-scroll")) * track.clientWidth * 0.8, behavior:"smooth" });
            return;
          }
          var chip = e.target.closest("[data-hero-cat]");
          if (chip){
            var k = chip.getAttribute("data-hero-cat");
            document.querySelectorAll("[data-hero-cat]").forEach(function(b){ b.classList.toggle("on", b === chip); });
            if (k === "deals"){ var f = document.querySelector('[data-vb-sec="featured"]'); if (f) f.scrollIntoView({ behavior:"smooth" }); }
            else { setCat(k); document.getElementById("products").scrollIntoView({ behavior:"smooth" }); }
            return;
          }
          if (e.target.closest("#heroSearchBtn")){
            document.getElementById("products").scrollIntoView({ behavior:"smooth" });
          }
        });
        if (window.MutationObserver){
          new MutationObserver(renderDept).observe(document.documentElement, { attributes:true, attributeFilter:["lang"] });
          var gridEl = document.getElementById("grid");
          if (gridEl) new MutationObserver(renderDept).observe(gridEl, { childList:true });
        }
        renderDept();

        /* ---- courier services (Steadfast / Pathao / RedX / custom) ---- */
        var COURIERS = [
          { id:"steadfast", name:"Steadfast", bn:"Steadfast Courier", secret:"STEADFAST_API_KEY / STEADFAST_SECRET_KEY",
            note_bn:"Steadfast merchant panel থেকে API Key ও Secret Key নিন।", note_en:"Get the API Key and Secret Key from your Steadfast merchant panel." },
          { id:"pathao", name:"Pathao", bn:"Pathao Courier", secret:"PATHAO_CLIENT_ID / PATHAO_CLIENT_SECRET / PATHAO_USERNAME / PATHAO_PASSWORD",
            note_bn:"Pathao merchant panel থেকে Client ID, Client Secret ও store তথ্য নিন।", note_en:"Get Client ID, Client Secret and store details from your Pathao merchant panel." },
          { id:"redx", name:"RedX", bn:"RedX Courier", secret:"REDX_API_TOKEN",
            note_bn:"RedX merchant panel থেকে API token নিন।", note_en:"Get the API token from your RedX merchant panel." },
          { id:"custom", name:"Custom Courier", bn:"অন্য কুরিয়ার (Custom)", secret:"CUSTOM_COURIER_API_KEY / CUSTOM_COURIER_BASE_URL",
            note_bn:"API আছে এমন যেকোনো কুরিয়ারের জন্য — base URL ও key Supabase secret-এ রাখুন।", note_en:"For any courier with an API — keep its base URL and key in Supabase secrets." }
        ];
        function courierName(id){
          var c = COURIERS.filter(function(x){ return x.id === id; })[0];
          return c ? c.name : (id || "—");
        }
        function courierCfg(){
          try { return JSON.parse(localStorage.getItem("vb_courier_cfg") || "{}"); } catch(e){ return {}; }
        }
        function courierCfgSave(cfg){
          try { localStorage.setItem("vb_courier_cfg", JSON.stringify(cfg)); } catch(e){}
        }
        function orderCourier(o){ return o.courier || o.courier_name || ""; }
        function orderTracking(o){ return o.courier_tracking_id || o.tracking_id || o.consignment_id || ""; }
        function orderCourierStatus(o){
          if (o.courier_status) return o.courier_status;
          if (orderTracking(o)) return T("কুরিয়ারে পাঠানো হয়েছে","Dispatched");
          return T("এখনো পাঠানো হয়নি","Not dispatched yet");
        }
        function courierCellHTML(o){
          var id = o.order_code || o.id || "";
          var cur = orderCourier(o), trk = orderTracking(o);
          var opts = COURIERS.map(function(c){
            return '<option value="' + esc2(c.id) + '"' + (cur === c.id ? " selected" : "") + '>' + esc2(c.name) + '</option>';
          }).join("");
          return '<div class="courier-cell"><strong>' + esc2(cur ? courierName(cur) : T("কুরিয়ার বেছে নিন","Choose courier")) + '</strong>' +
            '<span>' + esc2(T("ট্র্যাকিং: ","Tracking: ") + (trk || "—")) + '</span><br>' +
            '<span>' + esc2(orderCourierStatus(o)) + (o.courier_mock ? " · MOCK" : "") + '</span>' +
            (hasPerm("orders.manage") && normStatus(o) !== "Cancelled"
              ? '<select data-courier-choice="' + esc2(id) + '" aria-label="Courier">' + opts + '</select>' +
                '<button type="button" class="adm-btn sm" data-courier-dispatch="' + esc2(id) + '">' + esc2(T("কুরিয়ারে পাঠান","Dispatch")) + '</button>'
              : '') + '</div>';
        }
        /* add courier column to the existing orders table */
        var origOrderRow = orderRowHTML;
        orderRowHTML = function(o, withActions){
          var html = origOrderRow(o, withActions);
          if (!withActions) return html;
          return html.replace(/<\/tr>$/, '<td>' + courierCellHTML(o) + '</td></tr>');
        };
        function widenOrdersTable(html){
          return html
            .replace('<th>' + L("অ্যাকশন","Action") + '</th>', '<th>' + L("অ্যাকশন","Action") + '</th><th>' + L("কুরিয়ার ও ট্র্যাকিং","Courier & Tracking") + '</th>')
            .replace('colspan="8"', 'colspan="9"');
        }
        var origVOrders = vOrders, origVRefunds = vRefunds;
        vOrders = function(){ return widenOrdersTable(origVOrders()); };
        vRefunds = function(){ return widenOrdersTable(origVRefunds()); };

        function vCourier(){
          var cfg = courierCfg();
          var base = (SETTINGS.order_system && SETTINGS.order_system.functionsBaseUrl) || "";
          var cards = COURIERS.map(function(c){
            var st = cfg[c.id] || {};
            var live = !!st.connected;
            return '<div class="courier-card"><h3>' + esc2(bn() ? c.bn : c.name) + '</h3>' +
              '<span class="courier-status' + (live ? " live" : "") + '">' + (live ? T("সংযুক্ত","Connected") : T("Mock mode — আসল key এখনো যোগ হয়নি","Mock mode — no real key yet")) + '</span>' +
              '<p>' + esc2(bn() ? c.note_bn : c.note_en) + '</p>' +
              '<label>' + T("API Key / Token","API Key / Token") + '</label>' +
              '<input type="password" autocomplete="off" data-courier-key="' + c.id + '" placeholder="' + (st.masked ? esc2(st.masked) : "••••••••") + '" />' +
              '<label>' + T("Secret / দ্বিতীয় key (যদি থাকে)","Secret / second key (if any)") + '</label>' +
              '<input type="password" autocomplete="off" data-courier-secret="' + c.id + '" placeholder="••••••••" />' +
              '<label>' + T("Merchant / Store ID","Merchant / Store ID") + '</label>' +
              '<input type="text" autocomplete="off" data-courier-store="' + c.id + '" value="' + esc2(st.store || "") + '" placeholder="Store ID" />' +
              '<p style="margin-top:12px"><strong>Supabase secrets:</strong> ' + esc2(c.secret) + '<br>' +
              T("Webhook URL: ","Webhook URL: ") + esc2(base + "/courier-webhook?provider=" + c.id) + '</p>' +
              '<div class="courier-actions">' +
              '<button type="button" class="adm-btn sm" data-courier-save="' + c.id + '">' + T("সেভ করুন","Save") + '</button>' +
              '<button type="button" class="adm-btn ghost sm" data-courier-test="' + c.id + '">' + T("Connection test","Test connection") + '</button>' +
              '<button type="button" class="adm-btn ghost sm" data-courier-toggle="' + c.id + '">' + (st.enabled === false ? T("চালু করুন","Enable") : T("বন্ধ করুন","Disable")) + '</button>' +
              '</div></div>';
          }).join("");
          var waiting = adminOrders.filter(function(o){
            var s = normStatus(o); return s !== "Cancelled" && s !== "Delivered";
          });
          var rows = waiting.length ? waiting.map(function(o){
            var id = o.order_code || o.id || "";
            return '<tr><td><strong>' + esc2(id) + '</strong></td><td>' + esc2(orderCustName(o)) + '<br><span style="color:#7a6e68;font-size:12px">' + esc2(orderCustPhone(o)) + '</span></td>' +
              '<td>' + taka(orderTotal(o)) + '</td><td><span class="pill ' + normStatus(o) + '">' + statusLabel(normStatus(o)) + '</span></td>' +
              '<td>' + courierCellHTML(o) + '</td></tr>';
          }).join("") : '<tr><td colspan="5"><div class="adm-empty">' + T("পাঠানোর মতো অর্ডার নেই।","No orders waiting for dispatch.") + '</div></td></tr>';
          return admPageHead(T("কুরিয়ার সার্ভিস","Courier Services"), T("Steadfast · Pathao · RedX — অর্ডার পাঠানো ও ট্র্যাকিং","Steadfast · Pathao · RedX — dispatch & tracking")) +
            '<div class="courier-note"><strong>' + T("নিরাপত্তা:","Security:") + '</strong> ' +
            T("API key কখনো এই পেজে বা chat-এ রাখবেন না। Key শুধু Supabase → Edge Functions → Secrets-এ রাখুন; এখানে শুধু masked অবস্থা দেখা যায়। আসল merchant key যোগ না হওয়া পর্যন্ত সব dispatch Mock mode-এ থাকবে এবং ট্র্যাকিং আইডিতে MOCK লেখা থাকবে।",
              "Never store API keys in this page or in chat. Keys belong only in Supabase → Edge Functions → Secrets; this page only shows masked status. Until real merchant keys are added, every dispatch stays in clearly labelled Mock mode.") + '</div>' +
            '<div class="courier-grid">' + cards + '</div>' +
            '<div class="adm-card"><div class="ch"><h3>' + T("ডেলিভারির অপেক্ষায় অর্ডার","Orders awaiting delivery") + '</h3>' +
            '<a data-act="nav" data-view="orders">' + T("সব অর্ডার →","All orders →") + '</a></div>' +
            '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>#</th><th>' + T("কাস্টমার","Customer") + '</th><th>' + T("পরিমাণ","Amount") + '</th><th>' + T("অবস্থা","Status") + '</th><th>' + T("কুরিয়ার ও ট্র্যাকিং","Courier & Tracking") + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
            '<p style="font-size:12px;color:#7a6e68;line-height:18px;margin-top:16px">' +
            T("কীভাবে কাজ করে: অর্ডার Confirm হলে এখান থেকে কুরিয়ার বেছে Dispatch করুন। সার্ভারের courier-dispatch function কুরিয়ারের API-তে consignment তৈরি করে ট্র্যাকিং আইডি সেভ করবে; কুরিয়ার webhook পাঠালে courier-webhook function অর্ডারের অবস্থা (Picked / In transit / Delivered / Returned) নিজে নিজে update করবে।",
              "How it works: once an order is Confirmed, pick a courier here and Dispatch. The server courier-dispatch function creates the consignment via the courier API and saves the tracking ID; courier webhooks hit the courier-webhook function to update order status (Picked / In transit / Delivered / Returned) automatically.") + '</p></div>';
        }
        /* register nav item + view */
        NAV_GROUPS.forEach(function(g){
          if (g.items.some(function(it){ return it.v === "orders"; }) &&
              !g.items.some(function(it){ return it.v === "courier"; })){
            g.items.push({ v:"courier", bn:"কুরিয়ার সার্ভিস", en:"Courier Services", perm:"orders.view", icon:"truck" });
          }
        });
        var origRenderAdmView = renderAdmView;
        renderAdmView = function(){
          if (admView === "courier"){
            var body = document.getElementById("adminBody");
            if (!body || (!adminToken && !admPreview)) return;
            body.innerHTML = admBannerHTML() + (hasPerm("orders.view") ? vCourier() : admDeniedHTML());
            return;
          }
          origRenderAdmView();
        };
        function applyMockDispatch(id, courier){
          var trk = "MOCK-" + courier.toUpperCase() + "-" + String(id).replace(/[^A-Za-z0-9]/g,"").slice(-8);
          adminOrders.forEach(function(o){
            if (String(o.order_code || o.id) === String(id)){
              o.courier = courier; o.courier_tracking_id = trk;
              o.courier_status = T("Mock dispatch — আসল key যোগ হলে সত্যিকারের consignment তৈরি হবে","Mock dispatch — a real consignment is created once keys are added");
              o.courier_mock = true;
            }
          });
          orders.forEach(function(o){
            if (String(o.id) === String(id)){
              o.courier = courier; o.courier_tracking_id = trk; o.courier_mock = true;
            }
          });
          if (typeof saveOrders === "function") saveOrders();
          showToast(T("Mock dispatch হয়েছে — ট্র্যাকিং: ","Mock dispatched — tracking: ") + trk);
          renderAdmView();
        }
        document.addEventListener("click", function(e){
          if (!e.target.closest) return;
          var disp = e.target.closest("[data-courier-dispatch]");
          if (disp){
            var id = disp.getAttribute("data-courier-dispatch");
            var sel = document.querySelector('[data-courier-choice="' + id + '"]');
            var courier = sel ? sel.value : "steadfast";
            if (admPreview || !adminToken){ applyMockDispatch(id, courier); return; }
            osFetch("/courier-dispatch", { order_id:id, courier:courier }, adminToken)
              .then(function(r){
                if (r.netErr || r.status === 404 || !r.ok){ applyMockDispatch(id, courier); return; }
                showToast(s("courier_sent")); loadAdminOrders();
              })
              .catch(function(){ applyMockDispatch(id, courier); });
            return;
          }
          var save = e.target.closest("[data-courier-save]");
          if (save){
            var cid = save.getAttribute("data-courier-save");
            var keyInp = document.querySelector('[data-courier-key="' + cid + '"]');
            var secInp = document.querySelector('[data-courier-secret="' + cid + '"]');
            var storeInp = document.querySelector('[data-courier-store="' + cid + '"]');
            var cfg = courierCfg(); cfg[cid] = cfg[cid] || {};
            if (keyInp && keyInp.value) cfg[cid].masked = "••••" + keyInp.value.slice(-4);
            if (storeInp) cfg[cid].store = storeInp.value.trim();
            cfg[cid].enabled = cfg[cid].enabled !== false;
            courierCfgSave(cfg);
            if (keyInp) keyInp.value = "";
            if (secInp) secInp.value = "";
            showToast(T("সেভ হয়েছে। আসল key Supabase Secrets-এ রাখলেই live হবে — এখানে key সংরক্ষণ করা হয়নি।",
                        "Saved. Add the real key in Supabase Secrets to go live — the key was not stored here."));
            renderAdmView();
            return;
          }
          var test = e.target.closest("[data-courier-test]");
          if (test){
            var tid = test.getAttribute("data-courier-test");
            if (admPreview || !adminToken){
              showToast(T("Mock mode: সার্ভার function ও আসল key যোগ হলে connection test live হবে।",
                          "Mock mode: the connection test goes live once the server function and real keys are added."));
              return;
            }
            osFetch("/courier-dispatch", { action:"health", courier:tid }, adminToken)
              .then(function(r){
                showToast(r.ok ? T("Connection ঠিক আছে","Connection OK")
                               : T("এখনো live নয় — Supabase Secrets ও courier-dispatch function যাচাই করুন।","Not live yet — check Supabase Secrets and the courier-dispatch function."));
              })
              .catch(function(){ showToast(T("এখনো live নয় — Mock mode চলছে।","Not live yet — Mock mode is active.")); });
            return;
          }
          var tog = e.target.closest("[data-courier-toggle]");
          if (tog){
            var gid = tog.getAttribute("data-courier-toggle");
            var cfg2 = courierCfg(); cfg2[gid] = cfg2[gid] || {};
            cfg2[gid].enabled = cfg2[gid].enabled === false ? true : false;
            courierCfgSave(cfg2); renderAdmView();
          }
        }, true);
      })();
    