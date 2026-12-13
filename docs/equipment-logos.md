# Equipment logo sources

Audio uses the eight original transparent 800 × 512 logos from the former Partners section. Sanity supplies the published artwork. The local copies are in `public/partners`. WORK PRO uses its separate white-background file in both Audio and Lights.

The other four categories share the artwork in `public/brands`. The [brand sets](../src/data/brands.ts) hold the links and order. The website serves the logos locally and uses the same silhouette on both sides of the white sweep.

The [build step](../src/components/home/equipment-logos.ts) measures the visible bounds of each local supplier logo once, ignoring transparent margins. It centres and scales the artwork to match the Audio logos at every screen size. Use a transparent PNG or vector SVG in its original proportions. Sanity uploads use the [original padded canvas](sanity.md).

| Supplier | Reference | Website artwork |
| --- | --- | --- |
| ACME | [Company profile, cover](https://en.acmelighting.com/upload/other/20250919/0e9512465531ad45f0b55806a41f6a28.pdf) | Vector paths from the cover |
| DAGE | [Manufacturer wordmark](https://en.dagelight.com/public/static/fytxcms/default/en/index/image/logo.png) | SVG traced from the English wordmark |
| Daslight | [White logo](https://eu-media.n-g.co/cms_prod/imports/Daslight/include/images/logo/Daslight%20White%20Logo.svg) | Supplier SVG |
| Dicolor | [Product catalogue, cover](https://file.dicolorled.com/wp-content/uploads/2024/04/2023-English-version-catalog.pdf) | Vector paths from the cover |
| Equipson | [Equipson Group](https://equipson.es/images/logo_equipson.png) | Transparent PNG, 1370 × 770 |
| Fantek | [2026 catalogue, cover](https://media.equipson.es/Docs/catalogos/Catalogo%20Novedades%20Fantek%202026%20FIN%20-%20Digital%20%28EN%29_20260210125111.pdf) | SVG traced from the wordmark, omitting the product line |
| FOS Lighting | [FOS Technologies](https://www.fos-lighting.eu/images/logo.svg) | Supplier SVG |
| GUIL | [White wordmark](https://guil.es/wp-content/uploads/2021/07/1-LOGO%20BLANCO.png) | Transparent PNG, 638 × 154 |
| Helvia | [Manufacturer logo](https://www.helviasystems.com/frontend/images/logo.svg) | Supplier SVG |
| Nightsun | [Distributor artwork](https://itp1.itopfile.com/ImageServer/3fd296dc9fcf2324/1200/0/logonightsunBLACKtransparentz-z476238544888.png) | Transparent PNG, 1200 × 363 |
| Skymear | [Manufacturer header](https://www.skymear.com/img/1_02.jpg) | SVG traced from the logo with the Structures lettering cut out |
| Unilumin | [Unilumin USA](https://unilumin-usa.com/hubfs/Marketing/Branding/Unilumin%20LOGO_FULLCOLOR_2025.png) | Transparent PNG, 3413 × 839 |
