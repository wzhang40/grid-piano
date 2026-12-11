# How the 12 × 7 piano works, line by line

This guide explains every line of `index.html`, the one file that is the piano. It assumes you know nothing about web pages, programming or music.

**How to read it.**

- Part 1 explains the background ideas in plain words.
- Part 2 shows the whole file, in order, in small pieces. After each piece, every line is explained, with a link to the official rule book (the *standard*) that defines it.
- Part 3 shows how to check the claims yourself.

**Every line is here.** An automatic test (`tests/safety.test.mjs`) joins the code pieces in Part 2 back together and fails unless the result is identical to `index.html`, character for character. So nothing can be left out of this guide or quietly changed.

**Whose rules these are.** Browsers follow standards written by a few organisations:

- **WHATWG** for HTML and the DOM, the parts of a page that scripts can work with;
- **W3C** for CSS (appearance), Pointer Events (mouse, touch and pen), Content Security Policy, the File API and accessibility;
- **Ecma TC39** for JavaScript (its official name is ECMAScript).

The musical pitch standard comes from **ISO**, and the WAV sound-file format from **Microsoft**. Links marked *guide* go to MDN Web Docs. MDN's explanations are friendlier and written with the browser makers, but they are not the standards themselves. A few links go to a standard's *editor's draft*, the newest version kept by the same group.

---

## Part 1 — Background

### 1.1 What a web page is

A web page is a text file. A browser (Chrome, Safari, Firefox, Edge…) reads it from top to bottom and builds what you see. It contains three languages:

- **HTML** says what is on the page: "a line of text here, a button there". It is written as *tags* in angle brackets. `<p>` starts a paragraph and `</p>` ends it. Extra details go inside the opening tag as *attributes*, like `id="status"`, which gives an element a name.
- **CSS** says how things look: colours, sizes, positions. In this file it sits between `<style>` and `</style>`.
- **JavaScript** says what happens: "when this key is pressed, play this sound". In this file it sits between `<script>` and `</script>`.

In most browsers, everything the piano needs is inside this one file, and it downloads nothing else. Section 1.5 explains the exception.

### 1.2 What sound is

Sound is air being pushed back and forth very quickly. The number of back-and-forth movements per second is the *frequency*, measured in *hertz* (Hz). More hertz sounds higher. A bigger movement sounds louder.

### 1.3 Notes, octaves, and the numbers on the keys

