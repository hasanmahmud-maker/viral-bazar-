/* ============================================================
   Viral Bazar — 21-hero-and-promo.js
   Hero banner + promo card wiring (WhatsApp number from settings, track drawer, slide arrows).
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */
      /* ===== Hero banner + promo card wiring. Reuses existing systems
         only — the WhatsApp number comes from shop settings, track
         opens the existing track drawer, and the arrows drive the
         existing featured-slide dots. No delivery charge is
         featured in the hero (it depends on the customer's area
         and is calculated at checkout). ===== */
      (function(){
        function $(id){ return document.getElementById(id); }
        function bn(){ return document.documentElement.lang === "bn"; }
        function T(b, e){ return bn() ? b : e; }
        function digits(v){
          var s = String(v);
          if (!bn()) return s;
          var d = ["০","১","২","৩","৪","৫","৬","৭","৮","৯"];
          return s.replace(/[0-9]/g, function(c){ return d[+c]; });
        }
        var sig = "";
        function paint(){
          if (!$("vbhDeliveryAmt")) return;
          var waNum = (typeof SETTINGS !== "undefined" && SETTINGS.whatsapp_display) || "01325-252615";
          var next = document.documentElement.lang + "|" + waNum;
          if (next === sig) return;
          sig = next;
          $("vbhDeliveryAmt").textContent = digits(64);
          $("vbhDeliveryLab").textContent = T("জেলায় ডেলিভারি", "districts covered");
          $("vbhCodLab").textContent = T("ক্যাশ অন ডেলিভারি", "Cash on Delivery");
          $("vbhCatsT").textContent = T("ঘরোয়া আইটেম, গেমস ও শোপিস", "Household, games & showpieces");
          $("vbhCatsS").textContent = T("সব পণ্য দেখুন →", "See all products →");
          $("vbhWaLab").textContent = T("WhatsApp-এ অর্ডার করুন", "Order on WhatsApp");
          $("vbhWaNum").textContent = waNum;
          $("vbhSideD").textContent = T("পণ্য হাতে পেয়ে তারপর টাকা দিন। সারাদেশে ডেলিভারি।", "Pay only when the product reaches your door, anywhere in Bangladesh.");
          $("vbhSideMsgTx").textContent = T("Messenger-এ মেসেজ করুন", "Message us on Messenger");
          var fm = $("floatMsg"); if (fm) fm.setAttribute("aria-label", T("Messenger-এ মেসেজ করুন", "Message us on Messenger"));
          $("vbhSideWaTx").textContent = "WhatsApp: " + waNum;
          $("vbhTrackTx").textContent = T("অর্ডার ট্র্যাক করুন", "Track my order");
          $("vbhSideFoot").textContent = T("ঘরোয়া আইটেম · গেমস · শোপিস", "Household · Games · Showpieces");
          $("vbhPrev").setAttribute("aria-label", T("আগের পণ্য", "Previous product"));
          $("vbhNext").setAttribute("aria-label", T("পরের পণ্য", "Next product"));
          if (typeof waLink === "function" && typeof SETTINGS !== "undefined"){
            $("vbhWaBlock").href = waLink(SETTINGS.whatsapp);
            $("vbhSideWa").href = waLink(SETTINGS.whatsapp);
          }
        }
        function stepSlide(dir){
          var dots = document.querySelectorAll("#vbDots button");
          if (!dots.length) return;
          var cur = 0;
          dots.forEach(function(b, i){ if (b.classList.contains("on")) cur = i; });
          dots[((cur + dir) % dots.length + dots.length) % dots.length].click();
        }
        document.addEventListener("click", function(e){
          if (!e.target.closest) return;
          if (e.target.closest("#vbhTrack")){ if (typeof openTrack === "function") openTrack(); return; }
          if (e.target.closest("#vbhPrev")){ stepSlide(-1); return; }
          if (e.target.closest("#vbhNext")){ stepSlide(1); return; }
        });
        if (window.MutationObserver){
          new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
          ["grid", "featGrid"].forEach(function(id){
            var el = $(id);
            if (el) new MutationObserver(paint).observe(el, { childList: true });
          });
        }
        setInterval(paint, 4000);
        paint();
      })();
