# DNS Setup Guide - Avoiding Proton Mail Conflicts

Complete DNS configuration for `rebuild.net` with both Proton Mail and Resend.

## Current Setup (Proton Mail)

Your existing DNS for email (DO NOT CHANGE):

```
Type: MX
Name: mail
Content: route1.mx.cloudflare.net (Priority: 79)

Type: MX
Name: mail
Content: route2.mx.cloudflare.net (Priority: 86)

Type: MX
Name: mail
Content: route3.mx.cloudflare.net (Priority: 91)

Type: TXT
Name: mail
Content: "v=spf1 include:_spf.mx.cloudflare.net ~all"

Type: TXT
Name: cf2024-1._domainkey
Content: "v=DKIM1; h=sha256; k=rsa; p=..."
```

**Leave all of these unchanged!** They handle your Proton Mail.

## New Records to Add (Resend on Subdomain)

Add these records for sending emails from `letter@mail.rebuild.net`:

### 1. Resend Verification (TXT)

```
Type: TXT
Name: mail
Content: "resend-verification=YOUR_CODE_FROM_RESEND"
```

**How to get this:**
1. Go to Resend dashboard → Domains
2. Add domain: `mail.rebuild.net`
3. Copy the verification code they provide

### 2. Resend DKIM (TXT)

```
Type: TXT
Name: resend._domainkey.mail
Content: "v=DKIM1; k=rsa; p=YOUR_KEY_FROM_RESEND"
```

**How to get this:**
1. Same Resend domain setup page
2. Copy the full DKIM record value

### 3. Resend SPF (TXT)

```
Type: TXT
Name: mail
Content: "v=spf1 include:resend.com ~all"
```

**Note:** This is a SECOND TXT record on the `mail` subdomain. Cloudflare supports multiple TXT records on the same name.

### 4. Vercel Website (CNAME)

```
Type: CNAME
Name: letter
Content: cname.vercel-dns.com
```

This points `letter.rebuild.net` to Vercel for your website.

## Final DNS Configuration

After adding Resend records, your `rebuild.net` DNS will have:

### A Records
```
A  @  216.198.7.91  (your main site)
```

### CNAME Records
```
CNAME  letter                      cname.vercel-dns.com
CNAME  www                         be4d5c00d097601d.vercel-dns.com
CNAME  _domainconnect              _domainconnect.gd.domaincontrol.com
CNAME  litesrv._domainkey         litesrv._domainkey.mlsend.com
CNAME  protonmail._domainkey      protonmail.domainkey.doovhlsjdjkvhkz.domains.proton.ch
CNAME  protonmail2._domainkey     protonmail2.domainkey.doovhlsjdjkvhkz.domains.proton.ch
CNAME  protonmail3._domainkey     protonmail3.domainkey.doovhlsjdjkvhkz.domains.proton.ch
```

### MX Records (Proton Mail - unchanged)
```
MX  mail  route1.mx.cloudflare.net  (79)
MX  mail  route2.mx.cloudflare.net  (86)
MX  mail  route3.mx.cloudflare.net  (91)
MX  @     mailsec.protonmail.ch     (20)
MX  @     mail.protonmail.ch        (10)
```

### NS Records (unchanged)
```
NS  @  ns01.domaincontrol.com
NS  @  ns02.domaincontrol.com
```

### TXT Records
```
TXT  @                          "mailerlite-domain-verification=..."
TXT  @                          "v=spf1 include:_spf.mx.mlsend.com ~all"
TXT  @                          "protonmail-verification=..."
TXT  _dmarc                     "v=DMARC1; p=quarantine"
TXT  _vercel                    "vc-domain-verify=www.rebuild.net,..."
TXT  _vercel                    "vc-domain-verify=rebuild.net,..."
TXT  cf2024-1._domainkey        "v=DKIM1; h=sha256; k=rsa; p=..." (Proton)
TXT  mail                       "v=spf1 include:_spf.mx.cloudflare.net ~all" (Proton)
TXT  mail                       "resend-verification=..." (NEW - Resend)
TXT  mail                       "v=spf1 include:resend.com ~all" (NEW - Resend)
TXT  resend._domainkey.mail     "v=DKIM1; k=rsa; p=..." (NEW - Resend)
```

