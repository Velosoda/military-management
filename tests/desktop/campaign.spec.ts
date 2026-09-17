import { test, expect, chromium, type Browser } from '@playwright/test';
import { spawn, execFile, type ChildProcess } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, readdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { resolve, join } from 'node:path';

test('real Tauri campaign advancement survives save, quit, reopen and load', async ({}, info) => {
  test.setTimeout(240000);
  test.skip(process.platform !== 'win32', 'Native WebView2 automation runs on Windows.');
  const runtime = info.outputPath('runtime');
  await mkdir(runtime, { recursive: true });
  const executable = resolve('apps/desktop/src-tauri/target/debug/desktop-e2e.exe');
  let child: ChildProcess | undefined;
  let browser: Browser | undefined;
  let exited: Promise<number | null>;
  const logs: string[] = [];
  async function launch() {
    const server = createServer();
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('No debug port');
    const port = address.port;
    await new Promise<void>((done, fail) =>
      server.close((error) => (error ? fail(error) : done()))
    );
    child = spawn(executable, [], {
      windowsHide: true,
      env: {
        ...process.env,
        MILITARY_MANAGEMENT_DB_PATH: join(runtime, 'development.db'),
        WEBVIEW2_USER_DATA_FOLDER: join(runtime, 'webview'),
        WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${port}`
      }
    });
    exited = new Promise((done, fail) => {
      child!.once('exit', done);
      child!.once('error', fail);
    });
    child.stdout?.on('data', (data) => logs.push(String(data)));
    child.stderr?.on('data', (data) => logs.push(String(data)));
    await expect
      .poll(
        async () => {
          if (child?.exitCode !== null) {
            throw new Error(
              `Desktop exited before WebView2 was ready: ${child?.exitCode}. ${logs.join('')}`
            );
          }
          try {
            return (await fetch(`http://127.0.0.1:${port}/json/version`)).ok;
          } catch {
            return false;
          }
        },
        { timeout: 45000, message: 'Tauri WebView2 debugging endpoint' }
      )
      .toBe(true);
    browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
    await expect
      .poll(() => browser!.contexts()[0]?.pages().length ?? 0, {
        timeout: 30000,
        message: 'WebView2 page becomes available after its debugging endpoint starts'
      })
      .toBeGreaterThan(0);
    const page = browser.contexts()[0].pages()[0];
    page.setDefaultTimeout(15000);
    page.on('pageerror', (error) => logs.push(error.message));
    page.on('console', (message) => logs.push(message.text()));
    page.on('requestfailed', (request) =>
      logs.push(`${request.url()}: ${request.failure()?.errorText}`)
    );
    logs.push(
      `Connected pages: ${browser
        .contexts()[0]
        .pages()
        .map((item) => item.url())
        .join(', ')}`
    );
    return page;
  }
  try {
    let page = await launch();
    await expect(
      page.getByRole('heading', { name: 'Military Management', exact: true })
    ).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: info.outputPath('title.png') });
    await page.getByRole('button', { name: 'Load Campaign', exact: true }).click();
    await expect(page.getByText(/No saved campaigns yet/)).toBeVisible();
    await page.getByRole('button', { name: 'Back to title' }).click();
    await page.getByRole('button', { name: 'New Campaign', exact: true }).click();
    await page.getByLabel('Campaign name (optional)').fill('Desktop campaign');
    await page.getByLabel('Seed (optional)').fill('18446744073709551615');
    await page.getByRole('button', { name: 'Create campaign', exact: true }).click();
    await page.getByRole('button', { name: 'Advance Time', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Advance Time', exact: true })).toBeVisible();
    await expect(page.getByRole('status')).toHaveText('Advancement complete.', { timeout: 60000 });
    await expect(page.getByTestId('campaign-time')).toContainText('2 January 2005');
    await page.screenshot({ path: info.outputPath('advance-time.png') });
    await page.getByRole('button', { name: 'Return Home' }).click();
    await page.getByRole('link', { name: 'Settings', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Current campaign' })).toContainText(
      'Desktop campaign'
    );
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('status')).toHaveText('Campaign saved.');
    await page.screenshot({ path: info.outputPath('settings.png') });
    const saves = join(runtime, 'saves');
    const files = (await readdir(saves)).filter((file) => file.endsWith('.sqlite'));
    expect(files).toHaveLength(1);
    const before = await readFile(join(saves, files[0]));
    await page.getByRole('button', { name: 'Quit to title screen' }).click();
    await page.getByRole('button', { name: 'Quit', exact: true }).click();
    expect(await exited!).toBe(0);
    await page.context().browser()?.close();
    browser = undefined;
    page = await launch();
    await expect(
      page.getByRole('heading', { name: 'Military Management', exact: true })
    ).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: 'Load Campaign', exact: true }).click();
    await expect(page.getByText('Seed: 18446744073709551615')).toBeVisible();
    await page.screenshot({ path: info.outputPath('load.png') });
    await page.getByRole('button', { name: 'Load Desktop campaign', exact: true }).click();
    await page.getByRole('link', { name: 'Settings', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Current campaign' })).toContainText(
      '2 January 2005'
    );
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('status')).toHaveText('Campaign saved.');
    expect((await readdir(saves)).filter((file) => file.endsWith('.sqlite'))).toEqual(files);
    expect(await readFile(join(saves, files[0]))).toEqual(before);
    await page.getByRole('button', { name: 'Quit to title screen' }).click();
    await page.getByRole('button', { name: 'Quit', exact: true }).click();
    expect(await exited!).toBe(0);
    // Explicit fixture command creates a separate save in this test's isolated directory.
    await promisify(execFile)(
      resolve('apps/desktop/src-tauri/target/debug/mm-db.exe'),
      ['personnel-fixture'],
      {
        windowsHide: true,
        env: { ...process.env, MILITARY_MANAGEMENT_DB_PATH: join(runtime, 'development.db') }
      }
    );
    await page.context().browser()?.close();
    page = await launch();
    await page.getByRole('button', { name: 'Load Campaign', exact: true }).click();
    await page
      .getByRole('button', { name: 'Load Personnel development fixture', exact: true })
      .click();
    await page.getByRole('link', { name: 'Personnel', exact: true }).click();
    await expect(page.getByRole('table')).toBeVisible();
    await expect(page.getByText('Hidden foreign person')).toHaveCount(0);
    await page.getByLabel('Name contains').fill('Alex');
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await page.getByRole('button', { name: 'Leadership', exact: true }).click();
    await page.getByRole('button', { name: 'Leadership', exact: true }).click();
    await page.getByRole('button', { name: 'Next page' }).click();
    const personLink = page.getByRole('link', { name: 'Alex Morgan 34', exact: true });
    await personLink.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Health Report' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Career' })).toContainText('discharged');
    await expect(page.getByRole('region', { name: 'Health Report' })).toContainText(
      'Current health: unknown'
    );
    await page.screenshot({ path: info.outputPath('personnel-detail.png') });
    await page.getByRole('link', { name: 'Back to personnel' }).click();
    await expect(page.getByLabel('Name contains')).toHaveValue('Alex');
    await expect(page.getByText('Page 2', { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Alex Morgan 34', exact: true })).toBeVisible();
    await page.screenshot({ path: info.outputPath('personnel-roster.png') });
    await page.getByRole('button', { name: 'Add filter' }).click();
    await page.getByRole('combobox', { name: 'Field', exact: true }).selectOption('status');
    await page.getByRole('checkbox', { name: 'killed', exact: true }).check();
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await page.getByRole('link', { name: 'Alex Morgan 05', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Identity' })).toContainText('31 December 2004');
    await page.getByRole('link', { name: 'Back to personnel' }).click();
    await expect(page.getByRole('checkbox', { name: 'killed', exact: true })).toBeChecked();
    await page.getByRole('link', { name: 'Alex Morgan 11', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Identity' })).toContainText('Not recorded');

    await page.getByRole('link', { name: 'Settings', exact: true }).click();
    await page.getByRole('button', { name: 'Quit to title screen' }).click();
    await page.getByRole('button', { name: 'Quit', exact: true }).click();
    expect(await exited!).toBe(0);
  } finally {
    await browser?.close().catch(() => {});
    if (child && child.exitCode === null) child.kill();
    await info.attach('native-output', { body: logs.join(''), contentType: 'text/plain' });
  }
});
