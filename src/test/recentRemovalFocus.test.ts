/// <reference types="mocha" />
import * as assert from 'assert';
import { readFileSync } from 'fs';
import { join } from 'path';
import * as vscode from 'vscode';

suite('Recent removal focus', () => {
	test('moves focus to the filter when the focused Recent entry is removed', async () => {
		// Let the extension's startup run before opening the test panel.
		await vscode.extensions.getExtension('renebuehling.vsc-landingpage')?.activate();
		const panel = vscode.window.createWebviewPanel('recentRemovalFocusTest', 'Recent Removal Focus Test', vscode.ViewColumn.One, {enableScripts:true});
		const content = join(__dirname, '../../src/LandingPage/content');

		try {
			const focusedElement = new Promise<string>((resolve, reject) => {
				panel.webview.onDidReceiveMessage(message => {
					if (message.command === 'reportFocus') {resolve(message.id);}
					if (message.command === 'reportError') {reject(new Error(message.error));}
				});
			});

			// Simulate removal with two model updates and a test-only list.
			const probe = `
				try {
					const sync = projects => window.dispatchEvent(new MessageEvent('message', {data:{
						command:'syncModel', enableSingleItemDeletion:true,
						model:{groups:[{guid:'@vsc-mru', label:'Recent', layout:'list', projects}]}
					}}));
					const selected = {guid:'MRU-1', label:'Selected', path:'file:///selected.txt'};
					const remaining = {guid:'MRU-2', label:'Remaining', path:'file:///remaining.txt'};
					sync([selected, remaining]);
					const button = document.querySelector('[data-guid="MRU-1"] .remove-recent');
					button.focus();
					if (document.activeElement !== button) {throw new Error('Could not focus the remove button');}
					// Recent GUIDs are positional, so the remaining entry inherits the removed row.
					sync([{...remaining, guid:'MRU-1'}]);
					vscode.postMessage({command:'reportFocus', id:document.activeElement.id});
				} catch (error) {
					vscode.postMessage({command:'reportError', error:String(error)});
				}`;
			panel.webview.html = readFileSync(join(content, 'landingpage2.html'), 'utf8')
				.replace('/*%landingpage2.scss%*/', () => readFileSync(join(content, 'dist/landingpage2.css'), 'utf8'))
				.replace('/*%landingpage2.js%*/', () => readFileSync(join(content, 'landingpage2.js'), 'utf8') + '\n' + probe);

			assert.strictEqual(await focusedElement, 'filterinput');
		} finally {
			panel.dispose();
		}
	});
});
