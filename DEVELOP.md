# Developer Notes

See also [vsc-extension-quickstart](vsc-extension-quickstart.md)

## Webview styles

**Edit [`landingpage2.scss`](src/LandingPage/content/landingpage2.scss).** Any edits to generated CSS are lost when Sass runs again. Webpack compiles the SCSS and embeds the resulting CSS in the extension on every local build and when packaging a VSIX.

From the repository root, install the dependencies and run the local build. Use `npm run watch` to rebuild as you edit the SCSS.

```sh
npm install --no-package-lock
npm run compile
```

To inspect the CSS separately, generate a local copy with Sass.

```sh
npx sass --no-source-map src/LandingPage/content/landingpage2.scss src/LandingPage/content/dist/landingpage2.css
```

## Test run 

- To **debug/run**, start test instance with **F5**. 
- Reload test instance to refresh plugin with **Ctrl+R**
- Inspect test instance DOM with **Ctrl+Shift+I**

## Build local .vsix file

Run `vsce package` from the repository root to build the extension and create an installable `.vsix`.


## Release

- Updated Version number in package.json?
- Updated CHANGELOG.md?
- To build .vsix: `vsce package`
- To build and push online: `vsce publish`
