# Checking the piano on real devices

The automated tests ran in Chrome on a Linux computer, and they will run in Firefox and WebKit on GitHub. They can't hold a real phone, switch on Lockdown Mode, or listen through a speaker. This checklist covers those gaps. Please fill in the table at the end and add it to the README.

Use the online address (GitHub Pages) unless a step says otherwise.

## 1. Every device

1. Open the page. Within about 2 seconds, "Preparing sounds…" should change to "Tap to start".
2. Tap **Tap to start**. The keys appear, and no message line appears at the top.
3. Tap **A4** (fourth row from the bottom, tenth column). You should hear a tone that starts while your finger is still down.
   - If it only sounds when you lift your finger, note that.
   - A tuner app on another phone should show **A, 440 Hz**.
4. Tap **C4** (fourth row, first column). A tuner should show **C, about 262 Hz**.
5. Tap keys all over the grid, including ones you haven't played yet. Does each sound start as your finger lands, with no key noticeably slower than the others?
6. Hold **C4** and **G4** together. Do you hear **both** notes, or does the second cut off the first?
7. Play as fast as you can across many keys for 30 seconds. The piano should stay responsive, keys shouldn't stay teal after you let go, and no message should appear.
8. Turn on aeroplane mode, or disconnect from the network, and keep playing. It should keep working.
9. If a message line appears at any point, write down its exact text.

## 2. iPhone and iPad

Do section 1 three times, in this order:

1. **Lockdown Mode off.**
2. **Lockdown Mode on.** Turn it on in Settings → Privacy & Security → Lockdown Mode; the phone restarts. Safari shows a "Lockdown Mode is on" banner. The piano should now use its AAC copies. It downloads all 84 when you tap Tap to start, so wait two or three seconds before playing.
3. **Lockdown Mode on, with the Ring/Silent switch on silent** (or Silent Mode on, on newer models). Does the piano still make sound?

Also:

- Try **Add to Home Screen**, open the piano from the home-screen icon, and repeat steps 1–3.
- Connect Bluetooth headphones and check that the sound goes to them.

## 3. Android

Do section 1 in **Chrome** and in **Firefox**.

To test offline use, download `index.html`, open it from the **Files** app, and choose Chrome. Does the page open with working keys?

## 4. Computers

Do section 1 in each browser you have: Safari on a Mac (also with Lockdown Mode on, if possible), Chrome, Edge and Firefox. Also:

- Download `index.html`, turn off the network, and double-click the file. Does it play?
- Press **Tab** until a key is outlined, then press **Enter** and **Space**. Each should play the outlined key.

## Results

| Device and system version | Browser | Lockdown Mode | Sound on press (step 3) | Pitch correct | Two notes at once | Offline | Message shown (exact text) |
|---|---|---|---|---|---|---|---|
| | | | | | | | |
