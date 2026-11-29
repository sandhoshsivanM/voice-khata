# Voice Khata

A credit (udhaar) ledger for kirana shops that the shopkeeper **speaks into**, in Tamil, Hindi, English or a mix of them.

> "Murugan, rendu kilo sugar, oru oil packet, 180 rupees, udhaar"
> → *"Murugan, 180 ரூபாய் கடன். மொத்தம் 1,470."* → saved after 3 seconds unless they say "illa".

Shopkeepers record credit 40–100 times a day, at the counter, with both hands busy. Typing does not fit that moment, and many shopkeepers are not comfortable typing. Voice Khata makes speaking the main way to use the ledger; the screen is only for review.

**Live demo:** https://sandhoshsivanm.github.io/voice-khata/ (open in Chrome; on Android, "Add to Home screen" installs it)  
**Pitch deck:** [docs/pitch-deck.pdf](docs/pitch-deck.pdf) · **Demo script:** [docs/demo-script.md](docs/demo-script.md)

## Run it (one command)

```bash
docker compose up --build
```

Then open **http://localhost:8080** in **Chrome** (desktop or Android) and allow the microphone.

- No API keys, accounts or environment variables are needed.
- Speech recognition uses the browser's built-in Web Speech API. Chrome supports Tamil (`ta-IN`), Hindi (`hi-IN`) and Indian English (`en-IN`).
- The microphone only works on `localhost` or HTTPS, so open it at `http://localhost:8080`, not by IP address.
- In browsers without speech recognition (e.g. Firefox), the **Type instead** box runs exactly the same pipeline.
- Without Docker: `npm start` (serves `app/` on port 8080).

The app loads 8 demo customers with 30 days of history on first run. **Settings → Reset demo data** restores them.

## Things to say

Pick the language chip first (தமிழ் / हिंदी / English). Then tap the mic (or press the space bar on a laptop) and speak.

| You say | It does |
|---|---|
| "Murugan rendu kilo sugar oru oil packet 180 rupees udhaar" | Reads back the entry and saves it after 3 seconds |
| "முருகனுக்கு நூற்றி எண்பது ரூபாய் கணக்குல எழுது" | Same, in Tamil script with number words |
| "Ramesh ko 50 rupaye ka doodh likh do" / "रमेश को 50 रुपये का दूध लिख दो" | Hindi credit entry |
| "Murugan 500 kuduthaar" / "रमेश ने 200 दिए" / "Priya paid 300" | Records a payment and tells the new balance |
| "illa" / "nahi" / "cancel" during the 3 seconds | Cancels the entry |
| "no" just after a save | Undoes it (adds a reversing entry) |
| "Murugan evvalavu tharanum?" / "How much does Murugan owe?" | Speaks the balance and when they last paid |
| "Murugesh 120 rupees" (a new name) | "New customer Murugesh? Say yes or no." |
| "Ramesh 2 kilo rice" (no price) | Asks only "How much?" |
| "Today total udhaar" / "aaj kul udhaar kitna" | Today's total and customer count |
| "Who owes the most?" / "sabse zyada kiska baaki" | Top three balances |
| "Send reminders" | Confirms, then opens a polite WhatsApp message per customer, in that customer's language, with a UPI payment link |

## How it handles noise, accents and mixed languages

