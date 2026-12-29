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
