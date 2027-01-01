# Renate von Buelow Wilson

The website of the artist Renate von Buelow Wilson: **https://renatevonbuelow.com**

It is a small, custom-built static site, hosted on GitHub Pages. It has a gallery of paintings and prints, a page for each work, and an About and contact page.

## How it works

Paintings and text are edited in [Pages CMS](https://app.pagescms.org), which saves them to this repository. Every saved change rebuilds and publishes the site automatically, usually within a minute or two. Progress and any errors appear in the **Actions** tab.

The build:

- makes a web page for each painting
- resizes the photos, trims plain white borders and removes camera and location data from the copies shown on the site
- makes the preview pictures that appear when a link is shared
- writes the page titles, descriptions and sitemap used by search engines

## What is where

| Location | Contents |
|---|---|
| `content/paintings/` | One small file per painting: title, description, medium, size, year and position |
| `content/about.json` | About text and contact details |
| `photos/` | Original photos, which are never altered |
| `scripts/build.mjs` | Builds the pages, and sets the site address and visitor counter |
| `scripts/style.css` | Fonts, sizes, colours and layout, with the main settings at the top |
| `scripts/viewer.js` | Full-screen view and Share button |
| `.pages.yml` | The boxes shown in the Pages CMS editor |
| `.github/workflows/publish.yml` | Publishes the site after each change |

## Editing the content

Sign in to Pages CMS, then choose **Paintings** or **About and contact**.

- **Photo:** JPG, PNG or WebP. HEIC photos from an iPhone need to be exported as JPG first.
- **Title:** use "Untitled" if there isn't one.
- **What it shows:** a few plain words, used by search engines and read aloud by screen readers.
- **Medium, Size, Year:** optional, shown under the title.
- **Position:** the lowest number comes first. Paintings without a number follow, newest first.

Deleting a painting removes it from the site but leaves its photo in `photos/`, where it can be deleted separately.

## Changing the design

Edit the SETTINGS section at the top of `scripts/style.css`. Each setting has a note beside it.

To preview changes on a computer with Node.js 20 or later, run `npm ci`, then `npm run build`. The finished site is written to `_site/`.

## Services used

- **GitHub Pages:** hosting
- **Squarespace:** registration and DNS records for renatevonbuelow.com
- **Pages CMS:** editing
- **GoatCounter:** visitor counts, without cookies
- **Google Search Console:** search performance

The DNS records at Squarespace connect the domain to this site and verify it with Google, so they need to stay in place.

## Copyright

All paintings, prints and photographs are © Renate von Buelow Wilson and may not be reproduced without permission. This repository is public because free GitHub Pages hosting requires it. That does not grant permission to reuse the images.
