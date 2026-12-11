<div align="center">

<a href="https://qr.teit.dev"><img src="og.png" alt="Teit QR — stylish QR codes in your browser" width="100%"></a>

<br>

# Teit QR

**QR codes you actually want to look at.**
<br>
A logo in the middle, a picture instead of a background, rounded cards, frames with a call to action.
<br>
Right in your browser, no servers, no sign-up.

<br>

[![Open](https://img.shields.io/badge/open-qr.teit.dev-4f46e5?style=for-the-badge&logo=cloudflarepages&logoColor=white)](https://qr.teit.dev)
[![Made by](https://img.shields.io/badge/made%20by-teit.dev-ec4899?style=for-the-badge)](https://teit.dev)

![Languages](https://img.shields.io/badge/lang-EN%20%C2%B7%20RU-4f46e5?style=flat-square)
![Export](https://img.shields.io/badge/export-PNG%20%C2%B7%20SVG%20%C2%B7%20PDF-0ea5e9?style=flat-square)
![Vanilla JS](https://img.shields.io/badge/vanilla-JS-f7df1e?style=flat-square&logo=javascript&logoColor=black)

**English** · [Русский](README.ru.md)

[Features](#features) · [How it works](#how-it-works) · [Team](#team)

<br>

![QR code examples made with Teit QR](docs/gallery.png)

</div>


## Why it exists

A regular QR code is just black squares on white. Teit QR makes codes you'd be happy to put on a café door, a business card or a package. Open the page, pick what to encode, tune the style and download the file.

Your images, logos and data never leave your device. Everything is computed in the browser.

<div align="center">

![Teit QR interface](docs/app.png)

</div>

## Features

<table>
  <tr>
    <td width="33%" valign="top">
      <h3>🎨 Three modes</h3>
      Clean style, art with a picture as the background, or both at once.
    </td>
    <td width="33%" valign="top">
      <h3>🧩 Seven data types</h3>
      Link, Wi-Fi, contact card, e-mail, phone, SMS and location.
    </td>
    <td width="33%" valign="top">
      <h3>🖨️ Print without surprises</h3>
      SVG and PDF with text converted to outlines, at the exact size you pick.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>✅ Readability check</h3>
      The code is scanned on the spot, so you see how reliable it is.
    </td>
    <td valign="top">
      <h3>🔒 All in the browser</h3>
      No uploads to a server and no accounts.
    </td>
    <td valign="top">
      <h3>🌍 English and Russian</h3>
      The language follows your browser, and on a phone the preview stays in view.
    </td>
  </tr>
</table>

### Modes

| Mode | What it does |
|---|---|
| **Style** | Colors and gradients, five dot shapes, three eye shapes, a logo in the center |
| **Art** | Your picture becomes the QR background and the dots adapt to its colors |
| **Art + style** | Art background, center logo and every shape setting together |

### What you can encode

| Type | What goes inside |
|---|---|
| **Link / text** | as is |
| **Wi-Fi** | network, password, security (WPA, WEP or open), hidden network |
| **Contact card** | vCard 3.0: name, company, title, phone, e-mail, website, address |
| **E-mail** | address, subject and body |
| **Phone** | number to call |
| **SMS** | number and message |
| **Location** | coordinates, with a "Find where I am" button |

### Shape and frame

<table>
  <tr>
    <td width="50%" valign="top">

**Shape**

- Dots: squares, rounded, circles, diamonds, plus signs
- Eyes: frame and center separately, with their own colors
- Card corner radius from sharp to fully round
- Center logo: size, backing, circular crop
- Error correction from L to H

</td>
    <td width="50%" valign="top">

**Frame and caption**

- Your own title and caption
- Icon on the left, on the right or none
- 7 built-in icons or upload your own
- Caption on top or at the bottom
- Separate frame radius and colors

</td>
  </tr>
</table>

> [!TIP]
> The code moves away from the edges together with the corner radius, so even a fully round card never cuts off the corners.

### Export

| Format | Best for |
|---|---|
| **PNG** | Social media and screens, 512 to 4096 px, plus copy to clipboard |
| **SVG** | Vector with no font dependency: the caption is converted to outlines |
| **PDF** | Print shops and stickers, exactly the chosen size from 30 to 210 mm |

The frame caption is drawn with Inter: Latin and Cyrillic, including the letters Ү, Ө and Ң. If a symbol is missing from the font, the caption stays live text and the interface warns you.

### Readability check

After every change the code is rasterized and decoded by [ZXing](https://github.com/zxing-js/library) with two algorithms. The result is shown right away: ✓ readable, ⚠ readable with a thin margin, ✗ not readable. A warning comes with advice: lighten the background, shrink the logo or enlarge the dots.

> [!IMPORTANT]
> This is an estimate, not a guarantee. Before printing a big batch, test the code with a real phone.

## How it works

```mermaid
flowchart LR
    A[Data] --> B[QR matrix]
    B --> C{Mode}
    C -->|Style| D[Shapes and colors]
    C -->|Art| E[Image colors under each module]
    D --> F[SVG]
    E --> F
    F --> G[Preview]
    F --> H[PNG]
    F --> I[SVG]
    F --> J[PDF]
    G --> K[ZXing check]
```

<details>
<summary><b>More about Art mode</b></summary>

<br>

1. The text is turned into a matrix of QR modules.
2. The picture is stretched over the whole code and the average color under each module is sampled.
3. Dark modules are darkened to a guaranteed dark shade and light ones are lightened. The hue is kept and the contrast survives any background.
4. The three eyes are drawn crisp on a light backing, otherwise scanners can't find them.

</details>

All libraries and fonts live in the repository, no CDNs. Licenses are in [`vendor/LICENSES.md`](vendor/LICENSES.md).

## Team

[**Teit corp**](https://teit.dev) is a team that builds and maintains products. Teit QR is one of our tools.

<div align="center">
<br>

**[qr.teit.dev](https://qr.teit.dev)** · **[teit.dev](https://teit.dev)**

<sub>© Teit corp</sub>

</div>
