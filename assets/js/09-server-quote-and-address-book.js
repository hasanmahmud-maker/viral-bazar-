/* ============================================================
   Viral Bazar — 09-server-quote-and-address-book.js
   Server-authoritative cart quote, address book, abandoned cart, customer account, per-product SEO.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */
      /* ============================================================
         Admin Ops Phase 2 — server cart quote, payment abstraction,
         address book. Everything degrades honestly: no quote (offline
         / preview / RPC not deployed yet) means the previous local
         totals, and COD stays the only live payment method until a
         gateway is really connected.
         ============================================================ */

      /* ---------- payment abstraction (COD live, gateways stubbed) ---------- */
      var PAYMENT_METHODS = {
        cod:   { enabled: true },
        bkash: { enabled: false }, /* Coming soon — needs merchant + webhook */
        nagad: { enabled: false }
      };
      function selectedPaymentMethod(){
        var r = document.querySelector('input[name="payment"]:checked');
        var v = r ? r.value : "cod";
        if (!PAYMENT_METHODS[v] || !PAYMENT_METHODS[v].enabled){
          var cod = document.querySelector('input[name="payment"][value="cod"]');
          if (cod) cod.checked = true;
          return "cod";
        }
        return v;
      }

      /* ---------- server-authoritative cart quote (cart_quote RPC) ---------- */
      var serverQuote = null, serverQuoteTimer = null, serverQuoteSeq = 0;
      var quoteFailedSig = "", quoteUnavailable = false;
      function quotePayloadItems(){
        var bySku = {}, order = [];
        activeItems().forEach(function(it){
          var pr = prodById(it.id);
          var sku = pr ? String(pr.sku || pr.id) : String(it.id);
          if (!bySku[sku]){ bySku[sku] = { sku: sku, quantity: 0 }; order.push(sku); }
          bySku[sku].quantity += Math.max(1, parseInt(it.qty, 10) || 1);
        });
        return order.map(function(sku){ return bySku[sku]; });
      }
      function quoteSig(){
        return JSON.stringify([quotePayloadItems(), selectedDistrict() || "",
          appliedCoupon ? appliedCoupon.code : ""]);
      }
      function currentServerQuote(){
        return (serverQuote && serverQuote.sig === quoteSig()) ? serverQuote : null;
      }
      function fetchServerQuote(force){
        if (!osConfigured() || quoteUnavailable ||
            (typeof admPreview !== "undefined" && admPreview)) return Promise.resolve(null);
        var items = quotePayloadItems();
        if (!items.length) return Promise.resolve(null);
        var sig = quoteSig();
        var cur = currentServerQuote();
        if (cur && !force) return Promise.resolve(cur);
        if (!force && quoteFailedSig === sig) return Promise.resolve(null);
        var seq = ++serverQuoteSeq;
        return sbRpc("cart_quote", {
          p_items: items,
          p_district: selectedDistrict() || null,
          p_coupon: appliedCoupon ? appliedCoupon.code : null
        }).then(function(r){
          if (seq !== serverQuoteSeq) return currentServerQuote();
          if (r && r.ok && r.data && r.data.success !== false && isFinite(Number(r.data.subtotal))){
            serverQuote = {
              sig: sig,
              subtotal: Number(r.data.subtotal) || 0,
              discount: Number(r.data.discount) || 0,
              delivery_charge: Number(r.data.delivery_charge) || 0,
              total: Number(r.data.total) || 0,
              warnings: Array.isArray(r.data.warnings) ? r.data.warnings : [],
              items: Array.isArray(r.data.items) ? r.data.items : []
            };
            quoteFailedSig = "";
            updateTotals();
            if (checkoutStep === 3) buildReview();
            return serverQuote;
          }
          /* 404 = RPC not deployed yet: keep local totals for this
             session instead of retrying on every keystroke. */
          if (r && r.status === 404) quoteUnavailable = true;
          quoteFailedSig = sig;
          return null;
        }).catch(function(){ quoteFailedSig = sig; return null; });
      }
      function scheduleServerQuote(){
        if (quoteUnavailable || (typeof admPreview !== "undefined" && admPreview)) return;
        if (!activeItems().length || currentServerQuote()) return;
        if (quoteFailedSig === quoteSig()) return;
        if (serverQuoteTimer) clearTimeout(serverQuoteTimer);
        serverQuoteTimer = setTimeout(function(){ fetchServerQuote(false); }, 400);
      }
      function paintQuoteNotes(){
        var q = currentServerQuote();
        ["quoteNoteCart", "quoteNoteCheckout"].forEach(function(id){
          var el = document.getElementById(id);
          if (!el) return;
          if (!q || !activeItems().length){ el.className = "quote-note"; el.textContent = ""; return; }
          var stockWarn = q.warnings.filter(function(w){ return w && w.code === "INSUFFICIENT_STOCK"; });
          var couponWarn = q.warnings.some(function(w){ return w && w.code === "COUPON_INVALID"; });
          if (stockWarn.length){
            el.className = "quote-note show warn";
            el.textContent = stockWarn.map(function(w){
              var pr = prodById(w.sku);
              var nm = pr ? pname(pr) : w.sku;
              return L(nm + " — মাত্র " + bnDigits(w.available) + "টি আছে, পরিমাণ কমিয়ে নিন।",
                       nm + " — only " + w.available + " left, please reduce the quantity.");
            }).join(" ");
          } else if (couponWarn && appliedCoupon){
            el.className = "quote-note show warn";
            el.textContent = L("কুপনটি সার্ভারে কার্যকর হয়নি — ছাড় ছাড়াই মোট হিসাব করা হয়েছে।",
              "The coupon did not apply on the server — the total is calculated without the discount.");
          } else {
            el.className = "quote-note show ok";
            el.textContent = selectedDistrict()
              ? L("✓ দাম, ছাড় ও ডেলিভারি চার্জ সার্ভার থেকে যাচাই করা হয়েছে।",
                  "✓ Prices, discount and delivery charge verified by the server.")
              : L("✓ দাম সার্ভার থেকে যাচাই করা হয়েছে — জেলা বেছে নিলে ডেলিভারি চার্জ যোগ হবে।",
                  "✓ Prices verified by the server — delivery is added once you pick your district.");
          }
        });
      }

      /* ---------- address book (saved addresses, account only) ---------- */
      var custAddresses = [], addressBookState = "idle", selectedAddressId = null;
      function fetchCustAddresses(){
        if (!custUser || !custUser.id){
          custAddresses = []; addressBookState = "idle"; selectedAddressId = null;
          paintSavedAddrPicker();
          return Promise.resolve();
        }
        return custRest("GET", "addresses?select=*&user_id=eq." + encodeURIComponent(custUser.id) +
          "&order=is_default.desc,created_at.desc&limit=20")
        .then(function(r){
          if (r.ok && Array.isArray(r.data)){ custAddresses = r.data; addressBookState = "ready"; }
          else if (r.status === 404){ custAddresses = []; addressBookState = "unavailable"; }
          else addressBookState = "error";
          paintSavedAddrPicker();
        })
        .catch(function(){ addressBookState = "error"; paintSavedAddrPicker(); });
      }
      function paintSavedAddrPicker(){
        var box = document.getElementById("savedAddrBox");
        var sel = document.getElementById("savedAddrSel");
        var lbl = document.getElementById("savedAddrLbl");
        var opt = document.getElementById("saveAddrOpt");
        var optLbl = document.getElementById("saveAddrLbl");
        if (lbl) lbl.textContent = L("সেভ করা ঠিকানা", "Saved addresses");
        if (optLbl) optLbl.textContent = L("দ্রুত চেকআউটের জন্য এই ঠিকানাটি আমার অ্যাকাউন্টে সেভ করুন",
          "Save this address to my account for faster checkout");
        if (opt) opt.style.display = custUser ? "flex" : "none";
        if (!box || !sel) return;
        if (!custUser || !custAddresses.length){ box.style.display = "none"; return; }
        box.style.display = "block";
        var cur = sel.value;
        sel.innerHTML = '<option value="">' + L("সেভ করা ঠিকানা বেছে নিন…", "Choose a saved address…") + "</option>" +
          custAddresses.map(function(a){
            var line = [a.name, a.address, a.thana, districtName(a.district)].filter(Boolean).join(", ");
            return '<option value="' + esc(a.id) + '">' + esc(line) +
              (a.is_default ? " (" + L("ডিফল্ট", "Default") + ")" : "") + "</option>";
          }).join("");
        if (cur && custAddresses.some(function(a){ return String(a.id) === cur; })) sel.value = cur;
      }
      function applySavedAddress(id){
        var a = custAddresses.filter(function(x){ return String(x.id) === String(id); })[0];
        if (!a) return false;
        selectedAddressId = a.id;
        function set(id2, val){ var el = document.getElementById(id2); if (el) el.value = val || ""; }
        set("cName", a.name);
        set("cPhone", a.phone);
        set("cAddr", a.address);
        set("cLandmark", a.landmark);
        if (a.district && DISTRICTS.some(function(x){ return x[0] === a.district; }))
          setDistrictSelection(a.district, false);
        var areaEl = document.getElementById("cArea");
        if (areaEl){
          var distNow = document.getElementById("cDistrict").value;
          var arow = distNow && UPAZILAS[distNow]
            ? UPAZILAS[distNow].filter(function(x){ return x[0] === a.thana || x[1] === a.thana; })[0] : null;
          if (arow) setAreaSelection(arow[0], arow[1]);
          else { areaEl.value = a.thana || ""; areaEl.removeAttribute("data-value"); }
        }
        ["errName", "errPhone", "errDistrict", "errArea", "errAddr"].forEach(function(eid){
          var e = document.getElementById(eid); if (e) e.classList.remove("show");
        });
        updateTotals();
        return true;
      }
      function addressRowFrom(d, isDefault){
        return {
          user_id: custUser.id, name: d.name, phone: d.phone,
          district: d.district, thana: d.area, address: d.address,
          landmark: d.landmark || null, is_default: !!isDefault
        };
      }
      function maybeSaveCheckoutAddress(d){
        if (!custUser || !custUser.id || !d) return;
        var chk = document.getElementById("saveAddrChk");
        if (!chk || !chk.checked) return;
        var dup = custAddresses.some(function(a){
          return normalizePhone(a.phone) === d.phone &&
            String(a.address || "").trim().toLowerCase() === d.address.toLowerCase() &&
            a.district === d.district;
        });
        if (dup) return;
        custRest("POST", "addresses", addressRowFrom(d, custAddresses.length === 0))
          .then(function(){ return fetchCustAddresses(); })
          .catch(function(){});
      }
      function addressBookHTML(){
        var html = '<section class="acct-sec"><h3>' + L("সেভ করা ঠিকানা", "Saved addresses") +
          (custAddresses.length ? " (" + bnDigits(custAddresses.length) + ")" : "") + "</h3>";
        if (addressBookState === "unavailable"){
          html += '<p class="acct-note">' + L("ঠিকানা সেভ করার সুবিধাটি চালু হচ্ছে — কিছুক্ষণ পরে আবার দেখুন। ততদিন চেকআউটে ঠিকানা লিখলেই হবে।",
            "Saved addresses are being set up — please check back shortly. Until then, just type your address at checkout.") + "</p>";
        } else if (custAddresses.length){
          html += custAddresses.map(function(a){
            var line = [a.address, a.thana, districtName(a.district)].filter(Boolean).join(", ");
            return '<div class="addr-card"><strong>' + esc(a.name || "") +
              (a.is_default ? ' <span class="addr-default-badge">' + L("ডিফল্ট", "Default") + "</span>" : "") +
              "</strong><p>" + esc(a.phone || "") + "<br>" + esc(line) +
              (a.landmark ? "<br>" + esc(a.landmark) : "") + "</p>" +
              '<div class="addr-actions">' +
              '<button type="button" class="mini-btn" data-addr-use="' + esc(a.id) + '">' + L("এই ঠিকানায় অর্ডার করুন", "Order to this address") + "</button>" +
              (a.is_default ? "" : '<button type="button" class="mini-btn" data-addr-default="' + esc(a.id) + '">' + L("ডিফল্ট করুন", "Make default") + "</button>") +
              '<button type="button" class="mini-btn addr-danger" data-addr-del="' + esc(a.id) + '">' + L("মুছুন", "Delete") + "</button>" +
              "</div></div>";
          }).join("");
        } else {
          html += '<p class="acct-note">' + L("এখনো কোনো ঠিকানা সেভ করা নেই। নিচে একটি ঠিকানা যোগ করুন, অথবা চেকআউটের সময় সেভ করুন — পরের অর্ডারে এক চাপেই বসে যাবে।",
            "No saved addresses yet. Add one below, or save it during checkout — next time it fills in with one tap.") + "</p>";
        }
        if (addressBookState !== "unavailable"){
          html += '<div class="addr-form"><h4>' + L("নতুন ঠিকানা যোগ করুন", "Add a new address") + "</h4>" +
            acctField("abName", L("আপনার নাম", "Your name"), "") +
            acctField("abPhone", L("মোবাইল নম্বর", "Mobile number"), "", "tel", "01XXXXXXXXX") +
            '<div class="field"><label for="abDistrict">' + L("জেলা", "District") + '</label><select id="abDistrict">' +
              '<option value="">' + s("sel_district") + "</option>" +
              DISTRICTS.map(function(x){ return '<option value="' + x[0] + '">' + (lang === "bn" ? x[1] : x[0]) + "</option>"; }).join("") +
            "</select></div>" +
            acctField("abArea", L("থানা / উপজেলা", "Thana / Upazila"), "") +
            '<div class="field"><label for="abAddr">' + L("সম্পূর্ণ ঠিকানা", "Full address") + '</label><textarea id="abAddr" rows="2"></textarea></div>' +
            acctField("abLandmark", L("ল্যান্ডমার্ক (ঐচ্ছিক)", "Landmark (optional)"), "") +
            '<label class="lead-opt"><input type="checkbox" id="abDefault" /> <span>' +
              L("এটিকে ডিফল্ট ঠিকানা করুন", "Make this my default address") + "</span></label>" +
            '<div class="acct-actions"><button type="button" class="btn btn-primary" id="abSaveBtn">' +
              L("ঠিকানা সেভ করুন", "Save address") + "</button></div></div>";
        }
        return html + "</section>";
      }
      function addrSaveError(){
        setCustMsg("err", L("ঠিকানাটি সেভ করা যায়নি — সংযোগ দেখে আবার চেষ্টা করুন।",
          "The address could not be saved — check your connection and try again."));
      }
      function bindAddressBook(){
        var saveBtn = document.getElementById("abSaveBtn");
        if (saveBtn) saveBtn.addEventListener("click", function(){
          if (!custUser) return;
          var d = {
            name: document.getElementById("abName").value.trim(),
            phone: normalizePhone(document.getElementById("abPhone").value),
            district: document.getElementById("abDistrict").value,
            area: document.getElementById("abArea").value.trim(),
            address: document.getElementById("abAddr").value.trim(),
            landmark: document.getElementById("abLandmark").value.trim()
          };
          var makeDefault = document.getElementById("abDefault").checked || custAddresses.length === 0;
          if (d.name.length < 3){ setCustMsg("err", s("err_name")); return; }
          if (!validPhone(d.phone)){ setCustMsg("err", s("err_phone")); return; }
          if (!d.district){ setCustMsg("err", s("err_district")); return; }
          if (d.area.length < 2){ setCustMsg("err", s("err_area")); return; }
          if (d.address.length < 8){ setCustMsg("err", s("err_addr")); return; }
          saveBtn.disabled = true;
          var clearDefaults = makeDefault
            ? custRest("PATCH", "addresses?user_id=eq." + encodeURIComponent(custUser.id), { is_default: false })
            : Promise.resolve({ ok: true });
          clearDefaults.then(function(){
            return custRest("POST", "addresses", addressRowFrom(d, makeDefault));
          }).then(function(r){
            saveBtn.disabled = false;
            if (!r.ok){ addrSaveError(); return; }
            fetchCustAddresses().then(function(){
              setCustMsg("ok", L("ঠিকানা সেভ হয়েছে ✓", "Address saved ✓"));
            });
          }).catch(function(){ saveBtn.disabled = false; addrSaveError(); });
        });
        document.querySelectorAll("[data-addr-use]").forEach(function(btn){
          btn.addEventListener("click", function(){
            if (!applySavedAddress(btn.getAttribute("data-addr-use"))) return;
            closeAccount();
            if (activeItems().length){ openCart(); showStep(2); }
            else showToast(L("ঠিকানা বসানো হয়েছে — পণ্য যোগ করে চেকআউট করুন।",
              "Address filled in — add products and check out."));
          });
        });
        document.querySelectorAll("[data-addr-default]").forEach(function(btn){
          btn.addEventListener("click", function(){
            var id = btn.getAttribute("data-addr-default");
            custRest("PATCH", "addresses?user_id=eq." + encodeURIComponent(custUser.id), { is_default: false })
            .then(function(){
              return custRest("PATCH", "addresses?id=eq." + encodeURIComponent(id) +
                "&user_id=eq." + encodeURIComponent(custUser.id), { is_default: true });
            }).then(function(r){
              if (!r.ok){ addrSaveError(); return; }
              fetchCustAddresses().then(renderAccount);
            }).catch(addrSaveError);
          });
        });
        document.querySelectorAll("[data-addr-del]").forEach(function(btn){
          btn.addEventListener("click", function(){
            var id = btn.getAttribute("data-addr-del");
            custRest("DELETE", "addresses?id=eq." + encodeURIComponent(id) +
              "&user_id=eq." + encodeURIComponent(custUser.id))
            .then(function(r){
              if (!r.ok){ addrSaveError(); return; }
              if (String(selectedAddressId) === String(id)) selectedAddressId = null;
              fetchCustAddresses().then(function(){
                setCustMsg("ok", L("ঠিকানা মুছে ফেলা হয়েছে।", "Address deleted."));
              });
            }).catch(addrSaveError);
          });
        });
      }

      /* ---------- abandoned-cart lead capture ---------- */
      var leadTimer = null, leadLastSig = "", leadOrderPlaced = false;
      function leadPayload(){
        var nameEl = document.getElementById("cName"), phoneEl = document.getElementById("cPhone"), emailEl = document.getElementById("cEmail");
        var email = emailEl ? emailEl.value.trim() : "";
        var phone = phoneEl ? normalizePhone(phoneEl.value) : "";
        var items = cartItems.map(function(it){
          var pr = prodById(it.id);
          return { product_id: it.id, name: pr ? pr.name_en : "", quantity: it.qty, unit_price: pr ? pr.price : 0, size: it.size || "" };
        });
        var sub = cartSubtotal(), disc = couponDiscountFor(sub);
        return {
          email: email || null, phone: validPhone(phone) ? phone : null,
          customer_name: nameEl ? nameEl.value.trim() : "",
          items: items, cart_items: items,
          subtotal: sub, discount: disc, total: Math.max(0, sub - disc) + (cartItems.length ? (deliveryCharge() || 0) : 0),
          coupon_code: appliedCoupon ? appliedCoupon.code : null,
          language: lang, status: "abandoned", source: "checkout",
          user_id: (custUser && custUser.id) || null
        };
      }
      function leadReady(p){
        if (checkoutItems) return false;
        var opt = document.getElementById("leadOptIn");
        if (opt && !opt.checked) return false;
        if (!cartItems.length || leadOrderPlaced || !osConfigured()) return false;
        var emailOk = p.email && /^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(p.email);
        return !!(emailOk || p.phone);
      }
      function captureCartLead(keepalive){
        var p = leadPayload();
        if (!leadReady(p)) return;
        var sig = JSON.stringify([p.email, p.phone, p.items, p.subtotal, p.coupon_code]);
        if (sig === leadLastSig) return;
        leadLastSig = sig;
        if (keepalive && window.fetch){
          try {
            fetch(sbBase() + "/rest/v1/cart_leads", {
              method: "POST", keepalive: true, mode: "cors", credentials: "omit",
              headers: { "apikey": SETTINGS.order_system.supabaseAnonKey,
                "Authorization": "Bearer " + (custToken || SETTINGS.order_system.supabaseAnonKey),
                "Content-Type": "application/json", "Prefer": "return=minimal" },
              body: JSON.stringify(p)
            }).catch(function(){});
          } catch(e){}
          return;
        }
        sbRest("POST", "cart_leads", p, Object.assign({ "Prefer": "return=minimal" }, vbAnonAuth()))
        .then(function(r){
          if (r.ok) return;
          if (r.status === 400){
            /* Unknown column on the server table — retry with the core fields. */
            var minimal = { email: p.email, phone: p.phone, items: p.items, subtotal: p.subtotal, total: p.total, status: p.status };
            return sbRest("POST", "cart_leads", minimal, Object.assign({ "Prefer": "return=minimal" }, vbAnonAuth()));
          }
        }).catch(function(){});
      }
      function scheduleCartLead(){
        if (leadTimer) clearTimeout(leadTimer);
        leadTimer = setTimeout(function(){ captureCartLead(false); }, 6000);
      }
      function markLeadConverted(order){
        leadOrderPlaced = true;
        if (leadTimer) clearTimeout(leadTimer);
        var email = order && order.customer ? order.customer.email : "";
        var phone = order && order.customer ? order.customer.phone : "";
        var q = email ? "email=eq." + encodeURIComponent(email) : (phone ? "phone=eq." + encodeURIComponent(phone) : "");
        if (!q || !osConfigured()) return;
        sbRest("PATCH", "cart_leads?" + q + "&status=eq.abandoned",
          { status: "converted", converted_order_code: String(order.id || "") },
          Object.assign({ "Prefer": "return=minimal" }, vbAnonAuth()))
        .then(function(r){
          if (!r.ok) return sbRest("PATCH", "cart_leads?" + q, { status: "converted" },
            Object.assign({ "Prefer": "return=minimal" }, vbAnonAuth()));
        }).catch(function(){});
      }

      /* ---------- customer account ---------- */
      var custToken = null, custRefresh = null, custUser = null, custProfile = null;
      var custOrders = [], custMode = "signin", custMsg = null, custBusy = false;
      function custRest(method, path, body){
        return sbRest(method, path, body, { "Authorization": "Bearer " + (custToken || SETTINGS.order_system.supabaseAnonKey) });
      }
      function saveCustSession(){
        try {
          if (custToken) localStorage.setItem("vb_customer_session", JSON.stringify({ t: custToken, r: custRefresh || null }));
          else localStorage.removeItem("vb_customer_session");
        } catch(e){}
      }
      function custDisplayName(){
        if (custProfile && (custProfile.name || custProfile.full_name)) return custProfile.name || custProfile.full_name;
        var md = (custUser && custUser.user_metadata) || {};
        return md.full_name || md.name || (custUser && custUser.email) || "";
      }
      function openAccount(){
        closeCart(); closeWish(); closeOrders(); closeTrack(); closeAdmin();
        renderAccount();
        document.getElementById("accountDrawer").classList.add("show");
        syncOverlay();
        if (custUser) refreshCustData();
      }
      function closeAccount(){
        var d = document.getElementById("accountDrawer");
        if (d) d.classList.remove("show");
        syncOverlay();
      }
      function acctField(id, label, val, type, ph){
        return '<div class="field"><label for="' + id + '">' + label + '</label>' +
          '<input id="' + id + '" aria-label="' + esc(label) + '" type="' + (type || "text") + '" value="' + esc(val || "") + '"' +
          (ph ? ' placeholder="' + esc(ph) + '"' : "") + ' /></div>';
      }
      function custOrderHTML(o){
        var st = normStatus(o);
        var items = (o.items || o.order_items || []).map(function(it){
          var nm = lang === "bn" ? (it.name_bn || it.name || "") : (it.name_en || it.name || "");
          return esc(nm) + " × " + bnDigits(it.qty || it.quantity || 1);
        }).filter(Boolean).join("<br>");
        var total = o.total != null ? o.total : (o.total_amount || 0);
        return '<div class="order-card"><span class="oid">' + esc(o.order_code || o.id || "") + '</span>' +
          ' <span class="odate">· ' + fmtDate(o.created_at || o.date || "") + '</span>' +
          '<br><span class="ostatus">' + s("status_lbl") + ": " + statusLabel(st) + "</span>" + miniTimelineHTML(st) +
          (items ? '<p class="oitems">' + items + "</p>" : "") +
          '<p class="ototal">' + s("total") + ": " + taka(total) + " (" + s("cod_title") + ")</p></div>";
      }
      function renderAccount(){
        var body = document.getElementById("accountBody");
        var title = document.getElementById("accountTitle");
        if (!body) return;
        if (title) title.textContent = L("আমার অ্যাকাউন্ট", "My Account");
        var msg = custMsg ? '<p class="acct-msg show ' + custMsg.kind + '" role="status">' + esc(custMsg.text) + "</p>" : "";
        if (!custUser){
          var signup = custMode === "signup";
          body.innerHTML = msg +
            '<p class="acct-note">' + L("অ্যাকাউন্ট থাকলে আপনার অর্ডারগুলো এখানে দেখতে পাবেন এবং নাম-ঠিকানা সেভ থাকায় চেকআউট দ্রুত হবে। অ্যাকাউন্ট ছাড়াও অতিথি হিসেবে অর্ডার করা যাবে — কোনো বাধ্যবাধকতা নেই।",
              "With an account you can see your orders here and check out faster with your saved name and address. Guest checkout always works too — an account is never required to order.") + "</p>" +
            '<button type="button" class="acct-google" id="custGoogleBtn">' + L("Google দিয়ে চালিয়ে যান", "Continue with Google") + "</button>" +
            '<div class="acct-or">' + L("অথবা ইমেইল দিয়ে", "or with email") + "</div>" +
            acctField("custEmail", L("ইমেইল", "Email"), "", "email", "you@example.com") +
            acctField("custPass", L("পাসওয়ার্ড", "Password"), "", "password", "••••••••") +
            '<div class="acct-actions"><button type="button" class="btn btn-primary" id="custAuthBtn"' + (custBusy ? " disabled" : "") + ">" +
              (custBusy ? L("অপেক্ষা করুন…", "Please wait…") : signup ? L("অ্যাকাউন্ট তৈরি করুন", "Create account") : L("সাইন ইন করুন", "Sign in")) + "</button></div>" +
            '<div style="display:flex;gap:1rem;flex-wrap:wrap;margin-top:.4rem">' +
              '<button type="button" class="acct-link" id="custModeBtn">' + (signup ? L("আগে থেকেই অ্যাকাউন্ট আছে? সাইন ইন করুন", "Already have an account? Sign in") : L("নতুন? অ্যাকাউন্ট তৈরি করুন", "New here? Create an account")) + "</button>" +
              (signup ? "" : '<button type="button" class="acct-link" id="custForgotBtn">' + L("পাসওয়ার্ড ভুলে গেছেন?", "Forgot password?") + "</button>") +
            "</div>";
          document.getElementById("custGoogleBtn").addEventListener("click", custGoogleLogin);
          document.getElementById("custAuthBtn").addEventListener("click", custEmailAuth);
          document.getElementById("custModeBtn").addEventListener("click", function(){
            custMode = custMode === "signup" ? "signin" : "signup"; custMsg = null; renderAccount();
          });
          var fg = document.getElementById("custForgotBtn");
          if (fg) fg.addEventListener("click", custForgot);
          ["custEmail", "custPass"].forEach(function(id){
            document.getElementById(id).addEventListener("keydown", function(e){ if (e.key === "Enter") custEmailAuth(); });
          });
          return;
        }
        var p = custProfile || {};
        var md = custUser.user_metadata || {};
        var name = p.name || p.full_name || md.full_name || md.name || "";
        var phone = p.phone || md.phone || "";
        var district = p.district || md.district || "";
        var area = p.area || md.area || "";
        var address = p.address || md.address || "";
        var initial = (custDisplayName() || "V").trim().charAt(0).toUpperCase();
        var serverIds = {};
        custOrders.forEach(function(o){ serverIds[String(o.order_code || o.id)] = true; });
        var localOnly = orders.filter(function(o){ return !serverIds[String(o.id)]; });
        var allOrders = custOrders.concat(localOnly);
        body.innerHTML = msg +
          '<div class="acct-user"><span class="acct-ava">' + esc(initial) + '</span><span><strong>' +
            esc(custDisplayName()) + "</strong><span>" + esc(custUser.email || "") + "</span></span></div>" +
          '<section class="acct-sec"><h3>' + L("আমার তথ্য (দ্রুত চেকআউটের জন্য)", "My details (for faster checkout)") + "</h3>" +
            acctField("cpName", L("আপনার নাম", "Your name"), name) +
            acctField("cpPhone", L("মোবাইল নম্বর", "Mobile number"), phone, "tel", "01XXXXXXXXX") +
            '<div class="field"><label for="cpDistrict">' + L("জেলা", "District") + '</label><select id="cpDistrict">' +
              '<option value="">' + s("sel_district") + "</option>" +
              DISTRICTS.map(function(x){ return '<option value="' + x[0] + '"' + (district === x[0] ? " selected" : "") + ">" + (lang === "bn" ? x[1] : x[0]) + "</option>"; }).join("") +
            "</select></div>" +
            acctField("cpArea", L("এলাকা / উপজেলা", "Area / Upazila"), area) +
            '<div class="field"><label for="cpAddr">' + L("সম্পূর্ণ ঠিকানা", "Full address") + '</label><textarea id="cpAddr" rows="2">' + esc(address) + "</textarea></div>" +
            '<div class="acct-actions"><button type="button" class="btn btn-primary" id="custSaveProfileBtn">' + L("তথ্য সেভ করুন", "Save details") + "</button></div>" +
          "</section>" +
          addressBookHTML() +
          '<section class="acct-sec"><h3>' + L("আমার অর্ডার", "My orders") + " (" + bnDigits(allOrders.length) + ")</h3>" +
            (allOrders.length ? allOrders.map(custOrderHTML).join("")
              : '<p class="acct-note">' + L("এখনো কোনো অর্ডার নেই। অর্ডার করলেই এখানে দেখা যাবে।", "No orders yet. Your orders will appear here once you place one.") + "</p>") +
          "</section>" +
          '<div class="acct-actions"><button type="button" class="btn btn-outline" id="custSignOutBtn">' + L("সাইন আউট", "Sign out") + "</button></div>";
        document.getElementById("custSaveProfileBtn").addEventListener("click", custSaveProfile);
        document.getElementById("custSignOutBtn").addEventListener("click", custSignOut);
        bindAddressBook();
      }
      function setCustMsg(kind, text){ custMsg = text ? { kind: kind, text: text } : null; renderAccount(); }
      function prefillCheckoutFromProfile(){
        if (!custUser) return;
        var p = custProfile || {}, md = custUser.user_metadata || {};
        function fill(id, val){
          var el = document.getElementById(id);
          if (el && val && !el.value) el.value = val;
        }
        fill("cName", p.name || p.full_name || md.full_name || md.name || "");
        fill("cPhone", p.phone || md.phone || "");
        fill("cEmail", custUser.email || "");
        fill("cAddr", p.address || md.address || "");
        var dist = p.district || md.district || "";
        if (dist && !document.getElementById("cDistrict").value &&
            DISTRICTS.some(function(x){ return x[0] === dist; })) setDistrictSelection(dist, false);
        var savedArea = p.area || md.area || "";
        var areaEl = document.getElementById("cArea");
        if (savedArea && areaEl && !areaEl.value){
          var distNow = document.getElementById("cDistrict").value;
          var arow = distNow && UPAZILAS[distNow]
            ? UPAZILAS[distNow].filter(function(x){ return x[0] === savedArea || x[1] === savedArea; })[0] : null;
          if (arow) setAreaSelection(arow[0], arow[1]); else areaEl.value = savedArea;
        }
        /* Default saved address fills a still-empty checkout. */
        var addrEl = document.getElementById("cAddr");
        if (addrEl && !addrEl.value && custAddresses.length){
          var def = custAddresses.filter(function(a){ return a.is_default; })[0] || custAddresses[0];
          if (def) applySavedAddress(def.id);
        }
        paintSavedAddrPicker();
      }
      function refreshCustData(){
        if (!custUser) return Promise.resolve();
        return fetchCustProfile().then(fetchCustOrders).then(fetchCustAddresses).then(function(){
          prefillCheckoutFromProfile();
          var d = document.getElementById("accountDrawer");
          if (d && d.classList.contains("show")) renderAccount();
        }).catch(function(){});
      }
      function fetchCustProfile(){
        var cached = lsGet("vb_cust_profile", null);
        if (cached && custUser && cached.email === custUser.email) custProfile = cached;
        if (!custUser || !custUser.id) return Promise.resolve();
        return custRest("GET", "customer_profiles?select=*&id=eq." + encodeURIComponent(custUser.id) + "&limit=1")
        .then(function(r){
          if (r.ok && Array.isArray(r.data) && r.data.length) return r.data[0];
          return custRest("GET", "customer_profiles?select=*&user_id=eq." + encodeURIComponent(custUser.id) + "&limit=1")
            .then(function(r2){ return (r2.ok && Array.isArray(r2.data) && r2.data.length) ? r2.data[0] : null; });
        })
        .then(function(row){
          if (row){
            custProfile = Object.assign({}, custProfile || {}, row, { email: custUser.email });
            lsSet("vb_cust_profile", custProfile);
          }
        })
        .catch(function(){});
      }
      function fetchCustOrders(){
        if (!custUser) return Promise.resolve();
        var queries = [];
        if (custUser.email) queries.push("orders?select=*&customer_email=eq." + encodeURIComponent(custUser.email) + "&order=created_at.desc&limit=50");
        if (custUser.id){
          queries.push("orders?select=*&user_id=eq." + encodeURIComponent(custUser.id) + "&order=created_at.desc&limit=50");
          queries.push("orders?select=*&customer_id=eq." + encodeURIComponent(custUser.id) + "&order=created_at.desc&limit=50");
        }
        var found = [], seen = {};
        var chain = Promise.resolve();
        queries.forEach(function(q){
          chain = chain.then(function(){
            return custRest("GET", q).then(function(r){
              if (r.ok && Array.isArray(r.data)) r.data.forEach(function(o){
                var key = String(o.order_code || o.id || "");
                if (key && !seen[key]){ seen[key] = true; found.push(o); }
              });
            }).catch(function(){});
          });
        });
        return chain.then(function(){
          found.sort(function(a, b){ return String(b.created_at || b.date || "").localeCompare(String(a.created_at || a.date || "")); });
          custOrders = found;
        });
      }
      function afterCustSignIn(openDrawer){
        saveCustSession();
        custMsg = null;
        return sbAuth("/auth/v1/user", { user: true, token: custToken }).then(function(r){
          if (r.ok && r.data) custUser = r.data;
          return refreshCustData();
        }).then(function(){
          renderAccount(); renderOrders();
          if (openDrawer) openAccount();
        }).catch(function(){ renderAccount(); });
      }
      function custEmailAuth(){
        var email = document.getElementById("custEmail").value.trim().toLowerCase();
        var pass = document.getElementById("custPass").value;
        if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email)){
          setCustMsg("err", L("সঠিক ইমেইল ঠিকানা দিন।", "Enter a valid email address.")); return;
        }
        if (!pass || pass.length < 6){
          setCustMsg("err", L("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।", "The password must be at least 6 characters.")); return;
        }
        custBusy = true; custMsg = null; renderAccount();
        var path = custMode === "signup" ? "/auth/v1/signup" : "/auth/v1/token?grant_type=password";
        sbAuth(path, { method: "POST", body: { email: email, password: pass } }).then(function(r){
          custBusy = false;
          if (r.netErr || r.status === 0){
            setCustMsg("err", L("সার্ভারে পৌঁছানো যায়নি — সংযোগ দেখে আবার চেষ্টা করুন। অতিথি হিসেবে অর্ডার করতে পারবেন।",
              "Could not reach the server — check your connection and try again. You can still order as a guest."));
            return;
          }
          if (r.data && r.data.access_token){
            custToken = r.data.access_token; custRefresh = r.data.refresh_token || null;
            custUser = r.data.user || { email: email };
            showToast(L("স্বাগতম ✓", "Welcome ✓"));
            afterCustSignIn(false);
            return;
          }
          if (custMode === "signup" && r.ok){
            custMode = "signin";
            setCustMsg("ok", L("অ্যাকাউন্ট তৈরি হয়েছে — ইমেইলে পাঠানো নিশ্চিতকরণ লিংকে ক্লিক করে তারপর সাইন ইন করুন।",
              "Account created — tap the confirmation link sent to your email, then sign in."));
            return;
          }
          var raw = String((r.data && (r.data.error_description || r.data.msg || r.data.message)) || "").toLowerCase();
          if (raw.indexOf("invalid login") > -1 || raw.indexOf("invalid credentials") > -1)
            setCustMsg("err", L("ইমেইল বা পাসওয়ার্ড মেলেনি। অ্যাকাউন্ট না থাকলে “অ্যাকাউন্ট তৈরি করুন” বেছে নিন।",
              "Email or password did not match. If you have no account yet, choose “Create account”."));
          else if (raw.indexOf("already registered") > -1 || raw.indexOf("already exists") > -1){
            custMode = "signin";
            setCustMsg("err", L("এই ইমেইলে আগেই অ্যাকাউন্ট আছে — সাইন ইন করুন।", "An account already exists for this email — please sign in."));
          }
          else setCustMsg("err", L("সাইন ইন সম্পন্ন হয়নি। আবার চেষ্টা করুন, অথবা অতিথি হিসেবে অর্ডার করুন।",
            "Sign-in did not complete. Please try again, or order as a guest."));
        });
      }
      function custGoogleLogin(){
        sbAuth("/auth/v1/settings", {}).then(function(r){
          var googleOn = r.ok && r.data && r.data.external && r.data.external.google;
          if (r.ok && !googleOn){
            setCustMsg("err", L("Google সাইন ইন এখনো চালু হয়নি — আপাতত ইমেইল দিয়ে সাইন ইন করুন, অথবা অতিথি হিসেবে অর্ডার করুন।",
              "Google sign-in is not enabled yet — sign in with email for now, or order as a guest."));
            return;
          }
          try { sessionStorage.setItem("vb_auth_intent", "customer"); } catch(e){}
          var redirect = window.location.href.split("#")[0].split("?")[0];
          var url = sbBase() + "/auth/v1/authorize?provider=google&redirect_to=" + encodeURIComponent(redirect);
          var inFrame = false;
          try { inFrame = window.self !== window.top; } catch(e){ inFrame = true; }
          if (inFrame){
            var w = null;
            try { w = window.open(url, "_blank"); } catch(e){}
            if (w){ setCustMsg("ok", L("Google সাইন ইন নতুন ট্যাবে খোলা হয়েছে — ওই ট্যাবেই শেষ করুন।", "Google sign-in opened in a new tab — finish it there.")); return; }
          }
          window.location.href = url;
        });
      }
      function custForgot(){
        var email = document.getElementById("custEmail").value.trim().toLowerCase();
        if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email)){
          setCustMsg("err", L("আগে উপরের ঘরে আপনার ইমেইলটি লিখুন।", "Type your email in the field above first.")); return;
        }
        var redirect = window.location.href.split("#")[0].split("?")[0];
        sbAuth("/auth/v1/recover", { method: "POST", body: { email: email, redirect_to: redirect } }).then(function(r){
          if (r.ok) setCustMsg("ok", L("পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে — ইনবক্স ও Spam ফোল্ডার দেখুন।", "Password reset link sent — check your inbox and Spam folder."));
          else setCustMsg("err", L("রিসেট লিংক পাঠানো যায়নি — ইমেইলটি ঠিক আছে কিনা দেখুন।", "Could not send the reset link — check the email address."));
        });
      }
      function custSaveProfile(){
        if (!custUser) return;
        var profile = {
          email: custUser.email || "",
          name: document.getElementById("cpName").value.trim(),
          phone: normalizePhone(document.getElementById("cpPhone").value),
          district: document.getElementById("cpDistrict").value,
          area: document.getElementById("cpArea").value.trim(),
          address: document.getElementById("cpAddr").value.trim()
        };
        if (profile.phone && !validPhone(profile.phone)){
          setCustMsg("err", L("সঠিক মোবাইল নম্বর দিন (01 দিয়ে শুরু, ১১ সংখ্যা)।", "Enter a valid mobile number (starts with 01, 11 digits)."));
          return;
        }
        custProfile = profile;
        lsSet("vb_cust_profile", profile);
        prefillCheckoutFromProfile();
        var meta = { full_name: profile.name, name: profile.name, phone: profile.phone,
          district: profile.district, area: profile.area, address: profile.address };
        var row = Object.assign({ id: custUser.id, user_id: custUser.id, full_name: profile.name }, profile);
        Promise.all([
          sbAuth("/auth/v1/user", { method: "PUT", user: true, token: custToken, body: { data: meta } }).catch(function(){ return { ok: false }; }),
          sbRest("POST", "customer_profiles?on_conflict=id", row, { "Authorization": "Bearer " + custToken, "Prefer": "resolution=merge-duplicates,return=minimal" }).catch(function(){ return { ok: false }; })
        ]).then(function(res){
          var savedServer = res.some(function(r){ return r && r.ok; });
          if (custUser) custUser.user_metadata = Object.assign({}, custUser.user_metadata || {}, meta);
          setCustMsg(savedServer ? "ok" : "err", savedServer
            ? L("তথ্য সেভ হয়েছে ✓ পরের অর্ডারে চেকআউটে নিজে নিজে বসে যাবে।", "Details saved ✓ They will fill in automatically at your next checkout.")
            : L("তথ্য এই ডিভাইসে সেভ হয়েছে, সার্ভারে পাঠানো যায়নি — সংযোগ ঠিক হলে আবার সেভ করুন।", "Details saved on this device, but could not reach the server — save again when your connection is back."));
        });
      }
      function custSignOut(){
        if (custToken) sbAuth("/auth/v1/logout", { method: "POST", user: true, token: custToken }).catch(function(){});
        custToken = null; custRefresh = null; custUser = null; custProfile = null; custOrders = [];
        custAddresses = []; addressBookState = "idle"; selectedAddressId = null;
        paintSavedAddrPicker();
        saveCustSession();
        custMsg = { kind: "ok", text: L("সাইন আউট হয়েছে। অতিথি হিসেবেও অর্ডার করতে পারবেন।", "Signed out. You can still order as a guest.") };
        renderAccount(); renderOrders();
      }
      function restoreCustSession(){
        var raw = null;
        try { raw = localStorage.getItem("vb_customer_session"); } catch(e){}
        if (!raw) return;
        var sess = null; try { sess = JSON.parse(raw); } catch(e){}
        if (!sess || !sess.t) return;
        custToken = sess.t; custRefresh = sess.r || null;
        sbAuth("/auth/v1/user", { user: true, token: custToken }).then(function(r){
          if (r.ok && r.data){ custUser = r.data; refreshCustData().then(function(){ renderOrders(); }); return; }
          if (!custRefresh) throw new Error("expired");
          return sbAuth("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: custRefresh } })
            .then(function(r2){
              if (!r2.data || !r2.data.access_token) throw new Error("expired");
              custToken = r2.data.access_token; custRefresh = r2.data.refresh_token || custRefresh;
              custUser = r2.data.user || null;
              saveCustSession();
              return refreshCustData().then(function(){ renderOrders(); });
            });
        }).catch(function(){
          custToken = null; custRefresh = null; custUser = null; saveCustSession();
        });
      }

      /* ---------- per-product SEO ---------- */
      function seoSetMeta(sel, val){
        var el = document.querySelector(sel);
        if (el && val) el.setAttribute("content", val);
      }
      function seoAbsUrl(u){
        u = String(u || "");
        if (/^https?:\/\//i.test(u)) return u;
        return VB_SITE_URL + u.replace(/^\//, "");
      }
      function seoSetHome(){
        document.title = s("doc_title");
        var desc = lang === "bn"
          ? "প্রিমিয়াম ঘরোয়া আইটেম, গেমস ও শোপিস। সারা বাংলাদেশে ৬৪ জেলায় ক্যাশ অন ডেলিভারি।"
          : "Premium household items, games and showpieces. Cash on delivery across all 64 districts of Bangladesh.";
        seoSetMeta('meta[name="description"]', desc);
        seoSetMeta('meta[property="og:title"]', document.title);
        seoSetMeta('meta[property="og:description"]', desc);
        seoSetMeta('meta[property="og:url"]', VB_SITE_URL);
        seoSetMeta('meta[property="og:image"]', VB_SITE_URL + "assets/img-2.jpg");
        seoSetMeta('meta[property="og:type"]', "website");
        seoSetMeta('meta[name="twitter:title"]', document.title);
        seoSetMeta('meta[name="twitter:description"]', desc);
        seoSetMeta('meta[name="twitter:image"]', VB_SITE_URL + "assets/img-2.jpg");
        var can = document.querySelector('link[rel="canonical"]');
        if (can) can.setAttribute("href", VB_SITE_URL);
        var ld = document.getElementById("vbProductLd");
        if (ld) ld.remove();
      }
      function seoSetProduct(pr){
        if (!pr) return;
        var name = pname(pr), desc = pdesc(pr) || name;
        var img = seoAbsUrl(productImages(pr)[0] || pr.img || "assets/img-2.jpg");
        var url = productShareUrl(pr);
        document.title = name + " — Viral Bazar";
        seoSetMeta('meta[name="description"]', desc);
        seoSetMeta('meta[property="og:title"]', document.title);
        seoSetMeta('meta[property="og:description"]', desc);
        seoSetMeta('meta[property="og:url"]', url);
        seoSetMeta('meta[property="og:image"]', img);
        seoSetMeta('meta[property="og:type"]', "product");
        seoSetMeta('meta[name="twitter:title"]', document.title);
        seoSetMeta('meta[name="twitter:description"]', desc);
        seoSetMeta('meta[name="twitter:image"]', img);
        var can = document.querySelector('link[rel="canonical"]');
        if (can) can.setAttribute("href", url);
        var data = {
          "@context": "https://schema.org", "@type": "Product",
          "name": pr.name_en || name, "description": pr.desc_en || desc,
          "image": [img], "category": catLabel(pr.cat),
          "brand": { "@type": "Brand", "name": "Viral Bazar" },
          "offers": { "@type": "Offer", "url": url, "priceCurrency": "BDT",
            "price": Number(pr.price) || 0,
            "availability": pr.in_stock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            "itemCondition": "https://schema.org/NewCondition" }
        };
        if (pr.sku) data.sku = String(pr.sku);
        if (pr.rating && pr.reviews) data.aggregateRating = {
          "@type": "AggregateRating", "ratingValue": Number(pr.rating), "reviewCount": Number(pr.reviews)
        };
        var ld = document.getElementById("vbProductLd");
        if (!ld){
          ld = document.createElement("script");
          ld.type = "application/ld+json"; ld.id = "vbProductLd";
          document.head.appendChild(ld);
        }
        ld.textContent = JSON.stringify(data);
      }

      function vbGrowthSettingsApply(){
        initAnalytics();
        paintPaymentOptions();
        paintCouponUI();
      }
      function bindGrowthControls(){
        var applyCart = document.getElementById("couponApplyCart");
        var applyCheckout = document.getElementById("couponApplyCheckout");
        if (applyCart) applyCart.addEventListener("click", function(){
          applyCouponCode(document.getElementById("couponInputCart").value);
        });
        if (applyCheckout) applyCheckout.addEventListener("click", function(){
          applyCouponCode(document.getElementById("couponInputCheckout").value);
        });
        ["couponInputCart", "couponInputCheckout"].forEach(function(id){
          var el = document.getElementById(id);
          if (el) el.addEventListener("keydown", function(e){
            if (e.key === "Enter"){ e.preventDefault(); applyCouponCode(el.value); }
          });
        });
        document.addEventListener("click", function(e){
          if (!e.target.closest) return;
          if (e.target.closest("[data-coupon-remove]")){ removeCoupon(); return; }
          if (e.target.closest("[data-acct-open]")){ openAccount(); return; }
        });
        var closeBtn = document.getElementById("closeAccountBtn");
        if (closeBtn) closeBtn.addEventListener("click", closeAccount);
        ["cName", "cPhone", "cEmail"].forEach(function(id){
          var el = document.getElementById(id);
          if (el){ el.addEventListener("input", scheduleCartLead); el.addEventListener("change", scheduleCartLead); }
        });
        var opt = document.getElementById("leadOptIn");
        if (opt) opt.addEventListener("change", function(){ if (opt.checked) scheduleCartLead(); });
        /* Saved-address picker + live error clearing (Phase 2). */
        var addrSel = document.getElementById("savedAddrSel");
        if (addrSel) addrSel.addEventListener("change", function(){
          if (addrSel.value && applySavedAddress(addrSel.value))
            showToast(L("সেভ করা ঠিকানা বসানো হয়েছে ✓", "Saved address filled in ✓"));
        });
        var liveChecks = {
          cName: ["errName", function(d){ return d.name.length >= 3; }],
          cPhone: ["errPhone", function(d){ return validPhone(d.phone); }],
          cEmail: ["errEmail", function(d){ return !d.email || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email); }],
          cArea: ["errArea", function(d){ return d.area.length >= 2; }],
          cAddr: ["errAddr", function(d){ return d.address.length >= 8; }]
        };
        Object.keys(liveChecks).forEach(function(id){
          var el = document.getElementById(id);
          if (!el) return;
          el.addEventListener("input", function(){
            selectedAddressId = null; /* manual edit — no longer the saved row */
            if (liveChecks[id][1](collectDetails())) fieldError(id, liveChecks[id][0], false, "");
          });
        });
        paintSavedAddrPicker();
        document.addEventListener("visibilitychange", function(){
          if (document.hidden) captureCartLead(true);
        });
        window.addEventListener("beforeunload", function(){ captureCartLead(true); });
        restoreCustSession();
        vbGrowthSettingsApply();
      }

      /* Password fields: masked by default and never pre-filled by the page.
         The eye toggle shows the password only while it is on; it re-masks
         automatically after 10 seconds, and maskPassword() re-masks on every
         login attempt, so a visible password never lingers on screen. */
      var admEyeTimer = null;
      function wirePassEye(inputId, eyeId){
        var eye = document.getElementById(eyeId);
        if (!eye) return;
        eye.addEventListener("click", function(){
          var inp = document.getElementById(inputId); if (!inp) return;
          var show = inp.type === "password";
          inp.type = show ? "text" : "password";
          eye.textContent = show ? L("লুকান", "Hide") : L("দেখুন", "Show");
          if (admEyeTimer) clearTimeout(admEyeTimer);
          if (show) admEyeTimer = setTimeout(function(){ maskPassword(inputId, eyeId); }, 10000);
          inp.focus();
        });
      }
      function maskPassword(inputId, eyeId){
        var inp = document.getElementById(inputId);
        if (inp && inp.type !== "password") inp.type = "password";
        var eye = document.getElementById(eyeId);
        if (eye) eye.textContent = L("দেখুন", "Show");
        if (admEyeTimer){ clearTimeout(admEyeTimer); admEyeTimer = null; }
      }
      function isSuper(){
        if (admPreview) return true;
        if (adminProfile && adminProfile.is_super_admin) return true;
        if (adminProfile && adminProfile.role === "super_admin") return true;
        return !!(adminUser && adminUser.email && adminUser.email.toLowerCase() === SUPER_EMAIL);
      }
      function myPerms(){
        if (isSuper()) return ALL_PERMS.slice();
        if (adminProfile && Array.isArray(adminProfile.permissions)) return adminProfile.permissions;
        return [];
      }
      function hasPerm(k){
        if (admPreview) return true;
        if (!k) return true;
        if (k === "__super__") return isSuper();
        if (isSuper()) return true;
        return myPerms().indexOf(k) > -1;
      }
      function displayName(){
        if (isSuper()){
          if (adminProfile && adminProfile.display_name && adminProfile.role === "super_admin") return adminProfile.display_name;
          return "MD Hasan Mahmud";
        }
        return "Admin";
      }
      function roleLabel(){ return isSuper() ? "Super Admin" : "Admin"; }

