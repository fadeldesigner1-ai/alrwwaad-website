/* ============================================================
   عامل Cloudflare لموقع مؤسسة الرواد
   - يقدّم ملفات الموقع كما هي
   - POST /api/apply : يحفظ صورة استمارة التقديم (JPEG) ويعيد رابطاً سرياً
   - GET  /f/<id>     : صفحة الاستمارة (تظهر كمعاينة صورة داخل واتساب)
   - GET  /f/<id>.jpg : الصورة نفسها
   الصور تُحفظ في Workers KV (مجاني) وتُحذف تلقائياً بعد 180 يوماً.
   ============================================================ */

const TTL_SECONDS = 60 * 60 * 24 * 180;
const MAX_BYTES = 2 * 1024 * 1024;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/apply") {
      if (request.method !== "POST") return json({ error: "method" }, 405);
      return saveForm(request, env, url);
    }

    const m = url.pathname.match(/^\/f\/([A-Za-z0-9_-]{20,40})(\.jpg)?$/);
    if (m) return showForm(m[1], !!m[2], env, url);

    return env.ASSETS.fetch(request);
  }
};

async function saveForm(request, env, url) {
  if (!env.FORMS) return json({ error: "storage-not-configured" }, 503);

  /* يُقبل الطلب من الموقع نفسه فقط */
  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) return json({ error: "origin" }, 403);

  const type = request.headers.get("Content-Type") || "";
  if (!type.startsWith("image/jpeg")) return json({ error: "type" }, 415);

  const body = await request.arrayBuffer();
  if (body.byteLength < 1000 || body.byteLength > MAX_BYTES) return json({ error: "size" }, 413);
  const head = new Uint8Array(body, 0, 3);
  if (head[0] !== 0xff || head[1] !== 0xd8 || head[2] !== 0xff) return json({ error: "not-jpeg" }, 415);

  const ref = (request.headers.get("X-Form-Ref") || "").replace(/[^A-Za-z0-9-]/g, "").slice(0, 24);
  const id = randomId();
  await env.FORMS.put("f:" + id, body, { expirationTtl: TTL_SECONDS, metadata: { ref, t: Date.now() } });

  return json({ id, url: url.origin + "/f/" + id });
}

async function showForm(id, wantImage, env, url) {
  if (!env.FORMS) return notFound();
  const { value, metadata } = await env.FORMS.getWithMetadata("f:" + id, { type: "arrayBuffer" });
  if (!value) return notFound();

  if (wantImage) {
    return new Response(value, {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=86400",
        "X-Robots-Tag": "noindex, nofollow"
      }
    });
  }

  const ref = (metadata && metadata.ref) || "";
  const img = url.origin + "/f/" + id + ".jpg";
  const title = "استمارة تقديم" + (ref ? " — " + ref : "");
  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)} | مؤسسة الرواد التعليمية النموذجية</title>
<meta property="og:type" content="article">
<meta property="og:site_name" content="مؤسسة الرواد التعليمية النموذجية">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="استمارة تقديم إلكترونية مرسلة عبر موقع المؤسسة alrwwaad.com">
<meta property="og:image" content="${img}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1240">
<meta property="og:image:height" content="1754">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico">
<style>
  @font-face{font-family:Alilato;src:url(/assets/alilato-extralight.woff) format("woff");font-weight:100 900}
  body{margin:0;background:#EAF6F9;font-family:Alilato,Tahoma,sans-serif;color:#0A2A33;-webkit-text-stroke:.35px currentColor}
  header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px;background:#fff;border-bottom:1px solid #DCEAEE;position:sticky;top:0}
  header b{color:#03788E;font-weight:200;font-size:18px;-webkit-text-stroke:.6px currentColor}
  a.btn{display:inline-flex;align-items:center;gap:8px;padding:10px 18px;border-radius:999px;background:#03788E;color:#fff;text-decoration:none;font-size:16px}
  main{max-width:860px;margin:20px auto 40px;padding:0 14px}
  img{display:block;width:100%;height:auto;border-radius:8px;box-shadow:0 30px 60px -30px rgba(2,74,89,.55)}
</style>
</head>
<body>
<header><b>${esc(title)}</b><a class="btn" href="${img}" download="${esc((ref || "form") + ".jpg")}">تنزيل الصورة</a></header>
<main><img src="${img}" alt="${esc(title)}" width="1240" height="1754"></main>
</body>
</html>`;
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, max-age=300",
      "X-Robots-Tag": "noindex, nofollow"
    }
  });
}

function randomId() {
  const b = new Uint8Array(18);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
}
function notFound() {
  return new Response("الاستمارة غير موجودة أو انتهت صلاحيتها.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" } });
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