- Western music uses 12 note names that repeat: C, C#, D, D#, E, F, F#, G, G#, A, A#, B. The "#" is read "sharp". C# is the note between C and D. On a real piano the sharps are the black keys; here they are dark grey.
- The step from one note to the next is called a *semitone*. Twelve semitones make an *octave*. Going up an octave doubles the frequency.
- The number after a note name says which octave it is in. C4 is "middle C". The number goes up by one at every C. This naming is called *scientific pitch notation*.
- The reference point is A4 = 440 Hz. This is the international standard [ISO 16:1975](https://www.iso.org/standard/3601.html) ("Acoustics — Standard tuning frequency").
- In *equal temperament*, the tuning used by pianos today, every semitone multiplies the frequency by the same number, 2^(1/12) ≈ 1.05946. Twelve of those steps multiply by exactly 2.
- So any note's frequency is **440 × 2^(steps away from A4 ÷ 12)**. For example, C4 is 9 semitones below A4, so its frequency is 440 × 2^(−9/12) ≈ 261.63 Hz.

The piano has 12 columns (C to B) and 7 rows (octaves 1 to 7), so 84 keys. They run from C1 (32.70 Hz) at the bottom left to B7 (3951.07 Hz) at the top right. A concert grand piano runs from A0 (27.5 Hz) to C8 (4186 Hz), so every key here also exists on a real piano.

### 1.4 How a computer stores sound

A computer stores sound as a long list of measurements called *samples*, each saying how far the air is pushed at one instant.

- This piano uses 44,100 samples per second, the rate used on audio CDs.
- Each sample is a whole number from −32,768 to 32,767, a "16-bit" number.
- A **WAV** file is a 44-byte label (the *header*) that says how to read the numbers, followed by the numbers themselves. The format is defined by Microsoft. See [WAVEFORMATEX](https://learn.microsoft.com/en-us/windows/win32/api/mmreg/ns-mmreg-waveformatex) for the header fields, and the Library of Congress's [description of WAV with plain (LPCM) audio](https://www.loc.gov/preservation/digital/formats/fdd/fdd000002.shtml).

### 1.5 Why the page makes its own sound files

When the page opens, it calculates 84 WAV files in memory, one per key, each at that key's exact pitch. It then plays them with the browser's basic audio player, the same one behind the `<audio>` tag.

The more usual ways of making sound on a web page are the *Web Audio API* and compressed files. Lockdown Mode switches the Web Audio API off. It also limits Safari to a short list of sound formats. The list is a setting in WebKit, Safari's engine, called [`MediaContainerTypesAllowedInLockdownMode`](https://github.com/WebKit/WebKit/blob/main/Source/WTF/Scripts/Preferences/UnifiedWebPreferences.yaml). It includes MP4 audio (AAC) and MP3, but **not WAV**.

So the piano carries a second copy of every note. The `sounds` folder holds 84 small AAC files, plus one of silence, made from the page's own WAV sounds by `tools/make-sounds.mjs`.

- A browser that refuses WAV, such as Safari in Lockdown Mode, uses those files instead.
- Before "Tap to start" can be tapped, that browser downloads all 84, plus the silence, into memory: about 0.8 MB in total. It checks each against a fingerprint written in the page (section 1.7). If any download fails, the page says so and doesn't start, rather than opening a piano with some keys missing.
- A note starts sooner from memory than from the website. Tested on an iPhone in Lockdown Mode, notes typically started about 0.3 seconds after the finger landed, compared with about 0.5 seconds when loaded from the website. The first few notes after the start tap were slower, before settling.
- Every other browser keeps using the WAV sounds the page makes itself, so on a computer the single file `index.html` is still enough.

The page keeps **32 audio players** and lends them to keys as needed, not one per key. Chrome on Android once limited a page to 40 media players. The limit was later raised, but staying well under it keeps the piano safe if it comes back.

Each press loads its note into a player afresh, even if that player played the same note a moment ago. So every key goes through exactly the same steps. Other ways were tried on an iPhone in Lockdown Mode, and none suited:

- Players that kept a note loaded sometimes all failed together after a pause (showing "MediaError 3"), and stayed broken.
- A few loaded players were faster, about 0.2 seconds, but one for each of the 84 keys slowed everything down to about 0.5 seconds.
- A silent sound playing on a loop, to keep the phone's audio system busy, made notes slightly slower, not faster.

### 1.6 Why there is a "Tap to start" screen, and why a note may wait for your finger to lift

Browsers don't let a page make sound until you have done something deliberate, so that pages can't blare at you. The HTML standard [lists what counts](https://html.spec.whatwg.org/multipage/interaction.html#activation-triggering-input-event): pressing a mouse button, pressing a keyboard key, or **lifting** a finger. A finger *landing* does not count, because it might be the start of a scroll.

- Your tap on "Tap to start" counts. During that tap, the page starts all 32 players playing silence. That shows even the strictest browser that you started these players. After that, notes begin the moment your finger lands.
- Until that tap, the keys are switched off completely, so they can't be pressed by accident, even with the Tab key.
- If a browser still refuses a note, the page plays it when your finger lifts instead. That is a safety net, not the normal path.

### 1.7 Security in plain words

What the page doesn't do:

- read anything you type;
- connect to the internet, except to download its own sound files from its own website, in browsers that refuse WAV;
- store anything on your device;
- run code written by anyone else.

**The Content Security Policy** (line 5) is a list of rules the page gives the browser about itself. The browser then enforces them, even against the page:

- run only *this exact* script and *this exact* style;
- play sound only from in-memory addresses that this page created, or from its own website;
- download only from its own website;
- load nothing else.

"This exact" is enforced with a *fingerprint*, a SHA-256 hash: a 44-character summary calculated from the script's text. If even one character of the script changes, the fingerprint no longer matches, and the browser refuses to run it.

The ready-made sound files are protected the same way. The page lists the fingerprint of each one, and the browser refuses a download that doesn't match. So checking the fingerprint of `index.html` (section 3.1) also vouches for every sound it plays.

What the page can't protect against:

- bugs in the browser itself;
- someone replacing the whole file (Part 3 shows how to check your copy);
- another website showing this page inside a frame. GitHub Pages can't send the setting that forbids this, but it is harmless for a piano.

### 1.8 Map of the file

| Lines | What they are |
|---|---|
| 1–8 | Page information, including the security policy |
| 9–70 | Appearance (CSS), then the end of the page information |
| 71–74 | The visible parts: message line, keyboard area, start screen |
| 75–421 | Behaviour (JavaScript): settings, sound, players, keys, start-up |
| 422–423 | End of the page |

---

## Part 2 — The file, line by line

### Lines 1–4: the start of the page

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
```

- `<!DOCTYPE html>` tells the browser this is a modern HTML page, so it uses today's rules rather than old compatibility quirks. [HTML: the DOCTYPE](https://html.spec.whatwg.org/multipage/syntax.html#the-doctype)
- `<html lang="en">` opens the page itself. `lang="en"` says the text is in English, which helps screen readers pronounce it. [HTML: the html element](https://html.spec.whatwg.org/multipage/semantics.html#the-html-element), [the lang attribute](https://html.spec.whatwg.org/multipage/dom.html#attr-lang)
- `<head>` opens the section of information *about* the page, which is not shown directly. [HTML: the head element](https://html.spec.whatwg.org/multipage/semantics.html#the-head-element)
- `<meta charset="utf-8">` says how the text is encoded, so characters such as "×" and "…" display correctly. [HTML: the charset attribute](https://html.spec.whatwg.org/multipage/semantics.html#attr-meta-charset)

### Line 5: the security policy

```html
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-EZxXp2agNc60jzGZxrUzEIHibJAh9qvdm9HOcB7bxy8='; style-src 'sha256-sLCckcYZmvg8Jb8w/ot8mSyG9ZBnmSbJ3+1g7S0w5zQ='; media-src blob: 'self'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; require-trusted-types-for 'script'">
```

This line sets the page's Content Security Policy. It uses the `http-equiv` form of `<meta>`, which the HTML standard [allows for this purpose](https://html.spec.whatwg.org/multipage/semantics.html#attr-meta-http-equiv-content-security-policy). The rules are separated by semicolons:

- `default-src 'none'` — anything not allowed below is forbidden: images, fonts, network connections, frames, background workers and so on. [CSP: default-src](https://www.w3.org/TR/CSP3/#directive-default-src)
- `script-src 'sha256-…'` — the only script allowed to run is one whose SHA-256 fingerprint is exactly this value, which is the script on lines 76–420. Any other script, including code smuggled into the page, is refused. [CSP: script-src](https://www.w3.org/TR/CSP3/#directive-script-src), [hash sources](https://www.w3.org/TR/CSP3/#grammardef-hash-source)
- `style-src 'sha256-…'` — the same rule for the style on lines 10–68. [CSP: style-src](https://www.w3.org/TR/CSP3/#directive-style-src)
- `media-src blob: 'self'` — sound may come only from `blob:` addresses, which only this page can create in its own memory (lines 145 and 256), or from the page's own website or folder (`'self'`), where the ready-made copies are kept. [CSP: media-src](https://www.w3.org/TR/CSP3/#directive-media-src), ['self'](https://www.w3.org/TR/CSP3/#grammardef-self)
- `connect-src 'self'` — the script may download only from the page's own website. It does so for one thing: copying the ready-made sound files into memory (line 250), in browsers that refuse WAV, each checked against its fingerprint. Downloads from any other website are refused, so the page can't send anything elsewhere. [CSP: connect-src](https://www.w3.org/TR/CSP3/#directive-connect-src)
- `img-src data:` — images may come only from `data:` addresses written into the page itself. The only one is the empty tab icon on line 8. [CSP: img-src](https://www.w3.org/TR/CSP3/#directive-img-src)
- `base-uri 'none'` — forbids a `<base>` tag, which could silently redirect addresses. [CSP: base-uri](https://www.w3.org/TR/CSP3/#directive-base-uri)
- `form-action 'none'` — forbids sending a form anywhere. [CSP: form-action](https://www.w3.org/TR/CSP3/#directive-form-action)
- `require-trusted-types-for 'script'` — turns off the "turn this text into page content or code" features (such as `innerHTML`), which are the usual route for attacks. Browsers that support Trusted Types enforce it; browsers that don't know it ignore it, and the other rules still apply. [Trusted Types: require-trusted-types-for](https://www.w3.org/TR/trusted-types/#require-trusted-types-for-csp-directive)

Two more facts about this line:

- The policy must come before the style and the script, because [a policy given in a `<meta>` tag only covers what comes after it](https://www.w3.org/TR/CSP3/#meta-element).
- It is in the page rather than sent by the server, because GitHub Pages can't add security settings to its responses.

If you change the style or the script, run `node --test tests/safety.test.mjs`. It prints the new fingerprints to paste here.

*Guide:* [MDN: Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP)

### Lines 6–8: screen size, title, icon

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>12 × 7 Piano</title>
<link rel="icon" href="data:,">
```

- The `viewport` line tells phones to lay the page out at the phone's real width, without zooming. [CSS Viewport: the viewport meta tag](https://www.w3.org/TR/css-viewport-1/#viewport-meta)
- `<title>` sets the text shown on the browser tab. [HTML: the title element](https://html.spec.whatwg.org/multipage/semantics.html#the-title-element)
- `<link rel="icon" href="data:,">` gives the tab an empty icon written right here (`data:,` means "this empty piece of data"). Without it, browsers fetch `/favicon.ico` from the internet. [HTML: rel="icon"](https://html.spec.whatwg.org/multipage/links.html#rel-icon)

### Lines 9–13: start of the style; the whole page fills the window

```html
<style>
html, body {
  height: 100%;
  margin: 0;
}
```

- `<style>` starts the CSS. [HTML: the style element](https://html.spec.whatwg.org/multipage/semantics.html#the-style-element)
- `html, body {` starts a *rule*. The part before `{` (the *selector*) says which elements it applies to; here, the page itself and its body. The comma means "and". [Selectors: selector lists](https://www.w3.org/TR/selectors-4/#grouping)
- `height: 100%;` makes them as tall as the window. [CSS: height](https://www.w3.org/TR/css-sizing-3/#propdef-height)
- `margin: 0;` removes the small default border space browsers add around a page. [CSS: margin](https://www.w3.org/TR/css-box-4/#propdef-margin)
- `}` ends the rule.

### Lines 14–20: page colours and layout

```html
body {
  display: flex;
  flex-direction: column;
  background: #222;
  color: #eee;
  font-family: system-ui, sans-serif;
}
```

- `display: flex;` and `flex-direction: column;` stack the page's parts from top to bottom, so the keyboard can take all the height left over. [CSS: display](https://www.w3.org/TR/css-display-3/#propdef-display), [flex-direction](https://www.w3.org/TR/css-flexbox-1/#propdef-flex-direction)
- `background: #222;` makes the background dark grey, and `color: #eee;` makes text light grey. `#222` is a colour code: red, green and blue amounts on a scale from 0 to F (low to high). [CSS: background](https://www.w3.org/TR/css-backgrounds-3/#propdef-background), [color](https://www.w3.org/TR/css-color-4/#propdef-color), [hex colours](https://www.w3.org/TR/css-color-4/#hex-notation)
- `font-family: system-ui, sans-serif;` uses the device's own interface font, falling back to any plain font. Nothing is downloaded; Lockdown Mode blocks downloaded fonts anyway. [CSS: font-family](https://www.w3.org/TR/css-fonts-4/#propdef-font-family), [system-ui](https://www.w3.org/TR/css-fonts-4/#valdef-font-family-system-ui)

### Lines 21–28: the message line

```html
#status {
  margin: 0;
  padding: 8px;
  text-align: center;
}
#status:empty {
  display: none;
}
```

- `#status` selects the element whose `id` is `status`, the message line on line 72. [Selectors: ID selectors](https://www.w3.org/TR/selectors-4/#id-selectors)
- `margin: 0;` and `padding: 8px;` give it 8 pixels of inner space. [CSS: padding](https://www.w3.org/TR/css-box-4/#propdef-padding)
- `text-align: center;` centres its text. [CSS: text-align](https://www.w3.org/TR/css-text-3/#propdef-text-align)
- `#status:empty { display: none; }` hides the line completely while it has no text, which is almost always. [Selectors: :empty](https://www.w3.org/TR/selectors-4/#the-empty-pseudo)

### Lines 29–36: the keyboard grid

```html
#keyboard {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  grid-template-rows: repeat(7, 1fr);
  gap: 2px;
  padding: 2px;
}
```

- `flex: 1;` lets the keyboard take all the height not used by the message line. [CSS: flex](https://www.w3.org/TR/css-flexbox-1/#propdef-flex)
- `display: grid;` arranges the keys in a grid. [CSS Grid](https://www.w3.org/TR/css-display-3/#valdef-display-grid)
- `grid-template-columns: repeat(12, 1fr);` makes 12 columns of equal width. `fr` means "one share of the free space". [CSS Grid: grid-template-columns](https://www.w3.org/TR/css-grid-1/#propdef-grid-template-columns), [repeat()](https://www.w3.org/TR/css-grid-1/#repeat-notation), [fr](https://www.w3.org/TR/css-grid-1/#fr-unit)
- `grid-template-rows: repeat(7, 1fr);` makes 7 rows of equal height. [CSS Grid: grid-template-rows](https://www.w3.org/TR/css-grid-1/#propdef-grid-template-rows)
- `gap: 2px;` and `padding: 2px;` leave thin dark lines between and around the keys. [CSS: gap](https://www.w3.org/TR/css-align-3/#propdef-gap)

*Guide:* [MDN: CSS grid layout](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout)

### Lines 37–51: how a key looks

```html
#keyboard button {
  min-width: 0;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: #f4f4f4;
  color: #222;
  font: inherit;
  font-size: min(12px, 3vw);
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
}
```

`#keyboard button` selects every button inside the keyboard. [Selectors: descendant combinator](https://www.w3.org/TR/selectors-4/#descendant-combinators)

- `min-width: 0;` lets a key become narrower than its label on very small screens. Grid items normally refuse to. [CSS: min-width](https://www.w3.org/TR/css-sizing-3/#propdef-min-width)
- `padding: 0;`, `border: 0;` and `border-radius: 4px;` give a flat key with slightly rounded corners. [CSS: border](https://www.w3.org/TR/css-backgrounds-3/#propdef-border), [border-radius](https://www.w3.org/TR/css-backgrounds-3/#propdef-border-radius)
- `background: #f4f4f4;` and `color: #222;` make keys almost white with dark labels, like a piano's white keys.
- `font: inherit;` makes buttons use the page's font instead of their own. [CSS: font](https://www.w3.org/TR/css-fonts-4/#propdef-font), [inherit](https://www.w3.org/TR/css-cascade-5/#valdef-all-inherit)
- `font-size: min(12px, 3vw);` sets the label size to 12 pixels, or 3% of the window width if that is smaller, so labels fit on narrow phones. [CSS: font-size](https://www.w3.org/TR/css-fonts-4/#propdef-font-size), [min()](https://www.w3.org/TR/css-values-4/#funcdef-min), [vw](https://www.w3.org/TR/css-values-4/#vw)
- `touch-action: none;` means a touch on a key is never treated as scrolling or zooming; it goes straight to the piano. This also removes the delay browsers add while they wait to see whether a tap is a double-tap. [Pointer Events: touch-action](https://w3c.github.io/pointerevents/#the-touch-action-css-property)
- `user-select: none;` and `-webkit-user-select: none;` stop a press from selecting the label text. The second form is the one Safari needs. [CSS: user-select](https://www.w3.org/TR/css-ui-4/#propdef-user-select)
- `-webkit-touch-callout: none;` stops iPhones and iPads from showing a pop-up menu when a key is held down. It is an Apple extension, not in any standard. *Guide:* [MDN: -webkit-touch-callout](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/-webkit-touch-callout)
- `-webkit-tap-highlight-color: transparent;` removes the grey flash some phones draw over anything tapped. Also non-standard. *Guide:* [MDN: -webkit-tap-highlight-color](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/-webkit-tap-highlight-color)

### Lines 52–59: dark keys, and a key being pressed

```html
#keyboard button.black {
  background: #444;
  color: #eee;
}
#keyboard button.pressed {
  background: #1f7a70;
  color: #fff;
}
```

- `#keyboard button.black` selects keys that have the *class* `black`; the script adds that class to the sharps (line 328). The dark colours make them look like a piano's black keys. [Selectors: class selectors](https://www.w3.org/TR/selectors-4/#class-html)
- `#keyboard button.pressed` selects a key while it is held down; the script adds and removes that class (lines 295 and 307). It turns teal (`#1f7a70`) with white text.

### Lines 60–70: the start screen; end of the style and of the page information

```html
#start {
  position: fixed;
  inset: 0;
  border: 0;
  background: #222;
  color: #eee;
  font: inherit;
  font-size: 24px;
}
</style>
</head>
```

- `#start` is the "Tap to start" button (line 74).
- `position: fixed;` and `inset: 0;` stretch it over the whole window. Because it comes after the keyboard in the page, it is drawn on top and covers the keys until it is removed. [CSS: position](https://www.w3.org/TR/css-position-3/#propdef-position), [inset](https://www.w3.org/TR/css-position-3/#propdef-inset)
- The other lines give it no border, the page's colours and font, and large 24-pixel text.
- `</style>` ends the CSS, and `</head>` ends the page information.

### Lines 71–74: the visible parts

```html
<body>
<p id="status" role="status"></p>
<div id="keyboard" inert></div>
<button id="start" disabled>Preparing sounds…<noscript> This piano needs JavaScript, which is turned off.</noscript></button>
```

- `<body>` starts the visible content. [HTML: the body element](https://html.spec.whatwg.org/multipage/sections.html#the-body-element)
- `<p id="status" role="status"></p>` is an empty message line. If something goes wrong, the script writes into it. `role="status"` tells screen readers to announce new messages without interrupting. [HTML: the p element](https://html.spec.whatwg.org/multipage/grouping-content.html#the-p-element), [the id attribute](https://html.spec.whatwg.org/multipage/dom.html#the-id-attribute), [ARIA: status role](https://www.w3.org/TR/wai-aria-1.2/#status)
- `<div id="keyboard" inert></div>` is an empty box; the script fills it with 84 keys. `inert` makes everything inside it unusable, even with the Tab key, until the script removes it at the start tap (line 410). [HTML: the div element](https://html.spec.whatwg.org/multipage/grouping-content.html#the-div-element), [the inert attribute](https://html.spec.whatwg.org/multipage/interaction.html#the-inert-attribute)
- `<button id="start" disabled>…</button>` is the start screen.
  - `disabled` means it can't be pressed until the sounds are ready.
  - It first says "Preparing sounds…".
  - The `<noscript>` part is shown only if JavaScript is turned off in the browser, which explains why nothing else happens.

  [HTML: the button element](https://html.spec.whatwg.org/multipage/form-elements.html#the-button-element), [disabled](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#attr-fe-disabled), [the noscript element](https://html.spec.whatwg.org/multipage/scripting.html#the-noscript-element)

### Lines 75–77: start of the script

```html
<script>
"use strict";

```

- `<script>` starts the JavaScript. [HTML: the script element](https://html.spec.whatwg.org/multipage/scripting.html#the-script-element)
- `"use strict";` switches on *strict mode*. It turns some silent mistakes, such as misspelling a name, into clear errors. [ECMAScript: strict mode](https://tc39.es/ecma262/#sec-strict-mode-of-ecmascript)
- Empty lines, here and below, are only there to make the code easier to read.

### Lines 78–86: settings

```html
// Settings.
const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const TOP_OCTAVE = 7;
const BOTTOM_OCTAVE = 1;
const SAMPLES_PER_SECOND = 44100;
const NOTE_SECONDS = 1;
const LOUDNESS = 0.3;
const PLAYER_COUNT = 32;

```

- Lines starting with `//` are *comments*, notes for human readers that the browser ignores. [ECMAScript: comments](https://tc39.es/ecma262/#sec-comments)
- `const NAME = value;` gives a value a name that can't be changed later. [ECMAScript: const](https://tc39.es/ecma262/#sec-let-and-const-declarations)
- `NOTE_NAMES` is a *list* (an *array*) of the 12 note names in order. Positions are counted from 0, so "C" is at position 0 and "A" at position 9. [ECMAScript: array literals](https://tc39.es/ecma262/#sec-array-initializer)
- `TOP_OCTAVE = 7` and `BOTTOM_OCTAVE = 1` set the octaves on the top and bottom rows.
- `SAMPLES_PER_SECOND = 44100` is the CD-quality sample rate (section 1.4).
- `NOTE_SECONDS = 1` makes each note last one second.
- `LOUDNESS = 0.3` sets each note to 30% of the loudest possible value, leaving room for several notes at once without distortion.
- `PLAYER_COUNT = 32` sets the number of shared audio players (section 1.5).

### Lines 87–94: the parts of the page the script uses

```html
// Parts of the page, and lists the program fills in.
const statusLine = document.getElementById("status");
const keyboard = document.getElementById("keyboard");
const startButton = document.getElementById("start");
const keys = [];
const players = [];
let silenceUrl = "";

```

- `document.getElementById("status")` finds the element with that `id` on the page; the same goes for the keyboard area and the start button. [DOM: getElementById](https://dom.spec.whatwg.org/#dom-nonelementparentnode-getelementbyid)
- `keys` and `players` start as empty lists (`[]`). The script fills them in.
- `let silenceUrl = "";` will hold the address of a silent sound, used at the start tap (line 403). It starts as empty text (`""`), and is filled in while the sounds are prepared.

### Lines 95–97: WAV or ready-made copies?

```html
// Browsers that refuse WAV files, such as Safari in Lockdown Mode, play ready-made AAC copies instead.
let useFiles = new Audio().canPlayType("audio/wav") === "";

```

- `let useFiles = …;` makes a true-or-false value called `useFiles`. `let` (unlike `const`) allows it to change later (line 262). [ECMAScript: let](https://tc39.es/ecma262/#sec-let-and-const-declarations)
- `new Audio().canPlayType("audio/wav")` asks the browser whether it can play WAV files. It answers `"probably"`, `"maybe"` or `""` (no). Safari in Lockdown Mode answers `""`, because WAV isn't on its list. [HTML: canPlayType()](https://html.spec.whatwg.org/multipage/media.html#dom-navigator-canplaytype)
- `=== ""` turns that answer into true ("this browser refuses WAV, so use the ready-made copies") or false ("make WAV sounds").

### Lines 98–103: the pitch of a note

```html
// The pitch of a note, in vibrations per second (hertz).
function frequencyOf(octave, noteIndex) {
  const stepsFromA4 = (octave - 4) * 12 + (noteIndex - 9);
  return 440 * Math.pow(2, stepsFromA4 / 12);
}

```

- `function frequencyOf(octave, noteIndex) {` defines a reusable set of steps called `frequencyOf`. It takes two inputs, the octave (1–7) and the note's position in `NOTE_NAMES` (0–11). [ECMAScript: function definitions](https://tc39.es/ecma262/#sec-function-definitions)
- `const stepsFromA4 = (octave - 4) * 12 + (noteIndex - 9);` counts semitones from A4. Each octave is 12 steps, and A is at position 9. For A4 this gives 0; for C4 it gives −9.
- `return 440 * Math.pow(2, stepsFromA4 / 12);` gives back the frequency from section 1.3. `Math.pow(2, x)` means 2 to the power x. For C4: 440 × 2^(−9/12) ≈ 261.63 Hz. [ECMAScript: Math.pow](https://tc39.es/ecma262/#sec-math.pow), [return](https://tc39.es/ecma262/#sec-return-statement)
- `}` ends the function.

### Lines 104–111: the shape of the sound

```html
// The sound's value at one moment: a triangle wave that fades in, dies away, and fades out.
function sampleAt(frequency, time) {
  const phase = (frequency * time + 0.25) % 1;
  const wave = 1 - 4 * Math.abs(phase - 0.5);
  const fade = Math.min(time / 0.005, 1, (NOTE_SECONDS - time) / 0.05);
  return LOUDNESS * wave * fade * Math.exp(-3 * time);
}

```

`sampleAt(frequency, time)` works out one sample: the sound's value, between −0.3 and 0.3, at a moment `time` seconds after the note starts.

- `const phase = (frequency * time + 0.25) % 1;` says how far through the current back-and-forth movement the sound is, from 0 up to just under 1.
  - `% 1` keeps only the part after the decimal point (the remainder after dividing by 1).
  - Adding 0.25 makes every note begin at silence. It also means a "note" of 0 Hz is silence, which line 363 uses.

  [ECMAScript: the % operator](https://tc39.es/ecma262/#sec-numeric-types-number-remainder)
- `const wave = 1 - 4 * Math.abs(phase - 0.5);` turns the phase into a *triangle wave*. It rises in a straight line from −1 to +1 and falls back again: phase 0 gives −1, 0.25 gives 0, 0.5 gives +1, and 0.75 gives 0. A triangle wave contains overtones (higher multiples of the frequency), which makes low notes easier to hear on small phone speakers than a pure tone. `Math.abs` removes a minus sign. [ECMAScript: Math.abs](https://tc39.es/ecma262/#sec-math.abs)
- `const fade = Math.min(time / 0.005, 1, (NOTE_SECONDS - time) / 0.05);` takes the smallest of three numbers (`Math.min`). The result rises from 0 to 1 over the first 5 milliseconds, stays at 1, then falls to 0 over the last 50 milliseconds. Starting and ending smoothly avoids clicks. [ECMAScript: Math.min](https://tc39.es/ecma262/#sec-math.min)
- `return LOUDNESS * wave * fade * Math.exp(-3 * time);` multiplies everything together. `Math.exp(-3 * time)` dies away like a plucked string: after one second, about 5% of the starting loudness remains. [ECMAScript: Math.exp](https://tc39.es/ecma262/#sec-math.exp)

### Lines 112–135: building a WAV file

```html
// A complete WAV sound file for one note, built byte by byte.
function makeWav(frequency) {
  const sampleCount = Math.round(SAMPLES_PER_SECOND * NOTE_SECONDS);
  const file = new DataView(new ArrayBuffer(44 + 2 * sampleCount));
  writeText(file, 0, "RIFF");
  file.setUint32(4, 36 + 2 * sampleCount, true);
  writeText(file, 8, "WAVE");
  writeText(file, 12, "fmt ");
  file.setUint32(16, 16, true);
  file.setUint16(20, 1, true);
  file.setUint16(22, 1, true);
  file.setUint32(24, SAMPLES_PER_SECOND, true);
  file.setUint32(28, 2 * SAMPLES_PER_SECOND, true);
  file.setUint16(32, 2, true);
  file.setUint16(34, 16, true);
  writeText(file, 36, "data");
  file.setUint32(40, 2 * sampleCount, true);
  for (let i = 0; i < sampleCount; i++) {
    const value = sampleAt(frequency, i / SAMPLES_PER_SECOND);
    file.setInt16(44 + 2 * i, Math.round(32767 * value), true);
  }
  return file.buffer;
}

```

`makeWav(frequency)` builds a complete one-second WAV file for one note (section 1.4).

- `sampleCount` is 44,100 × 1 = 44,100. `Math.round` keeps it a whole number even if the settings are changed. [ECMAScript: Math.round](https://tc39.es/ecma262/#sec-math.round)
- `new ArrayBuffer(44 + 2 * sampleCount)` reserves a block of memory: 44 bytes of header plus 2 bytes per sample. `new DataView(…)` makes it possible to write numbers at exact positions in that block. [ECMAScript: ArrayBuffer](https://tc39.es/ecma262/#sec-arraybuffer-objects), [DataView](https://tc39.es/ecma262/#sec-dataview-objects)
- The next 13 lines write the header. Each line puts one value at one position (counted in bytes from the start). The final `true` in each line means "least significant byte first" (*little-endian*), the order WAV files require. `setUint32` writes a 4-byte whole number and `setUint16` a 2-byte one. [ECMAScript: DataView.prototype.setUint32](https://tc39.es/ecma262/#sec-dataview.prototype.setuint32)

  | Position | Value | Meaning |
  |---|---|---|
  | 0 | `"RIFF"` | The file family WAV belongs to |
  | 4 | 36 + data size | How many bytes follow this field (file size minus 8) |
  | 8 | `"WAVE"` | This RIFF file is a WAV file |
  | 12 | `"fmt "` (with a space) | Start of the format section |
  | 16 | 16 | The format section is 16 bytes long |
  | 20 | 1 | Plain, uncompressed numbers (PCM) (`wFormatTag`) |
  | 22 | 1 | One channel, mono (`nChannels`) |
  | 24 | 44100 | Samples per second (`nSamplesPerSec`) |
  | 28 | 88200 | Bytes per second, 44,100 × 2 (`nAvgBytesPerSec`) |
  | 32 | 2 | Bytes per sample (`nBlockAlign`) |
  | 34 | 16 | Bits per sample (`wBitsPerSample`) |
  | 36 | `"data"` | Start of the sound data |
  | 40 | 2 × 44,100 | Size of the sound data in bytes |

  The names in brackets are Microsoft's names for these fields in [WAVEFORMATEX](https://learn.microsoft.com/en-us/windows/win32/api/mmreg/ns-mmreg-waveformatex).
- `for (let i = 0; i < sampleCount; i++) {` repeats the next lines once for every sample number `i`, from 0 to 44,099. `let` names a value that changes, and `i++` adds 1 each time round. [ECMAScript: the for statement](https://tc39.es/ecma262/#sec-for-statement)
- `const value = sampleAt(frequency, i / SAMPLES_PER_SECOND);` works out the sample. Sample `i` is played `i ÷ 44,100` seconds into the note.
- `file.setInt16(44 + 2 * i, Math.round(32767 * value), true);` stores the sample as a 16-bit whole number in its place after the header. [ECMAScript: DataView.prototype.setInt16](https://tc39.es/ecma262/#sec-dataview.prototype.setint16)
- `return file.buffer;` gives back the finished bytes.

### Lines 136–141: writing letters into the file

```html
function writeText(file, position, text) {
  for (let i = 0; i < text.length; i++) {
    file.setUint8(position + i, text.charCodeAt(i));
  }
}

```

`writeText` writes a word such as `"RIFF"` letter by letter. Each letter is stored as its character code, one byte each; for example, `"R"` is 82. `text.length` is the number of letters. [ECMAScript: String.prototype.charCodeAt](https://tc39.es/ecma262/#sec-string.prototype.charcodeat), [DataView.prototype.setUint8](https://tc39.es/ecma262/#sec-dataview.prototype.setuint8)

### Lines 142–147: giving a sound file a private address

```html
// A private, in-memory address for a note's sound file.
function soundUrl(frequency) {
  const wav = new Blob([makeWav(frequency)], { type: "audio/wav" });
  return URL.createObjectURL(wav);
}

```

- `new Blob([makeWav(frequency)], { type: "audio/wav" })` wraps the bytes as a file-like object labelled "WAV audio". [File API: Blob](https://www.w3.org/TR/FileAPI/#blob-section)
- `URL.createObjectURL(wav)` gives that object an address beginning with `blob:`. Only this page can use the address, and only while the page is open. Nothing is saved to the device or sent anywhere. [File API: createObjectURL](https://www.w3.org/TR/FileAPI/#dfn-createObjectURL)

*Guide:* [MDN: URL.createObjectURL()](https://developer.mozilla.org/en-US/docs/Web/API/URL/createObjectURL_static)

### Lines 148–152: the address of a ready-made copy

```html
// The address of a ready-made copy, such as "sounds/Cs4.m4a" for C#4.
function fileUrl(name) {
  return new URL("sounds/" + name.replace("#", "s") + ".m4a", document.baseURI).href;
}

```

`fileUrl(name)` gives the full address of a note's copy.

- `name.replace("#", "s")` turns "C#4" into "Cs4", because "#" has a special meaning in web addresses: it marks a place *within* a page. [ECMAScript: String.prototype.replace](https://tc39.es/ecma262/#sec-string.prototype.replace)
- `"sounds/" + … + ".m4a"` builds "sounds/Cs4.m4a".
- `new URL(…, document.baseURI).href` turns that into a full address, starting from the page's own location. On the website that is `https://…/sounds/Cs4.m4a`; for a page opened from a file it begins with `file:`. Line 247 depends on this. Players also report their sound's address in full, so line 395 can compare a player's address with the keys' addresses exactly. [URL Standard: new URL()](https://url.spec.whatwg.org/#dom-url-url), [DOM: baseURI](https://dom.spec.whatwg.org/#dom-node-baseuri)

### Lines 153–242: the fingerprint of each ready-made copy

```html
// The SHA-256 fingerprint of each ready-made copy, written by tools/make-sounds.mjs.
// The browser refuses any download whose fingerprint differs.
const COPY_FINGERPRINTS = {
  "C1": "sha256-B2aoYbxT28ucR34Jd+vpE8mNFbmWwSOQr0Qaz9Ubunk=",
  "C#1": "sha256-ZB0va1TIExeC/wJFwqeysUkd+Q4OXF49fUUGdnHMADU=",
  "D1": "sha256-Gx9Hb9aGlgrOM63ow8hkhlRu7xcr4oCntGrCC8KROuQ=",
  "D#1": "sha256-PJwHkpaYflXmHH5SCSeHFb3hw02ORuaX0X1IjoSMY6M=",
  "E1": "sha256-xyAIwKBihWMvshHxU+iBQIeoAoIThmUAHURuI+rpOK8=",
  "F1": "sha256-VbEhRrnO4Ij8zDLNmj5FRod4it1Cr+8d+BkJ4i12eTo=",
  "F#1": "sha256-lIVOYrc/8yWGifYd+urnMVOpr9EC362eKAl0AZQZbUQ=",
  "G1": "sha256-Ybou4cNLr99a+YBAQnKwpyVUlOdxUurjq+mVCuMPNtM=",
  "G#1": "sha256-FZDSSCnM+hGUaGaktEOWgICnUE0ofUTJHRKPBQ8MQEI=",
  "A1": "sha256-ZsgOu+7l4SrfDjS0vi0/D6AZ6OCGMKFwgi3/Yl37ySA=",
  "A#1": "sha256-E198/bG0nivxUW5ut2wlQhqWnLap9XJdswntz/izvYQ=",
  "B1": "sha256-Zmpre4xdIJGj9mSxiSpTDXM86MD+AaXEn8h7UOL/gEk=",
  "C2": "sha256-nK8gQaVuE28IXGh6oqfpVpLs7cdWmIB29BA/f/DVT8M=",
  "C#2": "sha256-/rzi9sCtSmH95mJ528wDi5cYzYN7ZooxICZkRJ+Yl78=",
  "D2": "sha256-9MEAHZQBeyJV6eoz1Y9pN4qMUrFDH5XEPQ1i6/qfcys=",
  "D#2": "sha256-AkRxt6BOm1WdH6JQ0nV3bQchhaQ/QcbquiPF0X6gCOw=",
  "E2": "sha256-MqnOxTbx3Z+F0zTDG7gmoplBqYaH/bdhGfNrtnUyCiA=",
  "F2": "sha256-jthk8zTSIOL7nk6rcZhAGSXVsMFw8DHMeIG+Ke86rVU=",
  "F#2": "sha256-zr7df6PZ4JY+g1gdVkwdVppyHYjN18VKo6uW5peMIxk=",
  "G2": "sha256-tV8rSG+ybIcQqOHdFBhfbWzireiv2SQlKXgdXHHbxws=",
  "G#2": "sha256-rCtlXGPmwWe++R9V0s/ad71Ia8XGgyiyuCoMGc/fwbQ=",
  "A2": "sha256-cwIO0xu1YfCn0/Am6pXgkmH7WnaLqbZyPzs5+JDNVO8=",
  "A#2": "sha256-b/lzfmqTXoSwem+p1p/GHx1rmkijo3GNv5sgmASqlTI=",
  "B2": "sha256-gKTbWBR/hPLhTvKC9p5kA4wBf4hM0JEgGzKg99rSbbc=",
  "C3": "sha256-Z+IDNWfY6+6gpaU+bfmSzRJ0YOYvC1q2hooMjJfK4iM=",
  "C#3": "sha256-rJFU/6LqIVrTXcFWwXgcN845FBT/O8BEigdIKL+e+QU=",
  "D3": "sha256-EhKxh2fuUI99fNYJwk88YsReGNYcoS2kPoz57ZY4yy8=",
  "D#3": "sha256-jEm25A8R8xb3JDxvVk5LQdzO0MYrnblVUVpMaFrmfkI=",
  "E3": "sha256-66ZLRZznGRNYCSB3OXpfCaZliYg5dmkZRguLB41RFac=",
  "F3": "sha256-MLU35QA8Ub2kwmOguEaLb9L5z8kSBupl3DWkMxLZhv8=",
  "F#3": "sha256-NbrwbssuImrvkThXmgcbnIF0qzKJcxF9daUJfcrmVqY=",
  "G3": "sha256-RX5IlrbpfKgToySE4/XnQHrfL6nnFP1gm89rbHCGr90=",
  "G#3": "sha256-uHMWp/ayeB8e5zRovz0muEm1HvTZOUrWkl9OGNkvfTA=",
  "A3": "sha256-8Lejnss59e7hQsdXY59xUb5IZvQ16acbuzrJMJ+BCrs=",
  "A#3": "sha256-oclkGGZfpU2jS3OZS7vm+Lupjoav7xmuwGoGDqKqogk=",
  "B3": "sha256-CER1WejUyG0hxbG5k4JsFNabmFR82qvBeCnEQWMlSyQ=",
  "C4": "sha256-424dLbQG+b82RKtZ2YCbmTEcmSrBonbbyACw5ar7swc=",
  "C#4": "sha256-fujg4OQPM3pCXhdKS6cKGOPrliEnq+SLkN2N9mXS1M4=",
  "D4": "sha256-3xqAxC6Rq1QXLzUlOlXu+HBd4fnlobw65EtpJx9Rsy8=",
  "D#4": "sha256-L+mikkOo29oaKML7IhW2pe8XHwd1jY2iZora+nctZUc=",
  "E4": "sha256-HMMvDFLXSVwbW/QqwdibVa0kGbpSxO41BIskcFFYxbQ=",
  "F4": "sha256-td+M5mENELHzqtJpxY1rySHQMRRXXDfIcGqdqpUlPQ8=",
  "F#4": "sha256-5z/L4uYBNAoncGxPKlZ3EvvZts+cX/6o1lN+6+9ZW5E=",
  "G4": "sha256-EvQmchMK5SvXk/F4hFFZCwJg+JanRxwdwAY02blPLjU=",
  "G#4": "sha256-72TB284Tr6jBrKldhPNhqwRZmYxo54sAoKsjZ13MBnA=",
  "A4": "sha256-mK4+gJRdsyThj2uw2d4Q0COgKJwG2SeA6Z+bcPxd0hc=",
  "A#4": "sha256-j9uZr2XTXOYc9DlDL1z/faluzv9f/LcUv31i5YMQRik=",
  "B4": "sha256-XvvL3aPx9tn69BeCe3oio0sHSRM+rTlLSFkg6RYTbgk=",
  "C5": "sha256-R+3ADTAbneNmI0vDFoJFPjxjk4zMx3KhDHKNDCLvQ7Q=",
  "C#5": "sha256-K0OqbvJa9U3LYtcGtU0Tzbe+uNpLkpP7YNTVHWlxVfM=",
  "D5": "sha256-TdBchqhIL/Jxm+2ogLxRyvbMkiQ0ulve/DlZ/JyKxd0=",
  "D#5": "sha256-3V+533I9Uhpt2riTKlaw0zQqG/EoqMnkhlsiwadeIEw=",
  "E5": "sha256-SMEPt5JQixc1KK5BO0+Vex601HfxyB9977zOsG8sikM=",
  "F5": "sha256-PJemWboRyHH54/XvrRC9BcDhjugEpRzNFBvkENrMRgA=",
  "F#5": "sha256-kaysvUwrksvsDrjRzQcAQA77OAB1slpr5rphCayt8NQ=",
  "G5": "sha256-F2vjDsXmDyQ67FrTrKf3rT6Aoq52ukUSW/MMcQZPrg8=",
  "G#5": "sha256-g7tdVka+o1ISen2/Vxyde1UMIiHyb97BZd1d9hlWv6o=",
  "A5": "sha256-ZpWceCzNS7NJbHJ5tHLg+pV8RYf9i23MbsM0VrsmGw0=",
  "A#5": "sha256-5menmj/3BFLZaZtOsNVbAQrUsnRn1Gs5O7RCZ9OTIzI=",
  "B5": "sha256-+yS8SWeg8xW8/qlaqOAGKPGNnNmBEotKC41CqU2B00I=",
  "C6": "sha256-8dU05NYJxQPmTt3/Xx8rdraM/biVhbKNSKPz1j2Qons=",
  "C#6": "sha256-pLrbINULmMwP27Yc3l+uyhDOA8jIT2cvani0U5mcZaw=",
  "D6": "sha256-+z4T19lL9k9txxyPvOe8Vq8gCxA9EIeiYhwNtoxQAVY=",
  "D#6": "sha256-ZcKQuAK1PHmOwFYxAMUBytTP8La3TWb0QEz3/ViB7qo=",
  "E6": "sha256-78ClwWmbtWZQ+EatJGLgIP/RjsCiQpqqJXNR0dMvDeE=",
  "F6": "sha256-BX9o/3UcVJuQIzt4uFOo5JhjOl2PQx1kNyQgOjA+tvw=",
  "F#6": "sha256-YZH1bKqaiCeK2YDGScBccCHceVe9cdFEj841qvq+SPs=",
  "G6": "sha256-g73JB4PnUWxOzz/8XBtSeujT7I/wL7ke8qTFKy78U7Y=",
  "G#6": "sha256-aG/215+gPYFlqfsRFgyHu4Ptb9m0cn+7/Z+axJoWuMo=",
  "A6": "sha256-rUE+D6L1yuOjTSIU79q60oBnPP63fcezazVxdKvaB5U=",
  "A#6": "sha256-LC3+GMgfNK2na8yJBbYHy5BukXxVVZVUl7IlW/PmQUc=",
  "B6": "sha256-D861caPFQCkYYABM9r63O+a76LdRFlDmYtPJh9UaJmw=",
  "C7": "sha256-q/jUqeqa3/YIp50oulYqmHZelWTt2lTF8nqJTi4jdNE=",
  "C#7": "sha256-cj/bt1rhY6v6TE1MAXhvKhAcBOgBwIHx2cSkfO5gQKU=",
  "D7": "sha256-qS15RdkLGXpaxjKihZYvB8nWV9XNlaNtK9bFE+a9RBM=",
  "D#7": "sha256-xU7N0ZdolwZAA4yVx7AKuuqpIRJexIkYWm7Fv1kWf5E=",
  "E7": "sha256-XYakauDHyjpudsNkdA8xnGEDIKwQsscY7UfCyy+2JU4=",
  "F7": "sha256-Spiwx3VMH+DERUUcWI4DAnOtiUYj1Ewb9heodoHMm1s=",
  "F#7": "sha256-zxLk3kNZxCMPj5i/TgvNjQejBGuqaoGakj2G+ufr9xc=",
  "G7": "sha256-9+X/bNpuZNAZONVfr/Q45Xpx2f8lpJgbelD1XETzEIU=",
  "G#7": "sha256-KH6UjDgjRLP4GYZSMqJhl+fQL0K0Sk/l5FK6Cds5EWA=",
  "A7": "sha256-ALwAh4DmEvBOdFcyYFTFm53EHDnlxNcbBG3MLlDLbOo=",
  "A#7": "sha256-ISX3HNx0/i785vE243u4xczpPGnjBq5w6QAbAQg8iIQ=",
  "B7": "sha256-8TDt77yIJ9wN2wRZ2BY7Hf6pSHlHc3FGySyq8qZvbuE=",
  "silence": "sha256-IRXtyYaJDObrLQ7BKrIP8o7eVgArqbWq4XDhU/T+eYA="
};

```

`COPY_FINGERPRINTS` is a list of 85 entries, one for each ready-made copy: the 84 notes, then the silence. Each entry pairs a name, such as `"C#4"`, with that file's SHA-256 fingerprint, the same kind of fingerprint the security policy uses for the script (line 5). [ECMAScript: object literals](https://tc39.es/ecma262/#sec-object-initializer)

- Each fingerprint is written as `sha256-` followed by 44 characters, the format browsers expect. [Subresource Integrity: the integrity format](https://www.w3.org/TR/SRI/#the-integrity-attribute)
- Line 250 hands the right fingerprint to the browser with each download. The browser calculates the fingerprint of what actually arrived, and refuses the file if the two differ. Even a one-byte change in a sound file is caught. [Fetch: integrity](https://fetch.spec.whatwg.org/#dom-requestinit-integrity)
- `tools/make-sounds.mjs` prints these lines whenever it remakes the copies. A test (`tests/sound.test.mjs`) fails if any entry doesn't match its file in the `sounds` folder.
- You can check any entry yourself. On macOS or Linux, `openssl dgst -sha256 -binary sounds/Cs4.m4a | base64` prints the 44 characters for C#4.

### Lines 243–259: copying a ready-made copy into memory

```html
// Download a ready-made copy into memory, and give back its private, in-memory address.
// A page opened from a file can't download, so there the file itself is played.
function copyInMemory(name) {
  const address = fileUrl(name);
  if (address.startsWith("file:")) {
    return Promise.resolve(address);
  }
  return fetch(address, { integrity: COPY_FINGERPRINTS[name] }).then(function (response) {
    if (!response.ok) {
      throw new Error("the website did not send " + name);
    }
    return response.arrayBuffer();
  }).then(function (bytes) {
    return URL.createObjectURL(new Blob([bytes], { type: "audio/mp4" }));
  });
}

```

`copyInMemory(name)` downloads one copy, such as "C#4" or "silence", and gives back a private, in-memory address for it. Section 1.5 explains why: on iPhones, a note starts sooner from memory. Like `play()`, it gives back a *promise*: the address arrives a moment later, once the download is complete.

- `const address = fileUrl(name);` works out where the copy is.
- `if (address.startsWith("file:")) { return Promise.resolve(address); }` handles a page opened from a file on the computer. Browsers don't let such a page download, so the file's own address is given back unchanged, and the file itself is played. `Promise.resolve` makes a promise that is already kept, so this case looks the same as a finished download to the code that asked. [ECMAScript: String.prototype.startsWith](https://tc39.es/ecma262/#sec-string.prototype.startswith), [Promise.resolve](https://tc39.es/ecma262/#sec-promise.resolve)
- `fetch(address, { integrity: COPY_FINGERPRINTS[name] })` asks the browser to download the copy from the website, checking it against its fingerprint (lines 153–242). The security policy allows this only from the page's own website (line 5). [Fetch: fetch()](https://fetch.spec.whatwg.org/#dom-global-fetch)
- `.then(function (response) { … })` says what to do when the website answers. [ECMAScript: Promise.prototype.then](https://tc39.es/ecma262/#sec-promise.prototype.then)
  - `response.ok` is true when the website sent the file. If it sent an error instead, such as "not found", `throw new Error(…)` abandons the remaining steps, and the promise reports the failure. `!` means "not". [Fetch: ok](https://fetch.spec.whatwg.org/#dom-response-ok), [ECMAScript: the throw statement](https://tc39.es/ecma262/#sec-throw-statement), [the Error constructor](https://tc39.es/ecma262/#sec-error-constructor), [the ! operator](https://tc39.es/ecma262/#sec-logical-not-operator)
  - `return response.arrayBuffer();` reads the whole file as raw bytes. [Fetch: arrayBuffer()](https://fetch.spec.whatwg.org/#dom-body-arraybuffer)
- `.then(function (bytes) { … })` runs once the bytes have arrived. `new Blob([bytes], { type: "audio/mp4" })` wraps them as a file-like object labelled "MP4 audio", the official name for this kind of file ([RFC 4337](https://www.rfc-editor.org/rfc/rfc4337)). The label matters: Safari in Lockdown Mode only plays types on its list, and `audio/mp4` is on it. `URL.createObjectURL` then gives it a `blob:` address (line 142 explains these addresses). [File API: Blob](https://www.w3.org/TR/FileAPI/#blob-section)
- If the download fails for any reason (no connection, an error from the website, or a fingerprint that doesn't match), the promise reports the failure instead of an address. Line 361 then shows it.

*Guide:* [MDN: Using the Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch)

### Lines 260–273: switching to the ready-made copies

```html
// Put every key's copy, and the silence, in memory. The returned promise is kept once all are ready.
function switchToFiles() {
  useFiles = true;
  const downloads = keys.map(function (key) {
    return copyInMemory(key.button.textContent).then(function (address) {
      key.soundUrl = address;
    });
  });
  downloads.push(copyInMemory("silence").then(function (address) {
    silenceUrl = address;
  }));
  return Promise.all(downloads);
}

```

`switchToFiles()` puts every key's copy, and the silence, in memory. It is used while the page prepares its sounds in a browser that refuses WAV (line 361). It is also used if a browser accepts WAV in principle but then fails to play the page's own WAV sounds (line 391).

- `useFiles = true;` records the switch.
- `keys.map(function (key) { … })` starts one download per key, all at once, and makes a list of their promises. When a key's copy arrives, `key.soundUrl = address;` makes the key use it. [ECMAScript: Array.prototype.map](https://tc39.es/ecma262/#sec-array.prototype.map)
- `downloads.push(…)` adds the silence's download to the list; its address goes into `silenceUrl`.
- `return Promise.all(downloads);` gives back one promise for the whole list. It is kept once *every* download has finished, and reports a failure as soon as *any* download fails. [ECMAScript: Promise.all](https://tc39.es/ecma262/#sec-promise.all)

### Lines 274–282: lending a player to a key

```html
// Give the sound to the player unused for longest. Loading the sound afresh every time
// also clears any fault the player picked up while unused, as iPhones' players can.
function playerFor(url) {
  const player = players.shift();
  player.src = url;
  players.push(player);
  return player;
}

```

`playerFor(url)` returns an audio player loaded with the sound at `url`.

- `const player = players.shift();` takes the first player off the list. The list is kept in order from least to most recently used, so this is the player that has been unused for longest. [ECMAScript: Array.prototype.shift](https://tc39.es/ecma262/#sec-array.prototype.shift)
- `player.src = url;` gives the player this sound. `src` is a player's sound address. Setting it, even to the address the player already has, makes the player start again from scratch: it forgets any earlier fault, loads the sound, and is ready to play it from the beginning. [HTML: media src](https://html.spec.whatwg.org/multipage/media.html#attr-media-src), [the load algorithm, which clears any error](https://html.spec.whatwg.org/multipage/media.html#media-element-load-algorithm)
- `players.push(player);` puts the player back at the end of the list, as the most recently used. [ECMAScript: Array.prototype.push](https://tc39.es/ecma262/#sec-array.prototype.push)

So a press never depends on a player that has been sitting unused with a sound loaded, which is what failed on the iPhone (section 1.5).

### Lines 283–286: playing a key's note

```html
function play(key) {
  return playerFor(key.soundUrl).play();
}

```

`play(key)` lends a player the key's sound and starts it. `play()` hands back a *promise*, a result that arrives a moment later: either success, or a refusal with an error name. [HTML: play()](https://html.spec.whatwg.org/multipage/media.html#dom-media-play)

*Guide:* [MDN: HTMLMediaElement.play()](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/play)

### Lines 287–292: showing a problem

```html
function report(error) {
  if (error.name !== "AbortError") {
    statusLine.textContent = "Sound problem: " + error.name + ". " + error.message;
  }
}

```

`report(error)` writes "Sound problem:", the error's name and its message into the message line.

- It skips `AbortError`, which only means a note was cut short by a newer one. That is normal, not a problem. [HTML: pending play promises are rejected with AbortError](https://html.spec.whatwg.org/multipage/media.html#media-element-load-algorithm)
- `!==` means "is not equal to".
- `textContent` sets plain text, which is never treated as code, so even a strange error message can't do any harm. [DOM: textContent](https://dom.spec.whatwg.org/#dom-node-textcontent)

### Lines 293–305: pressing a key

```html
// Sound starts on press. If the browser refuses, it plays when the finger lifts.
function press(key) {
  key.button.classList.add("pressed");
  key.retryOnRelease = false;
  play(key).catch(function (error) {
    if (error.name === "NotAllowedError") {
      key.retryOnRelease = true;
    } else {
      report(error);
    }
  });
}

```

- `key.button.classList.add("pressed");` adds the class that turns the key teal (line 56). [DOM: classList](https://dom.spec.whatwg.org/#dom-element-classlist)
- `key.retryOnRelease = false;` clears the note-to-self from any earlier press.
- `play(key).catch(function (error) { … });` starts the note. The steps inside `catch` run only if the browser refuses. [ECMAScript: Promise.prototype.catch](https://tc39.es/ecma262/#sec-promise.prototype.catch)
- If the refusal is `NotAllowedError`, meaning the browser wants a deliberate action first (section 1.6), the key remembers to try again when the finger lifts. The browser decides this [at the moment `play()` is called](https://html.spec.whatwg.org/multipage/media.html#allowed-to-play), so the answer is known before the finger can lift.
- Any other refusal is shown with `report`.

### Lines 306–313: releasing a key

```html
function release(key, playIfRefused) {
  key.button.classList.remove("pressed");
  if (playIfRefused && key.retryOnRelease) {
    play(key).catch(report);
  }
  key.retryOnRelease = false;
}

```

- `key.button.classList.remove("pressed");` turns the key back to its normal colour.
- `if (playIfRefused && key.retryOnRelease) {` means "if this is a real lift of the finger or key (`&&` means 'and'), and the press was refused". In that case `play(key)` tries again; a lift *is* a deliberate action under the HTML standard. Any further problem is shown with `report`.
- `key.retryOnRelease = false;` clears the note-to-self in every case.

### Lines 314–317: which keyboard keys play a note

```html
function isPlayKey(event) {
  return event.key === "Enter" || event.key === " ";
}

```

`isPlayKey(event)` is true when the key pressed on a computer keyboard is Enter or the space bar (`" "`). `||` means "or". [UI Events: key](https://w3c.github.io/uievents/#dom-keyboardevent-key), [key values: Enter](https://www.w3.org/TR/uievents-key/#key-Enter), [space](https://www.w3.org/TR/uievents-key/#keys-whitespace)

### Lines 318–329: making one key

```html
function addKey(octave, noteIndex) {
  const name = NOTE_NAMES[noteIndex];
  const key = {
    button: document.createElement("button"),
    frequency: frequencyOf(octave, noteIndex),
    soundUrl: "",
    retryOnRelease: false
  };
  key.button.textContent = name + octave;
  if (name.endsWith("#")) {
    key.button.classList.add("black");
  }
```

- `const name = NOTE_NAMES[noteIndex];` looks up the note's name, for example "C#".
- `const key = { … };` groups four facts about the key into one *object* [ECMAScript: object literals](https://tc39.es/ecma262/#sec-object-initializer):
  - `button` — a new button made by `document.createElement("button")`, not yet on the page [DOM: createElement](https://dom.spec.whatwg.org/#dom-document-createelement);
  - `frequency` — its pitch, from `frequencyOf`;
  - `soundUrl` — the address of its sound, filled in later by line 365, or by line 265 when the ready-made copies are used;
  - `retryOnRelease` — the note-to-self from line 299, starting as `false`.
- `key.button.textContent = name + octave;` writes the label, such as "C#4". `+` joins text.
- `if (name.endsWith("#")) { key.button.classList.add("black"); }` gives sharps the dark colour. [ECMAScript: String.prototype.endsWith](https://tc39.es/ecma262/#sec-string.prototype.endswith)

### Lines 330–341: reacting to mouse, finger and pen

```html
  key.button.addEventListener("pointerdown", function () {
    press(key);
  });
  key.button.addEventListener("pointerup", function () {
    release(key, true);
  });
  key.button.addEventListener("pointercancel", function () {
    release(key, false);
  });
  key.button.addEventListener("pointerleave", function () {
    release(key, false);
  });
```

`addEventListener(type, function () { … })` tells the browser: "whenever this happens to this button, run these steps". [DOM: addEventListener](https://dom.spec.whatwg.org/#dom-eventtarget-addeventlistener) *Pointer* is the standard's word for a mouse, a finger or a pen. [Pointer Events](https://w3c.github.io/pointerevents/)

- `pointerdown` — a mouse button is pressed, or a finger or pen touches the key — so the key is pressed. [pointerdown](https://w3c.github.io/pointerevents/#pointerdown)
- `pointerup` — the button is released, or the finger lifts — so the key is released, and a refused note is retried (`true`). [pointerup](https://w3c.github.io/pointerevents/#pointerup)
- `pointercancel` — the browser or the device took over the touch, for example for a system gesture or an incoming call. The key is released without retrying (`false`), so it can't stay stuck down. [pointercancel](https://w3c.github.io/pointerevents/#pointercancel)
- `pointerleave` — the mouse moved off the key while held, or the finger has gone. The key is released without retrying. [pointerleave](https://w3c.github.io/pointerevents/#pointerleave)

### Lines 342–352: reacting to a computer keyboard

```html
  key.button.addEventListener("keydown", function (event) {
    if (isPlayKey(event) && !event.repeat) {
      event.preventDefault();
      press(key);
    }
  });
  key.button.addEventListener("keyup", function (event) {
    if (isPlayKey(event)) {
      release(key, true);
    }
  });
```

These lines let people who use a keyboard instead of a mouse play the piano. They press Tab to move between keys and Enter or Space to play.

- `keydown` happens when a key goes down. `!event.repeat` ignores the automatic repeats a computer sends while a key is held. [UI Events: keydown](https://w3c.github.io/uievents/#event-type-keydown), [repeat](https://w3c.github.io/uievents/#dom-keyboardevent-repeat)
- `event.preventDefault();` stops the browser's own reaction, such as scrolling the page on Space. [DOM: preventDefault](https://dom.spec.whatwg.org/#dom-event-preventdefault)
- `keyup` happens when the key comes back up, and releases the piano key. [UI Events: keyup](https://w3c.github.io/uievents/#event-type-keyup)

### Lines 353–356: putting the key on the page

```html
  keyboard.appendChild(key.button);
  keys.push(key);
}

```

- `keyboard.appendChild(key.button);` puts the button inside the keyboard area. The grid places each new key in the next free cell: left to right, then the next row down. [DOM: appendChild](https://dom.spec.whatwg.org/#dom-node-appendchild)
- `keys.push(key);` adds the key to the list of keys.

### Lines 357–373: preparing the 84 sounds

```html
// The start screen can't be tapped until every sound is ready, so every key then works the same way.
function prepareSounds() {
  try {
    if (useFiles) {
      switchToFiles().then(showStart, cannotPrepare);
    } else {
      silenceUrl = soundUrl(0);
      for (const key of keys) {
        key.soundUrl = soundUrl(key.frequency);
      }
      showStart();
    }
  } catch (error) {
    cannotPrepare(error);
  }
}

```

`prepareSounds()` gets every sound ready before the start screen can be tapped. So once the piano starts, nothing is still loading, and every key works the same way.

- `try { … } catch (error) { … }` means "do these steps; if anything goes wrong, do these other steps instead". [ECMAScript: the try statement](https://tc39.es/ecma262/#sec-try-statement)
- `if (useFiles) { switchToFiles().then(showStart, cannotPrepare); }` is for a browser that refuses WAV. It puts every ready-made copy in memory, then runs `showStart` if all of them arrived, or `cannotPrepare` if any failed. That also saves the work of making WAV sounds that couldn't be played, about one second in Lockdown Mode.
- Otherwise (`else`), `silenceUrl = soundUrl(0);` makes the silent sound, and `for (const key of keys) {` repeats for every key in the list, making its WAV sound and storing that sound's address. Then `showStart()` runs. [ECMAScript: for…of](https://tc39.es/ecma262/#sec-for-in-and-for-of-statements)
- If anything else fails, for example a browser lacking a needed feature, `cannotPrepare` shows the error instead of failing silently.

### Lines 374–378: the start screen is ready

```html
function showStart() {
  startButton.textContent = "Tap to start";
  startButton.disabled = false;
}

```

The start button's text becomes "Tap to start", and `disabled = false` allows it to be pressed. [HTML: disabled](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#attr-fe-disabled)

### Lines 379–384: when the sounds can't be prepared

```html
function cannotPrepare(error) {
  const message = "The sounds could not be prepared (" + error.name + ": " + error.message + "). Please reload the page to try again.";
  startButton.textContent = message;
  statusLine.textContent = message;
}

```

`cannotPrepare(error)` puts a message on the start screen and in the message line, saying what went wrong and asking you to reload the page. The start screen stays switched off, so a piano with missing sounds never opens. (After the start tap the start screen is gone, so the message line is where the message appears.)

### Lines 385–399: when a player fails

```html
// A fault is shown only if it hits a key's note: an unused player gets its next sound afresh.
function noticeError(player) {
  if (player.error.code === 4 && !useFiles) {
    // The browser refused WAV after all. The keys stay locked until the ready-made copies are in memory.
    keyboard.inert = true;
    statusLine.textContent = "Preparing the ready-made sounds…";
    switchToFiles().then(function () {
      statusLine.textContent = "";
      keyboard.inert = false;
    }, cannotPrepare);
  } else if (!player.paused && keys.some(function (key) { return key.soundUrl === player.src; })) {
    report({ name: "MediaError " + player.error.code, message: player.error.message });
  }
}

```

`noticeError(player)` decides what to do when a player reports a failure. The browser gives an error number: 1 = stopped, 2 = network, 3 = could not decode or play, 4 = format not supported. [HTML: MediaError codes](https://html.spec.whatwg.org/multipage/media.html#error-codes)

- If the number is 4 while the page is still using its own WAV sounds (`!useFiles`), the browser has refused WAV after all.
  - `keyboard.inert = true;` locks the keys, and the message line says the ready-made sounds are being prepared.
  - `switchToFiles()` puts the copies in memory. When all have arrived, the message disappears and the keys unlock. If any fails, `cannotPrepare` says so and the keys stay locked.
- Otherwise the failure is shown in the message line as "Sound problem: MediaError" and the number, but only if it hit a key's note:
  - `!player.paused` means the player was playing or about to play. [HTML: paused](https://html.spec.whatwg.org/multipage/media.html#dom-media-paused)
  - `keys.some(…)` checks that the player held one of the keys' current sounds, not the silence. [ECMAScript: Array.prototype.some](https://tc39.es/ecma262/#sec-array.prototype.some)
- A failure in an unused player is not shown, because that player gets its next sound afresh (line 278) and will work again. On an iPhone, players that had been unused for a while sometimes failed all at once; showing those failures would announce a problem that the next press fixes by itself. Some real failures, such as a device with no working sound output, arrive only through this event, which is why it is kept.

### Lines 400–413: the start tap

```html
// The start tap is a deliberate action, so the browser lets every player make sound from now on.
function start() {
  for (let i = 0; i < PLAYER_COUNT; i++) {
    const player = new Audio(silenceUrl);
    player.addEventListener("error", function () {
      noticeError(player);
    });
    player.play().catch(function () {});
    players.push(player);
  }
  keyboard.inert = false;
  startButton.remove();
}

```

- The loop runs 32 times. `new Audio(silenceUrl)` creates an audio player holding the silent sound. [HTML: the Audio() constructor](https://html.spec.whatwg.org/multipage/media.html#dom-audio)
- `player.addEventListener("error", …)` makes the player call `noticeError` (line 386) if it ever fails.
- `player.play().catch(function () {})` starts it. A refusal here is deliberately not shown: the silence is only there to unlock the player, and a message would be a false alarm, for example while the piano switches to the copies. Because this happens during your tap, a deliberate action, even strict browsers mark the player as started by you. [User activation](https://html.spec.whatwg.org/multipage/interaction.html#activation-triggering-input-event)
- `players.push(player)` adds it to the list.
- `keyboard.inert = false;` switches the keys on (line 73). [HTML: inert](https://html.spec.whatwg.org/multipage/interaction.html#the-inert-attribute)
- `startButton.remove();` takes the start screen away, uncovering the keys. [DOM: remove()](https://dom.spec.whatwg.org/#dom-childnode-remove)

### Lines 414–420: getting going

```html
for (let octave = TOP_OCTAVE; octave >= BOTTOM_OCTAVE; octave--) {
  for (let noteIndex = 0; noteIndex < NOTE_NAMES.length; noteIndex++) {
    addKey(octave, noteIndex);
  }
}
startButton.addEventListener("click", start);
setTimeout(prepareSounds, 50);
```

- The two `for` loops make the keys, row by row. Octaves count down from 7 to 1 (`octave--` subtracts 1 each time), because the grid fills from the top. Within each row, notes count up from position 0 (C) to 11 (B).
- `startButton.addEventListener("click", start);` runs `start` when the start button is clicked or tapped. A *click* happens when a press is completed, after the finger or mouse button comes up.
- `setTimeout(prepareSounds, 50);` waits 50 milliseconds and then prepares the sounds. The short wait lets the browser show "Preparing sounds…" first. Making the WAV sounds took about 0.2 seconds on the test computer, and about 1 second when JavaScript runs without its speed-up compiler. In Lockdown Mode the page downloads the copies instead, which took about 1 to 2 seconds on a phone. [HTML: setTimeout](https://html.spec.whatwg.org/multipage/timers-and-user-prompts.html#dom-settimeout)

### Lines 421–423: the end

```html
</script>
</body>
</html>
```

`</script>`, `</body>` and `</html>` close the script, the visible content and the page.

---

## Part 3 — Checking it yourself

### 3.1 Is my copy the original?

Each release on GitHub lists the SHA-256 fingerprint of `index.html`. Calculate the fingerprint of your copy and compare the two; they must match exactly. Because `index.html` lists the fingerprint of every sound file (lines 153–242), and the browser checks each one, this single check covers the sounds too.

- **Windows** (PowerShell): `Get-FileHash index.html -Algorithm SHA256`
- **macOS** (Terminal): `shasum -a 256 index.html`
- **Linux**: `sha256sum index.html`

### 3.2 Does every key have the right pitch?

- **Without a computer:** install any free tuner app on another phone, then play A4 near it. It should show "A" and 440 Hz. C4 should show "C" and about 262 Hz.
- **With Node.js installed:** run `node --test tests/sound.test.mjs`. It measures the pitch of all 84 sounds and checks each is within one hundredth of a semitone of the right note.

### 3.3 Is it really not using the network?

- Load the page, wait for "Tap to start", then turn on aeroplane mode. The piano keeps working. (In a browser that uses the ready-made copies, such as Safari in Lockdown Mode, everything is already in memory by the time "Tap to start" appears.)
- Or, in a desktop browser, open the developer tools (F12), choose the **Network** tab and reload. The only item listed should be the page itself. In a browser that uses the ready-made copies, you will also see the 85 files from the page's own `sounds` folder, each downloaded once before "Tap to start", and nothing more as you play.

### 3.4 Is the security policy active?

In Chrome or Edge, open the developer tools (F12), choose **Console**, and type:

`document.body.innerHTML = "<b>test</b>"`

The browser refuses with an error mentioning Trusted Types, which shows the policy is in force. (In general, only type things into the console that you understand; this command is harmless.)

### 3.5 Run all the tests

With [Node.js](https://nodejs.org/) installed, in the project folder:

- `npm test` — checks the pitch maths, the WAV files, that every ready-made copy exists, the security rules, and that this guide contains the whole file. No downloads are needed.
- `node tools/make-sounds.mjs` — remakes the ready-made copies in `sounds` from the page's own WAV sounds, and prints their fingerprints for lines 153–242. It needs [ffmpeg](https://ffmpeg.org/). The same ffmpeg version always makes identical files.
- `npm install`, then `npx playwright install`, then `npm run test:browser` — opens the piano in real Chromium, Firefox and WebKit (Safari's engine) and presses every key, including with WAV refused as in Lockdown Mode. It also decodes every ready-made copy and measures its pitch. This needs the test tool Playwright and its browsers, which are downloaded only for testing and never become part of the piano.
