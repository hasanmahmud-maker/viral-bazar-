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
      var acctAddrFormOpen = false, acctEditAddrId = null;
      function addrCardHTML(a, withActions){
        var line = [a.address, a.thana, districtName(a.district)].filter(Boolean).join(", ");
        var html = '<div class="addr-card dash-addr-card">' +
          '<div class="dash-addr-top">' +
            (a.is_default ? '<span class="addr-default-badge">' + L("ডিফল্ট", "Default") + "</span>" : '<span class="dash-addr-tag">' + L("ঠিকানা", "Address") + "</span>") +
            (withActions ? '<span class="dash-addr-icons">' +
              '<button type="button" class="dash-icon-btn" data-addr-edit="' + esc(a.id) + '" aria-label="' + L("ঠিকানা এডিট করুন", "Edit address") + '">' + acctIcon("edit") + "</button>" +
              '<button type="button" class="dash-icon-btn addr-danger" data-addr-del="' + esc(a.id) + '" aria-label="' + L("ঠিকানা মুছুন", "Delete address") + '">' + acctIcon("trash") + "</button></span>" : "") +
          "</div>" +
          '<p class="dash-addr-name">' + L("নাম", "Name") + ": <strong>" + esc(a.name || "") + "</strong></p>" +
          '<p>' + L("ফোন", "Phone") + ": " + esc(a.phone || "") + "<br>" +
          L("জেলা", "District") + ": " + esc(districtName(a.district) || a.district || "") + "<br>" +
          L("থানা", "Thana") + ": " + esc(a.thana || "") + "<br>" +
          L("এলাকা / ঠিকানা", "Area / address") + ": " + esc(a.address || "") +
          (a.landmark ? "<br>" + L("ল্যান্ডমার্ক", "Landmark") + ": " + esc(a.landmark) : "") + "</p>";
        if (withActions){
          html += '<div class="addr-actions">' +
            '<button type="button" class="mini-btn" data-addr-use="' + esc(a.id) + '">' + L("এই ঠিকানায় অর্ডার করুন", "Order to this address") + "</button>" +
            (a.is_default ? "" : '<button type="button" class="mini-btn" data-addr-default="' + esc(a.id) + '">' + L("ডিফল্ট করুন", "Make default") + "</button>") +
            "</div>";
        }
        return html + "</div>";
      }
      function addressBookHTML(){
        var html = '<section class="dash-card"><div class="dash-card-head"><h3>' + L("ঠিকানার বই", "Address Book") +
          (custAddresses.length ? ' <span class="dash-count-pill">' + bnDigits(custAddresses.length) + "</span>" : "") + "</h3></div>";
        if (addressBookState === "unavailable"){
          html += '<p class="acct-note">' + L("ঠিকানা সেভ করার সুবিধাটি চালু হচ্ছে — কিছুক্ষণ পরে আবার দেখুন। ততদিন চেকআউটে ঠিকানা লিখলেই হবে।",
            "Saved addresses are being set up — please check back shortly. Until then, just type your address at checkout.") + "</p></section>";
          return html;
        }
        if (!custAddresses.length && !acctAddrFormOpen)
          html += '<p class="acct-note">' + L("এখনো কোনো ঠিকানা সেভ করা নেই। নিচের কার্ডে চাপ দিয়ে একটি ঠিকানা যোগ করুন — পরের অর্ডারে এক চাপেই বসে যাবে।",
            "No saved addresses yet. Tap the card below to add one — next order it fills in with one tap.") + "</p>";
        html += '<div class="dash-addr-grid">' +
          custAddresses.map(function(a){ return addrCardHTML(a, true); }).join("") +
          (acctAddrFormOpen ? "" :
            '<button type="button" class="dash-addr-add" id="abAddCard"><span class="dash-addr-plus">+</span>' +
            L("নতুন ঠিকানা যোগ করুন", "Add New Address") + "</button>") +
          "</div>";
        if (acctAddrFormOpen){
          var ed = acctEditAddrId
            ? custAddresses.filter(function(a){ return String(a.id) === String(acctEditAddrId); })[0] : null;
          html += '<div class="addr-form dash-addr-form"><h4>' +
            (ed ? L("ঠিকানা এডিট করুন", "Edit address") : L("নতুন ঠিকানা যোগ করুন", "Add a new address")) + "</h4>" +
            '<div class="dash-form-grid">' +
            acctField("abName", L("আপনার নাম", "Your name"), ed ? ed.name : "") +
            acctField("abPhone", L("মোবাইল নম্বর", "Mobile number"), ed ? ed.phone : "", "tel", "01XXXXXXXXX") +
            acctLocFields("ab", ed ? ed.district : "", ed ? ed.thana : "") +
            '<div class="field dash-span2"><label for="abAddr">' + L("সম্পূর্ণ ঠিকানা", "Full address") + '</label><textarea id="abAddr" rows="2">' + esc(ed ? (ed.address || "") : "") + "</textarea></div>" +
            acctField("abLandmark", L("ল্যান্ডমার্ক (ঐচ্ছিক)", "Landmark (optional)"), ed ? (ed.landmark || "") : "") +
            "</div>" +
            '<label class="lead-opt"><input type="checkbox" id="abDefault"' + (ed && ed.is_default ? " checked" : "") + ' /> <span>' +
              L("এটিকে ডিফল্ট ঠিকানা করুন", "Make this my default address") + "</span></label>" +
            '<div class="acct-actions"><button type="button" class="btn btn-primary" id="abSaveBtn">' +
              (ed ? L("পরিবর্তন সেভ করুন", "Save changes") : L("ঠিকানা সেভ করুন", "Save address")) + "</button>" +
              '<button type="button" class="btn btn-outline" id="abCancelBtn">' + L("বাতিল", "Cancel") + "</button></div></div>";
        }
        return html + "</section>";
      }
      function addrSaveError(){
        setCustMsg("err", L("ঠিকানাটি সেভ করা যায়নি — সংযোগ দেখে আবার চেষ্টা করুন।",
          "The address could not be saved — check your connection and try again."));
      }
      function bindAddressBook(){
        bindAcctLoc("ab");
        var addCard = document.getElementById("abAddCard");
        if (addCard) addCard.addEventListener("click", function(){
          acctAddrFormOpen = true; acctEditAddrId = null; renderAccount();
          var n = document.getElementById("abName"); if (n) n.focus();
        });
        var cancelBtn = document.getElementById("abCancelBtn");
        if (cancelBtn) cancelBtn.addEventListener("click", function(){
          acctAddrFormOpen = false; acctEditAddrId = null; renderAccount();
        });
        document.querySelectorAll("[data-addr-edit]").forEach(function(btn){
          btn.addEventListener("click", function(){
            acctEditAddrId = btn.getAttribute("data-addr-edit");
            acctAddrFormOpen = true; renderAccount();
            var f = document.querySelector(".dash-addr-form");
            if (f) f.scrollIntoView({ behavior: "smooth", block: "center" });
          });
        });
        var saveBtn = document.getElementById("abSaveBtn");
        if (saveBtn) saveBtn.addEventListener("click", function(){
          if (!custUser) return;
          var d = {
            name: document.getElementById("abName").value.trim(),
            phone: normalizePhone(document.getElementById("abPhone").value),
            district: document.getElementById("abDistrict").value,
            area: acctAreaValue("ab"),
            address: document.getElementById("abAddr").value.trim(),
            landmark: document.getElementById("abLandmark").value.trim()
          };
          var makeDefault = document.getElementById("abDefault").checked || custAddresses.length === 0;
          if (d.name.length < 3){ setCustMsg("err", s("err_name")); return; }
          if (!validPhone(d.phone)){ setCustMsg("err", s("err_phone")); return; }
          if (!d.district){
            showToast(s("err_district"));
            var dsEl = document.getElementById("abDistrictSearch");
            if (dsEl){ dsEl.focus(); paintAcctLocList("ab", "district"); }
            return;
          }
          if (d.area.length < 2){
            showToast(s("err_area"));
            var arEl = document.getElementById("abArea");
            if (arEl){ arEl.focus(); paintAcctLocList("ab", "area"); }
            return;
          }
          if (d.address.length < 8){ setCustMsg("err", s("err_addr")); return; }
          saveBtn.disabled = true;
          var editId = acctEditAddrId;
          var clearDefaults = makeDefault
            ? custRest("PATCH", "addresses?user_id=eq." + encodeURIComponent(custUser.id), { is_default: false })
            : Promise.resolve({ ok: true });
          clearDefaults.then(function(){
            if (editId) return custRest("PATCH", "addresses?id=eq." + encodeURIComponent(editId) +
              "&user_id=eq." + encodeURIComponent(custUser.id), addressRowFrom(d, makeDefault));
            return custRest("POST", "addresses", addressRowFrom(d, makeDefault));
          }).then(function(r){
            saveBtn.disabled = false;
            if (!r.ok){ addrSaveError(); return; }
            acctAddrFormOpen = false; acctEditAddrId = null;
            fetchCustAddresses().then(function(){
              setCustMsg("ok", editId ? L("ঠিকানা আপডেট হয়েছে ✓", "Address updated ✓") : L("ঠিকানা সেভ হয়েছে ✓", "Address saved ✓"));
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
              if (String(acctEditAddrId) === String(id)){ acctEditAddrId = null; acctAddrFormOpen = false; }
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
        var emailOk = p.email && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(p.email);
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
      /* OAuth intent ("customer" | "admin"): stored in BOTH
         sessionStorage and localStorage. On mobile, Google sign-in
         often returns in a different tab/app context where
         sessionStorage is gone — localStorage survives that, so a
         customer is never mistaken for an admin login. The stored
         intent expires after 30 minutes so a stale value can never
         hijack a later sign-in. */
      function vbSetAuthIntent(v){
        try { sessionStorage.setItem("vb_auth_intent", v); } catch(e){}
        try { localStorage.setItem("vb_auth_intent", JSON.stringify({ v: v, t: Date.now() })); } catch(e){}
      }
      function vbClearAuthIntent(){
        try { sessionStorage.removeItem("vb_auth_intent"); } catch(e){}
        try { localStorage.removeItem("vb_auth_intent"); } catch(e){}
      }
      function vbTakeAuthIntent(){
        var v = "";
        try { v = sessionStorage.getItem("vb_auth_intent") || ""; } catch(e){}
        if (!v){
          try {
            var raw = localStorage.getItem("vb_auth_intent");
            if (raw){
              var o = JSON.parse(raw);
              if (o && o.v && Date.now() - (o.t || 0) < 30 * 60 * 1000) v = o.v;
            }
          } catch(e){}
        }
        vbClearAuthIntent();
        return v;
      }
      var custRefreshTimer = null, custRefreshPromise = null;
      function custTokenExp(){
        try {
          var part = String(custToken || "").split(".")[1];
          if (!part) return 0;
          var b64 = part.replace(/-/g, "+").replace(/_/g, "/");
          while (b64.length % 4) b64 += "=";
          var payload = JSON.parse(decodeURIComponent(escape(window.atob(b64))));
          return payload && payload.exp ? payload.exp * 1000 : 0;
        } catch(e){ return 0; }
      }
      function scheduleCustRefresh(){
        if (custRefreshTimer){ clearTimeout(custRefreshTimer); custRefreshTimer = null; }
        if (!custToken || !custRefresh) return;
        var exp = custTokenExp();
        if (!exp) return;
        /* Refresh a minute before expiry; clamp so a far-off exp or a
           clock skew can never park the timer forever. */
        var delay = Math.max(5000, Math.min(exp - Date.now() - 60000, 50 * 60 * 1000));
        custRefreshTimer = setTimeout(function(){ refreshCustSession(); }, delay);
      }
      function refreshCustSession(){
        if (custRefreshPromise) return custRefreshPromise;
        if (!custRefresh) return Promise.resolve(false);
        var sentRefresh = custRefresh;
        custRefreshPromise = sbAuth("/auth/v1/token?grant_type=refresh_token",
          { method: "POST", body: { refresh_token: sentRefresh } })
        .then(function(r){
          custRefreshPromise = null;
          /* Signed out (or a different sign-in) while refreshing:
             never resurrect the old session. */
          if (custRefresh !== sentRefresh) return false;
          if (r.data && r.data.access_token){
            custToken = r.data.access_token;
            custRefresh = r.data.refresh_token || custRefresh;
            if (r.data.user) custUser = r.data.user;
            saveCustSession();
            return true;
          }
          return false;
        }).catch(function(){ custRefreshPromise = null; return false; });
        return custRefreshPromise;
      }
      /* Resolve the token to send with a customer request, refreshing
         first when it is expired / about to expire. Null = guest. */
      function ensureCustFresh(){
        if (!custToken) return Promise.resolve(null);
        var exp = custTokenExp();
        if (!exp || exp - Date.now() > 60000) return Promise.resolve(custToken);
        if (!custRefresh) return Promise.resolve(exp > Date.now() ? custToken : null);
        return refreshCustSession().then(function(ok){
          if (ok) return custToken;
          return custTokenExp() > Date.now() ? custToken : null;
        });
      }
      function custRest(method, path, body, extra, retried){
        var headers = { "Authorization": "Bearer " + (custToken || SETTINGS.order_system.supabaseAnonKey) };
        if (extra) for (var k in extra) headers[k] = extra[k];
        return sbRest(method, path, body, headers).then(function(r){
          /* One refresh + retry on an expired-token 401, never a loop. */
          if (r && r.status === 401 && custToken && custRefresh && !retried)
            return refreshCustSession().then(function(ok){
              return ok ? custRest(method, path, body, extra, true) : r;
            });
          return r;
        });
      }
      function saveCustSession(){
        try {
          if (custToken) localStorage.setItem("vb_customer_session", JSON.stringify({ t: custToken, r: custRefresh || null }));
          else localStorage.removeItem("vb_customer_session");
        } catch(e){}
        scheduleCustRefresh();
      }
      function custPhoneDisplay(){
        var md = (custUser && custUser.user_metadata) || {};
        var raw = (custProfile && custProfile.phone) || md.phone ||
          (custUser && custUser.phone) || custOtpPhone || "";
        var norm = (typeof normalizePhone === "function") ? normalizePhone(raw) : "";
        return norm && norm.length === 11 ? norm : String(raw || "");
      }
      function custDisplayName(){
        if (custProfile && (custProfile.name || custProfile.full_name)) return custProfile.name || custProfile.full_name;
        var md = (custUser && custUser.user_metadata) || {};
        return md.full_name || md.name || (custUser && custUser.email) || custPhoneDisplay() || "";
      }

      /* ---------- wishlist + cart server sync ----------
         Guest cart/wishlist live in localStorage (vb_cart_v2 /
         vb_wishlist_v2, keyed by storefront product id: the live
         products UUID, or the SKU for embedded fallback rows).
         Signed in, they also sync to wishlist_items (by SKU) and
         user_carts (items jsonb) under the customer's own token
         (RLS owner-only). Every sync error is swallowed: shopping
         must never break because sync could not run. */
      var vbSyncKnownWish = {}, vbPendingCart = [], vbSyncTimer = null,
          vbSyncBusy = false, vbSyncQueued = false, vbSyncRetryAfter = 0;
      var VB_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      function vbSkuOf(idOrSku){
        var pr = prodById(idOrSku);
        if (pr) return pr.sku ? String(pr.sku) : String(pr.id);
        var t = String(idOrSku == null ? "" : idOrSku);
        return t && !VB_UUID_RE.test(t) ? t : "";
      }
      function vbLocalWishSkus(){
        var seen = {}, out = [];
        var keys = Object.keys(wishlist).concat(lsGet("vb_wishlist_v2", []) || []);
        keys.forEach(function(k){
          var sku = vbSkuOf(k);
          if (sku && !seen[sku]){ seen[sku] = true; out.push(sku); }
        });
        return out;
      }
      function vbCartRow(it){
        var pr = prodById(it && (it.sku || it.id));
        if (!pr) return null;
        var clean = sanitizeItem({ id: pr.id, v: it.v, qty: it.qty, size: it.size,
          colour: it.colour, colour_bn: it.colour_bn, colour_hex: it.colour_hex });
        if (!clean || !pr.in_stock) return null;
        return { id: pr.id, sku: pr.sku ? String(pr.sku) : String(pr.id), v: clean.v,
          qty: clean.qty, size: clean.size, colour: clean.colour,
          colour_bn: clean.colour_bn, colour_hex: clean.colour_hex };
      }
      function vbCartKey(row){
        return row.sku + "|" + (row.size || "") + "|" + (row.colour_hex || row.colour || "");
      }
      /* Merge item lists by sku+size+colour; quantity is the MAX of
         the copies (never summed, so a re-login cannot double a
         cart), capped at known stock per product. Items whose
         product is not in the catalogue yet (live list still
         loading, or removed) are kept raw in vbPendingCart so a
         sync can never silently drop them from the server copy. */
      function vbMergeCartRows(lists){
        var byKey = {}, order = [], pending = [], pendingKeys = {};
        lists.forEach(function(list){
          (Array.isArray(list) ? list : []).forEach(function(it){
            if (!it || !(it.qty > 0)) return;
            var row = vbCartRow(it);
            if (!row){
              var sku = vbSkuOf(it.sku || it.id);
              if (!sku) return;
              var pk = sku + "|" + (it.size || "") + "|" + (it.colour_hex || it.colour || "");
              var prev = pendingKeys[pk];
              var raw = { id: it.id || sku, sku: sku, v: it.v || 0,
                qty: Math.max(1, parseInt(it.qty, 10) || 1), size: it.size || "",
                colour: it.colour || "", colour_bn: it.colour_bn || "",
                colour_hex: it.colour_hex || "" };
              if (prev) prev.qty = Math.max(prev.qty, raw.qty);
              else { pendingKeys[pk] = raw; pending.push(raw); }
              return;
            }
            var key = vbCartKey(row);
            if (byKey[key]) byKey[key].qty = Math.max(byKey[key].qty, row.qty);
            else { byKey[key] = row; order.push(row); }
          });
        });
        var used = {};
        order = order.filter(function(row){
          var pr = prodById(row.id), stock = pr ? productStock(pr) : null;
          if (stock === null) return true;
          var already = used[row.id] || 0;
          if (already >= stock) return false;
          if (already + row.qty > stock) row.qty = stock - already;
          used[row.id] = already + row.qty;
          return row.qty > 0;
        });
        return { rows: order, pending: pending };
      }
      function vbApplyWishCart(wishSkus, merged){
        wishlist = {};
        wishSkus.forEach(function(sku){
          var pr = prodById(sku);
          wishlist[pr ? pr.id : sku] = true;
        });
        lsSet("vb_wishlist_v2", Object.keys(wishlist).map(function(k){
          return /^\d+$/.test(k) ? Number(k) : k;
        }));
        vbPendingCart = merged.pending;
        cartItems = merged.rows.map(function(row){
          return { id: row.id, v: row.v, qty: row.qty, size: row.size,
            colour: row.colour, colour_bn: row.colour_bn, colour_hex: row.colour_hex };
        });
        lsSet("vb_cart_v2", merged.rows.concat(merged.pending));
        resetIdem();
        try {
          updateCartBadge(); updateWishBadge(); renderCart(); renderWish();
          if (typeof renderProducts === "function") renderProducts();
          if (typeof renderFeatured === "function") renderFeatured();
          var d = document.getElementById("accountDrawer");
          if (d && d.classList.contains("show") && custUser){
            var ae = document.activeElement;
            if (!(ae && d.contains(ae) && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)))
              renderAccount();
            else syncAccountLive();
          }
        } catch(e){}
      }
      function vbPushWishCart(cartMayPush){
        if (!custUser || !custUser.id || !custToken) return Promise.resolve(false);
        var uid = custUser.id;
        var skus = vbLocalWishSkus();
        var jobs = [];
        if (skus.length){
          var rows = skus.map(function(sku){
            var pr = prodById(sku);
            return { user_id: uid, sku: sku,
              product_id: pr && VB_UUID_RE.test(String(pr.id)) ? pr.id : null };
          });
          jobs.push(custRest("POST", "wishlist_items?on_conflict=user_id,sku", rows,
            { "Prefer": "resolution=merge-duplicates,return=minimal" }));
        }
        /* Delete only rows this device knows the server had AND can
           still resolve to a product: an unresolvable SKU may just
           mean the live catalogue has not landed yet. */
        Object.keys(vbSyncKnownWish).forEach(function(sku){
          if (skus.indexOf(sku) > -1 || !prodById(sku)) return;
          jobs.push(custRest("DELETE", "wishlist_items?user_id=eq." +
            encodeURIComponent(uid) + "&sku=eq." + encodeURIComponent(sku), undefined,
            { "Prefer": "return=minimal" }));
        });
        if (cartMayPush !== false){
          var merged = vbMergeCartRows([cartItems, vbPendingCart]);
          vbPendingCart = merged.pending;
          jobs.push(custRest("POST", "user_carts?on_conflict=user_id",
            { user_id: uid, items: merged.rows.concat(merged.pending),
              updated_at: new Date().toISOString() },
            { "Prefer": "resolution=merge-duplicates,return=minimal" }));
        }
        return Promise.all(jobs.map(function(j){
          return Promise.resolve(j).catch(function(){ return { ok: false, status: 0 }; });
        })).then(function(res){
          var ok = res.every(function(r){ return r && r.ok; });
          if (ok){
            var known = {};
            skus.forEach(function(sku){ known[sku] = true; });
            Object.keys(vbSyncKnownWish).forEach(function(sku){
              if (!prodById(sku)) known[sku] = true;
            });
            vbSyncKnownWish = known;
          } else if (res.some(function(r){ return r && (r.status === 404 || r.status === 400); })){
            /* Tables not deployed yet: back off instead of retrying
               on every cart tap. Local shopping is unaffected. */
            vbSyncRetryAfter = Date.now() + 5 * 60 * 1000;
          }
          return ok;
        }).catch(function(){ return false; });
      }
      function scheduleWishCartPush(){
        if (!custUser || !custToken) return;
        if (vbSyncTimer) clearTimeout(vbSyncTimer);
        vbSyncTimer = setTimeout(function(){
          vbSyncTimer = null;
          if (Date.now() < vbSyncRetryAfter) return;
          if (vbSyncBusy){ vbSyncQueued = true; return; }
          vbSyncBusy = true;
          vbPushWishCart(true).then(function(){
            vbSyncBusy = false;
            if (vbSyncQueued){ vbSyncQueued = false; scheduleWishCartPush(); }
          });
        }, 1200);
      }
      function syncWishCart(){
        if (!custUser || !custUser.id || !custToken) return Promise.resolve(false);
        if (vbSyncBusy){ vbSyncQueued = true; return Promise.resolve(false); }
        vbSyncBusy = true;
        var syncUid = custUser.id;
        var uid = encodeURIComponent(syncUid);
        return Promise.all([
          custRest("GET", "wishlist_items?select=sku,product_id&user_id=eq." + uid)
            .catch(function(){ return { ok: false, data: null }; }),
          custRest("GET", "user_carts?select=items&user_id=eq." + uid + "&limit=1")
            .catch(function(){ return { ok: false, data: null }; })
        ]).then(function(res){
          if (!custUser || custUser.id !== syncUid) return false;
          var wishRes = res[0], cartRes = res[1];
          var serverSkus = (wishRes.ok && Array.isArray(wishRes.data))
            ? wishRes.data.map(function(r){ return vbSkuOf(r.sku || r.product_id); }).filter(Boolean)
            : [];
          vbSyncKnownWish = {};
          serverSkus.forEach(function(sku){ vbSyncKnownWish[sku] = true; });
          var wishUnion = vbLocalWishSkus();
          serverSkus.forEach(function(sku){
            if (wishUnion.indexOf(sku) < 0) wishUnion.push(sku);
          });
          var serverCart = (cartRes.ok && Array.isArray(cartRes.data) &&
            cartRes.data.length && Array.isArray(cartRes.data[0].items))
            ? cartRes.data[0].items : [];
          var merged = vbMergeCartRows([serverCart, cartItems,
            lsGet("vb_cart_v2", []), vbPendingCart]);
          vbApplyWishCart(wishUnion, merged);
          /* Only overwrite the server cart when its current copy was
             actually read; a failed read must not erase another
             device's cart. Wishlist upserts are union-safe. */
          return vbPushWishCart(cartRes.ok);
        }).then(function(ok){
          vbSyncBusy = false;
          if (vbSyncQueued){ vbSyncQueued = false; scheduleWishCartPush(); }
          return ok;
        }).catch(function(){ vbSyncBusy = false; return false; });
      }
      function openAccount(){
        closeCart(); closeWish(); closeOrders(); closeTrack(); closeAdmin();
        if (custUser) acctTab = "dashboard";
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
      function acctField(id, label, val, type, ph, attrs){
        return '<div class="field"><label for="' + id + '">' + label + '</label>' +
          '<input id="' + id + '" aria-label="' + esc(label) + '" type="' + (type || "text") + '" value="' + esc(val || "") + '"' +
          (ph ? ' placeholder="' + esc(ph) + '"' : "") + (attrs ? " " + attrs : "") + ' /></div>';
      }
      /* Dashboard order timeline: Order Placed -> Processing ->
         In Transit -> Delivered, driven by the real order_status.
         Cancelled/returned are shown honestly, never as progress. */
      function acctOrderStage(st){
        return { Pending: 0, Confirmed: 1, Packed: 1, Shipped: 2, Delivered: 3 }[st];
      }
      function acctTimelineHTML(st){
        if (st === "Cancelled" || st === "Returned")
          return '<div class="dash-order-state ' + (st === "Cancelled" ? "is-cancelled" : "is-returned") + '">' +
            acctIcon(st === "Cancelled" ? "x" : "back") + "<span>" +
            (st === "Cancelled"
              ? L("এই অর্ডারটি বাতিল করা হয়েছে।", "This order was cancelled.")
              : L("এই অর্ডারটি ফেরত এসেছে।", "This order was returned.")) + "</span></div>";
        var stage = acctOrderStage(st);
        if (stage == null) stage = 0;
        var steps = [L("অর্ডার হয়েছে", "Placed"), L("প্রসেসিং", "Processing"),
                     L("পথে আছে", "In Transit"), L("ডেলিভারি", "Delivered")];
        return '<div class="dash-timeline" role="img" aria-label="' + esc(statusLabel(st)) + '">' +
          steps.map(function(lab, i){
            return '<div class="dash-tl-step' + (i < stage ? " done" : "") + (i === stage ? " now" : "") + '">' +
              '<span class="dash-tl-dot">' + (i < stage || st === "Delivered" ? acctIcon("check") : "") + "</span>" +
              '<span class="dash-tl-lab">' + lab + "</span></div>";
          }).join("") + "</div>";
      }
      function acctOrderItemProduct(it){
        if (!it) return null;
        var pr = prodById(it.product_id || it.id || it.sku || "");
        if (pr) return pr;
        var nm = String(it.name_en || it.name || "").trim().toLowerCase();
        if (!nm) return null;
        return PRODUCTS.filter(function(x){
          return String(x.name_en || "").trim().toLowerCase() === nm ||
                 String(x.name_bn || "").trim() === String(it.name_bn || "").trim();
        })[0] || null;
      }
      function custOrderHTML(o, idx){
        var st = normStatus(o);
        var oid = String(o.order_code || o.id || "");
        var total = o.total != null ? o.total : (o.total_amount || 0);
        var items = (o.items || o.order_items || []).map(function(it){
          var pr = acctOrderItemProduct(it);
          var nm = lang === "bn" ? (it.name_bn || it.name || (pr && pr.name_bn) || "") : (it.name_en || it.name || (pr && pr.name_en) || "");
          var qty = it.qty || it.quantity || 1;
          return '<div class="dash-order-item">' +
            (pr ? '<img src="' + esc(vbSafeUrl(productCardImage(pr))) + '" alt="' + esc(pname(pr)) + '" width="600" height="600" loading="lazy" decoding="async" data-ph="' + esc(pr.cat) + '" data-phclass="c-ph" />'
                : '<span class="dash-order-noimg">' + acctIcon("box") + "</span>") +
            '<span class="dash-order-item-info"><strong>' + esc(nm) + "</strong>" +
            '<span>× ' + bnDigits(qty) + "</span></span></div>";
        }).join("");
        var helpText = L("আসসালামু আলাইকুম, আমার অর্ডার " + oid + " সম্পর্কে সাহায্য দরকার।",
                         "Hello, I need help with my order " + oid + ".");
        return '<article class="dash-order-card">' +
          '<div class="dash-order-head"><span class="dash-order-id">' +
            L("অর্ডার", "Order") + " <strong>" + esc(oid) + "</strong>" +
            '<span class="dash-order-date">' + L("অর্ডারের তারিখ", "Placed on") + " " + fmtDate(o.created_at || o.date || "") + "</span></span>" +
            '<span class="dash-order-total"><span class="dash-order-total-line">' + s("total") + ": <strong>" + taka(total) + '</strong> (<span class="dash-cod-full">' + s("cod_title") + '</span><span class="dash-cod-short">COD</span>)</span>' +
            '<span class="dash-status-pill st-' + st.toLowerCase() + '">' + statusLabel(st) + "</span></span></div>" +
          acctTimelineHTML(st) +
          (items ? '<div class="dash-order-items">' + items + "</div>" : "") +
          '<div class="dash-order-actions">' +
            '<button type="button" class="btn btn-primary dash-act-btn" data-acct-track="' + idx + '">' + acctIcon("pin") + L("অর্ডার ট্র্যাক করুন", "Track Order") + "</button>" +
            '<button type="button" class="btn btn-outline dash-act-btn" data-acct-invoice="' + idx + '">' + acctIcon("doc") + L("ইনভয়েস দেখুন", "View Invoice") + "</button>" +
            '<a class="btn btn-outline dash-act-btn" href="https://wa.me/8801325252615?text=' + encodeURIComponent(helpText) + '" target="_blank" rel="noreferrer">' + acctIcon("help") + L("সাহায্য দরকার?", "Need Help?") + "</a>" +
          "</div></article>";
      }
      /* ---------- account district + thana/upazila picker ----------
         Same searchable 64-district + dependent thana/upazila list as
         checkout (DISTRICTS/UPAZILAS, Bangla+English search), reused in
         My details (cp*) and Saved addresses (ab*). The hidden
         <prefix>District holds the canonical English district; the
         <prefix>Area input carries the canonical thana in data-value
         when picked from the list (free-typed area still allowed). */
      function acctDistrictRow(v){ return DISTRICTS.filter(function(x){ return x[0] === v || x[1] === v; })[0] || null; }
      function acctAreaRow(dist, v){
        var items = dist && UPAZILAS[dist] ? UPAZILAS[dist] : [];
        return items.filter(function(x){ return x[0] === v || x[1] === v || locNorm(x[0]) === locNorm(v); })[0] || null;
      }
      function acctLocFields(prefix, districtVal, areaVal){
        var drow = acctDistrictRow(districtVal);
        var arow = drow ? acctAreaRow(drow[0], areaVal) : null;
        var dDisp = drow ? (lang === "bn" ? drow[1] : drow[0]) : "";
        var aDisp = arow ? (lang === "bn" ? arow[1] : arow[0]) : (areaVal || "");
        return '<div class="field"><label for="' + prefix + 'DistrictSearch">' + L("জেলা", "District") + "</label>" +
          '<div class="loc-wrap"><input id="' + prefix + 'DistrictSearch" type="text" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="' + prefix + 'DistrictList" placeholder="' + esc(s("sel_district")) + '" value="' + esc(dDisp) + '" />' +
          '<input type="hidden" id="' + prefix + 'District" value="' + esc(drow ? drow[0] : "") + '" />' +
          '<div class="loc-list acct-loc-list" id="' + prefix + 'DistrictList" role="listbox" hidden></div></div>' +
          '<p class="loc-hint" id="' + prefix + 'DistrictHint"></p></div>' +
          '<div class="field"><label for="' + prefix + 'Area">' + L("থানা / উপজেলা", "Thana / Upazila") + "</label>" +
          '<div class="loc-wrap"><input id="' + prefix + 'Area" type="text" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="' + prefix + 'AreaList" placeholder="' + esc(s("ph_area")) + '" value="' + esc(aDisp) + '"' + (arow ? ' data-value="' + esc(arow[0]) + '"' : "") + " />" +
          '<div class="loc-list acct-loc-list" id="' + prefix + 'AreaList" role="listbox" hidden></div></div>' +
          '<p class="loc-hint" id="' + prefix + 'AreaHint"></p></div>';
      }
      function acctAreaValue(prefix){
        var el = document.getElementById(prefix + "Area");
        if (!el) return "";
        return el.getAttribute("data-value") || el.value.trim();
      }
      function acctLocHints(prefix){
        var dh = document.getElementById(prefix + "DistrictHint"), ah = document.getElementById(prefix + "AreaHint");
        var hid = document.getElementById(prefix + "District");
        var dist = hid ? hid.value : "";
        if (dh) dh.textContent = L("৬৪ জেলা — বাংলা বা English-এ নাম লিখে খুঁজুন, তারপর জেলায় চাপ দিন।", "64 districts — type in English or Bangla, then tap your district.");
        if (ah) ah.textContent = dist
          ? L(districtName(dist) + " জেলার থানা/উপজেলা — নাম লিখে খুঁজুন বা তালিকা থেকে বেছে নিন।", "Thanas/upazilas of " + dist + " — type to search or pick from the list.")
          : L("আগে জেলা বেছে নিন — সেই জেলার থানা/উপজেলা এখানে আসবে।", "Choose your district first — its thanas/upazilas will appear here.");
      }
      function paintAcctLocList(prefix, kind){
        var isDist = kind === "district";
        var input = document.getElementById(prefix + (isDist ? "DistrictSearch" : "Area"));
        var list = document.getElementById(prefix + (isDist ? "DistrictList" : "AreaList"));
        if (!input || !list) return;
        var hid = document.getElementById(prefix + "District");
        var dist = hid ? hid.value : "";
        var items;
        if (isDist) items = DISTRICTS;
        else {
          items = dist && UPAZILAS[dist] ? UPAZILAS[dist] : [];
          if (!dist){
            list.innerHTML = '<div class="loc-empty">' + L("আগে উপরে আপনার জেলা বেছে নিন — তারপর সেই জেলার সব থানা/উপজেলা এখানে আসবে।", "Pick your district above first — then all its thanas/upazilas appear here.") + "</div>";
            list.hidden = false; input.setAttribute("aria-expanded", "true"); positionLocList(input, list); return;
          }
        }
        var q = input.value;
        var chosen = isDist ? dist : (input.getAttribute("data-value") || "");
        if (chosen && (locNorm(q) === locNorm(chosen) || items.some(function(it){ return it[0] === chosen && q === it[1]; }))) q = "";
        var found = locMatch(items, q);
        /* Full list (field already holds the chosen value): keep the
           chosen row first so it is never mistaken for another row. */
        if (!q && chosen) found.sort(function(a, b){ return (b[0] === chosen) - (a[0] === chosen); });
        list.innerHTML = found.length ? found.map(function(it){
          var primary = lang === "bn" ? it[1] : it[0], secondary = lang === "bn" ? it[0] : it[1];
          return '<button type="button" class="loc-item" role="option" data-acct-loc="' + kind + '" data-loc-en="' + esc(it[0]) + '" data-loc-bn="' + esc(it[1]) + '"><span>' + esc(primary) + "</span><small>" + esc(secondary) + "</small></button>";
        }).join("") : '<div class="loc-empty">' + (isDist
          ? L("এই নামে কোনো জেলা পাওয়া যায়নি — বানান দেখে আবার লিখুন।", "No district matches — check the spelling and try again.")
          : L("এই নামে থানা/উপজেলা পাওয়া যায়নি — তালিকা থেকে বেছে নিন, অথবা নিজের এলাকার নাম লিখে রাখুন।", "No thana/upazila matches — pick from the list, or keep your typed area name.")) + "</div>";
        list.hidden = false; input.setAttribute("aria-expanded", "true"); positionLocList(input, list);
      }
      function hideAcctLocList(prefix, kind){
        var list = document.getElementById(prefix + (kind === "district" ? "DistrictList" : "AreaList"));
        var input = document.getElementById(prefix + (kind === "district" ? "DistrictSearch" : "Area"));
        if (list) list.hidden = true;
        if (input) input.setAttribute("aria-expanded", "false");
      }
      function pickAcctDistrict(prefix, en){
        var row = acctDistrictRow(en); if (!row) return;
        var hidden = document.getElementById(prefix + "District");
        var changed = hidden.value !== row[0];
        hidden.value = row[0];
        document.getElementById(prefix + "DistrictSearch").value = lang === "bn" ? row[1] : row[0];
        if (changed){
          var area = document.getElementById(prefix + "Area");
          area.value = ""; area.removeAttribute("data-value");
        }
        hideAcctLocList(prefix, "district");
        acctLocHints(prefix);
        var areaEl = document.getElementById(prefix + "Area");
        if (areaEl){ areaEl.focus(); paintAcctLocList(prefix, "area"); }
      }
      function pickAcctArea(prefix, en, bn){
        var area = document.getElementById(prefix + "Area");
        area.value = lang === "bn" ? bn : en;
        area.setAttribute("data-value", en);
        hideAcctLocList(prefix, "area");
      }
      var acctLocDocBound = false;
      function bindAcctLoc(prefix){
        var dIn = document.getElementById(prefix + "DistrictSearch"), aIn = document.getElementById(prefix + "Area");
        if (!dIn || !aIn) return;
        acctLocHints(prefix);
        [["district", dIn], ["area", aIn]].forEach(function(cfg){
          var kind = cfg[0], input = cfg[1];
          input.addEventListener("focus", function(){ paintAcctLocList(prefix, kind); });
          input.addEventListener("click", function(){ paintAcctLocList(prefix, kind); });
          input.addEventListener("keydown", function(e){
            if (e.key === "Enter"){
              var first = document.querySelector("#" + prefix + (kind === "district" ? "DistrictList" : "AreaList") + " .loc-item");
              if (first){ e.preventDefault(); first.click(); }
            }
            if (e.key === "Escape") hideAcctLocList(prefix, kind);
          });
          input.addEventListener("input", function(){
            if (kind === "district"){
              var hidden = document.getElementById(prefix + "District");
              var exact = DISTRICTS.filter(function(x){ return locNorm(x[0]) === locNorm(input.value) || x[1] === input.value.trim(); })[0];
              if (exact && hidden.value !== exact[0]){
                hidden.value = exact[0];
                var area = document.getElementById(prefix + "Area");
                area.value = ""; area.removeAttribute("data-value");
                acctLocHints(prefix);
              } else if (!exact && hidden.value){ hidden.value = ""; acctLocHints(prefix); }
            } else {
              var dist = document.getElementById(prefix + "District").value;
              var exactA = acctAreaRow(dist, input.value.trim());
              if (exactA) input.setAttribute("data-value", exactA[0]); else input.removeAttribute("data-value");
            }
            paintAcctLocList(prefix, kind);
          });
          var list = document.getElementById(prefix + (kind === "district" ? "DistrictList" : "AreaList"));
          list.addEventListener("click", function(e){
            var btn = e.target.closest ? e.target.closest("[data-acct-loc]") : null;
            if (!btn) return;
            if (btn.getAttribute("data-acct-loc") === "district") pickAcctDistrict(prefix, btn.getAttribute("data-loc-en"));
            else pickAcctArea(prefix, btn.getAttribute("data-loc-en"), btn.getAttribute("data-loc-bn"));
          });
        });
        if (!acctLocDocBound){
          acctLocDocBound = true;
          document.addEventListener("click", function(e){
            if (!e.target.closest || !e.target.closest(".loc-wrap"))
              document.querySelectorAll(".acct-loc-list").forEach(function(l){ l.hidden = true; });
          });
        }
      }

      /* ---------- My Account: tabs, cart, wishlist, orders ---------- */
      var acctTab = "dashboard";
      function acctIcon(name){
        var paths = {
          user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
          pin: '<path d="M12 21s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/>',
          box: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/>',
          bag: '<path d="M5.5 8h13l-1.1 12.5H6.6z"/><path d="M9 10V6.5a3 3 0 0 1 6 0V10"/>',
          heart: '<path d="M12 20.5S3.5 15.4 3.5 9.6A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 8.5 2.9c0 5.8-8.5 10.9-8.5 10.9z"/>',
          home: '<path d="m3 9.5 9-7 9 7V20a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20z"/><path d="M9.5 21v-7h5v7"/>',
          star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>',
          track: '<circle cx="6" cy="19" r="2.6"/><circle cx="18" cy="5" r="2.6"/><path d="M6 16.4V13a3 3 0 0 1 3-3h6a3 3 0 0 0 3-3"/>',
          chev: '<path d="m9 5 7 7-7 7"/>',
          gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
          logout: '<path d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
          edit: '<path d="M16.9 4.1a2.1 2.1 0 0 1 3 3L8.5 18.5 4 20l1.5-4.5z"/>',
          trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>',
          check: '<path d="m4.5 12.5 5 5L19.5 7"/>',
          x: '<path d="M6 6l12 12M18 6 6 18"/>',
          back: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
          doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
          help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3A2.6 2.6 0 1 1 12 12.2V14"/><circle cx="12" cy="17.2" r=".6" fill="currentColor"/>',
          more: '<circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
          phone: '<path d="M5 4h4l1.5 4.5L8 10a12 12 0 0 0 6 6l1.5-2.5L20 15v4a1.8 1.8 0 0 1-2 1.8A16.5 16.5 0 0 1 3.2 6 1.8 1.8 0 0 1 5 4z"/>',
          mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>'
        };
        return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || paths.user) + "</svg>";
      }
      function acctEmptyHTML(icon, title, text){
        return '<div class="acct-empty"><span class="acct-empty-ic">' + acctIcon(icon) + "</span>" +
          "<strong>" + title + "</strong><p>" + text + "</p>" +
          '<button type="button" class="btn btn-primary" data-acct-shop>' + s("shop_now_btn") + "</button></div>";
      }
      function acctCartHTML(){
        if (!cartItems.length)
          return acctEmptyHTML("bag", L("আপনার কার্ট খালি", "Your cart is empty"),
            L("পছন্দের পণ্য কার্টে যোগ করুন — এখান থেকে সরাসরি চেকআউট করতে পারবেন।", "Add products you like — you can check out right from here."));
        var items = cartItems.map(function(it, idx){
          var pr = prodById(it.id); if (!pr) return "";
          var vt = itemVariantText(it);
          return '<div class="acct-item"><img src="' + esc(vbSafeUrl(productCardImage(pr))) + '" alt="' + esc(pname(pr)) + '" width="600" height="600" loading="lazy" decoding="async" data-ph="' + esc(pr.cat) + '" data-phclass="c-ph" />' +
            '<div class="acct-item-info"><p class="acct-item-name">' + esc(pname(pr)) + "</p>" +
            (vt ? '<p class="acct-item-sub">' + (it.colour_hex ? '<span class="var-dot" style="background:' + vbSafeHex(it.colour_hex) + '"></span>' : "") + esc(vt) + "</p>" : "") +
            '<p class="acct-item-price">' + taka(pr.price) + " × " + bnDigits(it.qty) + " = <strong>" + taka(pr.price * it.qty) + "</strong></p>" +
            '<div class="acct-item-row"><span class="acct-qty">' +
              '<button type="button" data-acct-dec="' + idx + '" aria-label="' + s("qty_minus") + '">−</button><strong>' + bnDigits(it.qty) + "</strong>" +
              '<button type="button" data-acct-inc="' + idx + '" aria-label="' + s("qty_plus") + '"' + (productStock(pr) !== null && cartQtyFor(it.id) >= productStock(pr) ? " disabled" : "") + ">+</button></span>" +
              '<button type="button" class="rm-btn" data-acct-rm="' + idx + '">' + ICONS.trash + s("remove") + "</button>" +
            "</div></div></div>";
        }).join("");
        return items +
          '<div class="acct-cart-foot"><div class="acct-cart-total"><span>' + s("subtotal") + "</span><strong>" + taka(cartSubtotal()) + "</strong></div>" +
          '<p class="acct-note">' + L("ডেলিভারি চার্জ চেকআউটে জেলা অনুযায়ী যোগ হবে। ক্যাশ অন ডেলিভারি।", "Delivery charge is added at checkout by district. Cash on delivery.") + "</p>" +
          '<button type="button" class="btn btn-primary acct-checkout-btn" id="acctCheckoutBtn">' + L("চেকআউট করুন", "Checkout") + "</button>" +
          '<button type="button" class="btn btn-outline acct-continue-btn" data-acct-shop>' + L("আরও কেনাকাটা করুন", "Continue shopping") + "</button></div>";
      }
      function acctWishHTML(){
        var ids = Object.keys(wishlist).filter(function(id){ return !!prodById(id); });
        if (!ids.length)
          return acctEmptyHTML("heart", L("উইশলিস্ট খালি", "Your wishlist is empty"),
            L("পছন্দের পণ্যে হার্ট চাপ দিন — সেগুলো এখানে জমা থাকবে।", "Tap the heart on products you like — they will be saved here."));
        return ids.map(function(id){
          var pr = prodById(id);
          return '<div class="acct-item"><img src="' + esc(vbSafeUrl(productCardImage(pr))) + '" alt="' + esc(pname(pr)) + '" width="600" height="600" loading="lazy" decoding="async" data-ph="' + esc(pr.cat) + '" data-phclass="c-ph" />' +
            '<div class="acct-item-info"><p class="acct-item-name">' + esc(pname(pr)) + "</p>" +
            '<p class="acct-item-price"><strong>' + taka(pr.price) + "</strong>" +
              (offPct(pr) > 0 ? ' <span class="acct-old-price">' + taka(pr.old_price) + "</span>" : "") +
              (pr.in_stock ? "" : ' <span class="acct-oos">' + s("out_of_stock") + "</span>") + "</p>" +
            '<div class="acct-item-row">' +
              '<button type="button" class="acct-add-btn" data-acct-wadd="' + esc(pr.id) + '"' + (!pr.in_stock ? " disabled" : "") + ">" + ICONS.bag + "<span>" + s("add_to_cart") + "</span></button>" +
              '<button type="button" class="rm-btn" data-acct-wrm="' + esc(pr.id) + '">' + ICONS.trash + s("remove") + "</button>" +
            "</div></div></div>";
        }).join("");
      }
      function acctOrdersHTML(){
        /* Only this account's server orders (fetchCustOrders matches by
           account email/user id). Device-local orders never leak into
           an account — guest order history lives in My Orders/Track. */
        if (!custOrders.length)
          return acctEmptyHTML("box", L("এখনো কোনো অর্ডার নেই", "No orders yet"),
            L("এই অ্যাকাউন্ট থেকে অর্ডার করলেই তা এখানে দেখা যাবে, স্ট্যাটাসসহ।", "Orders placed with this account will appear here with their status."));
        return custOrders.map(function(o, i){ return custOrderHTML(o, i); }).join("");
      }
      function acctActiveOrders(){
        return custOrders.filter(function(o){
          var st = normStatus(o);
          return st !== "Delivered" && st !== "Cancelled" && st !== "Returned";
        });
      }
      function syncAccountLive(){
        var d = document.getElementById("accountDrawer");
        if (!d || !d.classList.contains("show") || !custUser) return;
        if (acctTab === "cart" || acctTab === "wishlist" || acctTab === "dashboard"){
          var main = d.querySelector(".dash-content");
          var st = main ? main.scrollTop : 0;
          renderAccount();
          var main2 = d.querySelector(".dash-content");
          if (main2) main2.scrollTop = st;
          return;
        }
        var counts = { orders: custOrders.length, addresses: custAddresses.length, cart: cartCountTotal(), wishlist: wishCountTotal() };
        document.querySelectorAll("[data-acct-count]").forEach(function(el){
          var k = el.getAttribute("data-acct-count");
          if (k in counts){ el.textContent = bnDigits(counts[k]); el.style.display = counts[k] ? "inline-flex" : "none"; }
        });
      }
      /* ---------- customer dashboard panel ----------
         Signed-in customers get a full dashboard (sidebar on desktop,
         profile header + tabs on mobile) instead of the small drawer.
         Every number is real: orders/addresses from the server, cart/
         wishlist from the shop state. */
      var custAuthTab = "email", custOtpSent = false, custOtpPhone = "";
      /* Phone sign-in has two modes: "password" (returning customers,
         the primary route — OTP is needed only once) and "otp" (new
         account / forgotten password). After a successful OTP verify
         we prompt once to set a password (skippable). */
      var custPhoneMode = "password", custOtpFocus = false;
      /* SMS OTP sign-in is off for now. Set to true when SMS is set up again. */
      var CUST_SMS_OTP = false;
      var custSetPassPrompt = false, custSetPassPhone = "";
      try {
        var vbLastPhone = localStorage.getItem("vb_last_phone") || "";
        if (/^01\d{9}$/.test(vbLastPhone)) custOtpPhone = vbLastPhone;
      } catch(e){}
      var custOtpCooldownUntil = 0, custOtpCooldownPhone = "", custOtpCooldownTimer = null;
      /* A code request survives a reload / drawer reopen within this
         tab session, so the customer can still type the SMS code. */
      (function(){
        try {
          var raw = sessionStorage.getItem("vb_otp_pending");
          if (!raw) return;
          var pend = JSON.parse(raw);
          if (pend && pend.phone && Date.now() - (pend.ts || 0) < 10 * 60 * 1000){
            custOtpPhone = pend.phone;
            custOtpSent = !!pend.sent;
            /* A pending code must be visible again after a reload:
               land straight on the Phone tab in OTP mode, not Email. */
            if (custOtpSent && CUST_SMS_OTP){ custAuthTab = "phone"; custPhoneMode = "otp"; }
            if (pend.cooldownUntil && pend.cooldownUntil > Date.now()){
              custOtpCooldownUntil = pend.cooldownUntil;
              custOtpCooldownPhone = pend.phone;
            }
          } else sessionStorage.removeItem("vb_otp_pending");
        } catch(e){}
      })();
      function custOtpPersistPending(){
        try {
          if (custOtpPhone) sessionStorage.setItem("vb_otp_pending", JSON.stringify({
            phone: custOtpPhone, sent: custOtpSent, ts: Date.now(),
            cooldownUntil: custOtpCooldownUntil }));
          else sessionStorage.removeItem("vb_otp_pending");
        } catch(e){}
      }
      function custOtpCooldownLeft(phone){
        if (!custOtpCooldownUntil || (phone && custOtpCooldownPhone !== phone)) return 0;
        return Math.max(0, Math.ceil((custOtpCooldownUntil - Date.now()) / 1000));
      }
      function paintCustOtpCooldown(){
        var btn = document.getElementById("custOtpResendBtn");
        if (custOtpCooldownTimer){ clearInterval(custOtpCooldownTimer); custOtpCooldownTimer = null; }
        if (!btn) return;
        function tick(){
          var left = custOtpCooldownLeft(custOtpPhone);
          if (left <= 0){
            if (custOtpCooldownTimer){ clearInterval(custOtpCooldownTimer); custOtpCooldownTimer = null; }
            btn.disabled = false; btn.style.opacity = "";
            btn.textContent = L("কোড আবার পাঠান", "Resend code");
            return;
          }
          btn.disabled = true; btn.style.opacity = ".55";
          btn.textContent = L("আবার পাঠানো যাবে " + bnDigits(left) + " সেকেন্ড পরে",
            "Resend in " + left + "s");
        }
        tick();
        if (custOtpCooldownLeft(custOtpPhone) > 0)
          custOtpCooldownTimer = setInterval(tick, 1000);
      }
      function acctProfileData(){
        var p = custProfile || {}, md = (custUser && custUser.user_metadata) || {};
        return {
          name: p.name || p.full_name || md.full_name || md.name || "",
          phone: p.phone || md.phone || custPhoneDisplay() || "",
          district: p.district || md.district || "",
          area: p.area || md.area || "",
          address: p.address || md.address || ""
        };
      }
      function dashMenu(){
        return [
          ["dashboard", "home", L("ড্যাশবোর্ড", "Dashboard"), null],
          ["orders", "box", L("আমার অর্ডার", "My Orders"), custOrders.length],
          ["track", "track", L("আমার অর্ডার ট্র্যাক করুন", "Track My Order"), null],
          ["addresses", "pin", L("সেভ করা ঠিকানা", "Saved Addresses"), custAddresses.length],
          ["profile", "user", L("প্রোফাইল এডিট", "Edit Profile"), null],
          ["reviews", "star", L("আমার রিভিউ", "My Reviews"), null],
          ["wishlist", "heart", L("উইশলিস্ট", "Wishlist"), wishCountTotal()],
          ["cart", "bag", L("আমার কার্ট", "My Cart"), cartCountTotal()],
          ["settings", "gear", L("সেটিংস ও নিরাপত্তা", "Settings & Security"), null]
        ];
      }
      function dashBadgeHTML(item){
        if (item[3] === null || !item[3]) return "";
        return '<span class="dash-menu-badge" data-acct-count="' + item[0] + '">' + bnDigits(item[3]) + "</span>";
      }
      function dashProfileCardHTML(pd, initial){
        var drow = acctDistrictRow(pd.district);
        return '<section class="dash-card dash-profile-card"><span class="acct-ava dash-ava">' + esc(initial) + "</span>" +
          '<div class="dash-profile-info"><strong>' + esc(custDisplayName()) + "</strong>" +
          (pd.phone ? '<span class="dash-profile-line">' + acctIcon("phone") + "<span>" + esc(pd.phone) + "</span></span>" : "") +
          (custUser.email ? '<span class="dash-profile-line">' + acctIcon("mail") + "<span>" + esc(custUser.email) + "</span></span>" : "") +
          (drow ? '<span class="dash-profile-line">' + acctIcon("pin") + "<span>" +
            esc([pd.area, districtName(drow[0])].filter(Boolean).join(", ")) + "</span></span>" : "") +
          "</div>" +
          '<button type="button" class="btn btn-outline dash-edit-profile" data-acct-tab="profile" aria-label="' + L("প্রোফাইল এডিট", "Edit profile") + '">' + acctIcon("edit") +
            L("তথ্য এডিট করুন", "Edit profile") + "</button></section>";
      }
      function dashStatsHTML(){
        var active = acctActiveOrders();
        var latestActive = active[0];
        var stage = latestActive ? acctOrderStage(normStatus(latestActive)) : null;
        var segs = [0, 1, 2].map(function(i){
          return '<i class="' + (stage !== null && i < stage ? "done" : "") + '"></i>';
        }).join("");
        var stageLab = latestActive
          ? L("সর্বশেষ সক্রিয় অর্ডার: ", "Latest active: ") + statusLabel(normStatus(latestActive))
          : L("কোনো সক্রিয় অর্ডার নেই", "No active order");
        return '<div class="dash-stats">' +
          '<button type="button" class="dash-stat" data-acct-tab="orders"><span class="dash-stat-top">' + acctIcon("box") + L("মোট অর্ডার", "Total Orders") + "</span><strong>" + bnDigits(custOrders.length) + '</strong><span class="dash-stat-sub">' + L("সব অর্ডার ও হিস্ট্রি", "All orders & history") + "</span></button>" +
          '<button type="button" class="dash-stat" data-acct-tab="orders"><span class="dash-stat-top">' + acctIcon("bag") + L("সক্রিয় অর্ডার", "Active Orders") + "</span><strong>" + bnDigits(active.length) + '</strong><span class="dash-stat-segs">' + segs + '</span><span class="dash-stat-sub">' + stageLab + "</span></button>" +
          '<button type="button" class="dash-stat" data-acct-tab="addresses"><span class="dash-stat-top">' + acctIcon("pin") + L("সেভ করা ঠিকানা", "Saved Addresses") + "</span><strong>" + bnDigits(custAddresses.length) + '</strong><span class="dash-stat-sub">' + L("ঠিকানার বই", "Address book") + "</span></button>" +
          '<button type="button" class="dash-stat" data-acct-tab="wishlist"><span class="dash-stat-top">' + acctIcon("heart") + L("উইশলিস্ট", "Wishlist") + "</span><strong>" + bnDigits(wishCountTotal()) + '</strong><span class="dash-stat-sub">' + L("সেভ করা পণ্য", "Saved items") + "</span></button>" +
          "</div>";
      }
      function dashTrackCtaHTML(){
        var active = acctActiveOrders()[0];
        var sub = active
          ? L("সর্বশেষ সক্রিয় অর্ডার ", "Latest active order ") + esc(String(active.order_code || active.id || "")) +
            " · " + statusLabel(normStatus(active))
          : L("অর্ডার আইডি ও মোবাইল নম্বর দিয়ে অর্ডারের সর্বশেষ অবস্থা দেখুন।",
              "See the latest status of an order with its order ID and mobile number.");
        return '<button type="button" class="dash-track-cta" data-acct-tab="track">' +
          '<span class="dash-track-cta-ic">' + acctIcon("track") + "</span>" +
          '<span class="dash-track-cta-text"><strong>' + L("আমার অর্ডার ট্র্যাক করুন", "Track My Order") + "</strong>" +
          "<small>" + sub + "</small></span>" +
          '<span class="dash-track-cta-chev">' + acctIcon("chev") + "</span></button>";
      }
      function dashHomeHTML(pd, initial){
        var latest = custOrders[0];
        var html = dashProfileCardHTML(pd, initial) + dashStatsHTML() + dashTrackCtaHTML();
        html += '<div class="dash-home-grid"><section class="dash-card"><div class="dash-card-head"><h3>' + L("সর্বশেষ অর্ডার", "Latest order") + "</h3>" +
          (custOrders.length ? '<button type="button" class="acct-link" data-acct-tab="orders">' + L("সব অর্ডার দেখুন", "View all orders") + "</button>" : "") + "</div>" +
          (latest ? custOrderHTML(latest, 0)
                  : acctEmptyHTML("box", L("এখনো কোনো অর্ডার নেই", "No orders yet"),
                      L("এই অ্যাকাউন্ট থেকে অর্ডার করলেই তা এখানে দেখা যাবে, স্ট্যাটাসসহ।", "Orders placed with this account will appear here with their status."))) +
          "</section>";
        html += '<section class="dash-card"><div class="dash-card-head"><h3>' + L("ঠিকানার বই", "Address Book") + "</h3>" +
          '<button type="button" class="acct-link" data-acct-tab="addresses">' + L("ঠিকানা ম্যানেজ করুন", "Manage addresses") + "</button></div>" +
          (addressBookState === "unavailable"
            ? '<p class="acct-note">' + L("ঠিকানা সেভ করার সুবিধাটি চালু হচ্ছে — কিছুক্ষণ পরে আবার দেখুন।", "Saved addresses are being set up — please check back shortly.") + "</p>"
            : '<div class="dash-addr-grid">' +
              custAddresses.slice(0, 2).map(function(a){ return addrCardHTML(a, false); }).join("") +
              '<button type="button" class="dash-addr-add" data-acct-add-addr><span class="dash-addr-plus">+</span>' +
                L("নতুন ঠিকানা যোগ করুন", "Add New Address") + "</button></div>") +
          "</section></div>";
        html += '<div class="dash-quick">' +
          '<button type="button" class="dash-quick-tile" data-acct-tab="cart">' + acctIcon("bag") +
            "<span><strong>" + L("আমার কার্ট", "My Cart") + "</strong><small>" +
            (cartCountTotal() ? bnDigits(cartCountTotal()) + " " + L("টি পণ্য · মোট ", "items · subtotal ") + taka(cartSubtotal())
                              : L("কার্ট খালি", "Your cart is empty")) + "</small></span></button>" +
          '<button type="button" class="dash-quick-tile" data-acct-tab="wishlist">' + acctIcon("heart") +
            "<span><strong>" + L("উইশলিস্ট", "Wishlist") + "</strong><small>" +
            (wishCountTotal() ? bnDigits(wishCountTotal()) + " " + L("টি সেভ করা পণ্য", "saved items")
                              : L("কোনো পণ্য সেভ করা নেই", "No saved items yet")) + "</small></span></button>" +
          "</div>";
        return html;
      }
      function dashProfileHTML(pd, initial){
        return '<section class="dash-card dash-form-card">' +
          '<div class="dash-card-head"><div><h3>' + L("প্রোফাইল এডিট করুন", "Edit Profile") + "</h3>" +
          '<p class="dash-card-sub">' + L("এই তথ্য চেকআউটে নিজে নিজে বসে যাবে, তাই অর্ডার করা হবে দ্রুত।", "These details fill in automatically at checkout, so ordering is faster.") + "</p></div></div>" +
          '<div class="dash-form-person"><span class="acct-ava dash-ava">' + esc(initial || "V") + "</span>" +
            '<span class="dash-form-person-info"><strong>' + esc(custDisplayName()) + "</strong>" +
            (custUser.email ? "<span>" + esc(custUser.email) + "</span>" : "") + "</span></div>" +
          '<div class="dash-form-grid">' +
          '<p class="dash-form-sec">' + L("যোগাযোগের তথ্য", "Contact details") + "</p>" +
          acctField("cpName", L("আপনার নাম", "Your name"), pd.name) +
          acctField("cpPhone", L("মোবাইল নম্বর", "Mobile number"), pd.phone, "tel", "01XXXXXXXXX") +
          (custUser.email
            ? '<div class="field dash-span2"><label for="cpEmail">' + L("ইমেইল", "Email") + '</label>' +
              '<input id="cpEmail" type="email" value="' + esc(custUser.email) + '" readonly aria-readonly="true" /></div>'
            : "") +
          '<p class="dash-form-sec">' + L("ডেলিভারি ঠিকানা", "Delivery address") + "</p>" +
          acctLocFields("cp", pd.district, pd.area) +
          '<div class="field dash-span2"><label for="cpAddr">' + L("সম্পূর্ণ ঠিকানা", "Full address") + '</label><textarea id="cpAddr" rows="2" placeholder="' + esc(L("বাসা/হোল্ডিং, রোড, এলাকা", "House/holding, road, area")) + '">' + esc(pd.address) + "</textarea></div>" +
          "</div>" +
          '<div class="acct-actions dash-form-actions"><button type="button" class="btn btn-primary" id="custSaveProfileBtn">' + acctIcon("check") + L("তথ্য সেভ করুন", "Save details") + "</button></div></section>";
      }
      function dashTrackHTML(pd){
        var latest = acctActiveOrders()[0] || custOrders[0];
        var oid = latest ? String(latest.order_code || latest.id || "") : "";
        var phone = normalizePhone((latest && (latest.customer_phone || latest.phone ||
          (latest.customer && latest.customer.phone))) || pd.phone || "");
        return '<section class="dash-card dash-form-card">' +
          '<div class="dash-card-head"><div><h3>' + L("আমার অর্ডার ট্র্যাক করুন", "Track My Order") + "</h3>" +
          '<p class="dash-card-sub">' + L("অর্ডার আইডি ও অর্ডারের সময় দেওয়া মোবাইল নম্বর দিয়ে সর্বশেষ অবস্থা দেখুন।",
            "Enter the order ID and the mobile number used for the order to see its latest status.") + "</p></div></div>" +
          (latest ? '<div class="dash-track-latest"><span>' + acctIcon("box") +
            L("সর্বশেষ অর্ডার", "Latest order") + " <strong>" + esc(oid) + "</strong></span>" +
            '<span class="dash-status-pill st-' + normStatus(latest).toLowerCase() + '">' + statusLabel(normStatus(latest)) + "</span></div>" : "") +
          '<div class="dash-form-grid">' +
          acctField("dashTrackId", L("অর্ডার আইডি", "Order ID"), oid, "text", "#ORD-1000") +
          acctField("dashTrackPhone", L("মোবাইল নম্বর", "Mobile number"), phone, "tel", "01XXXXXXXXX") +
          "</div>" +
          '<div class="acct-actions dash-form-actions"><button type="button" class="btn btn-primary" id="dashTrackBtn">' + acctIcon("track") +
            L("অর্ডার ট্র্যাক করুন", "Track order") + "</button></div>" +
          (custOrders.length ? '<button type="button" class="acct-link dash-track-all" data-acct-tab="orders">' +
            L("আমার সব অর্ডার দেখুন", "View all my orders") + "</button>" : "") +
          "</section>" +
          (latest ? '<section class="dash-card"><div class="dash-card-head"><h3>' +
            L("সর্বশেষ অর্ডারের অবস্থা", "Latest order status") + "</h3></div>" +
            custOrderHTML(latest, custOrders.indexOf(latest)) + "</section>" : "");
      }
      function dashReviewsHTML(){
        return '<section class="dash-card"><div class="dash-card-head"><h3>' + L("আমার রিভিউ ও প্রশ্ন", "My Reviews & Q&A") + "</h3></div>" +
          '<div class="acct-empty"><span class="acct-empty-ic">' + acctIcon("star") + "</span>" +
          "<strong>" + L("এখনো কোনো রিভিউ নেই", "No reviews yet") + "</strong>" +
          "<p>" + L("Viral Bazar থেকে কেনাকাটা করে থাকলে আপনার অভিজ্ঞতা জানান — নাম, স্টার রেটিং আর ছোট্ট একটি নোট। আমাদের টিম যাচাই করার পর রিভিউটি পেজের নিচে প্রকাশিত হবে।",
            "If you bought from Viral Bazar, share your experience — your name, a star rating and a short note. After our team approves it, your review appears at the bottom of the page.") + "</p>" +
          '<button type="button" class="btn btn-primary" id="dashWriteReviewBtn">' + L("রিভিউ লিখুন", "Write a review") + "</button></div>" +
          '<p class="acct-note dash-qa-note">' + L("পণ্য নিয়ে কোনো প্রশ্ন থাকলে WhatsApp-এ মেসেজ করুন — আমরা উত্তর দেব।",
            "Questions about a product? Message us on WhatsApp and we will reply.") +
          ' <a class="acct-link" href="https://wa.me/8801325252615" target="_blank" rel="noreferrer">WhatsApp: 01325-252615</a></p></section>';
      }
      function custHasEmailPassword(){
        var providers = (custUser && custUser.app_metadata && custUser.app_metadata.providers) || [];
        if (providers.length) return providers.indexOf("email") > -1;
        var ids = (custUser && custUser.identities) || [];
        if (ids.length) return ids.some(function(i){ return i.provider === "email"; });
        return true;
      }
      function dashSettingsHTML(pd){
        var html = '<section class="dash-card dash-form-card"><div class="dash-card-head"><div><h3>' + L("অ্যাকাউন্ট সেটিংস ও নিরাপত্তা", "Account Settings & Security") + "</h3>" +
          '<p class="dash-card-sub">' + L("মোবাইল নম্বর ও পাসওয়ার্ড এখান থেকে বদলাতে পারবেন।", "Change your mobile number and password here.") + "</p></div></div>" +
          '<div class="dash-form-grid">' +
          (custUser.email
            ? '<div class="field"><label for="setEmail">' + L("ইমেইল", "Email") + '</label>' +
              '<input id="setEmail" type="email" value="' + esc(custUser.email) + '" readonly aria-readonly="true" /></div>'
            : "") +
          acctField("setPhone", L("মোবাইল নম্বর", "Mobile number"), pd.phone, "tel", "01XXXXXXXXX", 'autocomplete="tel" inputmode="tel"') +
          "</div>" +
          '<div class="acct-actions"><button type="button" class="btn btn-primary" id="dashSavePhoneBtn">' + L("মোবাইল নম্বর সেভ করুন", "Save mobile number") + "</button></div></section>";
        html += '<section class="dash-card dash-form-card"><div class="dash-card-head"><h3>' + L("পাসওয়ার্ড পরিবর্তন", "Change password") + "</h3></div>";
        if (!custHasEmailPassword()){
          var providers = (custUser.app_metadata && custUser.app_metadata.providers) || [];
          if (!custUser.email || providers.indexOf("phone") > -1){
            html += '<p class="acct-note">' + L("OTP কোড শুধু প্রথমবারই লাগে। এখানে পাসওয়ার্ড সেট করে রাখলে পরেরবার মোবাইল নম্বর + পাসওয়ার্ড দিয়েই সাইন ইন হবে — আর OTP লাগবে না।",
              "The OTP code is needed only the first time. Set a password here and next time you sign in with mobile number + password — no OTP needed.") + "</p>" +
              '<div class="dash-form-grid">' +
              acctField("dashNewPass", L("নতুন পাসওয়ার্ড", "New password"), "", "password", "••••••••") +
              acctField("dashNewPass2", L("নতুন পাসওয়ার্ড আবার লিখুন", "Confirm new password"), "", "password", "••••••••") +
              "</div>" +
              '<p class="acct-note">' + L("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।", "The password must be at least 6 characters.") + "</p>" +
              '<div class="acct-actions"><button type="button" class="btn btn-primary" id="dashChangePassBtn">' + L("পাসওয়ার্ড সেট করুন", "Set password") + "</button></div>";
          } else {
            html += '<p class="acct-note">' + L("আপনি Google দিয়ে সাইন ইন করেছেন, তাই এই অ্যাকাউন্টে আলাদা কোনো পাসওয়ার্ড নেই। Google অ্যাকাউন্টের পাসওয়ার্ড বদলাতে Google-এর সেটিংস ব্যবহার করুন। চাইলে ইমেইলে পাসওয়ার্ড সেট করার লিংকও পাঠাতে পারি।",
              "You signed in with Google, so this account has no separate password. Change your Google password in your Google settings. If you like, we can also email you a link to set a password for this account.") + "</p>" +
              '<div class="acct-actions"><button type="button" class="btn btn-outline" id="dashResetLinkBtn">' + L("ইমেইলে পাসওয়ার্ড সেট করার লিংক পাঠান", "Email me a password set-up link") + "</button></div>";
          }
        } else {
          html += '<div class="dash-form-grid">' +
            acctField("dashNewPass", L("নতুন পাসওয়ার্ড", "New password"), "", "password", "••••••••") +
            acctField("dashNewPass2", L("নতুন পাসওয়ার্ড আবার লিখুন", "Confirm new password"), "", "password", "••••••••") +
            "</div>" +
            '<p class="acct-note">' + L("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।", "The password must be at least 6 characters.") + "</p>" +
            '<div class="acct-actions"><button type="button" class="btn btn-primary" id="dashChangePassBtn">' + L("পাসওয়ার্ড পরিবর্তন করুন", "Change password") + "</button></div>";
        }
        html += "</section>" +
          '<section class="dash-card dash-signout-card"><div><strong>' + L("সাইন আউট", "Sign out") + "</strong>" +
          '<p class="acct-note">' + L("সাইন আউট করলেও অতিথি হিসেবে অর্ডার করতে পারবেন।", "You can still order as a guest after signing out.") + "</p></div>" +
          '<button type="button" class="btn btn-outline dash-signout-btn js-acct-signout">' + acctIcon("logout") + L("সাইন আউট করুন", "Sign out") + "</button></section>";
        return html;
      }
      function dashMoreHTML(){
        return '<section class="dash-card"><div class="dash-card-head"><h3>' + L("আরও অপশন", "More options") + "</h3></div>" +
          '<div class="dash-more-list">' + dashMenu().map(function(item){
            return '<button type="button" class="dash-more-item' + (acctTab === item[0] ? " on" : "") + '" data-acct-tab="' + item[0] + '">' +
              '<span class="dash-more-ic">' + acctIcon(item[1]) + '</span><span class="dash-more-lab">' + item[2] + "</span>" +
              dashBadgeHTML(item) + '<span class="dash-more-chev">' + acctIcon("chev") + "</span></button>";
          }).join("") +
          "</div>" +
          '<button type="button" class="dash-more-item is-signout js-acct-signout">' +
            '<span class="dash-more-ic">' + acctIcon("logout") + '</span><span class="dash-more-lab">' + L("সাইন আউট", "Sign Out") + "</span></button>" +
          "</section>";
      }
      function dashSectionHTML(pd, initial){
        if (acctTab === "orders")
          return '<section class="dash-card"><div class="dash-card-head"><h3>' + L("আমার অর্ডার ও হিস্ট্রি", "My Orders & History") +
            (custOrders.length ? ' <span class="dash-count-pill">' + bnDigits(custOrders.length) + "</span>" : "") + "</h3></div>" +
            acctOrdersHTML() + "</section>";
        if (acctTab === "addresses") return addressBookHTML();
        if (acctTab === "profile") return dashProfileHTML(pd, initial);
        if (acctTab === "track") return dashTrackHTML(pd);
        if (acctTab === "reviews") return dashReviewsHTML();
        if (acctTab === "wishlist")
          return '<section class="dash-card"><div class="dash-card-head"><h3>' + L("উইশলিস্ট ও সেভ করা পণ্য", "Wishlist & Saved Items") + "</h3></div>" + acctWishHTML() + "</section>";
        if (acctTab === "cart")
          return '<section class="dash-card"><div class="dash-card-head"><h3>' + L("আমার কার্ট", "My Cart") + "</h3></div>" + acctCartHTML() + "</section>";
        if (acctTab === "settings") return dashSettingsHTML(pd);
        if (acctTab === "more") return dashMoreHTML();
        acctTab = "dashboard";
        return dashHomeHTML(pd, initial);
      }
      function renderAccount(){
        var body = document.getElementById("accountBody");
        var title = document.getElementById("accountTitle");
        var drawer = document.getElementById("accountDrawer");
        if (!body) return;
        if (title) title.textContent = L("আমার অ্যাকাউন্ট", "My Account");
        var msg = custMsg ? '<p class="acct-msg show ' + custMsg.kind + '" role="status">' + esc(custMsg.text) + "</p>" : "";
        if (!custUser){
          if (drawer) drawer.classList.remove("dash");
          var signup = custMode === "signup";
          var phoneTab = custAuthTab === "phone";
          body.innerHTML = msg +
            '<div class="acct-welcome"><span class="acct-welcome-ic">' + acctIcon("user") + "</span>" +
              "<strong>" + L("স্বাগতম!", "Welcome!") + "</strong>" +
              "<p>" + L("অ্যাকাউন্ট থাকলে আপনার অর্ডার, কার্ট আর উইশলিস্ট এক জায়গায় পাবেন, আর নাম-ঠিকানা সেভ থাকায় চেকআউট হবে দ্রুত। অ্যাকাউন্ট ছাড়াও অতিথি হিসেবে অর্ডার করা যাবে।",
                "With an account your orders, cart and wishlist live in one place, and saved details make checkout faster. Guest checkout always works too.") + "</p></div>" +
            '<button type="button" class="acct-google" id="custGoogleBtn">' + L("Google দিয়ে চালিয়ে যান", "Continue with Google") + "</button>" +
            '<div class="acct-or">' + L("অথবা", "or") + "</div>" +
            '<div class="dash-auth-tabs" role="tablist">' +
              '<button type="button" role="tab" aria-selected="' + !phoneTab + '" class="dash-auth-tab' + (!phoneTab ? " on" : "") + '" data-auth-tab="email">' + acctIcon("mail") + L("ইমেইল", "Email") + "</button>" +
              '<button type="button" role="tab" aria-selected="' + phoneTab + '" class="dash-auth-tab' + (phoneTab ? " on" : "") + '" data-auth-tab="phone">' + acctIcon("phone") + L("মোবাইল নম্বর", "Phone") + "</button>" +
            "</div>" +
            (phoneTab
              ? (CUST_SMS_OTP ? '<div class="dash-auth-tabs" role="tablist">' +
                  '<button type="button" role="tab" aria-selected="' + (custPhoneMode !== "otp") + '" class="dash-auth-tab' + (custPhoneMode !== "otp" ? " on" : "") + '" data-phone-mode="password">' + L("পাসওয়ার্ড দিয়ে সাইন ইন", "Password") + "</button>" +
                  '<button type="button" role="tab" aria-selected="' + (custPhoneMode === "otp") + '" class="dash-auth-tab' + (custPhoneMode === "otp" ? " on" : "") + '" data-phone-mode="otp">' + L("SMS OTP কোড", "SMS OTP code") + "</button>" +
                "</div>" : "") +
                acctField("custPhoneAuth", L("মোবাইল নম্বর", "Mobile number"), custOtpPhone, "tel", "01XXXXXXXXX", 'autocomplete="tel" inputmode="tel"') +
                (custPhoneMode === "otp"
                  ? (custOtpSent
                    ? acctField("custOtp", L("SMS-এ পাঠানো ৬ সংখ্যার কোড", "6-digit code sent by SMS"), "", "text", "123456",
                        'inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*"') +
                      '<div class="acct-actions"><button type="button" class="btn btn-primary" id="custOtpVerifyBtn"' + (custBusy ? " disabled" : "") + ">" +
                        (custBusy ? L("অপেক্ষা করুন…", "Please wait…") : L("কোড যাচাই করে সাইন ইন করুন", "Verify code & sign in")) + "</button></div>" +
                      '<div style="display:flex;gap:1rem;flex-wrap:wrap;margin-top:.4rem">' +
                        '<button type="button" class="acct-link" id="custOtpResendBtn">' + L("কোড আবার পাঠান", "Resend code") + "</button>" +
                        '<button type="button" class="acct-link" id="custOtpChangeBtn">' + L("নম্বর বদলান", "Change number") + "</button>" +
                      "</div>"
                    : '<p class="acct-note">' + L("নতুন অ্যাকাউন্ট খুলতে বা পাসওয়ার্ড ভুলে গেলে OTP কোড ব্যবহার করুন। OTP শুধু একবারই লাগবে — এরপর পাসওয়ার্ড সেট করলেই মোবাইল নম্বর + পাসওয়ার্ডে সাইন ইন হবে।",
                        "Use an OTP code to open a new account or if you forgot your password. OTP is needed only once — after that, set a password and sign in with mobile number + password.") + "</p>" +
                      '<div class="acct-actions"><button type="button" class="btn btn-primary" id="custOtpSendBtn"' + (custBusy ? " disabled" : "") + ">" +
                        (custBusy ? L("অপেক্ষা করুন…", "Please wait…") : L("SMS কোড পাঠান", "Send SMS code")) + "</button></div>")
                  : acctField("custPhonePass", L("পাসওয়ার্ড", "Password"), "", "password", "••••••••", 'autocomplete="current-password"') +
                    '<div class="acct-actions"><button type="button" class="btn btn-primary" id="custPhonePassBtn"' + (custBusy ? " disabled" : "") + ">" +
                      (custBusy ? L("অপেক্ষা করুন…", "Please wait…") : L("সাইন ইন করুন", "Sign in")) + "</button></div>" +
                    (CUST_SMS_OTP ? '<div style="margin-top:.4rem"><button type="button" class="acct-link" data-phone-mode="otp">' +
                      L("নতুন অ্যাকাউন্ট / পাসওয়ার্ড ভুলে গেছেন? OTP কোড দিয়ে সাইন ইন করুন", "New account / forgot password? Sign in with an OTP code") + "</button></div>" : ""))
              : acctField("custEmail", L("ইমেইল", "Email"), "", "email", "you@example.com") +
                (signup ? acctField("custPhone", L("মোবাইল নম্বর", "Mobile number"), "", "tel", "01XXXXXXXXX") : "") +
                acctField("custPass", L("পাসওয়ার্ড", "Password"), "", "password", "••••••••") +
                (signup ? acctField("custPass2", L("পাসওয়ার্ড আবার লিখুন", "Confirm password"), "", "password", "••••••••") : "") +
                '<div class="acct-actions"><button type="button" class="btn btn-primary" id="custAuthBtn"' + (custBusy ? " disabled" : "") + ">" +
                  (custBusy ? L("অপেক্ষা করুন…", "Please wait…") : signup ? L("অ্যাকাউন্ট তৈরি করুন", "Create account") : L("সাইন ইন করুন", "Sign in")) + "</button></div>" +
                '<div style="display:flex;gap:1rem;flex-wrap:wrap;margin-top:.4rem">' +
                  '<button type="button" class="acct-link" id="custModeBtn">' + (signup ? L("আগে থেকেই অ্যাকাউন্ট আছে? সাইন ইন করুন", "Already have an account? Sign in") : L("নতুন? অ্যাকাউন্ট তৈরি করুন", "New here? Create an account")) + "</button>" +
                  (signup ? "" : '<button type="button" class="acct-link" id="custForgotBtn">' + L("পাসওয়ার্ড ভুলে গেছেন?", "Forgot password?") + "</button>") +
                "</div>");
          document.getElementById("custGoogleBtn").addEventListener("click", custGoogleLogin);
          body.querySelectorAll("[data-auth-tab]").forEach(function(btn){
            btn.addEventListener("click", function(){
              custAuthTab = btn.getAttribute("data-auth-tab"); custMsg = null; renderAccount();
            });
          });
          if (phoneTab){
            body.querySelectorAll("[data-phone-mode]").forEach(function(btn){
              btn.addEventListener("click", function(){
                var phEl = document.getElementById("custPhoneAuth");
                if (phEl && normalizePhone(phEl.value)) custOtpPhone = normalizePhone(phEl.value);
                custPhoneMode = btn.getAttribute("data-phone-mode");
                custMsg = null; renderAccount();
              });
            });
            var passBtn = document.getElementById("custPhonePassBtn");
            if (passBtn) passBtn.addEventListener("click", custPhonePasswordLogin);
            var sendBtn = document.getElementById("custOtpSendBtn");
            if (sendBtn) sendBtn.addEventListener("click", custPhoneSendOtp);
            var resendBtn = document.getElementById("custOtpResendBtn");
            if (resendBtn) resendBtn.addEventListener("click", custPhoneSendOtp);
            var verifyBtn = document.getElementById("custOtpVerifyBtn");
            if (verifyBtn) verifyBtn.addEventListener("click", custPhoneVerifyOtp);
            var changeBtn = document.getElementById("custOtpChangeBtn");
            if (changeBtn) changeBtn.addEventListener("click", function(){
              custOtpSent = false; custOtpPersistPending(); custMsg = null; renderAccount();
              var ph = document.getElementById("custPhoneAuth"); if (ph) ph.focus();
            });
            paintCustOtpCooldown();
            if (custOtpFocus){
              custOtpFocus = false;
              var codeFocus = document.getElementById("custOtp");
              if (codeFocus) codeFocus.focus();
            }
            ["custPhoneAuth", "custOtp", "custPhonePass"].forEach(function(id){
              var el = document.getElementById(id);
              if (el) el.addEventListener("keydown", function(e){
                if (e.key !== "Enter") return;
                if (id === "custOtp") custPhoneVerifyOtp();
                else if (id === "custPhonePass") custPhonePasswordLogin();
                else if (custPhoneMode === "otp"){
                  if (custOtpSent){ var c = document.getElementById("custOtp"); if (c) c.focus(); }
                  else custPhoneSendOtp();
                } else custPhonePasswordLogin();
              });
            });
          } else {
            document.getElementById("custAuthBtn").addEventListener("click", custEmailAuth);
            document.getElementById("custModeBtn").addEventListener("click", function(){
              custMode = custMode === "signup" ? "signin" : "signup"; custMsg = null; renderAccount();
            });
            var fg = document.getElementById("custForgotBtn");
            if (fg) fg.addEventListener("click", custForgot);
            ["custEmail", "custPhone", "custPass", "custPass2"].forEach(function(id){
              var el = document.getElementById(id);
              if (el) el.addEventListener("keydown", function(e){ if (e.key === "Enter") custEmailAuth(); });
            });
          }
          return;
        }
        if (custSetPassPrompt){
          if (drawer) drawer.classList.remove("dash");
          body.innerHTML = msg +
            '<div class="acct-welcome"><span class="acct-welcome-ic">' + acctIcon("user") + "</span>" +
              "<strong>" + L("স্বাগতম ✓ এখন একটি পাসওয়ার্ড সেট করুন", "Welcome ✓ Now set a password") + "</strong>" +
              "<p>" + L("OTP শুধু এই একবারই লাগল। পাসওয়ার্ড সেট করে রাখলে পরেরবার মোবাইল নম্বর + পাসওয়ার্ড দিয়েই সাইন ইন হবে — আর OTP কোড লাগবে না।",
                "OTP was needed only this once. Set a password and next time you sign in with mobile number + password — no OTP code needed.") + "</p></div>" +
            acctField("custSetPass", L("নতুন পাসওয়ার্ড", "New password"), "", "password", "••••••••", 'autocomplete="new-password"') +
            acctField("custSetPass2", L("পাসওয়ার্ড আবার লিখুন", "Confirm password"), "", "password", "••••••••", 'autocomplete="new-password"') +
            '<p class="acct-note">' + L("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।", "The password must be at least 6 characters.") + "</p>" +
            '<div class="acct-actions"><button type="button" class="btn btn-primary" id="custSetPassBtn">' +
              L("পাসওয়ার্ড সেট করুন", "Set password") + "</button></div>" +
            '<div style="margin-top:.4rem"><button type="button" class="acct-link" id="custSetPassSkipBtn">' +
              L("পরে করব — আপাতত অ্যাকাউন্টে যান", "Later — go to my account") + "</button></div>";
          document.getElementById("custSetPassBtn").addEventListener("click", custSetPasswordFromOtp);
          document.getElementById("custSetPassSkipBtn").addEventListener("click", function(){
            custSetPassPrompt = false; custMsg = null; renderAccount();
          });
          ["custSetPass", "custSetPass2"].forEach(function(id){
            var el = document.getElementById(id);
            if (el) el.addEventListener("keydown", function(e){
              if (e.key === "Enter") custSetPasswordFromOtp();
            });
          });
          return;
        }
        if (drawer) drawer.classList.add("dash");
        var pd = acctProfileData();
        var initial = (custDisplayName() || "V").trim().charAt(0).toUpperCase();
        var menu = dashMenu();
        var mobileTabs = [
          ["dashboard", "home", L("হোম", "Home")],
          ["orders", "box", L("অর্ডার", "Orders")],
          ["track", "track", L("ট্র্যাক", "Track")],
          ["addresses", "pin", L("ঠিকানা", "Addresses")],
          ["more", "more", L("আরও", "More")]
        ];
        var mobileActive = ["dashboard", "orders", "track", "addresses"].indexOf(acctTab) > -1 ? acctTab : "more";
        body.innerHTML =
          '<div class="dash-shell">' +
            '<aside class="dash-sidebar">' +
              '<div class="dash-brand"><img src="assets/vb-logo.png" alt="Viral Bazar" /><span class="dash-brand-text"><strong>Viral Bazar</strong><span>' + L("আমার অ্যাকাউন্ট", "My Account") + "</span></span></div>" +
              '<nav class="dash-menu" aria-label="' + L("অ্যাকাউন্ট মেনু", "Account menu") + '">' +
                menu.map(function(item){
                  return '<button type="button" class="dash-menu-item' + (acctTab === item[0] ? " on" : "") + '" data-acct-tab="' + item[0] + '" aria-current="' + (acctTab === item[0]) + '">' +
                    '<span class="dash-menu-ic">' + acctIcon(item[1]) + '</span><span class="dash-menu-lab">' + item[2] + "</span>" + dashBadgeHTML(item) + "</button>";
                }).join("") +
              "</nav>" +
              '<button type="button" class="dash-menu-item is-signout js-acct-signout">' +
                '<span class="dash-menu-ic">' + acctIcon("logout") + '</span><span class="dash-menu-lab">' + L("সাইন আউট", "Sign Out") + "</span></button>" +
            "</aside>" +
            '<div class="dash-content">' +
              '<div class="dash-sticky">' +
              '<div class="dash-topbar">' +
                '<div class="dash-heading"><p class="dash-heading-eyebrow">' + L("আমার অ্যাকাউন্ট", "My Account") + "</p><h2>" +
                  esc((menu.filter(function(m){ return m[0] === acctTab; })[0] || [null, null, L("আরও অপশন", "More options")])[2]) + "</h2></div>" +
                '<span class="dash-top-actions">' +
                  '<button type="button" class="dash-top-btn" data-acct-shop>' + acctIcon("home") + "<span>" + L("দোকানে ফিরুন", "Back to shop") + "</span></button>" +
                  '<button type="button" class="dash-top-btn is-icon" id="dashCloseBtn" aria-label="' + L("বন্ধ করুন", "Close") + '">' + acctIcon("x") + "</button>" +
                "</span>" +
              "</div>" +
              '<button type="button" class="dash-mobile-profile" data-acct-tab="profile">' +
                '<span class="acct-ava dash-ava-sm">' + esc(initial) + "</span>" +
                '<span class="dash-mobile-profile-info"><strong>' + esc(custDisplayName()) + "</strong><span>" +
                  esc([pd.phone, custUser.email || ""].filter(Boolean).join(" · ")) + "</span></span>" +
                '<span class="dash-mobile-profile-chev">' + acctIcon("chev") + "</span></button>" +
              '<div class="dash-mobile-tabs" role="tablist">' + mobileTabs.map(function(t){
                return '<button type="button" role="tab" aria-selected="' + (mobileActive === t[0]) + '" class="dash-mobile-tab' + (mobileActive === t[0] ? " on" : "") + '" data-acct-tab="' + t[0] + '">' + acctIcon(t[1]) + "<span>" + t[2] + "</span></button>";
              }).join("") + "</div>" +
              "</div>" +
              msg +
              '<div class="dash-panel">' + dashSectionHTML(pd, initial) + "</div>" +
            "</div>" +
          "</div>";
        body.querySelectorAll("[data-acct-tab]").forEach(function(btn){
          btn.addEventListener("click", function(){
            var tab = btn.getAttribute("data-acct-tab");
            if (acctTab === tab) return;
            acctTab = tab; custMsg = null;
            renderAccount();
            var main = body.querySelector(".dash-content");
            if (main) main.scrollTop = 0;
          });
        });
        body.querySelectorAll("[data-acct-shop]").forEach(function(btn){
          btn.addEventListener("click", function(){
            closeAccount();
            var prod = document.getElementById("products");
            if (prod) prod.scrollIntoView({ behavior: "smooth" });
          });
        });
        body.querySelectorAll("[data-acct-add-addr]").forEach(function(btn){
          btn.addEventListener("click", function(){
            acctTab = "addresses"; acctAddrFormOpen = true; acctEditAddrId = null; renderAccount();
          });
        });
        body.querySelectorAll(".js-acct-signout").forEach(function(btn){
          btn.addEventListener("click", custSignOut);
        });
        var dashClose = document.getElementById("dashCloseBtn");
        if (dashClose) dashClose.addEventListener("click", closeAccount);
        var saveBtn = document.getElementById("custSaveProfileBtn");
        if (saveBtn) saveBtn.addEventListener("click", custSaveProfile);
        var coBtn = document.getElementById("acctCheckoutBtn");
        if (coBtn) coBtn.addEventListener("click", function(){
          if (!cartItems.length) return;
          if (checkoutItems) exitBuyNow();
          closeAccount(); openCart(); showStep(2);
        });
        body.querySelectorAll("[data-acct-dec]").forEach(function(btn){
          btn.addEventListener("click", function(){
            var i = parseInt(btn.getAttribute("data-acct-dec"), 10);
            if (cartItems[i]) setQtyAt(i, cartItems[i].qty - 1);
          });
        });
        body.querySelectorAll("[data-acct-inc]").forEach(function(btn){
          btn.addEventListener("click", function(){
            var i = parseInt(btn.getAttribute("data-acct-inc"), 10);
            if (cartItems[i]) setQtyAt(i, cartItems[i].qty + 1);
          });
        });
        body.querySelectorAll("[data-acct-rm]").forEach(function(btn){
          btn.addEventListener("click", function(){ setQtyAt(parseInt(btn.getAttribute("data-acct-rm"), 10), 0); });
        });
        body.querySelectorAll("[data-acct-wadd]").forEach(function(btn){
          btn.addEventListener("click", function(){ if (!btn.disabled) addToCart(btn.getAttribute("data-acct-wadd")); });
        });
        body.querySelectorAll("[data-acct-wrm]").forEach(function(btn){
          btn.addEventListener("click", function(){ toggleWish(btn.getAttribute("data-acct-wrm")); });
        });
        body.querySelectorAll("[data-acct-track]").forEach(function(btn){
          btn.addEventListener("click", function(){
            var o = custOrders[parseInt(btn.getAttribute("data-acct-track"), 10)];
            if (!o) return;
            var phone = normalizePhone(o.customer_phone || o.phone || (o.customer && o.customer.phone) || acctProfileData().phone || "");
            document.getElementById("tOrderId").value = String(o.order_code || o.id || "");
            document.getElementById("tPhone").value = phone;
            openTrack();
            if (validPhone(phone)) doTrack();
          });
        });
        body.querySelectorAll("[data-acct-invoice]").forEach(function(btn){
          btn.addEventListener("click", function(){
            var o = custOrders[parseInt(btn.getAttribute("data-acct-invoice"), 10)];
            if (o) openInvoice(o);
          });
        });
        var dashTrackBtn = document.getElementById("dashTrackBtn");
        if (dashTrackBtn) dashTrackBtn.addEventListener("click", function(){
          var oidEl = document.getElementById("dashTrackId"), phEl = document.getElementById("dashTrackPhone");
          var oid = oidEl ? oidEl.value.trim() : "", phone = normalizePhone(phEl ? phEl.value : "");
          if (!oid){ if (oidEl) oidEl.focus(); showToast(L("আগে অর্ডার আইডি লিখুন।", "Enter the order ID first.")); return; }
          if (!validPhone(phone)){ if (phEl) phEl.focus(); showToast(s("err_phone")); return; }
          document.getElementById("tOrderId").value = oid;
          document.getElementById("tPhone").value = phone;
          openTrack();
          doTrack();
        });
        ["dashTrackId", "dashTrackPhone"].forEach(function(id){
          var el = document.getElementById(id);
          if (el) el.addEventListener("keydown", function(e){
            if (e.key === "Enter" && dashTrackBtn) dashTrackBtn.click();
          });
        });
        var reviewBtn = document.getElementById("dashWriteReviewBtn");
        if (reviewBtn) reviewBtn.addEventListener("click", function(){
          closeAccount();
          var sec = document.getElementById("realReviews");
          if (sec) sec.scrollIntoView({ behavior: "smooth" });
          var nameEl = document.getElementById("rrName");
          if (nameEl && !nameEl.value) nameEl.value = acctProfileData().name || "";
        });
        var phoneSaveBtn = document.getElementById("dashSavePhoneBtn");
        if (phoneSaveBtn) phoneSaveBtn.addEventListener("click", custSavePhone);
        var changePassBtn = document.getElementById("dashChangePassBtn");
        if (changePassBtn) changePassBtn.addEventListener("click", custChangePassword);
        var resetBtn = document.getElementById("dashResetLinkBtn");
        if (resetBtn) resetBtn.addEventListener("click", custSendResetLink);
        bindAcctLoc("cp");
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
        fill("cPhone", p.phone || md.phone || custPhoneDisplay() || "");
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
          if (d && d.classList.contains("show")){
            /* Never wipe a form the customer is typing in. */
            var ae = document.activeElement;
            if (ae && d.contains(ae) && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)) syncAccountLive();
            else renderAccount();
          }
        }).catch(function(){});
      }
      function fetchCustProfile(){
        var cached = lsGet("vb_cust_profile", null);
        /* Match the cached profile to THIS account by id (phone-only
           accounts have no email, and a blank-email match could leak
           the previous account's profile on a shared device). */
        if (cached && custUser &&
            ((cached.id && custUser.id && cached.id === custUser.id) ||
             (cached.email && custUser.email && cached.email === custUser.email)))
          custProfile = cached;
        else if (cached && custUser) custProfile = null;
        if (!custUser || !custUser.id) return Promise.resolve();
        return custRest("GET", "customer_profiles?select=*&id=eq." + encodeURIComponent(custUser.id) + "&limit=1")
        .then(function(r){
          if (r.ok && Array.isArray(r.data) && r.data.length) return r.data[0];
          return custRest("GET", "customer_profiles?select=*&user_id=eq." + encodeURIComponent(custUser.id) + "&limit=1")
            .then(function(r2){ return (r2.ok && Array.isArray(r2.data) && r2.data.length) ? r2.data[0] : null; });
        })
        .then(function(row){
          if (row){
            custProfile = Object.assign({}, custProfile || {}, row,
              { id: custUser.id, email: custUser.email || "" });
            lsSet("vb_cust_profile", custProfile);
          }
        })
        .catch(function(){});
      }
      function fetchCustOrders(){
        if (!custUser) return Promise.resolve();
        /* Account-owned orders first (orders.user_id, set server-side
           from the verified token — this is what phone-only accounts
           rely on); the email match stays as a secondary path for
           orders placed as guest with the same email. A query for a
           column the server does not have yet simply returns an
           error and is skipped. */
        var queries = [];
        if (custUser.id){
          queries.push("orders?select=*&user_id=eq." + encodeURIComponent(custUser.id) + "&order=created_at.desc&limit=50");
          queries.push("orders?select=*&customer_id=eq." + encodeURIComponent(custUser.id) + "&order=created_at.desc&limit=50");
        }
        if (custUser.email) queries.push("orders?select=*&customer_email=eq." + encodeURIComponent(custUser.email) + "&order=created_at.desc&limit=50");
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
        vbClearAuthIntent();
        saveCustSession();
        custMsg = null;
        return sbAuth("/auth/v1/user", { user: true, token: custToken }).then(function(r){
          if (r.ok && r.data) custUser = r.data;
          return refreshCustData();
        }).then(function(){ return syncWishCart(); }).then(function(){
          renderAccount(); renderOrders();
          if (openDrawer) openAccount();
        }).catch(function(){ renderAccount(); });
      }
      function custEmailAuth(){
        var email = document.getElementById("custEmail").value.trim().toLowerCase();
        var pass = document.getElementById("custPass").value;
        var signup = custMode === "signup";
        var phone = "";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){
          setCustMsg("err", L("সঠিক ইমেইল ঠিকানা দিন।", "Enter a valid email address.")); return;
        }
        if (signup){
          var phoneEl = document.getElementById("custPhone");
          phone = normalizePhone(phoneEl ? phoneEl.value : "");
          if (!validPhone(phone)){
            setCustMsg("err", L("সঠিক মোবাইল নম্বর দিন (01 দিয়ে শুরু, ১১ সংখ্যা)।", "Enter a valid mobile number (starts with 01, 11 digits).")); return;
          }
        }
        if (!pass || pass.length < 6){
          setCustMsg("err", L("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।", "The password must be at least 6 characters.")); return;
        }
        if (signup){
          var pass2El = document.getElementById("custPass2");
          if (!pass2El || pass2El.value !== pass){
            setCustMsg("err", L("দুইবার দেওয়া পাসওয়ার্ড মেলেনি — দুটো ঘরেই একই পাসওয়ার্ড লিখুন।",
              "The two passwords do not match — type the same password in both fields.")); return;
          }
        }
        custBusy = true; custMsg = null; renderAccount();
        var path = signup ? "/auth/v1/signup" : "/auth/v1/token?grant_type=password";
        var payload = signup ? { email: email, password: pass, data: { phone: phone } }
                             : { email: email, password: pass };
        sbAuth(path, { method: "POST", body: payload }).then(function(r){
          custBusy = false;
          if (r.netErr || r.status === 0){
            setCustMsg("err", L("সার্ভারে পৌঁছানো যায়নি — সংযোগ দেখে আবার চেষ্টা করুন। অতিথি হিসেবে অর্ডার করতে পারবেন।",
              "Could not reach the server — check your connection and try again. You can still order as a guest."));
            return;
          }
          if (r.data && r.data.access_token){
            custToken = r.data.access_token; custRefresh = r.data.refresh_token || null;
            custUser = r.data.user || { email: email };
            if (signup && phone){
              custProfile = Object.assign({}, custProfile || {}, { email: email, phone: phone });
              lsSet("vb_cust_profile", custProfile);
            }
            acctTab = "dashboard";
            showToast(L("স্বাগতম ✓", "Welcome ✓"));
            afterCustSignIn(false).then(function(){ if (signup && phone) custPersistPhone(phone); });
            return;
          }
          if (signup && r.ok){
            custMode = "signin";
            setCustMsg("ok", L("অ্যাকাউন্ট তৈরি হয়েছে — ইমেইলে পাঠানো নিশ্চিতকরণ লিংকে ক্লিক করে তারপর সাইন ইন করুন। আপনার মোবাইল নম্বরটি অ্যাকাউন্টে সেভ করা আছে।",
              "Account created — tap the confirmation link sent to your email, then sign in. Your mobile number is saved with the account."));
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
      /* Phone sign-in via Supabase SMS OTP. The provider is checked
         first: while it is off (no SMS provider configured yet) we say
         so honestly instead of pretending a code was sent. Once an SMS
         provider is enabled in Supabase this same flow works as-is. */
      function custPhoneIntl(phone){ return "+880" + phone.slice(1); }
      function custPhoneSendOtp(){
        custPhoneMode = "otp";
        var el = document.getElementById("custPhoneAuth");
        var phone = normalizePhone(el ? el.value : custOtpPhone);
        if (!validPhone(phone)){
          setCustMsg("err", L("সঠিক মোবাইল নম্বর দিন (01 দিয়ে শুরু, ১১ সংখ্যা)।", "Enter a valid mobile number (starts with 01, 11 digits).")); return;
        }
        var wasSent = custOtpSent && custOtpPhone === phone;
        var left = custOtpCooldownLeft(phone);
        if (left > 0){
          /* Cooldown alone never proves a code was sent: only keep the
             code-entry step if a send already succeeded for this number. */
          custOtpPhone = phone; custOtpSent = wasSent; custOtpPersistPending();
          setCustMsg("err", L("একটু অপেক্ষা করুন — " + bnDigits(left) + " সেকেন্ড পরে আবার কোড পাঠানো যাবে।",
            "Please wait — you can request a new code in " + left + " seconds."));
          return;
        }
        custOtpPhone = phone; custOtpPersistPending();
        custBusy = true; custMsg = null; renderAccount();
        sbAuth("/auth/v1/settings", {}).then(function(r){
          var phoneOn = r.ok && r.data && r.data.external && r.data.external.phone;
          if (!phoneOn){
            custBusy = false; custOtpSent = wasSent;
            setCustMsg("err", L("মোবাইল নম্বর দিয়ে সাইন আপ শীঘ্রই আসছে — SMS পাঠানোর ব্যবস্থা এখনো চালু হয়নি। আপাতত ইমেইল বা Google দিয়ে অ্যাকাউন্ট খুলুন; মোবাইল নম্বরটি অ্যাকাউন্টের তথ্যে সেভ করে রাখতে পারবেন।",
              "Phone sign-up is coming soon — SMS sending is not enabled yet. For now, create your account with email or Google; you can still save your mobile number in your account details."));
            return;
          }
          return sbAuth("/auth/v1/otp", { method: "POST", body: { phone: custPhoneIntl(phone), create_user: true } })
          .then(function(r2){
            custBusy = false;
            if (r2.ok){
              /* Successful send -> code entry + Verify + resend cooldown. */
              custOtpSent = true; custOtpPhone = phone; custOtpFocus = true;
              custOtpCooldownPhone = phone;
              custOtpCooldownUntil = Date.now() + 60000;
              custOtpPersistPending();
              setCustMsg("ok", L("SMS-এ একটি কোড পাঠানো হয়েছে — কোডটি নিচে লিখুন।", "A code was sent by SMS — type it below."));
            } else if (r2.status === 429){
              custOtpSent = wasSent; custOtpPhone = phone;
              custOtpCooldownPhone = phone;
              custOtpCooldownUntil = Date.now() + 60000;
              custOtpPersistPending();
              setCustMsg("err", L("একটু বেশি চেষ্টা হয়ে গেছে — ৬০ সেকেন্ড অপেক্ষা করে আবার কোড পাঠান।",
                "Too many attempts — please wait 60 seconds, then request a new code."));
            } else {
              custOtpSent = wasSent;
              setCustMsg("err", L("SMS কোড পাঠানো যায়নি — নম্বরটি দেখে আবার চেষ্টা করুন, অথবা ইমেইল/Google দিয়ে সাইন ইন করুন।",
                "The SMS code could not be sent — check the number and try again, or sign in with email/Google."));
            }
          });
        }).catch(function(){
          custBusy = false; custOtpSent = wasSent;
          setCustMsg("err", L("সার্ভারে পৌঁছানো যায়নি — সংযোগ দেখে আবার চেষ্টা করুন।", "Could not reach the server — check your connection and try again."));
        });
      }
      /* Returning customers: mobile number + password, no OTP.
         Supabase Auth password grant with phone (signInWithPassword). */
      function custPhonePasswordLogin(){
        var el = document.getElementById("custPhoneAuth");
        var passEl = document.getElementById("custPhonePass");
        var phone = normalizePhone(el ? el.value : custOtpPhone);
        var pass = passEl ? passEl.value : "";
        if (!validPhone(phone)){
          setCustMsg("err", L("সঠিক মোবাইল নম্বর দিন (01 দিয়ে শুরু, ১১ সংখ্যা)।", "Enter a valid mobile number (starts with 01, 11 digits).")); return;
        }
        if (!pass || pass.length < 6){
          setCustMsg("err", L("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে। নতুন হলে ইমেইল বা Google দিয়ে অ্যাকাউন্ট খুলুন।",
            "The password must be at least 6 characters. New here? Create your account with email or Google.")); return;
        }
        custOtpPhone = phone;
        custBusy = true; custMsg = null; renderAccount();
        sbAuth("/auth/v1/token?grant_type=password",
          { method: "POST", body: { phone: custPhoneIntl(phone), password: pass } }).then(function(r){
          custBusy = false;
          if (r.data && r.data.access_token){
            custToken = r.data.access_token; custRefresh = r.data.refresh_token || null;
            custUser = r.data.user || {};
            try {
              localStorage.setItem("vb_last_phone", phone);
              localStorage.setItem("vb_phone_has_password", phone);
            } catch(e){}
            acctTab = "dashboard";
            showToast(L("স্বাগতম ✓", "Welcome ✓"));
            afterCustSignIn(false).then(function(){ custPersistPhone(phone); });
            return;
          }
          if (r.netErr || r.status === 0){
            setCustMsg("err", L("সার্ভারে পৌঁছানো যায়নি — সংযোগ দেখে আবার চেষ্টা করুন। অতিথি হিসেবে অর্ডার করতে পারবেন।",
              "Could not reach the server — check your connection and try again. You can still order as a guest."));
            return;
          }
          setCustMsg("err", L("মোবাইল নম্বর বা পাসওয়ার্ড মেলেনি। নতুন হলে ইমেইল বা Google দিয়ে অ্যাকাউন্ট খুলুন।",
            "Mobile number or password did not match. New here? Create your account with email or Google."));
        }).catch(function(){
          custBusy = false;
          setCustMsg("err", L("সার্ভারে পৌঁছানো যায়নি — সংযোগ দেখে আবার চেষ্টা করুন।", "Could not reach the server — check your connection and try again."));
        });
      }
      /* After OTP verify: set a password once (Supabase Auth
         updateUser({ password }) == PUT /auth/v1/user), so OTP is
         never needed again. Skippable from the prompt. */
      function custSetPasswordFromOtp(){
        var p1El = document.getElementById("custSetPass");
        var p2El = document.getElementById("custSetPass2");
        var p1 = p1El ? p1El.value : "", p2 = p2El ? p2El.value : "";
        if (!p1 || p1.length < 6){
          setCustMsg("err", L("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।", "The password must be at least 6 characters.")); return;
        }
        if (p1 !== p2){
          setCustMsg("err", L("দুইবার দেওয়া পাসওয়ার্ড মেলেনি — দুটো ঘরেই একই পাসওয়ার্ড লিখুন।",
            "The two passwords do not match — type the same password in both fields.")); return;
        }
        var btn = document.getElementById("custSetPassBtn");
        if (btn) btn.disabled = true;
        var phone = custSetPassPhone || custPhoneDisplay();
        sbAuth("/auth/v1/user", { method: "PUT", user: true, token: custToken,
          body: { password: p1, data: { phone: phone, vb_has_password: true } } })
        .then(function(r){
          if (btn) btn.disabled = false;
          if (r.ok){
            if (r.data) custUser = r.data;
            custSetPassPrompt = false;
            try {
              if (phone) localStorage.setItem("vb_last_phone", phone);
              if (phone) localStorage.setItem("vb_phone_has_password", phone);
            } catch(e){}
            setCustMsg("ok", L("পাসওয়ার্ড সেট হয়েছে ✓ পরেরবার মোবাইল নম্বর + পাসওয়ার্ড দিয়েই সাইন ইন হবে, OTP লাগবে না।",
              "Password set ✓ Next time sign in with mobile number + password — no OTP needed."));
          } else {
            setCustMsg("err", L("পাসওয়ার্ড সেট করা যায়নি — আবার চেষ্টা করুন, অথবা “পরে করব” বেছে অ্যাকাউন্টে যান।",
              "The password could not be set — try again, or choose “Later” to go to your account."));
          }
        }).catch(function(){
          if (btn) btn.disabled = false;
          setCustMsg("err", L("সার্ভারে পৌঁছানো যায়নি — সংযোগ দেখে আবার চেষ্টা করুন।", "Could not reach the server — check your connection and try again."));
        });
      }
      function custPhoneVerifyOtp(){
        var codeEl = document.getElementById("custOtp");
        var code = codeEl ? codeEl.value.replace(/[০-৯]/g, function(c){
          return "০১২৩৪৫৬৭৮৯".indexOf(c);
        }).replace(/\D/g, "") : "";
        var phEl = document.getElementById("custPhoneAuth");
        var typedPhone = phEl ? normalizePhone(phEl.value) : custOtpPhone;
        if (typedPhone && custOtpPhone && typedPhone !== custOtpPhone){
          custOtpPhone = typedPhone; custOtpSent = false; custOtpPersistPending();
          setCustMsg("err", L("মোবাইল নম্বর বদলে গেছে — নতুন নম্বরে আবার কোড পাঠান।",
            "The mobile number changed — send a new code to the new number.")); return;
        }
        if (!custOtpPhone || code.length !== 6){
          setCustMsg("err", L("SMS-এ পাঠানো ৬ সংখ্যার কোডটি ঠিকমতো লিখুন।", "Type the 6-digit code sent by SMS correctly.")); return;
        }
        custBusy = true; custMsg = null; renderAccount();
        sbAuth("/auth/v1/verify", { method: "POST",
          body: { phone: custPhoneIntl(custOtpPhone), token: code, type: "sms" } }).then(function(r){
          custBusy = false;
          if (r.data && r.data.access_token){
            custToken = r.data.access_token; custRefresh = r.data.refresh_token || null;
            custUser = r.data.user || {};
            var verifiedPhone = custOtpPhone;
            custOtpSent = false; custOtpCooldownUntil = 0; custOtpCooldownPhone = "";
            /* OTP once, then password: prompt (skippable) right away. */
            custSetPassPrompt = true; custSetPassPhone = verifiedPhone;
            try { localStorage.setItem("vb_last_phone", verifiedPhone); } catch(e){}
            try { sessionStorage.removeItem("vb_otp_pending"); } catch(e){}
            acctTab = "dashboard";
            showToast(L("স্বাগতম ✓", "Welcome ✓"));
            afterCustSignIn(false).then(function(){ custPersistPhone(verifiedPhone); });
            return;
          }
          if (r.status === 429){
            setCustMsg("err", L("একটু বেশি চেষ্টা হয়ে গেছে — কিছুক্ষণ অপেক্ষা করে আবার চেষ্টা করুন।",
              "Too many attempts — please wait a little, then try again."));
            return;
          }
          setCustMsg("err", L("কোডটি মেলেনি বা মেয়াদ শেষ হয়ে গেছে — নতুন কোড পাঠিয়ে আবার চেষ্টা করুন।",
            "The code did not match or has expired — send a new code and try again."));
        });
      }
      function custPersistPhone(phone){
        if (!custUser || !phone) return Promise.resolve(false);
        custProfile = Object.assign({}, custProfile || {},
          { id: custUser.id, email: custUser.email || "", phone: phone });
        lsSet("vb_cust_profile", custProfile);
        if (custUser.user_metadata) custUser.user_metadata.phone = phone;
        prefillCheckoutFromProfile();
        var row = Object.assign({ id: custUser.id, user_id: custUser.id }, custProfile);
        return Promise.all([
          sbAuth("/auth/v1/user", { method: "PUT", user: true, token: custToken, body: { data: { phone: phone } } }).catch(function(){ return { ok: false }; }),
          sbRest("POST", "customer_profiles?on_conflict=id", row, { "Authorization": "Bearer " + custToken, "Prefer": "resolution=merge-duplicates,return=minimal" }).catch(function(){ return { ok: false }; })
        ]).then(function(res){ return res.some(function(r){ return r && r.ok; }); });
      }
      function custSavePhone(){
        var el = document.getElementById("setPhone");
        var phone = normalizePhone(el ? el.value : "");
        if (!validPhone(phone)){
          setCustMsg("err", L("সঠিক মোবাইল নম্বর দিন (01 দিয়ে শুরু, ১১ সংখ্যা)।", "Enter a valid mobile number (starts with 01, 11 digits).")); return;
        }
        custPersistPhone(phone).then(function(saved){
          setCustMsg(saved ? "ok" : "err", saved
            ? L("মোবাইল নম্বর সেভ হয়েছে ✓ চেকআউটে নিজে নিজে বসে যাবে।", "Mobile number saved ✓ It will fill in automatically at checkout.")
            : L("নম্বরটি এই ডিভাইসে সেভ হয়েছে, সার্ভারে পাঠানো যায়নি — সংযোগ ঠিক হলে আবার সেভ করুন।", "Number saved on this device, but could not reach the server — save again when your connection is back."));
        });
      }
      function custChangePassword(){
        var p1 = document.getElementById("dashNewPass").value;
        var p2 = document.getElementById("dashNewPass2").value;
        if (!p1 || p1.length < 6){
          setCustMsg("err", L("নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।", "The new password must be at least 6 characters.")); return;
        }
        if (p1 !== p2){
          setCustMsg("err", L("দুইবার দেওয়া পাসওয়ার্ড মেলেনি — দুটো ঘরেই একই পাসওয়ার্ড লিখুন।",
            "The two passwords do not match — type the same password in both fields.")); return;
        }
        var btn = document.getElementById("dashChangePassBtn");
        if (btn) btn.disabled = true;
        sbAuth("/auth/v1/user", { method: "PUT", user: true, token: custToken, body: { password: p1 } })
        .then(function(r){
          if (btn) btn.disabled = false;
          if (r.ok){
            try {
              var cp = custPhoneDisplay();
              if (/^01\d{9}$/.test(cp)){
                localStorage.setItem("vb_last_phone", cp);
                localStorage.setItem("vb_phone_has_password", cp);
              }
            } catch(e){}
            setCustMsg("ok", L("পাসওয়ার্ড সেট হয়েছে ✓ পরেরবার মোবাইল নম্বর + পাসওয়ার্ড দিয়ে সাইন ইন করুন, OTP লাগবে না।",
            "Password set ✓ Next time sign in with mobile number + password — no OTP needed."));
          } else setCustMsg("err", L("পাসওয়ার্ড পরিবর্তন করা যায়নি — আবার সাইন ইন করে চেষ্টা করুন।",
            "The password could not be changed — sign in again and retry."));
        }).catch(function(){
          if (btn) btn.disabled = false;
          setCustMsg("err", L("সার্ভারে পৌঁছানো যায়নি — সংযোগ দেখে আবার চেষ্টা করুন।", "Could not reach the server — check your connection and try again."));
        });
      }
      function custSendResetLink(){
        if (!custUser || !custUser.email) return;
        vbSetAuthIntent("customer");
        var redirect = window.location.href.split("#")[0].split("?")[0];
        sbAuth("/auth/v1/recover", { method: "POST", body: { email: custUser.email, redirect_to: redirect } }).then(function(r){
          if (r.ok) setCustMsg("ok", L("পাসওয়ার্ড সেট করার লিংক ইমেইলে পাঠানো হয়েছে — ইনবক্স ও Spam ফোল্ডার দেখুন।", "Password set-up link sent — check your inbox and Spam folder."));
          else setCustMsg("err", L("লিংক পাঠানো যায়নি — কিছুক্ষণ পরে আবার চেষ্টা করুন।", "Could not send the link — please try again shortly."));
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
          vbSetAuthIntent("customer");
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
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){
          setCustMsg("err", L("আগে উপরের ঘরে আপনার ইমেইলটি লিখুন।", "Type your email in the field above first.")); return;
        }
        vbSetAuthIntent("customer");
        var redirect = window.location.href.split("#")[0].split("?")[0];
        sbAuth("/auth/v1/recover", { method: "POST", body: { email: email, redirect_to: redirect } }).then(function(r){
          if (r.ok) setCustMsg("ok", L("পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে — ইনবক্স ও Spam ফোল্ডার দেখুন।", "Password reset link sent — check your inbox and Spam folder."));
          else setCustMsg("err", L("রিসেট লিংক পাঠানো যায়নি — ইমেইলটি ঠিক আছে কিনা দেখুন।", "Could not send the reset link — check the email address."));
        });
      }
      function custSaveProfile(){
        if (!custUser) return;
        var distSearch = document.getElementById("cpDistrictSearch");
        if (distSearch && distSearch.value.trim() && !document.getElementById("cpDistrict").value){
          showToast(s("err_district"));
          distSearch.focus(); paintAcctLocList("cp", "district");
          return;
        }
        var profile = {
          id: custUser.id,
          email: custUser.email || "",
          name: document.getElementById("cpName").value.trim(),
          phone: normalizePhone(document.getElementById("cpPhone").value),
          district: document.getElementById("cpDistrict").value,
          area: acctAreaValue("cp"),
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
        acctTab = "dashboard"; custOtpSent = false; custSetPassPrompt = false; custPhoneMode = "password";
        try {
          var lo = localStorage.getItem("vb_last_phone") || "";
          custOtpPhone = /^01\d{9}$/.test(lo) ? lo : "";
        } catch(e){ custOtpPhone = ""; }
        /* Local cart/wishlist stay on this device (guest shopping
           continues); the server copy stays on the account for the
           next sign-in. Only this session's sync bookkeeping goes. */
        vbSyncKnownWish = {}; vbPendingCart = [];
        if (vbSyncTimer){ clearTimeout(vbSyncTimer); vbSyncTimer = null; }
        try { sessionStorage.removeItem("vb_otp_pending"); } catch(e){}
        acctAddrFormOpen = false; acctEditAddrId = null;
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
          if (r.ok && r.data){
            custUser = r.data; scheduleCustRefresh();
            refreshCustData().then(function(){ return syncWishCart(); })
              .then(function(){ renderOrders(); });
            return;
          }
          if (!custRefresh) throw new Error("expired");
          return sbAuth("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: custRefresh } })
            .then(function(r2){
              if (!r2.data || !r2.data.access_token) throw new Error("expired");
              custToken = r2.data.access_token; custRefresh = r2.data.refresh_token || custRefresh;
              custUser = r2.data.user || null;
              saveCustSession();
              return refreshCustData().then(function(){ return syncWishCart(); })
                .then(function(){ renderOrders(); });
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
        seoSetMeta('meta[property="og:image"]', VB_SITE_URL + "assets/hero-editorial.webp");
        seoSetMeta('meta[property="og:type"]', "website");
        seoSetMeta('meta[name="twitter:title"]', document.title);
        seoSetMeta('meta[name="twitter:description"]', desc);
        seoSetMeta('meta[name="twitter:image"]', VB_SITE_URL + "assets/hero-editorial.webp");
        var can = document.querySelector('link[rel="canonical"]');
        if (can) can.setAttribute("href", VB_SITE_URL);
        var ld = document.getElementById("vbProductLd");
        if (ld) ld.remove();
      }
      function seoSetProduct(pr){
        if (!pr) return;
        var name = pname(pr), desc = pdesc(pr) || name;
        var img = seoAbsUrl(productImages(pr)[0] || productFullImage(pr) || "assets/hero-editorial.webp");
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
        return false; /* server-confirmed profile only — never email/local flags */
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