- **Push-to-talk.** The mic opens only when the button is tapped, and closes after 1.5 s of silence (10 s maximum). It never listens all the time.
- **The amount is never guessed.** A number counts as the amount only when it sits next to a rupee word ("180 rupees", "₹180", "50 ka", "180-க்கு") or is the last number that is not a quantity ("2 kilo", "oru packet"). If no amount is clear, the app asks only "How much?". Several prices in one sentence are added up, and the parts are shown on screen ("50 + 30").
- **Every entry is read back** in one short line, with the new total, and saves after 3 seconds unless the shopkeeper says no. A low-confidence hearing of an entry is never saved: the app says "Sorry, say again". After a second failure it shows the transcript, marks the words it understood, and says what is missing, so it can be fixed with one tap.
- **Background speech is ignored.** A sentence with no amount and no known customer name is not treated as an entry.
- **Three recogniser guesses.** The recogniser returns up to three alternatives. The app keeps the one that makes the most sense (has a known customer and an amount).
- **Mixed languages.** The parser understands Tamil script, Devanagari and romanised Tamil and Hindi in the same sentence, including number words in all three languages ("nooththi embadhu", "ek sau assi", "one eighty", "dedh sau", "arai kilo"), Tamil case endings ("Muruganukku") and Hindi grammar ("Ramesh **ko** … diya" is credit, "Ramesh **ne** … diye" is a payment).
- **Accents and spellings.** Customer names are matched by sound, not spelling. Tamil script and Devanagari are transliterated and reduced to a phonetic key (k/g, t/d, s/j, long and short vowels merged), so "முருகன்", "Murugan" and "Muruga" all match the same customer, while "Murugesh" is treated as a different person and confirmed first.
- **Replies in the language spoken.** If the phone has no voice for that language, it speaks the English line instead of staying silent. Every reply is also shown on screen.

## Privacy and security

- The ledger is stored **only on the phone** (IndexedDB). There is no server and no account. **Settings → Download backup** exports a JSON copy.
- **Speech goes to the browser's provider.** In Chrome, speech recognition sends audio to Google's servers. The prototype says so here, and the speech layer (`app/js/speech.js`) is one small interface so an on-device model can replace it (see *Next*).
- The ledger is **append-only**. Nothing is deleted. Undo adds a reversing entry, and balances are always computed from entries, in paise, never stored. That keeps a full history for any dispute.
- All screen text is built with `textContent`, never `innerHTML`, so nothing spoken or typed can inject markup.
- nginx sends a strict Content-Security-Policy (only the site's own files), `Permissions-Policy: microphone=(self)`, `nosniff` and `no-referrer`. The container runs as a non-root user on a read-only filesystem.
- Demo customers have no phone numbers, so a demo can never message a real person.

## Project layout

```
app/
  index.html, styles.css      one screen: today's entries, customers, the mic dock
  js/parser.js                sentence -> intent, amount, customer, items (pure, tested)
  js/phonetic.js              transliteration + sound-alike name matching (pure, tested)
  js/ledger.js                append-only ledger maths (pure, tested)
  js/i18n.js                  replies and labels in ta / hi / en, WhatsApp + UPI links
  js/app.js                   screens and the voice conversation (modes below)
  js/speech.js                speech in/out behind one interface (Web Speech API today)
  js/store.js                 IndexedDB storage
  js/seed.js                  deterministic demo data
  sw.js, manifest.webmanifest installable, opens offline
tests/                        node --test, no dependencies
Dockerfile, docker-compose.yml, nginx.conf, security-headers.conf
```

Conversation modes in `app.js`: `idle` → `pending` (read back, 3 s to cancel) · `confirmNew` ("New customer?") · `askAmount` ("How much?") · `askCustomer` ("For whom?") · `confirmRemind`.

## Tests

```bash
npm test
```

30 tests cover the parser (Tamil, Hindi and English examples, number words, payments vs credit, quantities vs amounts, questions, yes/no), name matching across scripts, the ledger maths (paise rounding, undo, today's total) and the reminder links. There are no dependencies to install. CI runs the tests and the Docker build on every push.

## Known limits of this prototype

- Speech recognition quality and offline support depend on the browser. Chrome needs a network connection for speech, though typing works offline. Safari's support for Tamil varies.
- There is no sync between phones yet; the ledger lives on one device.
- WhatsApp does not make `upi://` links tappable in every client. A hosted "pay" page would fix this.
- The reminder is a text message, not a voice note.

## Next

1. Swap the speech provider for an on-device Indic speech model, so audio never leaves the phone and it works fully offline.
2. Encrypted backup and sync between the owner's and the helper's phones.
3. Voice-note reminders in the customer's language, and a hosted UPI pay page.
4. Pilot with 50 shops in two cities (one Tamil-speaking, one Hindi-speaking) for 3 months.

## License

MIT, by Sandhoshsivan M.
