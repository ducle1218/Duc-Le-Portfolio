# Duc Le · Mechanical engineering

[Portfolio](https://ducle1218.github.io/Duc-Le-Portfolio/) · [All projects](https://ducle1218.github.io/Duc-Le-Portfolio/projects.html) · [Résumé PDF](src/assets/resume/Duc_Le_Resume.pdf)

I’m studying mechanical engineering at Rutgers. These are the robots, prototypes and experiments I’ve worked on, including what changed once we started building them.

[![SCAR’s red robot at the C2C qualifier](src/assets/images/scar/c2c-912.webp)](https://ducle1218.github.io/Duc-Le-Portfolio/?project=box-13)

**[Building SCAR’s red robot](https://ducle1218.github.io/Duc-Le-Portfolio/?project=box-13)** · VEX U assembly, elevator hardware and a battery mount that swings out for a swap.

## Repository guide

| Area | Files |
| --- | --- |
| Public pages | [Home](index.html) · [Projects](projects.html) · [Assembly viewer](lab.html) |
| Case studies and evidence | [Project articles](src/content/projects/) · [Source records](src/content/) · [Published data](data/) |
| Design and interaction | [Styles](src/styles/) · [Scripts](src/scripts/) · [Assets](src/assets/) |
| Build and release | [Build scripts](scripts/) · [Pages workflow](.github/workflows/deploy.yml) |
| Prior designs | [Archive and restore points](docs/archive/) |
| Application tools | [Helper](tools/application-helper/) · [Shared Studio modules](resume/generator/) · [Data guide](docs/APPLICATION_DATA.md) |

## Working on the site

Use Node 24 and the dependency versions in the [deployment workflow](.github/workflows/deploy.yml). After editing a case study, review the matching evidence in [project facts](src/content/project-facts.json) before running `node scripts/build-portfolio-data.mjs --review-sources`. Run `node scripts/build-site-js.mjs` to rebuild the catalog, browser bundle and offline article previews.

Pages deploys only the verified `_site/` directory. The workflow builds the Application Helper entry point with `node scripts/build-studio-route.mjs` and its update page with `node scripts/build-application-helper.mjs`. The standalone résumé generator has been retired. The navigation links directly to the PDF.
