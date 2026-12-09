/// <reference types="mocha" />
import * as assert from 'assert';

// You can import and use all API from the 'vscode' module
// as well as import your extension to test it
import * as vscode from 'vscode';
import { handleMessageFromWebview } from '../LandingPage/communication';
import { importVscRecentList } from '../LandingPage/history';
import { LandingPageModel } from '../LandingPage/LandingPageModel';
// import * as myExtension from '../../extension';

suite('Extension Test Suite', () => {
	vscode.window.showInformationMessage('Start all tests.');

	test('Sample test', () => {
		assert.strictEqual(-1, [1, 2, 3].indexOf(5));
		assert.strictEqual(-1, [1, 2, 3].indexOf(0));
	});

	suite('Recent removal', () => {
		const setting = 'enableSingleItemDeletion';
		let panel: vscode.WebviewPanel;
		let model: LandingPageModel;
		let settings: vscode.WorkspaceConfiguration;
		let originalSetting: boolean | undefined;
		let recentFiles: vscode.Uri[];

		setup(() => {
			panel = vscode.window.createWebviewPanel('recentRemovalTest', 'Recent Removal Test', vscode.ViewColumn.One);
			model = {groups:[]};
			settings = vscode.workspace.getConfiguration('vsc-landingpage');
			// Save the setting so tests can switch it on and off independently.
			originalSetting = settings.inspect<boolean>(setting)?.globalValue;
			recentFiles = [];
		});

		teardown(async () => {
			// Clean up the test entries and restore the setting after each test.
			panel.dispose();
			try {
				for (const uri of recentFiles) {
					await vscode.commands.executeCommand('vscode.removeFromRecentlyOpened', uri);
				}
			} finally {
				await settings.update(setting, originalSetting, vscode.ConfigurationTarget.Global);
			}
		});

		/** Adds a uniquely identified file to VS Code's history and tracks it for cleanup. */
		async function addRecentFile(): Promise<vscode.Uri> {
			const uri = vscode.Uri.file(`/landingpage-test/${crypto.randomUUID()}/example.txt`);
			recentFiles.push(uri);
			await vscode.commands.executeCommand('_workbench.addToRecentlyOpened', {uri, type:'file'});
			return uri;
		}

		test('keeps the entry in Open Recent when removal is disabled', async () => {
			const file = await addRecentFile();
			await settings.update(setting, false, vscode.ConfigurationTarget.Global);

			await handleMessageFromWebview({command:'removeRecent', path:file.toString()}, panel, model);

			assert.ok((await importVscRecentList()).some(item => item.path === file.toString()));
		});

		test('removes only the selected URI when Open Recent has been reordered', async () => {
			await settings.update(setting, true, vscode.ConfigurationTarget.Global);
			const selected = await addRecentFile();
			await handleMessageFromWebview({command:'documentReady'}, panel, model);
			// Insert a newer entry after the landing page has received its initial order.
			const newer = await addRecentFile();

			await handleMessageFromWebview({command:'removeRecent', path:selected.toString()}, panel, model);

			const testPaths = (await importVscRecentList())
				.map(item => item.path)
				.filter(path => path === selected.toString() || path === newer.toString());
			assert.deepStrictEqual(testPaths, [newer.toString()]);
		});

		test('refreshes the landing page model after removal', async () => {
			await settings.update(setting, true, vscode.ConfigurationTarget.Global);
			const file = await addRecentFile();
			await handleMessageFromWebview({command:'documentReady'}, panel, model);

			await handleMessageFromWebview({command:'removeRecent', path:file.toString()}, panel, model);

			const recent = model.groups.find(group => group.guid === '@vsc-mru');
			assert.strictEqual(recent?.projects.some(item => item.path === file.toString()), false);
		});
	});
});
