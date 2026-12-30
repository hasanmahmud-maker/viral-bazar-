/* ============================================================
   Viral Bazar — 24-phone-otp.js
   Mobile OTP popup shown when the order server answers
   PHONE_OTP_REQUIRED. The code is sent and checked by the
   sms-send Edge Function (Bulk SMS Dhaka). A number is verified
   once; the database checks that before accepting an order.
   On/off: shop_settings.require_phone_otp.
   ============================================================ */
      function vbOtpPhone(raw){
        var d = String(raw || "").replace(/[০-৯]/g, function(c){ return "০১২৩৪৫৬৭৮৯".indexOf(c); }).replace(/\D/g, "");
        if (d.indexOf("880") === 0) d = d.slice(2);
        return d;
      }
      function vbOtpCall(body){
        return fetch(osBase() + "/sms-send", { method: "POST", headers: osHeaders(), body: JSON.stringify(body) })
          .then(function(r){
            return r.json().catch(function(){ return {}; }).then(function(j){ return { ok: r.ok && j.success, status: r.status, data: j }; });
          })
          .catch(function(){ return { ok: false, status: 0, data: {} }; });
      }
      function vbOtpError(r, sending){
        var msg = String((r.data && r.data.error) || "");
        if (r.status === 0) return L("সংযোগ পাওয়া যাচ্ছে না — ইন্টারনেট দেখে আবার চেষ্টা করুন।", "No connection — check your internet and try again.");
        if (/daily/i.test(msg)) return L("এই নাম্বারে আজকের সব কোড শেষ। আগামীকাল চেষ্টা করুন বা WhatsApp-এ অর্ডার করুন।", "Daily code limit reached. Try tomorrow or order on WhatsApp.");
        if (r.status === 429) return L("একটু অপেক্ষা করে আবার চেষ্টা করুন।", "Please wait a little and try again.");
        return sending
          ? L("কোড পাঠানো যায়নি। আবার চেষ্টা করুন বা WhatsApp-এ অর্ডার করুন।", "Could not send the code. Try again or order on WhatsApp.")
          : L("কোডটি ভুল বা মেয়াদ শেষ।", "The code is wrong or has expired.");
      }
      function vbPhoneOtp(rawPhone, onVerified){
        if (document.getElementById("vbOtp")) return;
        var phone = vbOtpPhone(rawPhone), timer = null, busy = false;
        var wrap = document.createElement("div");
        wrap.id = "vbOtp";
        wrap.setAttribute("role", "dialog");
        wrap.setAttribute("aria-modal", "true");
        wrap.setAttribute("aria-labelledby", "vbOtpTitle");
        wrap.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:rgba(10,10,10,.55);display:flex;align-items:center;justify-content:center;padding:1rem";
        var btn = "display:block;width:100%;border:0;cursor:pointer;padding:.85rem;font-weight:600;font-size:14px;";
        wrap.innerHTML =
          '<div style="background:#faf8f5;color:#1a1a1a;width:100%;max-width:22rem;border-radius:14px;padding:1.4rem;text-align:center">' +
          '<h2 id="vbOtpTitle" style="font-size:1.15rem;font-weight:700;margin:0 0 .4rem"></h2>' +
          '<p id="vbOtpInfo" style="font-size:13px;line-height:1.6;margin:0 0 1rem"></p>' +
          '<input id="vbOtpCode" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" style="width:100%;text-align:center;font-size:22px;letter-spacing:.5em;padding:.6rem;border:1px solid #cfc8bf;border-radius:8px;background:#fff;color:#1a1a1a">' +
          '<p id="vbOtpMsg" role="alert" style="font-size:12.5px;min-height:1.4em;margin:.5rem 0;color:#b3261e"></p>' +
          '<button type="button" id="vbOtpOk" style="' + btn + 'background:#1a1a1a;color:#faf8f5;border-radius:8px"></button>' +
          '<button type="button" id="vbOtpResend" style="' + btn + 'background:none;color:#1a1a1a;margin-top:.3rem"></button>' +
          '<button type="button" id="vbOtpClose" style="' + btn + 'background:none;color:#7a6e68;padding:.4rem"></button></div>';
        document.body.appendChild(wrap);
        function el(id){ return document.getElementById(id); }
        el("vbOtpTitle").textContent = L("মোবাইল নাম্বার ভেরিফাই করুন", "Verify your mobile number");
        el("vbOtpInfo").textContent = L("অর্ডার নিশ্চিত করতে " + phone + " নাম্বারে পাঠানো ৬ সংখ্যার কোডটি লিখুন।", "To place the order, enter the 6-digit code sent to " + phone + ".");
        el("vbOtpOk").textContent = L("ভেরিফাই করে অর্ডার করুন", "Verify and place order");
        el("vbOtpClose").textContent = L("নাম্বার বদলান / বাতিল", "Change number / cancel");
        function close(){ clearInterval(timer); wrap.remove(); }
        function countdown(sec){
          var b = el("vbOtpResend");
          clearInterval(timer);
          function tick(){
            if (sec <= 0){ clearInterval(timer); b.disabled = false; b.style.opacity = "1"; b.textContent = L("কোড আবার পাঠান", "Resend code"); return; }
            b.disabled = true; b.style.opacity = ".55";
            b.textContent = L("আবার পাঠানো যাবে " + sec + " সেকেন্ড পরে", "Resend in " + sec + "s");
            sec--;
          }
          tick();
          timer = setInterval(tick, 1000);
        }
        function send(){
          el("vbOtpMsg").textContent = "";
          countdown(60);
          vbOtpCall({ action: "otp_request", phone: phone, purpose: "checkout" }).then(function(r){
            if (!wrap.isConnected || r.ok) return;
            el("vbOtpMsg").textContent = vbOtpError(r, true);
            if (r.status !== 429) countdown(0);
          });
        }
        function verify(){
          var code = el("vbOtpCode").value.replace(/[০-৯]/g, function(c){ return "০১২৩৪৫৬৭৮৯".indexOf(c); }).replace(/\D/g, "");
          if (busy) return;
          if (code.length !== 6){ el("vbOtpMsg").textContent = L("৬ সংখ্যার কোডটি লিখুন।", "Enter the 6-digit code."); return; }
          busy = true; el("vbOtpOk").disabled = true; el("vbOtpMsg").textContent = "";
          vbOtpCall({ action: "otp_verify", phone: phone, code: code, purpose: "checkout" }).then(function(r){
            if (!wrap.isConnected) return;
            busy = false; el("vbOtpOk").disabled = false;
            if (!r.ok){ el("vbOtpMsg").textContent = vbOtpError(r, false); return; }
            close();
            onVerified();
          });
        }
        el("vbOtpOk").addEventListener("click", verify);
        el("vbOtpCode").addEventListener("keydown", function(e){ if (e.key === "Enter") verify(); });
        el("vbOtpResend").addEventListener("click", send);
        el("vbOtpClose").addEventListener("click", close);
        el("vbOtpCode").focus();
        send();
      }

