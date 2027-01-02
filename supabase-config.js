// SRYC Topluluk Mod Platformu — Supabase Bağlantı Ayarları
// NOT: Buradaki publishable key tarayıcıda kullanılmak üzere tasarlanmıştır.
// secret / service_role anahtarını KESİNLİKLE bu dosyaya koymayın!

window.SRYC_SUPABASE_CONFIG = {
  url: "https://wusfttypatocfclxovhi.supabase.co",
  publishableKey: "sb_publishable_LuTrdXmpBESlwFo9YDetEg_tfmt9eK2",
  modBucket: "mod-files",
  coverBucket: "mod-covers",
  maxModBytes: 25 * 1024 * 1024,   // 25 MB
  maxCoverBytes: 5 * 1024 * 1024,  // 5 MB
  allowedModExts: [".mcaddon", ".mcpack"],
  allowedCoverExts: [".jpg", ".jpeg", ".png", ".webp"]
};
