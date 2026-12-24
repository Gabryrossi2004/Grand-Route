# Testi delle email di Supabase (italiano e inglese)

Dove incollarli: Supabase → Authentication → Emails → Templates.
Per ogni modello: copia l'oggetto nel campo "Subject" e il codice nel campo "Message body", poi Save.
Le parti tra doppie graffe (`{{ .ConfirmationURL }}`) NON vanno modificate: Supabase le sostituisce da solo.

**Due lingue (24/12/2026):** le parti `{{ if .Data.mail_en }}…{{ else }}…{{ end }}` scelgono l'inglese per chi usa il sito in
inglese (lo segna il sito nell'account: `src/lib/i18n/mailLang.ts`) e l'italiano per tutti gli altri, anche per gli account vecchi.
«Password dimenticata» segue la lingua della pagina da cui si chiede (migrazione 0111, `set_mail_lang`).
Vanno incollati oggetto **e** corpo. Finché non si incollano, le email restano in italiano come prima.

---

## 1. Confirm signup (conferma registrazione)

Oggetto:

```
{{ if .Data.mail_en }}Confirm your Grand Route account{{ else }}Conferma la tua registrazione a Grand Route{{ end }}
```

Corpo:

```html
<div style="background:#faf3e6;padding:32px 16px;font-family:Georgia,'Times New Roman',serif;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e6d7bb;border-radius:12px;padding:32px;">
    <p style="margin:0 0 4px;font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#cda876;">Grand Route</p>
    <h1 style="margin:0 0 20px;font-size:24px;color:#233c5e;">{{ if .Data.mail_en }}Welcome aboard{{ else }}Benvenuto a bordo{{ end }}</h1>
    <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#233c5e;">{{ if .Data.mail_en }}Thank you for signing up to Grand Route. To complete your registration, confirm your email address by clicking the button below.{{ else }}Grazie per esserti registrato a Grand Route. Per completare la registrazione conferma il tuo indirizzo email cliccando sul pulsante qui sotto.{{ end }}</p>
    <p style="margin:28px 0;text-align:center;">
      <a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#233c5e;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:8px;font-family:Arial,sans-serif;font-size:15px;">{{ if .Data.mail_en }}Confirm my email{{ else }}Conferma la mia email{{ end }}</a>
    </p>
    <p style="margin:0 0 8px;font-size:14px;line-height:1.5;color:#5b6b82;">{{ if .Data.mail_en }}If the button doesn&#8217;t work, copy and paste this address into your browser:{{ else }}Se il pulsante non funziona, copia e incolla questo indirizzo nel browser:{{ end }}</p>
    <p style="margin:0 0 24px;font-size:13px;line-height:1.5;color:#5b6b82;word-break:break-all;">{{ .ConfirmationURL }}</p>
    <hr style="border:none;border-top:1px solid #e6d7bb;margin:24px 0;">
    <p style="margin:0;font-size:13px;line-height:1.5;color:#5b6b82;">{{ if .Data.mail_en }}Didn&#8217;t sign up? You can ignore this email: without confirmation the account won&#8217;t be activated.{{ else }}Non hai richiesto tu questa registrazione? Puoi ignorare questa email: senza conferma l'account non verrà attivato.{{ end }}</p>
  </div>
</div>
```

---

## 2. Reset password (recupero password)

Oggetto:

```
{{ if .Data.mail_en }}Reset your Grand Route password{{ else }}Reimposta la password di Grand Route{{ end }}
```

Corpo:

```html
<div style="background:#faf3e6;padding:32px 16px;font-family:Georgia,'Times New Roman',serif;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e6d7bb;border-radius:12px;padding:32px;">
    <p style="margin:0 0 4px;font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#cda876;">Grand Route</p>
    <h1 style="margin:0 0 20px;font-size:24px;color:#233c5e;">{{ if .Data.mail_en }}Reset your password{{ else }}Reimposta la tua password{{ end }}</h1>
    <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#233c5e;">{{ if .Data.mail_en }}We received a request to change your account password. Click the button to choose a new one.{{ else }}Abbiamo ricevuto una richiesta per cambiare la password del tuo account. Clicca sul pulsante per sceglierne una nuova.{{ end }}</p>
    <p style="margin:28px 0;text-align:center;">
      <a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#233c5e;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:8px;font-family:Arial,sans-serif;font-size:15px;">{{ if .Data.mail_en }}Choose a new password{{ else }}Scegli una nuova password{{ end }}</a>
    </p>
    <p style="margin:0 0 8px;font-size:14px;line-height:1.5;color:#5b6b82;">{{ if .Data.mail_en }}If the button doesn&#8217;t work, copy and paste this address into your browser:{{ else }}Se il pulsante non funziona, copia e incolla questo indirizzo nel browser:{{ end }}</p>
    <p style="margin:0 0 24px;font-size:13px;line-height:1.5;color:#5b6b82;word-break:break-all;">{{ .ConfirmationURL }}</p>
    <hr style="border:none;border-top:1px solid #e6d7bb;margin:24px 0;">
    <p style="margin:0;font-size:13px;line-height:1.5;color:#5b6b82;">{{ if .Data.mail_en }}Didn&#8217;t ask to change your password? Ignore this email: your current password still works.{{ else }}Non hai richiesto tu il cambio password? Ignora questa email: la tua password attuale resta valida.{{ end }}</p>
  </div>
</div>
```

---

## 3. Change email address (cambio indirizzo email)

Oggetto:

```
{{ if .Data.mail_en }}Confirm your new Grand Route email address{{ else }}Conferma il nuovo indirizzo email di Grand Route{{ end }}
```

Corpo:

```html
<div style="background:#faf3e6;padding:32px 16px;font-family:Georgia,'Times New Roman',serif;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e6d7bb;border-radius:12px;padding:32px;">
    <p style="margin:0 0 4px;font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#cda876;">Grand Route</p>
    <h1 style="margin:0 0 20px;font-size:24px;color:#233c5e;">{{ if .Data.mail_en }}Confirm your new email{{ else }}Conferma il cambio email{{ end }}</h1>
    <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#233c5e;">{{ if .Data.mail_en }}You asked to change your account email from <strong>{{ .Email }}</strong> to <strong>{{ .NewEmail }}</strong>. Confirm the change with the button below.{{ else }}Hai chiesto di cambiare l'indirizzo email del tuo account da <strong>{{ .Email }}</strong> a <strong>{{ .NewEmail }}</strong>. Conferma la modifica con il pulsante qui sotto.{{ end }}</p>
    <p style="margin:28px 0;text-align:center;">
      <a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#233c5e;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:8px;font-family:Arial,sans-serif;font-size:15px;">{{ if .Data.mail_en }}Confirm the new address{{ else }}Conferma il nuovo indirizzo{{ end }}</a>
    </p>
    <p style="margin:0 0 8px;font-size:14px;line-height:1.5;color:#5b6b82;">{{ if .Data.mail_en }}If the button doesn&#8217;t work, copy and paste this address into your browser:{{ else }}Se il pulsante non funziona, copia e incolla questo indirizzo nel browser:{{ end }}</p>
    <p style="margin:0 0 24px;font-size:13px;line-height:1.5;color:#5b6b82;word-break:break-all;">{{ .ConfirmationURL }}</p>
    <hr style="border:none;border-top:1px solid #e6d7bb;margin:24px 0;">
    <p style="margin:0;font-size:13px;line-height:1.5;color:#5b6b82;">{{ if .Data.mail_en }}Didn&#8217;t ask for this change? Ignore this email and, to be safe, change your password.{{ else }}Non hai richiesto tu questa modifica? Ignora questa email e, per sicurezza, cambia la tua password.{{ end }}</p>
  </div>
</div>
```

---

## 4. Invite user (invito)

Oggetto:

```
Sei stato invitato su Grand Route
```

Corpo:

```html
<div style="background:#faf3e6;padding:32px 16px;font-family:Georgia,'Times New Roman',serif;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e6d7bb;border-radius:12px;padding:32px;">
    <p style="margin:0 0 4px;font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#cda876;">Grand Route</p>
    <h1 style="margin:0 0 20px;font-size:24px;color:#233c5e;">Hai ricevuto un invito</h1>
    <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#233c5e;">Sei stato invitato a usare Grand Route. Clicca sul pulsante per accettare l'invito e creare il tuo accesso.</p>
    <p style="margin:28px 0;text-align:center;">
      <a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#233c5e;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:8px;font-family:Arial,sans-serif;font-size:15px;">Accetta l'invito</a>
    </p>
    <p style="margin:0 0 8px;font-size:14px;line-height:1.5;color:#5b6b82;">Se il pulsante non funziona, copia e incolla questo indirizzo nel browser:</p>
    <p style="margin:0;font-size:13px;line-height:1.5;color:#5b6b82;word-break:break-all;">{{ .ConfirmationURL }}</p>
  </div>
</div>
```

---

## 5. Magic link e 6. Reauthentication

Il sito non usa l'accesso con link magico né la riautenticazione: lasciali com'erano.
