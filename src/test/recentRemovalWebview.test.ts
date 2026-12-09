/// <reference types="mocha" />
import * as assert from 'assert';
import * as vscode from 'vscode';

// Load the same HTML, icons, JavaScript and compiled CSS as the installed extension.
const { LandingPageTemplate2 } = require('../../dist/extension') as typeof import('../LandingPage/LandingPageTemplate2');

suite('Recent removal in the webview', () => {
	let panel: vscode.WebviewPanel;
	const selected = {guid:'MRU-1', label:'Selected', path:'file:///selected.txt'};
	const remaining = {guid:'MRU-2', label:'Remaining', path:'file:///remaining.txt'};

	suiteSetup(async () => {
		// Let the extension finish opening its startup panel before creating test panels.
		await vscode.extensions.getExtension('renebuehling.vsc-landingpage')!.activate();
	});

	setup(() => {
		panel = vscode.window.createWebviewPanel('recentRemovalTest', 'Recent Removal Test', vscode.ViewColumn.One, {enableScripts:true});
	});

	teardown(() => panel.dispose());

	/** Renders synthetic Recent entries and a pinned bookmark for comparison. */
	function checkCards(enableSingleItemDeletion:boolean | undefined, probe:string, reply:'probeResult'|'removeRecent' = 'probeResult'):Promise<unknown> {
		const result = new Promise((resolve, reject) => {
			panel.webview.onDidReceiveMessage(message => {
				if (message.command === 'probeError') {reject(new Error(message.error));}
				// Fail if a button requests removal during a check that should leave history alone.
				if (message.command === 'removeRecent' && reply !== 'removeRecent') {reject(new Error('Unexpected Recent removal'));}
				// The click handler reports its URI directly to the extension host.
				if (message.command === reply) {resolve(reply === 'removeRecent' ? message.path : message.value);}
			});
		});

		const assetPath = panel.webview.asWebviewUri(vscode.Uri.joinPath(vscode.Uri.file(__dirname), '../../assets'));
		const html = new LandingPageTemplate2().makeHTML(assetPath);
		const script = `<script>
			try {
				const selected = ${JSON.stringify(selected)};
				const remaining = ${JSON.stringify(remaining)};
				const pinnedProject = {guid:'pinned-project', label:'Pinned', path:'file:///pinned.txt'};
				function sync(projects, layout = 'grid') {
					window.dispatchEvent(new MessageEvent('message', {data:{
						command:'syncModel', ...${JSON.stringify({enableSingleItemDeletion})},
						model:{groups:[
							{guid:'pinned-group', label:'Pinned', layout, projects:[pinnedProject]},
							{guid:'@vsc-mru', label:'Recent', layout, projects}
						]}
					}}));
				}
				sync([selected, remaining]);
				const card = document.querySelector('[data-guid="MRU-1"]');
				const button = card.querySelector('.remove-recent');
				const pinned = document.querySelector('[data-guid="pinned-project"]');
				// Sample the element under the pointer, including anything layered above the entry.
				function hitAtCenter(entry) {
					entry.scrollIntoView({block:'center'});
					const box = entry.getBoundingClientRect();
					return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
				}
				// Select Delete through the same toolbar button as the user.
				const deleteTool = document.getElementById('tDelete');
				const value = (() => { ${probe} })();
				vscode.postMessage({command:'probeResult', value});
			} catch (error) {
				vscode.postMessage({command:'probeError', error:String(error)});
			}
		</script>`;
		panel.webview.html = html.replace('</body>', () => script + '</body>');
		return result;
	}

	test('disables Recent removal in Delete mode when the setting is absent', async () => {
		const visible = await checkCards(undefined, `deleteTool.click(); return button.checkVisibility();`);
		assert.strictEqual(visible, false);
	});

	test('disables Recent removal in Delete mode when the setting is off', async () => {
		const visible = await checkCards(false, `deleteTool.click(); return button.checkVisibility();`);
		assert.strictEqual(visible, false);
	});

	test('disables Recent removal in Reader mode when the setting is on', async () => {
		const visible = await checkCards(true, `return button.checkVisibility();`);
		assert.strictEqual(visible, false);
	});

	test('disables Recent removal when switching from Delete to Move', async () => {
		const visible = await checkCards(true, `
			deleteTool.click();
			document.getElementById('tMove').click();
			return button.checkVisibility();
		`);
		assert.strictEqual(visible, false);
	});

	test('ignores a click on the inactive Recent removal control', async () => {
		// A scripted click can reach a button even when it is hidden.
		await checkCards(true, `button.click();`);
	});

	test('shows no inline remove icon in Delete mode', async () => {
		const iconVisible = await checkCards(true, `
			deleteTool.click();
			return button.innerText.trim() !== '' || button.querySelector('svg')?.checkVisibility() === true;
		`);
		assert.strictEqual(iconVisible, false);
	});

	test('names the removal action for keyboard and screen reader users', async () => {
		const name = await checkCards(true, `
			deleteTool.click();
			return button.getAttribute('aria-label');
		`);
		assert.strictEqual(name, 'Remove Selected from Recent');
	});

	for (const layout of ['grid', 'list']) {
		test(`makes the entire Recent entry a removal target in ${layout} layout`, async () => {
			const coversEntry = await checkCards(true, `
				sync([selected, remaining], '${layout}');
				deleteTool.click();
				card.scrollIntoView({block:'center'});
				const box = card.getBoundingClientRect();
				// Sample opposite corners just inside the rounded border.
				const nearStart = document.elementFromPoint(box.left + 6, box.top + 6);
				const nearEnd = document.elementFromPoint(box.right - 6, box.bottom - 6);
				return button.contains(nearStart) && button.contains(nearEnd);
			`);
			assert.strictEqual(coversEntry, true);
		});

		test(`uses the pinned bookmark's delete cursor on a Recent entry in ${layout} layout`, async () => {
			const matchesPinned = await checkCards(true, `
				sync([selected, remaining], '${layout}');
				deleteTool.click();
				const pinnedCursor = getComputedStyle(hitAtCenter(pinned)).cursor;
				if (!pinnedCursor.includes('cursor-delete.png')) {throw new Error('Expected the pinned delete cursor');}
				return getComputedStyle(hitAtCenter(card)).cursor === pinnedCursor;
			`);
			assert.strictEqual(matchesPinned, true);
		});

		test(`clicking the Recent entry sends its URI in ${layout} layout`, async () => {
			const path = await checkCards(true, `
				sync([selected, remaining], '${layout}');
				deleteTool.click();
				const hit = hitAtCenter(card);
				if (hit?.closest('.remove-recent') !== button) {throw new Error('The entry does not receive clicks');}
				// The panel captures this message without modifying VS Code history.
				hit.click();
			`, 'removeRecent');
			assert.strictEqual(path, selected.path);
		});
	}

	test('moves focus to the filter when the focused Recent entry is removed', async () => {
		const focused = await checkCards(true, `
			deleteTool.click();
			button.focus();
			if (document.activeElement !== button) {throw new Error('Could not focus the remove button');}
			// The remaining entry inherits the removed entry's positional GUID.
			sync([{...remaining, guid:selected.guid}]);
			return document.activeElement.id;
		`);
		assert.strictEqual(focused, 'filterinput');
	});
});