**Note:** The `mail` subdomain will have THREE TXT records total after adding Resend.

## Adding Records in Cloudflare

### Step-by-Step

1. Log into Cloudflare dashboard
2. Select `rebuild.net` domain
3. Go to **DNS → Records**
4. Click **Add record** for each new record

### For Each Resend Record:

**Record 1:**
- Type: `TXT`
- Name: `mail`
- Content: `"resend-verification=..."`
- TTL: `Auto`
- Proxy status: `DNS only` (gray cloud)

**Record 2:**
- Type: `TXT`
- Name: `resend._domainkey.mail`
- Content: `"v=DKIM1; k=rsa; p=..."`
- TTL: `Auto`
- Proxy status: `DNS only` (gray cloud)

**Record 3:**
- Type: `TXT`
- Name: `mail`
- Content: `"v=spf1 include:resend.com ~all"`
- TTL: `Auto`
- Proxy status: `DNS only` (gray cloud)

**Record 4 (Website):**
- Type: `CNAME`
- Name: `letter`
- Content: `cname.vercel-dns.com`
- TTL: `Auto`
- Proxy status: `Proxied` (orange cloud) OR `DNS only` (gray cloud) - either works

## Verification

### 1. Check DNS Propagation (after 5-10 minutes)

```bash
# Check Resend verification TXT
dig TXT mail.rebuild.net

# Check DKIM
dig TXT resend._domainkey.mail.rebuild.net

# Check website CNAME
dig CNAME letter.rebuild.net
```

You should see your new records.

### 2. Verify in Resend Dashboard

1. Go to Resend → Domains
2. Click on `mail.rebuild.net`
3. Status should show "Verified" (green checkmark)

**If not verified yet:** Wait up to 48 hours for DNS propagation.

### 3. Verify Email Sending

Once Resend shows "Verified":
1. Deploy your Vercel app
2. Sign the letter with a real email
3. Check if verification email arrives
4. Sender should be: `The Rebuild Letter <letter@mail.rebuild.net>`

## Troubleshooting

### Resend not verifying

- **Wait**: DNS can take up to 48 hours
- **Check Cloudflare**: Ensure proxy status is "DNS only" (gray cloud) for TXT records
- **Check values**: Copy/paste from Resend exactly, including quotes
- **TTL**: Set to Auto or 1 min for faster updates

### SPF conflicts

If you see SPF warnings:
- Each subdomain can have its own SPF record
- `@` (root) has Proton's SPF: `"v=spf1 include:_spf.mx.mlsend.com ~all"`
- `mail` subdomain has both Proton AND Resend SPF records
- This is valid - subdomains inherit parent but can override

### Email not sending

- Verify Resend API key in Vercel env vars
- Check Resend dashboard logs for errors
- Ensure domain shows "Verified" in Resend
- Check spam folder

### Website not loading

- Verify CNAME: `letter → cname.vercel-dns.com`
- Check Vercel dashboard for SSL certificate status
- Try both proxied and DNS-only modes in Cloudflare

## Summary: What Email Addresses Work Where

After setup:

| Address | Purpose | Service | Notes |
|---------|---------|---------|-------|
| `hello@rebuild.net` | General receiving | Proton Mail | Unchanged |
| `*@rebuild.net` | Any receiving | Proton Mail | Unchanged |
| `letter@mail.rebuild.net` | Letter sending | Resend | NEW - automated emails |

**No conflicts!** Receiving uses Proton, sending uses Resend subdomain.

## Need Help?

- **Cloudflare DNS**: https://developers.cloudflare.com/dns
- **Resend Domains**: https://resend.com/docs/dashboard/domains/introduction
- **Vercel Custom Domains**: https://vercel.com/docs/concepts/projects/domains

---

*Last updated: March 4, 2026*
