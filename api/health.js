export default async function handler(req, res) {
  const isCron = String(req.query?.cron || "") === "primetime" || String(req.query?.action || "") === "trigger";
  if (isCron) {
    // GüzelAI kombin otomasyonu kullanıcı talimatıyla günde 1 kez yalnızca yerel Desktop\guzel klasöründen çalışır.
    return res.status(200).json({
      status: "ok",
      cron: "disabled_local_desktop_guzel_only",
      dispatch: { ok: false, status: "disabled_single_daily_local_mode" },
      time: new Date().toISOString()
    });
  }

  return res.status(200).json({
    status: "ok",
    service: "guzelai",
    holding_agents: 50,
    holding_agencies: 9,
    time: new Date().toISOString(),
    ai: {
      platformAiConfigured: Boolean(process.env.GEMINI_API_KEY),
      byokEncryptionReady: Boolean(process.env.AI_KEY_ENCRYPTION_SECRET || process.env.GEMINI_API_KEY),
      googleLoginConfigured: Boolean(process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID),
      models: {
        text: process.env.GEMINI_TEXT_MODEL || "gemini-3.6-flash",
        image: process.env.GEMINI_IMAGE_MODEL || "gemini-3.1-flash-image",
        video: process.env.VEO_MODEL || "veo-3.1-generate-preview"
      }
    }
  });
}
