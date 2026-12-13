# Developer Notes

See also [vsc-extension-quickstart](vsc-extension-quickstart.md)

## Test run 

- To **debug/run**, start test instance with **F5**. 
- Reload test instance to refresh plugin with **Ctrl+R**
- Inspect test instance DOM with **Ctrl+Shift+I**

## Build local .vsix file

Run `vsce package` to build the extension and create an installable `.vsix`.


## Release

- Updated Version number in package.json?
- Updated CHANGELOG.md?
- To build .vsix: `vsce package`
- To build and push online: `vsce publish`
