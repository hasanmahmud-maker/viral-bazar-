/* ============================================================
   Viral Bazar — 01-settings-and-data.js
   Shop settings, embedded product/category data (fallback), districts + thanas, colour names.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */
/* Viral Bazar storefront core — plain classic script (no string-chunk execution,
   which phone webviews block, leaving an empty shop and a dead menu). */

      var SETTINGS = {
        site_name: "Viral Bazar", site_name_bn: "Viral Bazar", site_name_en: "Viral Bazar",
        browser_title_bn: "", browser_title_en: "",
        footer_creator_bn: "", footer_creator_en: "", footer_ceo_bn: "", footer_ceo_en: "",
        footer_extra_label_bn: "", footer_extra_label_en: "", footer_extra_name_bn: "", footer_extra_name_en: "",
        delivery_note_bn: "ডেলিভারি চার্জ এলাকা অনুযায়ী", delivery_note_en: "Delivery charge depends on your area",
        tagline_bn: "ভাইরাল কালেকশন — সবার আগে, সবার কাছে",
        tagline_en: "Viral collection — first, for everyone",
        hero_title_bn: "প্রতিদিনের ঘরে একটুখানি বিশেষ ছোঁয়া",
        hero_title_en: "A little something special for everyday living",
        hero_subtitle_bn: "ঘরোয়া আইটেম, গেমস ও শোপিসের যত্নে বাছাই করা কালেকশন। প্রতিটি পণ্য আমরা নিজে হাতে যাচাই করে তারপর পাঠাই — পণ্য হাতে পেয়ে নিশ্চিন্তে টাকা দিন।",
        hero_subtitle_en: "A carefully chosen collection of household items, games and showpieces. Every product is checked by hand before it ships — pay only when it reaches your door.",
        whatsapp: "+8801325252615",
        delivery_charge_home_district: 60, delivery_charge_other_district: 135,
        about_text_bn: "", about_text_en: "", hero_image: "", hero_photo: "", hero_photos: [],
        whatsapp_display: "01325-252615", currency_symbol: "৳",
        facebook: "https://www.facebook.com/viralbazaarbsl",
        shop_address_bn: "১ নম্বর সিএনবি পোল, চৌমাথা, বরিশাল",
        shop_address_en: "1 No. CNB Pole, Choumatha, Barishal",
        /* Growth settings — empty means off. Filled from Admin >
           Settings / Visual Customizer > Shop Options (shop_settings
           or vb_design), never hard-coded here. */
        fb_pixel_id: "", ga_measurement_id: "",
        bkash_number: "", nagad_number: "",
        /* ORDER_SYSTEM — connected to Hasan's Supabase project (publishable/anon key only, safe for the browser).
           If the backend schema/functions are not deployed yet (404/network), checkout automatically
           falls back to the WhatsApp order flow + local My Orders save so no order is ever lost.
           No service-role or secret key belongs here. */
        order_system: { supabaseUrl: "https://emrqjzazsrbmzhdnrdln.supabase.co", supabaseAnonKey: "sb_publishable_7YYBlUxakcBtbrF0hdEKVA_dl2UujK-", functionsBaseUrl: "https://emrqjzazsrbmzhdnrdln.supabase.co/functions/v1" },
        footer_text_bn: "Viral Bazar — আপনার ঘর, আড্ডা আর সাজের জন্য বাছাই করা প্রিমিয়াম পণ্য। প্রতিটি পণ্য আমরা নিজে যাচাই করে তারপর পাঠাই, যাতে আপনি নিশ্চিন্তে কিনতে পারেন।",
        footer_text_en: "Viral Bazar — hand-picked premium products for your home, your hangouts and your decor. We check every product ourselves before shipping, so you can shop with confidence."
      };
      var CATS = {
        home:  { bn: "ঘরোয়া আইটেম", en: "Household", img: "assets/img-3.jpg" },
        games: { bn: "গেমস", en: "Games", img: "assets/img-4.jpg" },
        decor: { bn: "শোপিস", en: "Showpieces", img: "" }
      };
      /* Hasan's 23 real products, embedded as the built-in catalogue
         (2026-12-21) so the shop renders immediately with NO network
         dependency — inside some webviews/frames the Supabase fetch is
         blocked and the grid used to show 0 products. Photos are the
         shop's own copies already in the repo under assets/
         (img-3.jpg … img-25.jpg, 600–800px), so known-SKU card and
         detail photos are served by Cloudflare instead of using
         Supabase Storage egress. (600px WebP card versions exist in
         this preview under assets/card/, but the GitHub push tool
         cannot upload binary files, so live uses the repo JPGs until
         those WebPs are uploaded manually.) When Supabase is reachable the live
         rows merge over these by SKU: live price / stock / active /
         name / description win, so admin price edits apply as before. */
      var PRODUCTS = [
        {"id": "VB-CLEAN-001", "sku": "VB-CLEAN-001", "cat": "home", "img": "assets/img-3.jpg", "img_full": "assets/img-3.jpg", "images": ["assets/img-3.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 1, "rating": 0, "reviews": 0, "featured": true, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "৭-ইন-১ মাল্টি-ফাংশনাল ক্লিনিং কিট", "name_en": "7-in-1 Multifunctional Cleaning Kit", "desc_bn": "এক কিটেই সব কাজ — মোবাইল, কিবোর্ড, ইয়ারবাডস পরিষ্কারের জন্য। ঘর ও অফিস পরিষ্কারে সহজ ও ঝামেলাহীন, সহজে বহনযোগ্য।", "desc_en": "One kit for everything — clean your phone, keyboard and earbuds. Easy and hassle-free for home and office, portable to carry."},
        {"id": "VB-GLOVE-001", "sku": "VB-GLOVE-001", "cat": "home", "img": "assets/img-5.jpg", "img_full": "assets/img-5.jpg", "images": ["assets/img-5.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 2, "rating": 0, "reviews": 0, "featured": true, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "ওয়াটারপ্রুফ ডিশওয়াশিং গ্লাভস", "name_en": "Waterproof Dishwashing Gloves", "desc_bn": "শীতের দিনে হাত ভেজানোর দিন শেষ — পানি-প্রতিরোধী লম্বা গ্লাভস, থালা-বাসন ধোয়া সহজ ও আরামদায়ক।", "desc_en": "No more wet hands in winter — long waterproof gloves that make dishwashing easy and comfortable."},
        {"id": "VB-NAIL-001", "sku": "VB-NAIL-001", "cat": "home", "img": "assets/img-6.jpg", "img_full": "assets/img-6.jpg", "images": ["assets/img-6.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 3, "rating": 0, "reviews": 0, "featured": true, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "৪ পিস নেইল কাটার সেট", "name_en": "4-Piece Nail Cutter Set", "desc_bn": "ছোট বড় সবার জন্য পারফেক্ট — প্রিমিয়াম বক্সে ৪ পিসের নেইল কাটার সেট, ঘরে বসেই ম্যানিকিউর।", "desc_en": "Perfect for everyone — a 4-piece nail cutter set in a premium box for manicures at home."},
        {"id": "VB-BATH-001", "sku": "VB-BATH-001", "cat": "home", "img": "assets/img-7.jpg", "img_full": "assets/img-7.jpg", "images": ["assets/img-7.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 4, "rating": 0, "reviews": 0, "featured": true, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "সুপার সফট সিলিকন বাথ ব্রাশ", "name_en": "Super Soft Silicone Bath Brush", "desc_bn": "বিল্ট-ইন শাওয়ার জেল ডিসপেনসরসহ বডি স্ক্রাবার — বাচ্চা, মহিলা ও পুরুষ সবার জন্য, পরিবারের সুস্থ স্নানের জন্য।", "desc_en": "Body scrubber with built-in shower gel dispenser — for kids, women and men, for a healthy family bath."},
        {"id": "VB-SOAP-001", "sku": "VB-SOAP-001", "cat": "home", "img": "assets/img-8.jpg", "img_full": "assets/img-8.jpg", "images": ["assets/img-8.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 5, "rating": 0, "reviews": 0, "featured": false, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "ভ্রমণ পোর্টেবল মিনি সোপ", "name_en": "Travel Portable Mini Soap", "desc_bn": "ডিসপোজেবল মিনি সাবান — ভ্রমণে সহজে বহনযোগ্য, পানিতে দিলেই ফেনা, হাত পরিষ্কার যেকোনো জায়গায়।", "desc_en": "Disposable mini soap sheets — portable for travel, foams with water for clean hands anywhere."},
        {"id": "VB-PLATE-001", "sku": "VB-PLATE-001", "cat": "home", "img": "assets/img-9.jpg", "img_full": "assets/img-9.jpg", "images": ["assets/img-9.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 6, "rating": 0, "reviews": 0, "featured": false, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "স্টাইলিশ লিফ ডিজাইন সার্ভিং প্লেট", "name_en": "Stylish Leaf Design Serving Plate", "desc_bn": "আপনার ডাইনিং টেবিলে আনুন ন্যাচারাল ও এলিগেন্ট লুক — পরিবেশবান্ধব, সহজে পরিষ্কার করা যায়।", "desc_en": "Bring a natural, elegant look to your dining table — eco-friendly and easy to clean."},
        {"id": "VB-ICE-001", "sku": "VB-ICE-001", "cat": "home", "img": "assets/img-10.jpg", "img_full": "assets/img-10.jpg", "images": ["assets/img-10.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 7, "rating": 0, "reviews": 0, "featured": false, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "রিইউজেবল আইস ব্যাগ", "name_en": "Reusable Ice Bag", "desc_bn": "নিরাপদ ও বহনযোগ্য কোল্ড প্যাক — জ্বর, মাইগ্রেন, দাঁতের ব্যথা ও খেলাধুলার আঘাতে ঠান্ডা সেঁকের জন্য।", "desc_en": "Safe, portable cold pack — for cold therapy on fever, migraine, tooth pain and sports injuries."},
        {"id": "VB-SINK-001", "sku": "VB-SINK-001", "cat": "home", "img": "assets/img-11.jpg", "img_full": "assets/img-11.jpg", "images": ["assets/img-11.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 8, "rating": 0, "reviews": 0, "featured": false, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "কিচেন সিংক বেসিন গার্ড", "name_en": "Kitchen Sink Basin Guard", "desc_bn": "কিচেন সিংকের পানি ছিটা আটকাতে বেসিন গার্ড — রান্নাঘর রাখুন পরিষ্কার-পরিচ্ছন্ন সবসময়।", "desc_en": "Basin guard that stops kitchen sink water splashes — keep your kitchen clean and tidy always."},
        {"id": "VB-SPRAY-001", "sku": "VB-SPRAY-001", "cat": "home", "img": "assets/img-12.jpg", "img_full": "assets/img-12.jpg", "images": ["assets/img-12.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 9, "rating": 0, "reviews": 0, "featured": false, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "ওয়াটার স্প্রে গান", "name_en": "Water Spray Gun", "desc_bn": "বাগানে ও ঘরে সহজে গাছে পানি দেওয়ার সেরা সমাধান — অ্যাডজাস্টেবল নজল, বিভিন্ন স্প্রে মোড।", "desc_en": "The best solution for watering plants in the garden and at home — adjustable nozzle with multiple spray modes."},
        {"id": "VB-BRUSH-001", "sku": "VB-BRUSH-001", "cat": "home", "img": "assets/img-13.jpg", "img_full": "assets/img-13.jpg", "images": ["assets/img-13.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 10, "rating": 0, "reviews": 0, "featured": false, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "মাল্টিফাংশনাল ফাঁক পরিষ্কার ব্রাশ সেট", "name_en": "Multifunctional Gap Cleaning Brush Set", "desc_bn": "ঘর হবে আরও পরিষ্কার, আরও গোছানো — ঘরের প্রতিটি কোণে ব্যবহারযোগ্য, হালকা ও সুবিধাজনক, পুনঃব্যবহারযোগ্য।", "desc_en": "A cleaner, tidier home — usable in every corner, light and convenient, reusable."},
        {"id": "VB-APRON-001", "sku": "VB-APRON-001", "cat": "home", "img": "assets/img-14.jpg", "img_full": "assets/img-14.jpg", "images": ["assets/img-14.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 11, "rating": 0, "reviews": 0, "featured": false, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "ফ্যাশনেবল হোম কিচেন এপ্রন", "name_en": "Fashionable Home Kitchen Apron", "desc_bn": "ওয়াটারপ্রুফ ও তেল-প্রতিরোধী এপ্রন — রান্নাঘর, বেকিং ও ঘরের কাজের জন্য, বড় পকেটসহ, সহজে বাঁধা যায়।", "desc_en": "Waterproof, oil-resistant apron — for cooking, baking and housework, with a big pocket and easy tie."},
        {"id": "VB-HOLDER-001", "sku": "VB-HOLDER-001", "cat": "home", "img": "assets/img-15.jpg", "img_full": "assets/img-15.jpg", "images": ["assets/img-15.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 12, "rating": 0, "reviews": 0, "featured": false, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "মাল্টিফাংশনাল ওয়াল মাউন্ট মোবাইল হোল্ডার", "name_en": "Multifunctional Wall Mount Mobile Holder", "desc_bn": "সুরক্ষার সাথে চার্জ ও রাখার সুবিধা — দেয়ালে লাগানো মোবাইল হোল্ডার, চার্জের সময় ফোন রাখুন নিরাপদে।", "desc_en": "Charge and store safely — wall-mounted mobile holder that keeps your phone secure while charging."},
        {"id": "VB-HOLDER-002", "sku": "VB-HOLDER-002", "cat": "home", "img": "assets/img-16.jpg", "img_full": "assets/img-16.jpg", "images": ["assets/img-16.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 13, "rating": 0, "reviews": 0, "featured": false, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "মাল্টিফাংশনাল ওয়াল মাউন্ট মোবাইল ও রিমোট হোল্ডার", "name_en": "Multifunctional Wall Mount Mobile & Remote Holder", "desc_bn": "চার্জ ও রিমোট রাখার সুব্যবস্থা — দেয়ালে লাগানো হোল্ডারে মোবাইল চার্জ আর রিমোট রাখুন একসাথে গোছানোভাবে।", "desc_en": "Neat charging and remote storage — wall-mounted holder keeps your phone charging and remotes together."},
        {"id": "VB-PEN-001", "sku": "VB-PEN-001", "cat": "games", "img": "assets/img-4.jpg", "img_full": "assets/img-4.jpg", "images": ["assets/img-4.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 14, "rating": 0, "reviews": 0, "featured": false, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "ওয়াটার পেইন্টিং ম্যাজিক কালার পেন", "name_en": "Water Painting Magic Color Pen", "desc_bn": "ছবি আঁকুন, রঙে করুন খেলা — বাচ্চাদের জন্য ওয়াটার পেইন্টিং ম্যাজিক কালার পেন।", "desc_en": "Draw pictures and play with colours — water painting magic colour pens for kids."},
        {"id": "VB-HOTBAG-001", "sku": "VB-HOTBAG-001", "cat": "home", "img": "assets/img-17.jpg", "img_full": "assets/img-17.jpg", "images": ["assets/img-17.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 15, "rating": 0, "reviews": 0, "featured": false, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "ইলেকট্রিক হট ওয়াটার ব্যাগ", "name_en": "Electric Hot Water Bag", "desc_bn": "গরম রাখবে, ব্যথা থেকে দেবে আরাম — রিচার্জেবল ইলেকট্রিক হট ওয়াটার ব্যাগ, অটো কাট-অফ সেফটিসহ।", "desc_en": "Keeps you warm and relieves pain — rechargeable electric hot water bag with auto cut-off safety."},
        {"id": "VB-WIPER-001", "sku": "VB-WIPER-001", "cat": "home", "img": "assets/img-18.jpg", "img_full": "assets/img-18.jpg", "images": ["assets/img-18.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 16, "rating": 0, "reviews": 0, "featured": false, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "গ্লাস ক্লিনিং উইপার", "name_en": "Glass Cleaning Wiper", "desc_bn": "জানালা, আয়না ও কাঁচ পরিষ্কারের জন্য — সিলিকন ব্লেড ও নন-স্লিপ হ্যান্ডেল।", "desc_en": "For cleaning windows, mirrors and glass — silicone blade with non-slip handle."},
        {"id": "VB-MOUTH-001", "sku": "VB-MOUTH-001", "cat": "home", "img": "assets/img-19.jpg", "img_full": "assets/img-19.jpg", "images": ["assets/img-19.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 17, "rating": 0, "reviews": 0, "featured": false, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "ফ্রেশ মাউথ স্প্রে", "name_en": "Fresh Mouth Spray", "desc_bn": "সহজে মুখ পরিষ্কার ও সতেজ — আঙুর, তরমুজ, লিচু, পিচ ও কমলা ফ্লেভারে পোর্টেবল মাউথ স্প্রে।", "desc_en": "Clean, fresh breath easily — portable mouth spray in grape, watermelon, litchi, peach and orange flavours."},
        {"id": "VB-BODY-001", "sku": "VB-BODY-001", "cat": "home", "img": "assets/img-20.jpg", "img_full": "assets/img-20.jpg", "images": ["assets/img-20.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 18, "rating": 0, "reviews": 0, "featured": false, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "সিলিকন বডি ব্রাশ", "name_en": "Silicone Body Brush", "desc_bn": "গোসলের সঙ্গী — সহজে পরিষ্কার, কোমল ম্যাসাজ, পিঠ পরিষ্কারের জন্য লম্বা সিলিকন বডি ব্রাশ।", "desc_en": "Your bath companion — easy cleaning with gentle massage, long silicone body brush for the back."},
        {"id": "VB-SCRUB-001", "sku": "VB-SCRUB-001", "cat": "home", "img": "assets/img-21.jpg", "img_full": "assets/img-21.jpg", "images": ["assets/img-21.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 19, "rating": 0, "reviews": 0, "featured": false, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "লিকুইড সোপ ডিসপেনসার কিচেন স্ক্রাবার ব্রাশ", "name_en": "Liquid Soap Dispenser Kitchen Scrubber Brush", "desc_bn": "সহজ কিচেন ক্লিনিং — লিকুইড সোপ ডিসপেনসারসহ স্ক্রাবার ব্রাশ, থালা-বাসন পরিষ্কার এক চাপেই।", "desc_en": "Easy kitchen cleaning — scrubber brush with liquid soap dispenser, clean dishes with one press."},
        {"id": "VB-NOZZLE-001", "sku": "VB-NOZZLE-001", "cat": "home", "img": "assets/img-22.jpg", "img_full": "assets/img-22.jpg", "images": ["assets/img-22.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 20, "rating": 0, "reviews": 0, "featured": false, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "মেটাল হাই প্রেসার হোস নোজল", "name_en": "Metal High Pressure Hose Nozzle", "desc_bn": "কার ওয়াশ স্প্রে গান ও গার্ডেন ওয়াটার গান — বাগান, গাড়ি ও পরিষ্কারের জন্য, টেকসই মেটাল, মরিচা-প্রতিরোধী।", "desc_en": "Car wash spray gun and garden water gun — for garden, car and cleaning, durable rust-resistant metal."},
        {"id": "VB-PILLOW-001", "sku": "VB-PILLOW-001", "cat": "home", "img": "assets/img-23.jpg", "img_full": "assets/img-23.jpg", "images": ["assets/img-23.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 21, "rating": 0, "reviews": 0, "featured": false, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "3in1 ট্রাভেল নেক পিলো", "name_en": "3-in-1 Travel Neck Pillow", "desc_bn": "মাল্টি ফাংশনাল নেক পিলো — ঘুম, ভ্রমণ ও বিশ্রামের সেরা সঙ্গী, আই মাস্ক ও ইয়ারপ্লাগসহ।", "desc_en": "Multifunctional neck pillow — best companion for sleep, travel and rest, with eye mask and earplugs."},
        {"id": "VB-OIL-001", "sku": "VB-OIL-001", "cat": "home", "img": "assets/img-24.jpg", "img_full": "assets/img-24.jpg", "images": ["assets/img-24.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 22, "rating": 0, "reviews": 0, "featured": false, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "মিনি পোর্টেবল হেড অয়েল অ্যাপ্লিকেটর", "name_en": "Mini Portable Head Oil Applicator", "desc_bn": "মাথায় তেল দেওয়ার চিরুনি — সহজে তেল লাগান, মাথার যত্ন নিন।", "desc_en": "Hair oil applicator comb — apply oil easily and care for your scalp."},
        {"id": "VB-NEB-001", "sku": "VB-NEB-001", "cat": "home", "img": "assets/img-25.jpg", "img_full": "assets/img-25.jpg", "images": ["assets/img-25.jpg"], "price": 500, "old_price": null, "in_stock": true, "stock": 50, "sizes": [], "colours": [], "variants": null, "created_at": "", "pop": 23, "rating": 0, "reviews": 0, "featured": false, "trending": false, "badge": "", "brand": "", "active": true, "name_bn": "বেবি মেডিকেল নেবুলাইজার মেশিন", "name_en": "Baby Medical Nebulizer Machine", "desc_bn": "শ্বাসকষ্ট, কাশি ও অ্যালার্জিতে কার্যকর সমাধান — নিরাপদ ও সহজ ব্যবহার, পোর্টেবল নেবুলাইজার।", "desc_en": "Effective help for breathing difficulty, cough and allergy — safe, easy-to-use portable nebulizer."}
      ];
      var FEATURED_IDS = PRODUCTS.slice(0, 4).map(function(p){ return p.id; });
      /* Live catalogue load state. The embedded 23 products render
         immediately, so this starts "done"; it only becomes "failed"
         if the catalogue is ever empty AND Supabase is unreachable
         (the grid then shows a retry note, never a false
         "coming soon"). */
      var dynLoadState = "done";
      /* Team members: live rows from Supabase team_members (active only).
         Empty / unreachable -> 3 blank placeholder cards on the homepage
         so the layout is visible until Hasan fills them from admin. */
      var TEAM = [];
      var TEAM_LIVE = false;
      var dynAddrFromSettings = false;
      var TESTIS_LIVE = false; /* no embedded testimonials — real reviews are the approved name/note/star reviews at the page bottom */
      var TESTIS = [];
      /* Known-SKU local image map. Live Supabase rows for these 23
         products still carry Storage image_url values; every
         storefront surface resolves them to the Cloudflare copies
         below. A future admin-uploaded product with no entry here
         keeps its Supabase image_url untouched. */
      var LOCAL_PRODUCT_IMAGES = {};
      PRODUCTS.forEach(function(p){
        if (p.sku) LOCAL_PRODUCT_IMAGES[String(p.sku).toUpperCase()] = { card: p.img, full: p.img_full || p.img };
      });
      function localProductImageForSku(sku, full){
        var hit = LOCAL_PRODUCT_IMAGES[String(sku || "").toUpperCase()];
        return hit ? (full ? hit.full : hit.card) : "";
      }
      function localProductImageForUrl(url, full){
        var file = String(url || "").split(/[?#]/)[0].split("/").pop().toLowerCase();
        var base = file.replace(/-600\.webp$/, "").replace(/\.(jpe?g|png|webp)$/, "");
        return localProductImageForSku(base, full);
      }
      /* Auto-optimized admin uploads (2026-12-22): a product photo
         uploaded from the admin editor lands in the Supabase Storage
         bucket `product-images` as two files with a timestamped name:
           <sku>-<timestamp>.webp       (full, max 1200px)
           <sku>-<timestamp>-600.webp   (card, max 600px)
         Only the FULL url is stored in products.image_url; the card
         url is derived from it by the naming convention below.
         (.jpg instead of .webp when the admin browser cannot encode
         WebP.) The timestamp in the name is what marks a file as an
         auto-optimized upload, so the 23 known products' older
         Storage files (vb-clean-001.jpg …) never match and keep
         resolving to their Cloudflare local copies above. */
      function vbUploadedProductImageParts(url){
        var m = String(url || "").match(/^(.*\/product-images\/)([^/?#]+?)(?:[?#].*)?$/i);
        if (!m) return null;
        var f = m[2].match(/^(.*-\d{10,})(-600)?\.(webp|jpe?g)$/i);
        if (!f) return null;
        var ext = f[3].toLowerCase() === "jpeg" ? "jpg" : f[3].toLowerCase();
        return {
          full: m[1] + f[1] + "." + ext,
          card: m[1] + f[1] + "-600." + ext,
          isCard: !!f[2]
        };
      }
      function vbIsUploadedProductImage(url){ return !!vbUploadedProductImageParts(url); }
      function vbProductCardUrl(url){
        var parts = vbUploadedProductImageParts(url);
        return parts ? parts.card : (url || "");
      }
      function vbProductFullUrl(url){
        var parts = vbUploadedProductImageParts(url);
        return parts ? parts.full : (url || "");
      }
      function preferLocalProductImage(url, full){
        var parts = vbUploadedProductImageParts(url);
        if (parts) return full ? parts.full : parts.card;
        return localProductImageForUrl(url, full) || url || "";
      }
      var TIPS = [];
      var DISTRICTS = [
        ["Dhaka","ঢাকা"],["Faridpur","ফরিদপুর"],["Gazipur","গাজীপুর"],["Gopalganj","গোপালগঞ্জ"],["Jamalpur","জামালপুর"],["Kishoreganj","কিশোরগঞ্জ"],["Madaripur","মাদারীপুর"],["Manikganj","মানিকগঞ্জ"],["Munshiganj","মুন্সীগঞ্জ"],["Mymensingh","ময়মনসিংহ"],["Narayanganj","নারায়ণগঞ্জ"],["Narsingdi","নরসিংদী"],["Netrokona","নেত্রকোণা"],["Rajbari","রাজবাড়ী"],["Shariatpur","শরীয়তপুর"],["Sherpur","শেরপুর"],["Tangail","টাঙ্গাইল"],["Bogura","বগুড়া"],["Joypurhat","জয়পুরহাট"],["Naogaon","নওগাঁ"],["Natore","নাটোর"],["Chapai Nawabganj","চাঁপাইনবাবগঞ্জ"],["Pabna","পাবনা"],["Rajshahi","রাজশাহী"],["Sirajganj","সিরাজগঞ্জ"],["Dinajpur","দিনাজপুর"],["Gaibandha","গাইবান্ধা"],["Kurigram","কুড়িগ্রাম"],["Lalmonirhat","লালমনিরহাট"],["Nilphamari","নীলফামারী"],["Panchagarh","পঞ্চগড়"],["Rangpur","রংপুর"],["Thakurgaon","ঠাকুরগাঁও"],["Barguna","বরগুনা"],["Barishal","বরিশাল"],["Bhola","ভোলা"],["Jhalokati","ঝালকাঠি"],["Patuakhali","পটুয়াখালী"],["Pirojpur","পিরোজপুর"],["Bandarban","বান্দরবান"],["Brahmanbaria","ব্রাহ্মণবাড়িয়া"],["Chandpur","চাঁদপুর"],["Chattogram","চট্টগ্রাম"],["Cumilla","কুমিল্লা"],["Cox's Bazar","কক্সবাজার"],["Khagrachari","খাগড়াছড়ি"],["Lakshmipur","লক্ষ্মীপুর"],["Noakhali","নোয়াখালী"],["Rangamati","রাঙ্গামাটি"],["Feni","ফেনী"],["Bagerhat","বাগেরহাট"],["Chuadanga","চুয়াডাঙ্গা"],["Jashore","যশোর"],["Jhenaidah","ঝিনাইদহ"],["Khulna","খুলনা"],["Kushtia","কুষ্টিয়া"],["Magura","মাগুরা"],["Meherpur","মেহেরপুর"],["Narail","নড়াইল"],["Satkhira","সাতক্ষীরা"],["Habiganj","হবিগঞ্জ"],["Moulvibazar","মৌলভীবাজার"],["Sunamganj","সুনামগঞ্জ"],["Sylhet","সিলেট"]
      ];
      /* District -> thana/upazila list (English + Bangla), embedded so
         checkout search works with no network: 64 districts, 495
         upazilas + city thanas (Dhaka, Chattogram, Khulna, Rajshahi,
         Sylhet, Gazipur, Narayanganj). Source: Bangladesh geocode
         administrative dataset (BBS names). */
      var UPAZILAS = {"Dhaka":[["Adabor","আদাবর"],["Ashulia","আশুলিয়া"],["Badda","বাড্ডা"],["Bangshal","বংশাল"],["Biman Bandar","বিমানবন্দর"],["Cantonment","ঢাকা সেনানিবাস"],["Chak Bazar","চকবাজার"],["Dakshinkhan","দক্ষিণখান"],["Darus Salam","দারুস সালাম"],["Demra","ডেমরা"],["Dhamrai","ধামরাই"],["Dhanmondi","ধানমন্ডি"],["Dohar","দোহার"],["Gendaria","গেন্ডারিয়া"],["Gulshan","গুলশান"],["Hazaribagh","হাজারীবাগ"],["Jatrabari","যাত্রাবাড়ী"],["Kadamtali","কদমতলী"],["Kafrul","কাফরুল"],["Kalabagan","কলাবাগান"],["Kamrangir Char","কামরাঙ্গীরচর"],["Keraniganj","কেরাণীগঞ্জ"],["Khilgaon","খিলগাঁও"],["Khilkhet","খিলক্ষেত"],["Kotwali","কোতোয়ালী"],["Lalbagh","লালবাগ"],["Mirpur","মিরপুর"],["Mohammadpur","মোহাম্মদপুর"],["Motijheel","মতিঝিল"],["Nawabganj","নবাবগঞ্জ"],["New Market","নিউমার্কেট"],["Pallabi","পল্লবী"],["Paltan","পল্টন"],["Ramna","রমনা"],["Rampura","রামপুরা"],["Sabujbag","সবুজবাগ"],["Savar","সাভার"],["Shah Ali","শাহ আলী"],["Shahbagh","শাহবাগ"],["Shahjahanpur","শাহজাহানপুর"],["Sher-e-Bangla Nagar","শের এ বাংলা নগর"],["Shyampur","শ্যামপুর"],["Sutrapur","সূত্রাপুর"],["Tejgaon","তেজগাঁও"],["Tejgaon Industrial Area","তেজগাঁও শিল্প এলাকা"],["Turag","তুরাগ"],["Uttar Khan","উত্তরখান"],["Uttara","উত্তরা"]],"Faridpur":[["Alfadanga","আলফাডাঙ্গা"],["Bhanga","ভাঙ্গা"],["Boalmari","বোয়ালমারী"],["Char Bhadrasan","চরভদ্রাসন"],["Faridpur Sadar","ফরিদপুর সদর"],["Madhukhali","মধুখালী"],["Nagarkanda","নগরকান্দা"],["Sadarpur","সদরপুর"],["Saltha","সালথা"]],"Gazipur":[["Gazipur Sadar","গাজীপুর সদর"],["Kaliakair","কালিয়াকৈর"],["Kaliganj","কালীগঞ্জ"],["Kapasia","কাপাসিয়া"],["Sreepur","শ্রীপুর"],["Tongi","টঙ্গী"]],"Gopalganj":[["Gopalganj Sadar","গোপালগঞ্জ সদর"],["Kashiani","কাশিয়ানী"],["Kotalipara","কোটালীপাড়া"],["Muksudpur","মুকসুদপুর"],["Tungipara","টুংগীপাড়া"]],"Jamalpur":[["Bakshiganj","বকশীগঞ্জ"],["Dewanganj","দেওয়ানগঞ্জ"],["Islampur","ইসলামপুর"],["Jamalpur Sadar","জামালপুর সদর"],["Madarganj","মাদারগঞ্জ"],["Melandaha","মেলান্দহ"],["Sarishabari","সরিষাবাড়ী"]],"Kishoreganj":[["Austagram","অষ্টগ্রাম"],["Bajitpur","বাজিতপুর"],["Bhairab","ভৈরব"],["Hossainpur","হোসেনপুর"],["Itna","ইটনা"],["Karimganj","করিমগঞ্জ"],["Katiadi","কটিয়াদী"],["Kishoreganj Sadar","কিশোরগঞ্জ সদর"],["Kuliarchar","কুলিয়ারচর"],["Mithamain","মিঠামইন"],["Nikli","নিকলী"],["Pakundia","পাকুন্দিয়া"],["Tarail","তাড়াইল"]],"Madaripur":[["Dasar","ডাসার"],["Kalkini","কালকিনি"],["Madaripur Sadar","মাদারীপুর সদর"],["Rajoir","রাজৈর"],["Shibchar","শিবচর"]],"Manikganj":[["Daulatpur","দৌলতপুর"],["Ghior","ঘিওর"],["Harirampur","হরিরামপুর"],["Manikganj Sadar","মানিকগঞ্জ সদর"],["Saturia","সাটুরিয়া"],["Shibalay","শিবালয়"],["Singair","সিংগাইর"]],"Munshiganj":[["Gazaria","গজারিয়া"],["Louhajang","লৌহজং"],["Munshiganj Sadar","মুন্সিগঞ্জ সদর"],["Sirajdikhan","সিরাজদিখান"],["Sreenagar","শ্রীনগর"],["Tongibari","টংগীবাড়ি"]],"Mymensingh":[["Bhaluka","ভালুকা"],["Dhobaura","ধোবাউড়া"],["Fulbaria","ফুলবাড়ীয়া"],["Fulpur","ফুলপুর"],["Gafargaon","গফরগাঁও"],["Gouripur","গৌরীপুর"],["Haluaghat","হালুয়াঘাট"],["Ishwarganj","ঈশ্বরগঞ্জ"],["Muktagachha","মুক্তাগাছা"],["Mymensingh Sadar","ময়মনসিংহ সদর"],["Nandail","নান্দাইল"],["Tarakanda","তারাকান্দা"],["Trishal","ত্রিশাল"]],"Narayanganj":[["Araihazar","আড়াইহাজার"],["Baidder Bazar","বাইদ্দের বাজার"],["Bandar","বন্দর"],["Fatullah","ফতুল্লা"],["Narayanganj Sadar","নারায়নগঞ্জ সদর"],["Rupganj","রূপগঞ্জ"],["Siddhirganj","সিদ্ধিরগঞ্জ"],["Sonargaon","সোনারগাঁ"]],"Narsingdi":[["Belabo","বেলাবো"],["Manohardi","মনোহরদী"],["Narsingdi Sadar","নরসিংদী সদর"],["Palash","পলাশ"],["Raipura","রায়পুরা"],["Shibpur","শিবপুর"]],"Netrokona":[["Atpara","আটপাড়া"],["Barhatta","বারহাট্টা"],["Durgapur","দুর্গাপুর"],["Kalmakanda","কলমাকান্দা"],["Kendua","কেন্দুয়া"],["Khaliajuri","খালিয়াজুরী"],["Madan","মদন"],["Mohanganj","মোহনগঞ্জ"],["Netrakona Sadar","নেত্রকোণা সদর"],["Purbadhala","পূর্বধলা"]],"Rajbari":[["Baliakandi","বালিয়াকান্দি"],["Goalanda","গোয়ালন্দ"],["Kalukhali","কালুখালী"],["Pangsha","পাংশা"],["Rajbari Sadar","রাজবাড়ী সদর"]],"Shariatpur":[["Bhedarganj","ভেদরগঞ্জ"],["Damudya","ডামুড্যা"],["Gosairhat","গোসাইরহাট"],["Naria","নড়িয়া"],["Shariatpur Sadar","শরিয়তপুর সদর"],["Zajira","জাজিরা"]],"Sherpur":[["Jhenaigati","ঝিনাইগাতী"],["Nakla","নকলা"],["Nalitabari","নালিতাবাড়ী"],["Sherpur Sadar","শেরপুর সদর"],["Sreebardi","শ্রীবরদী"]],"Tangail":[["Basail","বাসাইল"],["Bhuanpur","ভুয়াপুর"],["Delduar","দেলদুয়ার"],["Dhanbari","ধনবাড়ী"],["Ghatail","ঘাটাইল"],["Gopalpur","গোপালপুর"],["Kalihati","কালিহাতী"],["Madhupur","মধুপুর"],["Mirzapur","মির্জাপুর"],["Nagarpur","নাগরপুর"],["Sakhipur","সখিপুর"],["Tangail Sadar","টাঙ্গাইল সদর"]],"Bogura":[["Adamdighi","আদমদিঘি"],["Bogura Sadar","বগুড়া সদর"],["Dhunat","ধুনট"],["Dupchachia","দুপচাচিঁয়া"],["Gabtali","গাবতলী"],["Kahaloo","কাহালু"],["Nandigram","নন্দিগ্রাম"],["Sariakandi","সারিয়াকান্দি"],["Shajahanpur","শাজাহানপুর"],["Sherpur","শেরপুর"],["Shibganj","শিবগঞ্জ"],["Sonatala","সোনাতলা"]],"Joypurhat":[["Akkelpur","আক্কেলপুর"],["Joypurhat Sadar","জয়পুরহাট সদর"],["Kalai","কালাই"],["Khetlal","ক্ষেতলাল"],["Panchbibi","পাঁচবিবি"]],"Naogaon":[["Atrai","আত্রাই"],["Badalgachhi","বদলগাছী"],["Dhamoirhat","ধামইরহাট"],["Mahadebpur","মহাদেবপুর"],["Manda","মান্দা"],["Naogaon Sadar","নওগাঁ সদর"],["Niamatpur","নিয়ামতপুর"],["Patnitala","পত্নিতলা"],["Porsha","পোরশা"],["Raninagar","রাণীনগর"],["Sapahar","সাপাহার"]],"Natore":[["Bagatipara","বাগাতিপাড়া"],["Baraigram","বড়াইগ্রাম"],["Gurudaspur","গুরুদাসপুর"],["Lalpur","লালপুর"],["Naldanga","নলডাঙ্গা"],["Natore Sadar","নাটোর সদর"],["Singra","সিংড়া"]],"Chapai Nawabganj":[["Bholahat","ভোলাহাট"],["Chapainawabganj Sadar","চাঁপাইনবাবগঞ্জ সদর"],["Gomastapur","গোমস্তাপুর"],["Nachole","নাচোল"],["Shibganj","শিবগঞ্জ"]],"Pabna":[["Atgharia","আটঘরিয়া"],["Bera","বেড়া"],["Bhangura","ভাঙ্গুড়া"],["Chatmohar","চাটমোহর"],["Faridpur","ফরিদপুর"],["Ishwardi","ঈশ্বরদী"],["Pabna Sadar","পাবনা সদর"],["Santhia","সাঁথিয়া"],["Sujanagar","সুজানগর"]],"Rajshahi":[["Bagha","বাঘা"],["Bagmara","বাগমারা"],["Boalia","বোয়ালিয়া"],["Charghat","চারঘাট"],["Durgapur","দুর্গাপুর"],["Godagari","গোদাগাড়ী"],["Matihar","মতিহার"],["Mohanpur","মোহনপুর"],["Paba","পবা"],["Puthia","পুঠিয়া"],["Rajpara","রাজপাড়া"],["Shah Makhdum","শাহ মখদুম"],["Tanore","তানোর"]],"Sirajganj":[["Belkuchi","বেলকুচি"],["Chouhali","চৌহালি"],["Kamarkhanda","কামারখন্দ"],["Kazipur","কাজীপুর"],["Rayganj","রায়গঞ্জ"],["Shahjadpur","শাহজাদপুর"],["Sirajganj Sadar","সিরাজগঞ্জ সদর"],["Tarash","তাড়াশ"],["Ullapara","উল্লাপাড়া"]],"Dinajpur":[["Birampur","বিরামপুর"],["Birganj","বীরগঞ্জ"],["Birol","বিরল"],["Bochaganj","বোচাগঞ্জ"],["Chirirbandar","চিরিরবন্দর"],["Dinajpur Sadar","দিনাজপুর সদর"],["Fulbari","ফুলবাড়ী"],["Ghoraghat","ঘোড়াঘাট"],["Hakimpur","হাকিমপুর"],["Kaharole","কাহারোল"],["Khansama","খানসামা"],["Nababganj","নবাবগঞ্জ"],["Parbatipur","পার্বতীপুর"]],"Gaibandha":[["Fulchhari","ফুলছড়ি"],["Gaibandha Sadar","গাইবান্ধা সদর"],["Gobindaganj","গোবিন্দগঞ্জ"],["Palashbari","পলাশবাড়ী"],["Sadullapur","সাদুল্লাপুর"],["Saghata","সাঘাটা"],["Sundarganj","সুন্দরগঞ্জ"]],"Kurigram":[["Bhurungamari","ভুরুঙ্গামারী"],["Chilmari","চিলমারী"],["Kurigram Sadar","কুড়িগ্রাম সদর"],["Nageshwari","নাগেশ্বরী"],["Phulbari","ফুলবাড়ী"],["Rajarhat","রাজারহাট"],["Rajibpur","চর রাজিবপুর"],["Roumari","রৌমারী"],["Ulipur","উলিপুর"]],"Lalmonirhat":[["Aditmari","আদিতমারী"],["Hatibandha","হাতীবান্ধা"],["Kaliganj","কালীগঞ্জ"],["Lalmonirhat Sadar","লালমনিরহাট সদর"],["Patgram","পাটগ্রাম"]],"Nilphamari":[["Dimla","ডিমলা"],["Domar","ডোমার"],["Jaldhaka","জলঢাকা"],["Kishoreganj","কিশোরগঞ্জ"],["Nilphamari Sadar","নীলফামারী সদর"],["Saidpur","সৈয়দপুর"]],"Panchagarh":[["Atowari","আটোয়ারী"],["Boda","বোদা"],["Debiganj","দেবীগঞ্জ"],["Panchagarh Sadar","পঞ্চগড় সদর"],["Tentulia","তেতুলিয়া"]],"Rangpur":[["Badarganj","বদরগঞ্জ"],["Gangachara","গংগাচড়া"],["Kaunia","কাউনিয়া"],["Mithapukur","মিঠাপুকুর"],["Pirgachha","পীরগাছা"],["Pirganj","পীরগঞ্জ"],["Rangpur Sadar","রংপুর সদর"],["Taraganj","তারাগঞ্জ"]],"Thakurgaon":[["Baliadangi","বালিয়াডাঙ্গী"],["Haripur","হরিপুর"],["Pirganj","পীরগঞ্জ"],["Ranishankail","রাণীশংকৈল"],["Thakurgaon Sadar","ঠাকুরগাঁও সদর"]],"Barguna":[["Amtali","আমতলী"],["Bamna","বামনা"],["Barguna Sadar","বরগুনা সদর"],["Betagi","বেতাগী"],["Patharghata","পাথরঘাটা"],["Taltali","তালতলি"]],"Barishal":[["Agailjhara","আগৈলঝাড়া"],["Babuganj","বাবুগঞ্জ"],["Bakerganj","বাকেরগঞ্জ"],["Banaripara","বানারীপাড়া"],["Barishal Sadar (Kotwali)","বরিশাল সদর"],["Gaurnadi","গৌরনদী"],["Hijla","হিজলা"],["Mehendiganj","মেহেন্দিগঞ্জ"],["Muladi","মুলাদী"],["Ujirpur","উজিরপুর"]],"Bhola":[["Bhola Sadar","ভোলা সদর"],["Borhanuddin","বোরহান উদ্দিন"],["Charfasson","চরফ্যাশন"],["Daulatkhan","দৌলতখান"],["Lalmohan","লালমোহন"],["Monpura","মনপুরা"],["Tazumuddin","তজুমদ্দিন"]],"Jhalokati":[["Jhalokathi Sadar","ঝালকাঠি সদর"],["Kanthalia","কাঠালিয়া"],["Nalchhity","নলছিটি"],["Rajapur","রাজাপুর"]],"Patuakhali":[["Bauphal","বাউফল"],["Dashmina","দশমিনা"],["Dumki","দুমকি"],["Galachipa","গলাচিপা"],["Kalapara","কলাপাড়া"],["Mirzaganj","মির্জাগঞ্জ"],["Patuakhali Sadar","পটুয়াখালী সদর"],["Rangabali","রাঙ্গাবালী"]],"Pirojpur":[["Bhandaria","ভান্ডারিয়া"],["Indurkani","ইন্দুরকানী"],["Kawkhali","কাউখালী"],["Mathbaria","মঠবাড়ীয়া"],["Nazirpur","নাজিরপুর"],["Nesarabad (Swarupkathi)","নেছারাবাদ"],["Pirojpur Sadar","পিরোজপুর সদর"]],"Bandarban":[["Alikadam","আলীকদম"],["Bandarban Sadar","বান্দরবান সদর"],["Lama","লামা"],["Naikkhongchhari","নাইক্ষ্যংছড়ি"],["Rowangchhari","রোয়াংছড়ি"],["Ruma","রুমা"],["Thanchi","থানচি"]],"Brahmanbaria":[["Akhaura","আখাউড়া"],["Ashuganj","আশুগঞ্জ"],["Banchharampur","বাঞ্ছারামপুর"],["Bijoynagar","বিজয়নগর"],["Brahmanbaria Sadar","ব্রাহ্মণবাড়িয়া সদর"],["Kasba","কসবা"],["Nabinagar","নবীনগর"],["Nasirnagar","নাসিরনগর"],["Sarail","সরাইল"]],"Chandpur":[["Chandpur Sadar","চাঁদপুর সদর"],["Faridganj","ফরিদগঞ্জ"],["Haimchar","হাইমচর"],["Hajiganj","হাজীগঞ্জ"],["Kachua","কচুয়া"],["Matlab Dakkhin","মতলব দক্ষিণ"],["Matlab Uttar","মতলব উত্তর"],["Shahrasti","শাহরাস্তি\t"]],"Chattogram":[["Akbar Shah","আকবর শাহ"],["Anwara","আনোয়ারা"],["Bakalia","বাকলিয়া"],["Banshkhali","বাঁশখালী"],["Bayezid Bostami","বায়েজিদ বোস্তামী"],["Boalkhali","বোয়ালখালী"],["Chandanaish","চন্দনাইশ"],["Chandgaon","চান্দগাঁও"],["Chittagong Port","চট্টগ্রাম বন্দর"],["Double Mooring","ডবলমুরিং"],["EPZ","ইপিজেড"],["Fatikchhari","ফটিকছড়ি"],["Halishahar","হালিশহর"],["Hathazari","হাটহাজারী"],["Jorargonj","জোরারগঞ্জ"],["Karnaphuli","কর্ণফুলী"],["Khulshi","খুলশী"],["Kotwali","কোতোয়ালী"],["Lohagara","লোহাগাড়া"],["Mirsarai","মীরসরাই"],["Pahartali","পাহাড়তলী"],["Panchlaish","পাঁচলাইশ"],["Patenga","পতেঙ্গা"],["Patiya","পটিয়া"],["Rangunia","রাঙ্গুনিয়া"],["Raozan","রাউজান"],["Sandwip","সন্দ্বীপ"],["Satkania","সাতকানিয়া"],["Sitakunda","সীতাকুন্ড"]],"Cumilla":[["Adarsha Sadar","কুমিল্লা আদর্শ সদর"],["Barura","বরুড়া"],["Brahmanpara","ব্রাহ্মণপাড়া"],["Burichang","বুড়িচং"],["Chandina","চান্দিনা"],["Chauddagram","চৌদ্দগ্রাম"],["Daudkandi","দাউদকান্দি"],["Debidwar","দেবিদ্বার"],["Homna","হোমনা"],["Laksam","লাকসাম"],["Lalmai","লালমাই"],["Manoharganj","মনোহরগঞ্জ"],["Meghna","মেঘনা"],["Muradnagar","মুরাদনগর"],["Nangalkot","নাঙ্গলকোট"],["Sadar Dakkhin","সদর দক্ষিণ"],["Titas","তিতাস"]],"Cox's Bazar":[["Chakaria","চকরিয়া"],["Coxs Bazar Sadar","কক্সবাজার সদর"],["Eidgaon","ঈদগাঁও"],["Kutubdia","কুতুবদিয়া"],["Maheshkhali","মহেশখালী"],["Pekua","পেকুয়া"],["Ramu","রামু"],["Teknaf","টেকনাফ"],["Ukhia","উখিয়া"]],"Khagrachari":[["Dighinala","দিঘীনালা"],["Guimara","গুইমারা"],["Khagrachhari Sadar","খাগড়াছড়ি সদর"],["Lakkhichhari","লক্ষীছড়ি"],["Mahalchhari","মহালছড়ি"],["Manikchhari","মানিকছড়ি"],["Matiranga","মাটিরাঙ্গা"],["Panchhari","পানছড়ি"],["Ramgarh","রামগড়"]],"Lakshmipur":[["Kamalnagar","কমলনগর"],["Lakshmipur Sadar","লক্ষ্মীপুর সদর"],["Raipur","রায়পুর"],["Ramganj","রামগঞ্জ"],["Ramgati","রামগতি"]],"Noakhali":[["Begumganj","বেগমগঞ্জ"],["Chatkhil","চাটখিল"],["Companiganj","কোম্পানীগঞ্জ"],["Hatiya","হাতিয়া"],["Kabirhat","কবিরহাট"],["Noakhali Sadar","নোয়াখালী সদর"],["Senbag","সেনবাগ"],["Sonaimuri","সোনাইমুড়ী"],["Subarnachar","সুবর্ণচর"]],"Rangamati":[["Baghaichhari","বাঘাইছড়ি"],["Barkal","বরকল"],["Belaichhari","বিলাইছড়ি"],["Jurachhari","জুরাছড়ি"],["Kaptai","কাপ্তাই"],["Kawkhali","কাউখালী"],["Langadu","লংগদু"],["Naniarchar","নানিয়ারচর"],["Rajasthali","রাজস্থলী"],["Rangamati Sadar","রাঙ্গামাটি সদর"]],"Feni":[["Chhagalnaiya","ছাগলনাইয়া"],["Daganbhuiyan","দাগনভূঞা"],["Feni Sadar","ফেনী সদর"],["Fulgazi","ফুলগাজী"],["Parashuram","পরশুরাম"],["Sonagazi","সোনাগাজী"]],"Bagerhat":[["Bagerhat Sadar","বাগেরহাট সদর"],["Chitalmari","চিতলমারী"],["Fakirhat","ফকিরহাট"],["Kachua","কচুয়া"],["Mollahat","মোল্লাহাট"],["Mongla","মোংলা"],["Morelganj","মোড়েলগঞ্জ"],["Rampal","রামপাল"],["Sharankhola","শরণখোলা"]],"Chuadanga":[["Alamdanga","আলমডাঙ্গা"],["Chuadanga Sadar","চুয়াডাঙ্গা সদর"],["Damurhuda","দামুড়হুদা"],["Jibannagar","জীবননগর"]],"Jashore":[["Abhaynagar","অভয়নগর"],["Bagharpara","বাঘারপাড়া"],["Chaugachha","চৌগাছা"],["Jashore Sadar","যশোর সদর"],["Jhikargachha","ঝিকরগাছা"],["Keshabpur","কেশবপুর"],["Manirampur","মণিরামপুর"],["Sharsha","শার্শা"]],"Jhenaidah":[["Harinakundu","হরিণাকুন্ডু"],["Jhenaidah Sadar","ঝিনাইদহ সদর"],["Kaliganj","কালীগঞ্জ"],["Kotchandpur","কোটচাঁদপুর"],["Maheshpur","মহেশপুর"],["Shailkupa","শৈলকুপা"]],"Khulna":[["Batiaghata","বটিয়াঘাটা"],["Dacope","দাকোপ"],["Daulatpur","দৌলতপুর"],["Dighalia","দিঘলিয়া"],["Dumuria","ডুমুরিয়া"],["Khalishpur","খালিশপুর"],["Khan Jahan Ali","খানজাহান আলী"],["Khulna Sadar","খুলনা সদর"],["Koyra","কয়রা"],["Paikgachha","পাইকগাছা"],["Phultala","ফুলতলা"],["Rupsa","রূপসা"],["Sonadanga","সোনাডাঙ্গা"],["Terokhada","তেরখাদা"]],"Kushtia":[["Bheramara","ভেড়ামারা"],["Daulatpur","দৌলতপুর"],["Khoksa","খোকসা"],["Kumarkhali","কুমারখালী"],["Kushtia Sadar","কুষ্টিয়া সদর"],["Mirpur","মিরপুর"]],"Magura":[["Magura Sadar","মাগুরা সদর"],["Mohammadpur","মহম্মদপুর"],["Shalikha","শালিখা"],["Sreepur","শ্রীপুর"]],"Meherpur":[["Gangni","গাংনী"],["Meherpur Sadar","মেহেরপুর সদর"],["Mujibnagar","মুজিবনগর"]],"Narail":[["Kalia","কালিয়া"],["Lohagara","লোহাগড়া"],["Narail Sadar","নড়াইল সদর"]],"Satkhira":[["Ashashuni","আশাশুনি"],["Debhata","দেবহাটা"],["Kalaroa","কলারোয়া"],["Kaliganj","কালিগঞ্জ"],["Satkhira Sadar","সাতক্ষীরা সদর"],["Shyamnagar","শ্যামনগর"],["Tala","তালা"]],"Habiganj":[["Ajmiriganj","আজমিরীগঞ্জ"],["Bahubal","বাহুবল"],["Baniachong","বানিয়াচং"],["Chunarughat","চুনারুঘাট"],["Habiganj Sadar","হবিগঞ্জ সদর"],["Lakhai","লাখাই"],["Madhabpur","মাধবপুর"],["Nabiganj","নবীগঞ্জ"],["Shayestaganj","শায়েস্তাগঞ্জ"]],"Moulvibazar":[["Baralekha","বড়লেখা"],["Juri","জুড়ী"],["Kamalganj","কমলগঞ্জ"],["Kulaura","কুলাউড়া"],["Moulvibazar Sadar","মৌলভীবাজার সদর"],["Rajnagar","রাজনগর"],["Sreemangal","শ্রীমঙ্গল"]],"Sunamganj":[["Bishwambharpur","বিশ্বম্ভরপুর"],["Chhatak","ছাতক"],["Derai","দিরাই"],["Dharmapasha","ধর্মপাশা"],["Dowarabazar","দোয়ারাবাজার"],["Jagannathpur","জগন্নাথপুর"],["Jamalganj","জামালগঞ্জ"],["Madhyanagar","মধ্যনগর"],["Shalla","শাল্লা"],["Shantiganj","শান্তিগঞ্জ"],["Sunamganj Sadar","সুনামগঞ্জ সদর"],["Tahirpur","তাহিরপুর"]],"Sylhet":[["Balaganj","বালাগঞ্জ"],["Beanibazar","বিয়ানীবাজার"],["Bishwanath","বিশ্বনাথ"],["Companiganj","কোম্পানীগঞ্জ"],["Dakkhin Surma","দক্ষিণ সুরমা"],["Fenchuganj","ফেঞ্চুগঞ্জ"],["Golapganj","গোলাপগঞ্জ"],["Gowainghat","গোয়াইনঘাট"],["Jaintapur","জৈন্তাপুর"],["Jalalabad","জালালাবাদ"],["Kanaighat","কানাইঘাট"],["Osmaninagar","ওসমানী নগর"],["Sylhet Sadar","সিলেট সদর"],["Zakiganj","জকিগঞ্জ"],["Zindabazar","জিন্দাবাজার"]]};
      var COLOUR_NAMES = {
        "#33322E":["গাঢ় ধূসর","Charcoal"],"#7A8B7A":["সেজ সবুজ","Sage green"],"#C4B49A":["বালি রঙ","Sand"],"#5F748C":["স্লেট নীল","Slate blue"],
        "#E4DED0":["ক্রিম","Cream"],"#2E2E2E":["কালো","Black"],"#7D9B8A":["মিন্ট সবুজ","Mint green"],"#A9714B":["ট্যান","Tan"],
        "#F0EAD8":["আইভরি","Ivory"],"#3A3A38":["গ্রাফাইট","Graphite"],"#8C9A8E":["ধূসর সবুজ","Grey green"],"#C9A86A":["সোনালি","Golden"],
        "#FFFFFF":["সাদা","White"],"#2F3331":["গাঢ় সবুজ-কালো","Deep green-black"],"#9DB4A6":["হালকা সবুজ","Light green"],"#7A6A55":["বাদামি","Brown"],
        "#8C3B2E":["ইট লাল","Brick red"],"#2E4A3A":["গাঢ় সবুজ","Deep green"],"#D8C9A3":["বেইজ","Beige"],
        "#C23B2E":["লাল","Red"],"#2E5A8C":["নীল","Blue"],"#E3B93B":["হলুদ","Yellow"],
        "#E4572E":["কমলা","Orange"],"#2E7D5B":["সবুজ","Green"],"#F2C230":["উজ্জ্বল হলুদ","Bright yellow"],"#3B5BAA":["রয়েল নীল","Royal blue"],
        "#2E7D4F":["ঘাস সবুজ","Grass green"],"#F0EDE4":["অফ-হোয়াইট","Off-white"],
        "#EDE6D6":["মুক্তো সাদা","Pearl white"],"#8C7A5B":["খাকি","Khaki"],"#4A4A48":["ধূসর","Grey"],
        "#D8B45A":["সোনালি হলুদ","Gold"],"#7A9B7E":["পাতা সবুজ","Leaf green"],"#C97B4A":["কপার","Copper"],"#5B4A8C":["বেগুনি","Purple"],
        "#3FA08C":["টিল","Teal"],"#B76E4B":["টেরাকোটা","Terracotta"],"#8C5A3C":["চকলেট","Chocolate"],"#D8C0A0":["হালকা বেইজ","Light beige"],"#5F4A38":["গাঢ় বাদামি","Dark brown"]
      };
      function colourName(hex){ var c = COLOUR_NAMES[String(hex||"").toUpperCase()] || COLOUR_NAMES[hex]; return c ? c[lang === "bn" ? 0 : 1] : (hex || ""); }
      /* English is the default language; Bangla is the secondary option.
         A visitor's explicit toggle choice is remembered on their device. */
      var lang = (function(){ try { var v = JSON.parse(localStorage.getItem("vb_lang") || "null"); return (v === "bn" || v === "en") ? v : "en"; } catch(e){ return "en"; } })();
      var STR = {
        nav_home:["হোম","Home"], nav_products:["পণ্য","Products"], nav_about:["আমাদের সম্পর্কে","About us"],
        nav_categories:["ক্যাটাগরি","Categories"], nav_tips:["টিপস","Tips"],
        shop_now:["এখনই কিনুন","Shop now"], wa_order:["WhatsApp এ অর্ডার","Order on WhatsApp"],
        collection:["আমাদের কালেকশন","Our collection"], viral_products:["ভাইরাল পণ্যসমূহ","Viral products"],
        why:["কেন","Why"], quick_links:["কুইক লিংক","Quick links"], contact:["যোগাযোগ","Contact"], foot_cats:["ক্যাটাগরি","Categories"],
        cod_note:["ক্যাশ অন ডেলিভারি — সারা বাংলাদেশে","Cash on delivery — nationwide"],
        rights:["সর্বস্বত্ব সংরক্ষিত।","All rights reserved."],
        foot_made:["যত্নে তৈরি","Made with care"],
        hero_note:["প্রতিটি পণ্য পাঠানোর আগে আমরা নিজে হাতে যাচাই করি। ছবিতে যা দেখছেন, হাতে পাবেন ঠিক তাই।","Every product is checked by hand before dispatch. What you see is exactly what arrives."],
        meta_districts:["জেলায় ডেলিভারি","districts covered"],
        meta_products:["বাছাই করা পণ্য","curated products"],
        meta_cod:["ক্যাশ অন ডেলিভারি","Cash on delivery"],
        about_point2:["যাচাই করা পণ্য","hand-checked products"],
        about_point3t:["সহজ","Simple"], about_point3:["WhatsApp এ অর্ডার","ordering on WhatsApp"],
        tb_hours:["WhatsApp-এ অর্ডার করুন","Order on WhatsApp"],
        tb_cod:["ক্যাশ অন ডেলিভারি","Cash on delivery"],
        hero_offer:["সারা বাংলাদেশে ক্যাশ অন ডেলিভারি","Cash on delivery across Bangladesh"],
        svc1_t:["দ্রুত ডেলিভারি","Fast Delivery"], svc1_d:["সারা বাংলাদেশের ৬৪ জেলায়","Across all 64 districts"],
        svc2_t:["নিরাপদ পেমেন্ট","Secure Payment"], svc2_d:["ক্যাশ অন ডেলিভারি — পণ্য হাতে পেয়ে টাকা দিন","Cash on delivery — pay at your door"],
        svc3_t:["WhatsApp সাপোর্ট","WhatsApp Support"], svc3_d:["সাহায্যের জন্য WhatsApp-এ মেসেজ করুন","Message us on WhatsApp for help"],
        svc4_t:["অর্ডারে সাহায্য","Help With Your Order"], svc4_d:["কোনো সমস্যা হলে WhatsApp-এ জানান","Message us on WhatsApp if anything is wrong"],
        cat_kicker:["ক্যাটাগরি","Categories"], cat_title:["শীর্ষ ক্যাটাগরি","Top categories"],
        view_all:["সব পণ্য দেখুন →","View all products →"],
        shop_cat:["কেনাকাটা করুন →","Shop now →"],
        items_count:["টি পণ্য","products"],
        feat_kicker:["এই সপ্তাহের বাছাই","This week's picks"], feat_title:["ফিচার্ড পণ্য","Featured Products"],
        promo_kicker:["বাছাই করা কালেকশন","Featured collection"],
        promo_title:["আপনার ঘরের জন্য বাছাই করা পণ্য","Hand-picked products for your home"],
        promo_text:["ঘরোয়া আইটেম, গেমস ও শোপিস দেখুন — সারা দেশে ক্যাশ অন ডেলিভারি।","Browse household items, games and showpieces — cash on delivery nationwide."],
        promo_btn:["পণ্য দেখুন","Shop products"],
        sort_label:["সাজান:","Sort:"],
        sort_featured:["ফিচার্ড","Featured"], sort_popular:["জনপ্রিয়তা","Popularity"],
        sort_low:["দাম: কম থেকে বেশি","Price: low to high"], sort_high:["দাম: বেশি থেকে কম","Price: high to low"],
        search_ph:["পণ্য খুঁজুন…","Search for products..."],
        search_for:["এর জন্য ফলাফল:","Results for:"],
        clear_search:["সার্চ মুছুন","Clear search"],
        testi_kicker:["কাস্টমারদের কথা","Customer stories"], testi_title:["ক্রেতারা যা বলছেন","What buyers say"],
        team_kicker:["টিম মেম্বার","Team members"], team_title:["আমাদের টিম","Our Team"],
        tips_kicker:["গাইড ও টিপস","Guides & tips"], tips_title:["পণ্য ব্যবহারের টিপস","Product tips & guides"],
        read_more:["সম্পর্কিত পণ্য দেখুন →","See related products →"],
        your_cart:["আপনার কার্ট","Your cart"], your_wishlist:["আপনার উইশলিস্ট","Your wishlist"],
        subtotal:["সাবটোটাল","Subtotal"], total:["সর্বমোট","Total"],
        delivery_flat:["ডেলিভারি চার্জ এলাকা অনুযায়ী","Delivery charge depends on your area"], delivery_flat_amt:["ডেলিভারি চার্জ এলাকা অনুযায়ী","Delivery charge depends on your area"],
        f_name:["আপনার নাম","Your name"], f_phone:["মোবাইল নম্বর","Mobile number"], f_addr:["সম্পূর্ণ ঠিকানা","Full address"],
        checkout:["WhatsApp এ অর্ডার করুন","Order on WhatsApp"],
        all:["সব","All"], out_of_stock:["স্টক আউট","Out of stock"], in_stock:["স্টকে আছে","In stock"],
        hot:["জনপ্রিয়","Hot"],
        added:["কার্টে যোগ হয়েছে","Added to cart"], removed:["কার্ট থেকে সরানো হয়েছে","Removed from cart"],
        cart_empty:["আপনার কার্ট খালি। পণ্য যোগ করে আবার আসুন!","Your cart is empty. Add some products first!"],
        wish_empty:["আপনার উইশলিস্ট খালি। পছন্দের পণ্যে হার্ট চাপ দিন!","Your wishlist is empty. Tap the heart on products you like!"],
        wish_added:["উইশলিস্টে যোগ হয়েছে","Added to wishlist"], wish_removed:["উইশলিস্ট থেকে সরানো হয়েছে","Removed from wishlist"],
        remove:["সরান","Remove"],
        add_to_cart:["কার্টে যোগ করুন","Add to Cart"],
        quick_add:["দ্রুত যোগ করুন","QUICK ADD"],
        cart_label:["কার্ট খুলুন","Open cart"], wish_label:["উইশলিস্ট খুলুন","Open wishlist"], close_label:["বন্ধ করুন","Close"],
        wa_chat:["WhatsApp-এ চ্যাট করুন","Chat on WhatsApp"],
        qty_minus:["পরিমাণ কমান","Decrease quantity"], qty_plus:["পরিমাণ বাড়ান","Increase quantity"],
        ph_name:["আপনার পুরো নাম লিখুন","Enter your full name"],
        ph_phone:["01XXXXXXXXX","01XXXXXXXXX"],
        ph_addr:["বাড়ি/হোল্ডিং, রোড, এলাকা, জেলা","House, road, area, district"],
        no_products:["কোনো পণ্য পাওয়া যায়নি। অন্য নামে খুঁজে দেখুন।","No products found. Try a different search."],
        products_coming:["নতুন প্রোডাক্ট শীঘ্রই আসছে — আমরা আসল প্রোডাক্টগুলো একটা একটা করে যোগ করছি। ততদিন যেকোনো প্রশ্নে WhatsApp বা Messenger-এ মেসেজ করুন।","New products are coming soon — we are adding our real products one by one. Until then, message us on WhatsApp or Messenger with any question."],
        products_loading:["প্রোডাক্ট লোড হচ্ছে… একটু অপেক্ষা করুন।","Loading products… please wait a moment."],
        products_load_failed:["প্রোডাক্ট লোড করা যায়নি — ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন, অথবা WhatsApp-এ মেসেজ করুন।","Products could not be loaded — check your internet connection and try again, or message us on WhatsApp."],
        products_retry:["আবার চেষ্টা করুন","Try again"],
        showing:["টি পণ্য দেখানো হচ্ছে","products"], showing_one:["টি পণ্য দেখানো হচ্ছে","product"],
        reviews:["টি রিভিউ","reviews"],
        quick_view:["কুইক ভিউ","Quick view"],
        wishlist:["উইশলিস্ট","Wishlist"],
        order_this:["এই পণ্যটি WhatsApp এ অর্ডার","Order this on WhatsApp"],
        doc_title:["Viral Bazar — ঘরোয়া, গেমস ও শোপিস আইটেম","Viral Bazar — Household, Games & Showpieces"],
        about_extra:["যেকোনো প্রশ্নে WhatsApp এ সরাসরি কথা বলুন — আমাদের টিম সবসময় আপনার পাশে।","Have a question? Talk to us directly on WhatsApp — our team is always here for you."],
        form_err:["অর্ডারের জন্য নাম, মোবাইল নম্বর ও ঠিকানা দিন।","Please enter your name, mobile number and address to order."],
        order_hello:["আসসালামু আলাইকুম! আমি Viral Bazar থেকে অর্ডার করতে চাই:","Hello! I would like to order from Viral Bazar:"],
        order_name:["নাম","Name"], order_phone:["মোবাইল","Mobile"], order_addr:["ঠিকানা","Address"],
        order_delivery:["ডেলিভারি চার্জ","Delivery charge"], order_total:["সর্বমোট","Total"],
        my_orders:["আমার অর্ডার","My Orders"],
        step_cart:["১. কার্ট","1. Cart"], step_details:["২. আপনার তথ্য","2. Your details"], step_confirm:["৩. নিশ্চিত করুন","3. Confirm"],
        checkout_title:["চেকআউট","Checkout"], confirm_title:["অর্ডার নিশ্চিত করুন","Confirm your order"],
        f_delivery_area:["ডেলিভারি এলাকা","Delivery area"], f_district:["জেলা","District"], f_area:["থানা / উপজেলা","Thana / Upazila"], f_landmark:["ল্যান্ডমার্ক (ঐচ্ছিক)","Landmark (optional)"], f_note:["অর্ডার নোট (ঐচ্ছিক)","Order note (optional)"],
        ph_area:["থানা / উপজেলা খুঁজুন — যেমন: মিরপুর, সদর","Search thana / upazila — e.g. Mirpur, Sadar"], ph_landmark:["কাছের পরিচিত জায়গা","A nearby well-known place"], ph_note:["ডেলিভারি নিয়ে কোনো নির্দেশনা থাকলে লিখুন","Any delivery instructions"],
        sel_district:["জেলা খুঁজুন — যেমন: বরিশাল, Dhaka","Search district — e.g. Dhaka, বরিশাল"],
        cod_title:["ক্যাশ অন ডেলিভারি","Cash on Delivery"], cod_desc:["পণ্য হাতে পেয়ে ডেলিভারি ম্যানকে টাকা পরিশোধ করুন। কোনো অগ্রিম পেমেন্ট লাগবে না।","Pay the delivery person when you receive your products. No advance payment needed."],
        delivery_lbl:["ডেলিভারি চার্জ","Delivery charge"], pay_on_delivery:["ডেলিভারিতে পরিশোধযোগ্য","To pay on delivery"],
        clear_cart:["কার্ট খালি করুন","Clear cart"], cart_cleared:["কার্ট খালি করা হয়েছে","Cart cleared"],
        proceed_checkout:["চেকআউটে এগিয়ে যান","Proceed to checkout"], review_order:["অর্ডার রিভিউ করুন","Review order"], place_order:["অর্ডার নিশ্চিত করুন","Place order"], back:["← ফিরে যান","← Back"],
        buy_now:["অর্ডার করুন","Order Now"],
        stock_cap:["দুঃখিত, এই পণ্যের স্টক সীমা শেষ — কার্টে সর্বোচ্চ পরিমাণই আছে।","Sorry, that is the maximum available stock for this product."],
        stock_cap_n:["দুঃখিত, মাত্র ","Sorry, only "],
        stock_cap_left:["টি স্টকে আছে — তার বেশি যোগ করা যাবে না।"," available — you cannot add more."],
        buy_now_note:["Order Now: শুধু এই পণ্যটিই অর্ডার হবে। আপনার আগের কার্ট যেমন আছে তেমনই থাকবে।","Order Now: only this item will be ordered. Your existing cart stays untouched."],
        delivery_by_district:["এলাকা অনুযায়ী চার্জ","charge depends on your area"],
        delivery_pick_district:["জেলা বেছে নিলে ডেলিভারি চার্জ দেখাবে","Pick your district to see the delivery charge"],
        delivery_estimate:["এলাকা অনুযায়ী","depends on your area"],
        pd_review_pending:["অনুমোদনের অপেক্ষায়","Pending approval"],
        pd_review_device:["এই ডিভাইসে সেভ করা","Saved on this device"],
        colour:["রঙ","Colour"], select_colour:["রঙ বেছে নিন:","Choose colour:"],
        err_name:["অনুগ্রহ করে আপনার পুরো নাম লিখুন (কমপক্ষে ৩ অক্ষর)।","Please enter your full name (at least 3 characters)."],
        err_phone:["সঠিক মোবাইল নম্বর দিন — 01 দিয়ে শুরু ১১ ডিজিট (যেমন 01XXXXXXXXX) অথবা +880 ফরম্যাট।","Enter a valid mobile number — 11 digits starting with 01, or the +880 format."],
        err_addr:["অনুগ্রহ করে সম্পূর্ণ ঠিকানা লিখুন (বাড়ি/হোল্ডিং, রোডসহ)।","Please enter your full address (house/holding, road)."],
        err_district:["তালিকা থেকে আপনার জেলা বেছে নিন (নাম লিখে খুঁজুন)।","Please pick your district from the list (type to search)."],
        err_area:["অনুগ্রহ করে থানা / উপজেলা বেছে নিন বা লিখুন।","Please pick or type your thana / upazila."],
        order_id_lbl:["অর্ডার নম্বর","Order ID"], order_placed:["আপনার অর্ডার তৈরি হয়েছে!","Your order is ready!"],
        order_placed_sub:["অর্ডারটি সম্পূর্ণ করতে নিচের বাটনে চাপ দিয়ে WhatsApp-এ পাঠিয়ে দিন। WhatsApp-এ পাঠালেই আপনার অর্ডার নিশ্চিত হবে — আমরা কল করে যাচাই করে ডেলিভারি শুরু করব।","Tap the button below to send it on WhatsApp. Your order is confirmed once sent on WhatsApp — we will call to verify and start delivery."],
        send_wa:["WhatsApp-এ অর্ডার পাঠান","Send order on WhatsApp"], call_us:["কল করুন","Call us"],
        continue_shopping:["কেনাকাটা চালিয়ে যান","Continue shopping"],
        order_items:["পণ্যসমূহ","Items"], customer_lbl:["ক্রেতার তথ্য","Customer details"],
        status_sent:["WhatsApp-এ পাঠানো হয়েছে","Sent via WhatsApp"],
        no_orders:["এখনো কোনো অর্ডার করেননি। পছন্দের পণ্য অর্ডার করলেই এখানে দেখতে পাবেন।","You have not placed any orders yet. Orders you place will appear here."],
        reorder:["আবার অর্ডার করুন","Reorder"], ask_order:["অর্ডার নিয়ে জিজ্ঞাসা","Ask about this order"],
        reordered:["পণ্যগুলো কার্টে যোগ হয়েছে","Items added back to cart"],
        ask_msg:["আসসালামু আলাইকুম! আমার অর্ডার সম্পর্কে জানতে চাই। অর্ডার নম্বর: ","Hello! I have a question about my order. Order ID: "],
        qty_lbl:["পরিমাণ","Qty"], note_lbl:["নোট","Note"],
        shop_now_btn:["পণ্য দেখুন","Browse products"],
        delivery_inside:["বরিশাল জেলা","Barishal district"], delivery_outside:["অন্য জেলা","Other districts"],
        nav_track:["অর্ডার ট্র্যাক করুন","Track Order"],
        track_title:["অর্ডার ট্র্যাক করুন","Track your order"],
        track_sub:["অর্ডার নম্বর ও অর্ডারের সময় দেওয়া মোবাইল নম্বর দিন — আপনার অর্ডারের সর্বশেষ অবস্থা দেখতে পাবেন।","Enter your order ID and the mobile number used for the order to see its latest status."],
        track_id_ph:["যেমন: VB-123456 বা #ORD-1001","e.g. VB-123456 or #ORD-1001"],
        track_btn:["ট্র্যাক করুন","Track order"], track_searching:["খোঁজা হচ্ছে…","Searching…"],
        track_err_input:["সঠিক অর্ডার নম্বর ও ১১ ডিজিটের মোবাইল নম্বর দিন।","Please enter a valid order ID and an 11-digit mobile number."],
        track_notfound:["এই অর্ডার নম্বর ও মোবাইল নম্বর দিয়ে কোনো অর্ডার পাওয়া যায়নি। নম্বর দুটি যাচাই করে আবার চেষ্টা করুন, অথবা WhatsApp-এ আমাদের জিজ্ঞাসা করুন।","No order was found with this order ID and mobile number. Please check both and try again, or ask us on WhatsApp."],
        track_local_note:["এই অর্ডারটি এই ডিভাইস থেকে করা হয়েছিল।","This order was placed from this device."],
        status_lbl:["অবস্থা","Status"],
        st_pending:["নতুন","New"], st_confirmed:["কনফার্মড","Confirmed"], st_packed:["প্যাকড","Packed"], st_shipped:["ডিসপ্যাচ হয়েছে","Dispatched"], st_delivered:["ডেলিভারি হয়েছে","Delivered"], st_cancelled:["বাতিল","Cancelled"], st_returned:["ফেরত এসেছে","Returned"],
        invoice_btn:["ইনভয়েস দেখুন","View invoice"], invoice_pdf_btn:["ইনভয়েস PDF ডাউনলোড","Download invoice PDF"], invoice_title:["ইনভয়েস","Invoice"], inv_date:["তারিখ","Date"], price_lbl:["দাম","Price"],
        print_btn:["ইনভয়েস PDF ডাউনলোড করুন","Download invoice PDF"], close_btn:["বন্ধ করুন","Close"],
        inv_thanks:["Viral Bazar থেকে কেনাকাটার জন্য ধন্যবাদ! কোনো সমস্যা হলে WhatsApp-এ যোগাযোগ করুন।","Thank you for shopping with Viral Bazar! For any issue, reach us on WhatsApp."],
        placing:["অর্ডার পাঠানো হচ্ছে…","Placing your order…"],
        err_stock:["দুঃখিত, কার্টের একটি পণ্যের স্টক শেষ হয়ে গেছে। কার্ট যাচাই করে আবার চেষ্টা করুন।","Sorry, an item in your cart just went out of stock. Please review your cart and try again."],
        err_validation:["তথ্যে কিছু ভুল আছে — নাম, মোবাইল নম্বর ও ঠিকানা যাচাই করে আবার চেষ্টা করুন।","Some details look invalid — please check your name, mobile number and address and try again."],
        err_server:["সার্ভারে সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন, অথবা WhatsApp-এ অর্ডার করুন।","Something went wrong on the server. Please try again shortly, or order on WhatsApp."],
        order_placed_sub2:["আপনার অর্ডার আমাদের সিস্টেমে জমা হয়েছে। আমরা কল করে যাচাই করে ডেলিভারি শুরু করব — অর্ডার নম্বর দিয়ে যেকোনো সময় ট্র্যাক করতে পারবেন।","Your order has been received in our system. We will call to verify and start delivery — you can track it anytime with your order ID."],

        f_email:["ইমেইল (ঐচ্ছিক — অর্ডার কনফার্মেশনের জন্য)","Email (optional — for order confirmation)"],
        ph_email:["you@example.com","you@example.com"],
        err_email:["সঠিক ইমেইল ঠিকানা দিন, অথবা ঘরটি খালি রাখুন।","Please enter a valid email address, or leave it empty."],
        email_lbl:["ইমেইল","Email"],
        email_sending:["কনফার্মেশন ইমেইল পাঠানো হচ্ছে…","Sending your confirmation email…"],
        email_sent:["কনফার্মেশন ইমেইল পাঠানো হয়েছে: ","Confirmation email sent to "],
        email_failed:["ইমেইল পাঠানো যায়নি — চিন্তা নেই, আপনার অর্ডার আমাদের সিস্টেমে আছে। আমরা ফোন/WhatsApp-এ যোগাযোগ করে যাচাই করব।","The email could not be sent — no worry, your order is in our system. We will call / WhatsApp you to verify."],
        email_failed_wa:["ইমেইল পাঠানো যায়নি — নিচের বাটনে WhatsApp-এ অর্ডারটি পাঠিয়ে দিন, তাহলেই অর্ডার নিশ্চিত হবে।","The email could not be sent — please send the order on WhatsApp below to confirm it."],
        pd_back:["← সব পণ্যে ফিরে যান","← Back to all products"],
        pd_home:["হোম","Home"], pd_products:["পণ্য","Products"],
        pd_in_stock:["স্টকে আছে","In stock"], pd_low_stock:["স্টক প্রায় শেষ — মাত্র ","Low stock — only "],
        pd_left:["টি বাকি","left"], pd_available:["টি পাওয়া যাচ্ছে","available"],
        pd_out_stock:["স্টক শেষ — এই মুহূর্তে অর্ডার করা যাচ্ছে না","Out of stock — cannot be ordered right now"],
        pd_size:["সাইজ বেছে নিন","Choose size"], pd_selected:["বেছে নিয়েছেন","Selected"],
        pd_qty:["পরিমাণ","Quantity"], pd_only:["সর্বোচ্চ ","Maximum "],
        pd_desc:["পণ্যের বিবরণ","Product description"],
        pd_reviews:["কাস্টমার রিভিউ","Customer reviews"],
        pd_no_reviews:["এখনো কোনো রিভিউ নেই — প্রথম রিভিউটি আপনিই দিন।","No reviews yet — be the first to review this product."],
        pd_write_review:["রিভিউ লিখুন","Write a review"],
        pd_review_sub:["আপনার অভিজ্ঞতা অন্য ক্রেতাদের সাহায্য করবে।","Your experience helps other shoppers."],
        pd_your_name:["আপনার নাম","Your name"], pd_your_rating:["আপনার রেটিং","Your rating"],
        pd_your_review:["আপনার মন্তব্য","Your review"],
        pd_review_ph:["পণ্যটি কেমন লাগলো লিখুন…","How was the product?"],
        pd_submit_review:["রিভিউ জমা দিন","Submit review"],
        pd_review_saved_server:["ধন্যবাদ! আপনার রিভিউ জমা হয়েছে — যাচাইয়ের পর প্রকাশিত হবে।","Thank you! Your review has been submitted — it will appear after approval."],
        pd_review_saved_local:["ধন্যবাদ! রিভিউটি এই ডিভাইসে সেভ হয়েছে (সার্ভারে এখনো পাঠানো যায়নি)।","Thank you! Your review is saved on this device (it could not reach the server yet)."],
        pd_review_err:["নাম, রেটিং ও মন্তব্য — তিনটিই দিন।","Please add your name, a rating and a comment."],
        pd_reviews_server:["ক্রেতাদের রিভিউ","Reviews from customers"],
        pd_reviews_local:["এই ডিভাইসে সেভ করা রিভিউ (সার্ভার রিভিউ এখনো চালু হয়নি)","Reviews saved on this device (server reviews are not live yet)"],
        pd_related:["আরও পণ্য দেখুন","You may also like"],
        share:["শেয়ার করুন","Share"],
        share_link:["পণ্যের লিংক শেয়ার করুন","Share product link"],
        link_copied:["লিংক কপি হয়েছে ✓","Link copied ✓"],
        link_copy_failed:["লিংক কপি করা যায়নি — ঠিকানার বার থেকে কপি করুন","Could not copy the link — copy it from the address bar"],
        pd_delivery_t:["ডেলিভারি ও ক্যাশ অন ডেলিভারি","Delivery & Cash on Delivery"],
        pd_checked_t:["হাতে যাচাই করা পণ্য","Checked by hand"],
        pd_checked_d:["পাঠানোর আগে প্রতিটি পণ্য আমরা নিজে যাচাই করি।","Every product is checked by us before dispatch."],
        pd_return_t:["সাহায্য দরকার?","Need help?"],
        pd_return_d:["কোনো সমস্যা হলে WhatsApp-এ জানান, আমরা সাহায্য করব।","Message us on WhatsApp if anything is wrong and we will help."],
        size_lbl:["সাইজ","Size"],
        admin_title:["অ্যাডমিন","Admin"],
        admin_panel_btn:["অ্যাডমিন প্যানেল","Admin Panel"],
        admin_setup_title:["অর্ডার সিস্টেম এখনো সংযুক্ত হয়নি","Order system not connected yet"],
        admin_setup_body:["অ্যাডমিন প্যানেল চালু করতে Supabase প্রকল্পের URL ও anon key ওয়েবসাইটের ORDER_SYSTEM সেটিংসে বসাতে হবে। বিস্তারিত ধাপ order-system প্যাকেজের README-তে আছে। ততদিন অর্ডার আগের মতোই WhatsApp-এ আসবে।","To enable the admin panel, add your Supabase project URL and anon key to the ORDER_SYSTEM settings in the website code. Full steps are in the order-system package README. Until then, orders keep arriving on WhatsApp as before."],
        admin_email:["ইমেইল","Email"], admin_pass:["পাসওয়ার্ড","Password"], admin_login:["লগইন","Log in"], admin_logout:["লগ আউট","Log out"],
        admin_login_err:["লগইন হয়নি — ইমেইল ও পাসওয়ার্ড যাচাই করুন।","Login failed — please check your email and password."],
        admin_search_ph:["অর্ডার নম্বর বা মোবাইল দিয়ে খুঁজুন","Search by order ID or phone"],
        kpi_today:["আজকের অর্ডার","Today's orders"], kpi_pending:["পেন্ডিং অর্ডার","Pending orders"], kpi_revenue:["মোট আয় (ডেলিভারি হয়েছে)","Revenue (delivered)"], kpi_delivered:["ডেলিভারি হয়েছে","Delivered orders"],
        send_courier:["কুরিয়ারে পাঠান","Send to Courier"], courier_sent:["কুরিয়ারে পাঠানো হয়েছে","Sent to courier"], tracking_lbl:["ট্র্যাকিং","Tracking"],
        no_orders_admin:["কোনো অর্ডার পাওয়া যায়নি।","No orders found."],
        setup_pending_title:["সার্ভার সেটআপ এখনো শেষ হয়নি","Server setup isn't finished yet"],
        setup_pending_body:["আপনার Supabase প্রকল্প ওয়েবসাইটে সংযুক্ত হয়েছে, কিন্তু ডাটাবেস স্কিমা ও সার্ভার ফাংশন এখনো চালু হয়নি। তাই আপাতত অর্ডার WhatsApp-এই আসছে এবং কোনো অর্ডার হারাবে না। স্কিমা ও ফাংশন চালু হলেই ট্র্যাকিং ও অ্যাডমিন নিজে থেকেই লাইভ হয়ে যাবে।","Your Supabase project is connected to the website, but the database schema and server functions aren't live yet. For now orders keep coming via WhatsApp and no order will be lost. Tracking and admin will go live automatically once the schema and functions are deployed."],
        track_setup_pending:["সার্ভার সেটআপ এখনো শেষ হয়নি, তাই অনলাইন ট্র্যাকিং এখনো চালু হয়নি। এই ডিভাইস থেকে করা অর্ডার থাকলে তা নিচে দেখানো হবে; না থাকলে অর্ডার নম্বরটি রেখে দিন এবং WhatsApp-এ আমাদের জিজ্ঞাসা করুন — স্কিমা ও ফাংশন চালু হলেই এখান থেকে সরাসরি ট্র্যাক করা যাবে।","Server setup isn't finished yet, so online tracking isn't live. If you ordered from this device it will appear below; otherwise please keep your order ID and ask us on WhatsApp — you will be able to track right here once the schema and functions are live."],
        order_fallback_note:["দুঃখিত — সার্ভারে অর্ডারটি পৌঁছানো যায়নি, তাই অর্ডারটি এখনো আমাদের সিস্টেমে জমা হয়নি। নিচের সবুজ বাটনে চাপ দিয়ে WhatsApp-এ পাঠিয়ে দিন — WhatsApp-এ পাঠালেই অর্ডারটি সম্পূর্ণ হবে। এই ডিভাইসে ‘আমার অর্ডার’-এও থেকে যাবে।","Sorry — the order could not reach our server, so it is not in our system yet. Tap the green button below to send it on WhatsApp — that completes your order. It will also stay in My Orders on this device."],
        admin_setup_pending:["সার্ভার সেটআপ এখনো শেষ হয়নি বলে অ্যাডমিন প্যানেল এখনো চালু হয়নি। Supabase-এ স্কিমা চালিয়ে ফাংশনগুলো ডিপ্লয় করলেই লগইন, অর্ডার তালিকা ও কুরিয়ার পাঠানো নিজে থেকেই কাজ করবে। ততদিন অর্ডার WhatsApp-এই আসছে।","The admin panel isn't live yet because server setup isn't finished. Once the schema is run and the functions are deployed in Supabase, login, the order list and courier dispatch will work automatically. Until then, orders keep coming via WhatsApp."]
      };

      function s(key){ var v = STR[key]; if (!v) return key; return lang === "bn" ? (v[0] || v[1] || key) : (v[1] || v[0] || key); }
      function bnDigits(str){
        if (lang !== "bn") return String(str);
        var d = ["০","১","২","৩","৪","৫","৬","৭","৮","৯"];
        return String(str).replace(/[0-9]/g, function(c){ return d[+c]; });
      }
      function num(n){ return bnDigits(String(n)); }
      function taka(n){ return (SETTINGS.currency_symbol || "৳") + bnDigits(Number(n).toLocaleString("en-IN")); }
      function waLink(num_, text){
        var digits = String(num_).replace(/[^0-9]/g, "");
        var url = "https://wa.me/" + digits;
        if (text) url += "?text=" + encodeURIComponent(text);
        return url;
      }
      function catLabel(key){ var c = CATS[key]; if (!c) return key; return lang === "bn" ? (c.bn || c.en || key) : (c.en || c.bn || key); }
      function prodById(id){ return PRODUCTS.find(function(x){ return x.id == id || (x.sku && String(x.sku) === String(id)); }); }
      function pname(p){ return lang === "bn" ? (p.name_bn || p.name_en || "") : (p.name_en || p.name_bn || ""); }
      function pdesc(p){ return lang === "bn" ? (p.desc_bn || p.desc_en || "") : (p.desc_en || p.desc_bn || ""); }
      function esc(str){ return String(str == null ? "" : str).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"); }
      /* URL allowlist for DB/user-supplied href/src values: blocks
         javascript:, data:text/html, vbscript: and control-char tricks.
         Relative paths, https/http, tel, mailto, blob: and raster
         data:image URLs (admin photo upload preview) pass through. */
      function vbSafeUrl(u){
        var s = String(u == null ? "" : u).trim();
        if (!s) return "";
        if (/[\u0000-\u0020\u007f]/.test(s)) return "";
        if (/^(https?:|tel:|mailto:|blob:)/i.test(s)) return s;
        if (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(s)) return s;
        if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return "";
        if (/^\/\//.test(s)) return "https:" + s;
        return s;
      }
      /* Font-family names come from theme settings (DB): keep only
         letters/digits/spaces/hyphens so a value can never break out
         of a style attribute or inject extra CSS declarations. */
      /* Colour values from DB/cart go into style attributes: only a
         plain #rgb/#rrggbb may pass, anything else falls back. */
      function vbSafeHex(v, fb){ var t = String(v == null ? "" : v).trim(); return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(t) ? t : (fb || "#999999"); }
      function vbSafeFont(v){ return String(v == null ? "" : v).replace(/[^\p{L}\p{N} -]/gu, "").trim().slice(0, 60); }

      var ICONS = {
        plus: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
        trash: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
        heart: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
        eye: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/></svg>',
        bag: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
        share: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98"/></svg>'
      };
      /* Real variant data only: colours/sizes come from the product's
         own data (Supabase products row / published customizer meta).
         No hardcoded swatches, no name-inferred sizes. */
      var SWATCHES = {}; /* legacy holder, intentionally empty */
      function parseColours(v){
        var out = [];
        if (!Array.isArray(v)) return out;
        v.forEach(function(c){
          var hex = "", bn = "", en = "";
          if (c && typeof c === "object"){
            hex = String(c.hex || c.color || c.colour || c.value || "").trim();
            if (!/^#[0-9a-fA-F]{3,8}$/.test(hex)){ en = hex; hex = ""; }
            bn = String(c.name_bn || c.bn || "").trim();
            en = String(c.name_en || c.en || c.name || c.label || en || "").trim();
          } else {
            var t = String(c || "").trim();
            if (/^#[0-9a-fA-F]{3,8}$/.test(t)) hex = t; else en = t;
          }
          if (!hex && !en && !bn) return;
          if (hex && !en && !bn){ var cn = COLOUR_NAMES[hex.toUpperCase()] || COLOUR_NAMES[hex]; if (cn){ bn = cn[0]; en = cn[1]; } }
          var key = (hex || en || bn).toLowerCase();
          if (out.some(function(x){ return x.key === key; })) return;
          out.push({ key: key, hex: hex, name_bn: bn || en || hex, name_en: en || bn || hex });
        });
        return out;
      }
      function variantRows(p){
        var v = p && p.variants;
        if (v && !Array.isArray(v) && typeof v === "object") return v;
        return null;
      }
      function productColours(p){
        if (!p) return [];
        var own = parseColours(p.colours || p.colors || p.swatches);
        if (own.length) return own;
        var vr = variantRows(p);
        if (vr) return parseColours(vr.colours || vr.colors || vr.swatches);
        if (Array.isArray(p.variants)){
          return parseColours(p.variants.map(function(x){
            return x && typeof x === "object" ? (x.colour || x.color || x.hex || "") : "";
          }).filter(Boolean));
        }
        return [];
      }
      function colourLabelOf(c){ return c ? (lang === "bn" ? (c.name_bn || c.name_en) : (c.name_en || c.name_bn)) : ""; }
      var swatchSel = {};
      function starStr(r){ var full = Math.round(r); var out = ""; for (var i = 0; i < 5; i++) out += i < full ? "★" : "☆"; return out; }
      function offPct(p){ return p.old_price && p.old_price > p.price ? Math.round((1 - p.price / p.old_price) * 100) : 0; }

