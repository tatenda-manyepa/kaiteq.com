// Runs by itself each time Netlify accepts a message from a form on kai-teq.com, and emails a
// KAI-TEQ styled copy to the shared inbox through Resend. Netlify > Environment variables needs RESEND_API_KEY.
const TO = 'hello@kai-teq.com';
const FROM = 'KAI-TEQ website <website@boshup.kai-teq.com>'; // boshup.kai-teq.com is the address verified in Resend

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const line = (v, max = 120) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const isEmail = v => /^[^\s@<>,;"']+@[^\s@<>,;"']+\.[^\s@<>,;"']+$/.test(v);

export function build(payload) {
  const d = payload.data || {};
  const waitlist = payload.form_name ? payload.form_name === 'boshup-waitlist' : !d.message;
  const name = line(d.name || `${d.first_name ?? ''} ${d.last_name ?? ''}`), email = line(d.email, 200), phone = line(d.phone, 40), business = line(d.business), interest = line(d.interest);
  const message = String(d.message ?? '').trim().slice(0, 8000);
  const first = line(d.first_name, 60) || name.split(' ')[0];
  const when = new Date(payload.created_at || Date.now()).toLocaleString('en-GB', { timeZone: 'Europe/London', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const subject = waitlist ? `BoshUp! early access: ${email}` : `New enquiry from ${name || email}${business ? ` (${business})` : ''}`;
  const title = waitlist ? 'New early access sign-up' : 'New website enquiry';
  const intro = waitlist ? 'Someone wants to know when BoshUp! launches.' : `${name || 'Someone'} would like to hear from you.`;
  const reply = isEmail(email) ? `mailto:${encodeURIComponent(email).replace('%40', '@')}?subject=${encodeURIComponent(waitlist ? 'BoshUp! early access' : 'Your enquiry to KAI-TEQ')}&body=${encodeURIComponent(first ? `Hi ${first},\n\n` : 'Hi,\n\n')}` : '';

  const rows = [['Name', name], ['Email', email], ['Phone', phone], ['Business', business], ['Interested in', interest], ['Received', when]].filter(r => r[1]);
  const font = "font-family:Inter,'Segoe UI',Helvetica,Arial,sans-serif;";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#eef2f9;">
<div style="display:none;max-height:0;overflow:hidden;">${esc(line(message, 110) || intro)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f9;"><tr><td align="center" style="padding:28px 14px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden;">
<tr><td style="background:#0b1630;padding:26px 32px;${font}">
<div style="font-size:24px;font-weight:800;color:#ffffff;line-height:1;">KAI-TE<span style="color:#f7a21b;">Q</span></div>
<div style="font-size:10px;letter-spacing:2px;color:#aebcd2;padding-top:8px;">OPERATIONAL INTELLIGENCE &amp; AUTOMATION</div></td></tr>
<tr><td style="height:4px;background:#f7a21b;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 32px 8px;${font}">
<h1 style="margin:0;font-size:26px;line-height:1.25;color:#0b1630;">${title}</h1>
<p style="margin:8px 0 0;font-size:16px;line-height:1.5;color:#5a6b86;">${esc(intro)}</p></td></tr>
${message ? `<tr><td style="padding:18px 32px 6px;${font}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#fff6e6;border-left:4px solid #f7a21b;border-radius:10px;padding:18px 20px;">
<div style="font-size:13px;font-weight:700;color:#a85f00;padding-bottom:6px;">What's slowing them down</div>
<div style="font-size:17px;line-height:1.55;color:#0b1630;">${esc(message).replace(/\r?\n/g, '<br>')}</div></td></tr></table></td></tr>` : ''}
<tr><td style="padding:16px 32px 4px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${rows.map(([k, v]) => `<tr><td width="120" valign="top" style="padding:11px 12px 11px 0;border-bottom:1px solid #e6ebf4;font-size:14px;color:#5a6b86;${font}">${k}</td><td valign="top" style="padding:11px 0;border-bottom:1px solid #e6ebf4;font-size:15px;font-weight:600;color:#0b1630;word-break:break-word;${font}">${k === 'Phone' ? `<a href="tel:${esc(v.replace(/[^\d+]/g, ''))}" style="color:#0b1630;">${esc(v)}</a>` : esc(v)}</td></tr>`).join('\n')}
</table></td></tr>
${reply ? `<tr><td style="padding:24px 32px 6px;"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:#f7a21b;border-radius:12px;"><a href="${esc(reply)}" style="display:inline-block;padding:14px 24px;font-size:16px;font-weight:700;color:#0b1630;text-decoration:none;${font}">Reply to ${esc(first || email)}</a></td></tr></table></td></tr>` : ''}
<tr><td style="padding:20px 32px 30px;font-size:13px;line-height:1.5;color:#7a89a3;${font}">${waitlist ? 'Sent from the BoshUp! early access box on kai-teq.com.' : 'Sent from the enquiry form on kai-teq.com. The website promises a reply within one working day.'}</td></tr>
</table></td></tr></table></body></html>`;
  const text = [title, '', ...rows.map(([k, v]) => `${k}: ${v}`), ...(message ? ['', message] : [])].join('\n');
  return { from: FROM, to: [TO], subject, html, text, ...(isEmail(email) ? { reply_to: email } : {}) };
}

export default async req => {
  const { payload } = await req.json();
  const key = process.env.RESEND_API_KEY;
  if (!key) { console.error('RESEND_API_KEY is missing, so the styled email was not sent.'); return new Response('no key', { status: 500 }); }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...(payload.id ? { 'Idempotency-Key': `form-${payload.id}` } : {}) },
    body: JSON.stringify(build(payload))
  });
  if (!r.ok) { console.error('Resend said no:', r.status, await r.text()); return new Response('not sent', { status: 502 }); }
  return new Response('sent');
};
