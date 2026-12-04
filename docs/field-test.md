# Field test with kirana shopkeepers

The goal is real numbers and real quotes for the finale, in place of estimates. Aim for **3–5 shops**, about **15 minutes each**, between 6 and 7 Dec.

## Before you go
- Use an Android phone with Chrome, open the live demo, and choose **Add to Home screen**. Allow the microphone.
- **Settings → Field-test log: on.** Then **Reset demo data**. The field log is not cleared by the reset.
- Turn mobile data on, because Chrome's speech recognition needs it.
- Bring a notebook to write down quotes, word for word, in the language they were said.
- Go in a quiet hour (2–4 pm). A busy counter is the real test, but don't take a shopkeeper's time at rush hour.

## 1. Ask first (1 min)
> "I'm building a free app that lets you keep the khata by speaking. Can I take 15 minutes to try it with you? Nothing is recorded: it stays on this phone, and I'll only note what worked."

Don't take photos of their notebook, customer names or faces unless they say yes. If you use a quote in the pitch, attribute it as "a kirana owner in <area>", not by name.

## 2. Watch the old way (2 min)
Ask them to write one credit entry the way they normally do. **Time it.** Note what they write down (name, amount, items?) and where it goes (a notebook, a calculator, nothing).

## 3. Set phrases (5 min)
Show them how once: tap the mic, speak, and wait 3 seconds. Then hand the phone over and let them say each line **in their own words**. Read the line out; don't make them read it. Choose the language chip they pick.

| # | What it tests | Tamil-mix example | Hindi-mix example |
|---|---|---|---|
| 1 | Simple credit | "Murugan 180 rupees udhaar" | "Ramesh 50 rupaye udhaar" |
| 2 | Items + amount | "Selvi rendu kilo sugar oru oil packet 220" | "Sunita do kilo cheeni ek tel 220" |
| 3 | Number words | "Kumar nooru ambathu" | "Kumar dedh sau" |
| 4 | Payment | "Murugan 100 kuduthaar" | "Ramesh ne 100 diye" |
| 5 | Cancel | any entry, then "illa" | any entry, then "nahi" |
| 6 | Missing amount | "Lakshmi arisi" → answer "80" | "Geeta chawal" → answer "80" |
| 7 | New customer | "Muthu 60" → "aama" | "Pappu 60" → "haan" |
| 8 | Balance question | "Murugan evvalavu baaki?" | "Ramesh ka kitna baaki?" |
| 9 | Day total | "Inniki mothama evvalavu?" | "Aaj kul udhaar kitna?" |
| 10 | Undo | right after a save, "illa" | right after a save, "nahi" |

## 4. Their own way (3 min)
> "Now do two or three entries the way you would for real customers."

This is the most valuable part. **Don't correct them.** Note anything they say that the app gets wrong.

## 5. Three questions (3 min)
1. "Would you use this at the counter? Why, or why not?"
2. "What's missing? What would stop you?"
3. "Would this be worth paying for? How much, roughly?" (Voice Khata stays free; the answer is for the business-model slide.)

Write their answers down **word for word**.

## After each shop
- **Settings → Download test log.** Rename it `shop-1.json`, `shop-2.json` and so on.
- Fill one line in the table below while it is fresh.

| Shop | Area | Languages | Old way (s) | Voice (s) | Would use? | Best quote |
|---|---|---|---|---|---|---|
| 1 | | | | | | |
| 2 | | | | | | |
| 3 | | | | | | |

## Then
Send the JSON files back to Claude. Each misheard transcript becomes a parser test (`tests/parser.test.js`) and then a fix. The summary numbers (right first time, corrected, median time to save) go onto a "Field test" slide in the deck, along with **how many shops and entries they come from**. Don't round a small sample into a big claim: "31 of 40 entries right first time, across 4 shops" is stronger than "78% accuracy".