/* ============ Verification inside the Confirm step ============
   When the number on step 3 still needs a code, a box above the
   order summary sends and checks it, and "Place order" stays off
   until it is verified. If the status check fails, ordering is left
   on: the server still enforces the rule and the popup above opens. */
      var vbInline = { phone: "", done: {}, timer: null, seq: 0 };
      function vbInlineLock(on){
        var b = document.getElementById("checkoutBtn");
        if (!b) return;
        b.disabled = !!on;
        b.style.opacity = on ? ".45" : "";
      }
      function vbInlineRemove(){
        var box = document.getElementById("vbInlineOtp");
        clearInterval(vbInline.timer);
        if (box) box.remove();
        vbInline.phone = "";
        vbInline.seq++;
        vbInlineLock(false);
      }
      function vbInlineCheck(rawPhone){
        var phone = vbOtpPhone(rawPhone);
        if (vbInline.phone === phone) return;  /* summary repaint: keep the box as is */
        vbInlineRemove();
        if (vbInline.done[phone] || !osConfigured()) return;
        vbInline.phone = phone;
        var seq = vbInline.seq;
        fetch(SETTINGS.order_system.supabaseUrl.replace(/\/$/, "") + "/rest/v1/rpc/checkout_phone_needs_otp",
          { method: "POST", headers: osHeaders(), body: JSON.stringify({ p_phone: phone }) })
          .then(function(r){ return r.ok ? r.json() : false; })
          .then(function(need){
            if (seq !== vbInline.seq || need !== true) return;
            /* Already signed in with an OTP on this number: no new SMS. */
            return vbMarkVerified(phone).then(function(ok){
              if (seq !== vbInline.seq) return;
              if (ok) vbInline.done[phone] = true; else vbInlineShow(phone);
            });
          })
          .catch(function(){});
      }
      function vbMarkVerified(phone){
        if (!custToken) return Promise.resolve(false);
        return fetch(SETTINGS.order_system.supabaseUrl.replace(/\/$/, "") + "/rest/v1/rpc/mark_checkout_phone_verified",
          { method: "POST", headers: osHeaders(custToken), body: JSON.stringify({ p_phone: phone }) })
          .then(function(r){ return r.ok ? r.json() : false; })
          .then(function(v){ return v === true; })
          .catch(function(){ return false; });
      }
      /* A guest's code goes through Supabase Auth, so the one OTP both
         verifies the order and signs them in. Someone already signed in,
         or an Auth send that fails, uses the checkout-only code. */
      function vbSendCode(phone){
        function plain(){
          return vbOtpCall({ action: "otp_request", phone: phone, purpose: "checkout" })
            .then(function(r){ r.via = "sms"; return r; });
        }
        if (custUser) return plain();
        return sbAuth("/auth/v1/otp", { method: "POST", body: { phone: custPhoneIntl(phone), create_user: true } })
          .then(function(r){
            if (r.ok) return { ok: true, status: r.status, data: {}, via: "auth" };
            var msg = String((r.data && (r.data.msg || r.data.message || r.data.error_description)) || "");
            if (r.status === 429 && /seconds|security/i.test(msg)) return { ok: false, status: 429, data: {}, via: "auth" };
            return plain();
          })
          .catch(plain);
      }
      function vbCheckCode(phone, code, via){
        if (via !== "auth") return vbOtpCall({ action: "otp_verify", phone: phone, code: code, purpose: "checkout" });
        return sbAuth("/auth/v1/verify", { method: "POST", body: { phone: custPhoneIntl(phone), token: code, type: "sms" } })
          .then(function(r){
            if (!(r.data && r.data.access_token)) return { ok: false, status: r.status, data: {} };
            return custSignInFromOtp(r.data, phone, true)
              .catch(function(){})
              .then(function(){ return vbMarkVerified(phone); })
              .then(function(ok){ return { ok: ok, status: 200, data: {} }; });
          })
          .catch(function(){ return { ok: false, status: 0, data: {} }; });
      }
      function vbInlineShow(phone){
        var view = document.getElementById("reviewView");
        if (!view) return;
        var btn = "display:block;width:100%;border:0;cursor:pointer;padding:.8rem;font-weight:600;font-size:14px;border-radius:8px;";
        var box = document.createElement("div");
        box.id = "vbInlineOtp";
        box.className = "sum-box";
        box.innerHTML =
          '<p id="vbInTitle" style="margin:0 0 .3rem;font-weight:700"></p>' +
          '<p id="vbInInfo" style="margin:0 0 .7rem;font-size:13px;line-height:1.6"></p>' +
          '<button type="button" id="vbInSend" style="' + btn + 'background:#1a1a1a;color:#faf8f5"></button>' +
          '<div id="vbInStep" style="display:none">' +
          '<input id="vbInCode" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" style="width:100%;text-align:center;font-size:20px;letter-spacing:.4em;padding:.6rem;border:1px solid #cfc8bf;border-radius:8px;background:#fff;color:#1a1a1a;margin-bottom:.6rem">' +
          '<button type="button" id="vbInOk" style="' + btn + 'background:#1a1a1a;color:#faf8f5"></button></div>' +
          '<p id="vbInMsg" role="alert" style="margin:.5rem 0 0;font-size:12.5px;color:#b3261e"></p>';
        view.parentNode.insertBefore(box, view);
        function el(id){ return document.getElementById(id); }
        var send = el("vbInSend"), busy = false, via = "sms";
        el("vbInTitle").textContent = L("মোবাইল নাম্বার ভেরিফাই করুন", "Verify your mobile number");
        el("vbInInfo").textContent = L("অর্ডার কনফার্ম করার আগে " + phone + " নাম্বারটি একবার ভেরিফাই করতে হবে।", "Verify " + phone + " once before confirming the order.");
        send.textContent = L("OTP কোড পাঠান", "Send OTP code");
        el("vbInOk").textContent = L("ভেরিফাই করুন", "Verify");
        vbInlineLock(true);
        function countdown(sec){
          clearInterval(vbInline.timer);
          function tick(){
            if (sec <= 0){ clearInterval(vbInline.timer); send.disabled = false; send.style.opacity = ""; send.textContent = L("কোড আবার পাঠান", "Resend code"); return; }
            send.disabled = true; send.style.opacity = ".5";
            send.textContent = L("আবার পাঠানো যাবে " + sec + " সেকেন্ড পরে", "Resend in " + sec + "s");
            sec--;
          }
          tick();
          vbInline.timer = setInterval(tick, 1000);
        }
        send.addEventListener("click", function(){
          el("vbInMsg").textContent = "";
          countdown(60);
          vbSendCode(phone).then(function(r){
            if (!box.isConnected) return;
            via = r.via;
            if (r.ok){ el("vbInStep").style.display = "block"; el("vbInCode").focus(); return; }
            el("vbInMsg").textContent = vbOtpError(r, true);
            if (r.status !== 429) countdown(0);
            else el("vbInStep").style.display = "block";
          });
        });
        function verify(){
          var code = el("vbInCode").value.replace(/[০-৯]/g, function(c){ return "০১২৩৪৫৬৭৮৯".indexOf(c); }).replace(/\D/g, "");
          if (busy) return;
          if (code.length !== 6){ el("vbInMsg").textContent = L("৬ সংখ্যার কোডটি লিখুন।", "Enter the 6-digit code."); return; }
          busy = true; el("vbInOk").disabled = true; el("vbInMsg").textContent = "";
          vbCheckCode(phone, code, via).then(function(r){
            if (!box.isConnected) return;
            busy = false; el("vbInOk").disabled = false;
            if (!r.ok){ el("vbInMsg").textContent = vbOtpError(r, false); return; }
            vbInline.done[phone] = true;
            clearInterval(vbInline.timer);
            box.innerHTML = '<p style="margin:0;font-weight:700;color:#0b6b4a"></p>';
            box.firstChild.textContent = L("✓ নাম্বার ভেরিফাই হয়েছে। এখন অর্ডার কনফার্ম করুন।", "✓ Number verified. You can place the order now.");
            vbInlineLock(false);
          });
        }
        el("vbInOk").addEventListener("click", verify);
        el("vbInCode").addEventListener("keydown", function(e){ if (e.key === "Enter") verify(); });
        var body = document.querySelector("#drawer .drawer-body");
        if (body) body.scrollTop = 0;
      }
