# Renate von Buelow Wilson: website

Paintings are entries in `content/paintings/`, photos are in `photos/`. Every saved change rebuilds and publishes the site.

## Setting up (once)

1. Create a **public** GitHub repository and push these files to its `main` branch. (Free GitHub Pages needs a public repository.)
2. In the repository: Settings > Pages > Source: **GitHub Actions**.
3. Actions > **Import from old site** > Run workflow. This copies the photos, titles and About text from renatevonbuelow.com and removes the stand-ins. Do this while the old site is still up.
4. Check the photos and titles. Items without a title on the old site arrive as "Untitled".
5. Go to https://app.pagescms.org, sign in with GitHub and give it access to this repository only.
6. In Pages CMS: Collaborators > Invite collaborator, and enter Renate's email. She does not need a GitHub account.
7. Add a real phone photo through the editor as a test before handing over.
8. When everyone is happy, point the domain: Settings > Pages > Custom domain, then change the DNS records where the domain is registered. Cancel Squarespace only after the new site works at the old address, and check first whether the domain is registered through Squarespace.

Original photos in the repository are public, including any location stored in them. The copies shown on the site have that data removed.

## For Renate

**Add a painting**
1. Open the link in your invitation email and sign in with that email address.
2. Click **Paintings**, then the button to add a new entry.
3. Choose the photo, type the title, and fill in medium, size and year if you like.
4. Click **Save**. It appears on the website after a minute or two.

To change or remove a painting, click it in the list. To put a painting first in the gallery, tick "Show first in the gallery" on it.

Photos need to be JPG, PNG or WebP. iPhone HEIC photos copied to a computer must be exported as JPG first.

## On your own computer

`npm ci`, then `npm run build` (output in `_site/`) and `npm test`.
