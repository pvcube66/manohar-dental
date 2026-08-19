# Cloudinary Media Migration — Manohar Dental Clinic

**Date:** 2026-08-10
**Cloud name:** `dhvljfjkd`
**Cloudinary folder:** `manohar/`
**Machine-readable mapping:** `cloudinary-mapping.json`
**Centralized registry:** `cloudinary-assets.js`

## Goal

Reduce CDN bandwidth served by the app host (previously Firebase Hosting, now
Vercel). All large media is delivered from Cloudinary's CDN; the app host serves
only HTML/CSS/JS and small UI assets.

## Summary

| Metric | Value |
|---|---|
| Media files migrated to Cloudinary | **76** (71 images + 5 videos) |
| Total migrated size | **70.3 MB** |
| Local files removed | **209** (76 migrated + 133 unreferenced large) |
| Space freed from repo | **341.8 MB** (353 MB → 11 MB) |
| Runtime references rewritten | **847** (across 48 HTML pages + CSS) |
| References resolved post-migration | 713, **0 broken** |

## What was migrated

- **Videos (5):** testimonial reels — `root_canal`, `clinic_tour`, `general_dental_review`,
  `dental_implant`, and about-page technology video → `manohar/videos/...`
- **Images (71):** all referenced files > 100 KB — hero/background PNGs, result
  gallery webp, treatment cards, thumbnails, gallery images → `manohar/images/...`
  - Delivered with `f_auto,q_auto` (automatic format + quality → WebP/AVIF)

## What stayed local (small app assets)

- Logos & favicons (`branding/`), treatment icons (`icons/treatments/`),
  doctor photos (webp), small thumbnails — all referenced files ≤ 100 KB (~3.2 MB)

## What was removed

- All 76 migrated files (now served from Cloudinary)
- 133 unreferenced large files — PNG originals superseded by webp versions,
  plus unused assets (e.g. `results/*.png` originals, `video-placeholder.mp4`)
  — **backup at `/tmp/manohar_backup/`**

## Files changed

- `cloudinary-assets.js` — **new**: centralized Cloudinary asset registry (public URLs only)
- `cloudinary-mapping.json` — **new**: machine-readable local-path → Cloudinary-URL mapping
- `CLOUDINARY_MIGRATION.md` — **new**: this report
- 48 HTML pages — image/video `src`, `data-video-src`, and inline `url()` rewritten
  to Cloudinary URLs; `loading="lazy"` added to below-fold images (614 added)
- `assets/css/pages.css`, `assets/css/mobile-redesign.css` — background `url()` →
  Cloudinary URLs
- `data/doctors.json`, `data/treatments.json` — image refs pointed at existing
  local webp files (replacing broken/missing paths)

## Optimization applied

- Images: `f_auto,q_auto` — Cloudinary auto-serves WebP/AVIF, auto quality
- Videos: served from Cloudinary video CDN (quality preserved)
- `loading="lazy"` on all below-fold images; first image per page kept eager (LCP)
- Stable cache-friendly URLs (no cache-busting params)

## Verification

| Check | Result |
|---|---|
| Cloudinary uploads | ✅ 76/76 succeeded |
| Cloudinary URLs return HTTP 200 | ✅ 76/76 |
| Local references to migrated files | ✅ 0 remaining |
| Broken local refs after migration | ✅ 0 (713 refs checked) |
| Repo size | ✅ 353 MB → 11 MB |
