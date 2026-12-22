/* ============================================================
   Viral Bazar — 00-theme-and-language-init.js
   Runs in <head> before first paint: restores saved Bangla/English and light/dark choice.
   Plain classic script/CSS, loaded in numbered order from
   index.html (no modules, no eval — phone webviews block those).
   Full file map: assets/FILE-MAP.md
   ============================================================ */
/* English + light theme are the defaults; saved Bangla / theme choices are restored before first paint. */try{var vbSavedLang=JSON.parse(localStorage.getItem("vb_lang")||"null");if(vbSavedLang==="bn"||vbSavedLang==="en")document.documentElement.lang=vbSavedLang;var vbSavedTheme=JSON.parse(localStorage.getItem("vb_theme")||"null");document.documentElement.dataset.theme=(vbSavedTheme==="dark"?"dark":"light");}catch(e){document.documentElement.dataset.theme="light";}
