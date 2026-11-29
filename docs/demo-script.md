# Demo video script (under 3 minutes)

**Setup before recording**
- Run `docker compose up --build` and open `http://localhost:8080` in Chrome. Allow the microphone.
- Settings → Reset demo data, so the numbers match this script. Optionally set a UPI ID (your own).
- Record the browser at phone size (Chrome DevTools → device toolbar → a 390 px wide phone), or record your Android phone's screen with the app open over HTTPS.
- Turn the volume up: the spoken replies are part of the demo.
- Do one practice run first. If a line is misheard, that is fine to keep: it shows the "say again" path.

| Time | Show | Say / do |
|---|---|---|
| 0:00–0:15 | Title, then the app home screen | "Kirana shops give credit dozens of times a day, with both hands busy. Voice Khata is a credit ledger you speak into, in Tamil, Hindi or a mix." |
| 0:15–0:40 | Tamil chip selected. Tap the mic. | Say: **"Murugan, rendu kilo sugar, oru oil packet, 180 rupees, udhaar."** Let it read back and save after 3 seconds. Point at the new entry in Today. |
| 0:40–0:55 | Tap the mic. | Say: **"Selvi 200 rupees"**, then **"illa"** during the 3 seconds. It says "Cancelled", and nothing is saved. |
| 0:55–1:15 | Tap the mic. | Say: **"Ramesh 2 kilo rice."** It asks "How much?". Say **"80"**. It saves. "It never guesses an amount." |
| 1:15–1:30 | Tap the mic. | Say: **"Murugesh 120 rupees."** "New customer Murugesh?" Say **"aama"**. |
| 1:30–1:50 | Switch to the हिंदी chip. Tap the mic. | Say: **"Ramesh ne 200 diye."** It records a payment and speaks the new balance in Hindi. |
| 1:50–2:05 | Tap the mic. | Say: **"Murugan kitna baaki hai?"** (or in English: "How much does Murugan owe?"). The customer card opens with the history. |
| 2:05–2:20 | Tap the mic. | Say: **"Sabse zyada kiska baaki?"**, then **"aaj kul udhaar kitna?"** |
| 2:20–2:40 | Switch to English. Tap the mic. | Say: **"Send reminders"** → **"yes"**. Tap Send on one customer to show the WhatsApp message in that customer's language. |
| 2:40–2:55 | Show an entry's Undo, then the README's "Run it" section | "Nothing is ever deleted: undo adds a reversing entry. The data stays on the phone. It runs with one command, `docker compose up`, with no keys." |
| 2:55–3:00 | App home | "Voice Khata. Speak the khata." |

Upload to YouTube as **Unlisted**, and paste the link into the form.
