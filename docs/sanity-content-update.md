# Sanity: content update

`docs/sanity-content-update.json` holds the new copy for the **abouts**, **works** and **experiences** documents: English fields plus their Ukrainian (`*Uk`) versions. `scripts/sanity-update-content.mjs` writes it into the existing published documents. It never creates documents.

What it changes:

- **abouts**: `title`, `titleUk`, `description`, `descriptionUk` for all four cards, plus `order` (1–4: Custom WordPress, Frontend Development, APIs & Integrations, Full Ownership), which the site sorts the cards by. Also `image.crop` per card: it trims the bottom of each image so its illustration sits exactly in the middle of the card (measured from the illustration's extent; the site centres the cropped image at every card shape). Already-applied fields show as `unchanged`, so a plain `--apply` (no `--overwrite`) writes only the crops.
- **works** `cbf13aa6-…`: `title` and `description` ("Modert" typo fixed to "Modern"). Its Ukrainian fields still come from `docs/sanity-ukrainian-content.md`.
- **experiences**: `yearUk` on the document. Each role is matched by its **current** English name (`works[].match.name`) and gets `name` (only when it changes), `nameUk`, `description` and `descriptionUk`. The English `year` and `company` are not touched.

## Run it

Set the environment variables in your shell, exactly as for `scripts/sanity-import-uk.mjs` (see "Import with the script" in `docs/sanity-ukrainian-content.md`): `SANITY_PROJECT_ID`, optional `SANITY_DATASET` (default `production`), and `SANITY_WRITE_TOKEN` (Editor permission, needed for `--apply`, or for reading a private dataset).

```bash
node scripts/sanity-update-content.mjs                      # 1. dry run: diff table, writes nothing
node scripts/sanity-update-content.mjs --overwrite          # 2. dry run that also shows the English fields being replaced
node scripts/sanity-update-content.mjs --apply --overwrite  # 3. write
```

Without `--overwrite`, fields that already have a value (all the English ones) are reported as `SKIP` and not written. Other options: `--only <documentId>` and `--help`.

Safety, same as the Ukrainian importer: the JSON is checked against the Studio schemas in `backend/schemas` before anything is fetched; only published documents are patched, each with `ifRevisionId`, so a write fails rather than overwriting an edit made since the fetch. One difference: a document that has a `drafts.<id>` version is **skipped**. Publish or discard the draft in Studio, then run again with `--only <id>`.

After a role is renamed, a re-run reports that role as "role not found", because the match uses the old name. This is expected. Update `match.name` in the JSON if you need to run it again.

## Skills to add by hand in Studio

The script cannot create documents, and every skill needs an icon. Add these **Skills** documents manually in Studio:

- WordPress
- PHP
- WooCommerce
- Advanced Custom Fields (ACF)
- GSAP
- Next.js
- Figma
