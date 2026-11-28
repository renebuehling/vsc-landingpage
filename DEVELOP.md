# Developer Notes

See also [vsc-extension-quickstart](vsc-extension-quickstart.md)

## Generate the webview CSS

**Make all style changes in [`landingpage2.scss`](src/LandingPage/content/landingpage2.scss).** Sass generates `src/LandingPage/content/dist/landingpage2.css` and overwrites any manual edits to that file. The generated CSS is ignored by Git, and Webpack reads it when bundling the extension.

From the repository root, install the dependencies and generate the CSS before your first local build or test run. Run the Sass command again after changing the SCSS.

```sh
npm install --no-package-lock
npx sass --no-source-map src/LandingPage/content/landingpage2.scss src/LandingPage/content/dist/landingpage2.css
```

## Test run 

- To **debug/run**, start test instance with **F5**. 
- Reload test instance to refresh plugin with **Ctrl+R**
- Inspect test instance DOM with **Ctrl+Shift+I**

## Build local .vsix file

After [generating the CSS](#generate-the-webview-css), run `npm run compile` to build the extension locally or `vsce package` to build and create an installable `.vsix`.


## Release

- Updated Version number in package.json?
- Updated CHANGELOG.md?
- To build .vsix: `vsce package`
- To build and push online: `vsce publish`
