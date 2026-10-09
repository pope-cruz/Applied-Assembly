# License and asset audit — 2026-10-02

Brie has no repository `LICENSE` and no license choice recorded in `package.json`. A maintainer must select the terms for Brie's own code before distributing it under a stated license. This audit does not choose those terms.

## Bundled assets

| Asset | Evidence | Remaining action |
| --- | --- | --- |
| `src/assets/hero-landscape.jpg` (removed) | 750×500 vineyard image with no recorded source. Removed on 2026-10-09 | None |
| `src/assets/hero-hackathon.jpg` | 1200×800 photo of a hall of people at laptops, downloaded 2026-10-09 from `https://images.unsplash.com/photo-1504384308090-c894fdcc538d` under the [Unsplash License](https://unsplash.com/license) (free commercial use, attribution not required). Shown only dithered, in the landing hero | Confirm the photographer's name on the Unsplash photo page; it could not be opened from the build environment |
| `src/assets/closing-meetup.jpg` | 1200×800 photo of a talk at a meetup, downloaded 2026-10-09 from `https://images.unsplash.com/photo-1591115765373-5207764f72e7` under the Unsplash License. Shown only dithered and dimmed, behind the closing call to action; the venue's sign is not legible | Same as above |
| Helvetica Neue CSS fallback | Platform font name only; no font bytes are bundled | No additional font file notice identified |
| Four Roboto fonts in pdfmake's virtual filesystem | Font copyright identifies The Roboto Project Authors; matching upstream Roboto Classic `OFL.txt` is SIL Open Font License 1.1 | Full upstream OFL text is preserved in the public notices |

## Dependencies and notices

All 18 direct application dependencies declare MIT, ISC or Apache-2.0 in the installed package metadata. Metadata alone is not a complete rights review. The lockfile also contains transitive packages under other terms, including MPL-2.0 build tooling and CC-BY-4.0 browser-support data.

[`public/THIRD_PARTY_NOTICES.txt`](../public/THIRD_PARTY_NOTICES.txt) preserves license and notice files supplied by installed non-development packages, plus the Roboto OFL. Vite copies this file into the built site at `/THIRD_PARTY_NOTICES.txt`. It intentionally includes build dependencies classified by npm as production packages; it is not a claim that each package appears in the browser bundle. Uninstalled platform alternatives are outside this inventory. Regenerate and review the inventory when dependencies change.

Specific checks:

- Paper Shaders uses Apache-2.0 and supplies a NOTICE identifying Paper and `https://shaders.paper.design`; both are retained.
- pdfmake supplies MIT copyright notices for bpampuch and liborm85, retained separately from its embedded font license.
- `png-js` has no lockfile license metadata, but its installed `LICENSE` supplies MIT terms and Devon Govett's copyright; the full text is retained.
- `fontkit`, `brotli`, `dfa` and `react-remove-scroll-bar` declare MIT but their installed packages do not supply standalone full license files. The first three installed READMEs also say MIT. The notice inventory records this gap; upstream copyright/notice requirements still need confirmation before a complete distribution audit is claimed. The installed Rolldown platform binding also lacks standalone text; its parent `rolldown` package supplies the MIT license.

The remaining maintainer decision is Brie's own license. Complete the missing transitive notices as part of distribution preparation; this document records the evidence rather than legal approval.

### Exact-version follow-up — 2026-10-03

The npm `gitHead` trees for `fontkit@2.0.4` (`fbf3b9ef21eebd219eb73e666faed573af0fba09`), `brotli@1.3.3` (`e36051345f6d27a56e5f39ea70d2f789b8574046`) and `dfa@1.2.0` (`3f5e603e5082caedabefefdf53e8a6ca3111e966`) do not supply a standalone package license. Fontkit's test-font licenses apply to those fixtures and do not establish the package's terms. The published `react-remove-scroll-bar@2.3.8` commit (`b3b1287aad81def2e2ae707274b74531b61ddbaf`) could not be resolved in its upstream repository. The missing notices remain open; current upstream text was not substituted as proof for these exact versions.
