import { Page, Locator } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

// Screenshots directory
const SCREENSHOTS_DIR = path.join(process.cwd(), 'screenshots');

/**
 * Take a screenshot with a descriptive name and timestamp, organized by Date and Test Name
 */
export async function takeScreenshot(page: Page, stepName: string, testName: string = 'General'): Promise<void> {
    // Get date in DD-MM-YYYY format
    const today = new Date();
    const day = String(today.getDate()).padStart(2, '0');
    const month = String(today.getMonth() + 1).padStart(2, '0'); // January is 0!
    const year = today.getFullYear();
    const dateStr = `${day}-${month}-${year}`;

    // Clean up test name and step name for folder/file names
    const cleanTestName = testName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const cleanStepName = stepName.replace(/\s+/g, '_').toLowerCase();
    
    // Construct path: screenshots/DD-MM-YYYY/TestCaseName/step_timestamp.png
    const screenshotDir = path.join(process.cwd(), 'screenshots', dateStr, cleanTestName);
    
    // Ensure directory exists
    if (!fs.existsSync(screenshotDir)) {
        fs.mkdirSync(screenshotDir, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `${cleanStepName}_${timestamp}.png`;
    const filepath = path.join(screenshotDir, filename);

    try {
        await page.screenshot({ path: filepath, fullPage: true });
        console.log(`📸 Screenshot saved: ${path.join(dateStr, cleanTestName, filename)}`);
    } catch (error) {
        console.error(`⚠️ Failed to take screenshot: ${error}`);
    }
}

/**
 * Wait for Oracle HCM page to be ready (handles slow loading and network idle)
 */
export async function waitForPageReady(page: Page): Promise<void> {
    try {
        await page.waitForLoadState('domcontentloaded');
        await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {
            console.log('⚠️ Network idle timeout (10s) - continuing anyway');
        });
        await page.waitForTimeout(1000); // Additional buffer for Oracle animations
    } catch (e) {
        console.log(`⚠️ waitForPageReady warning: ${e}`);
    }
}

/**
 * Click element by text with retry logic
 */
export async function clickByText(page: Page, text: string, options?: { timeout?: number }): Promise<void> {
    const timeout = options?.timeout || 15000;
    await page.getByText(text, { exact: false }).first().click({ timeout });
}

/**
 * Select first option from a standard Oracle JET dropdown 
 * (This handles the specific Oracle UI structure seen in inspection)
 */
export async function selectOracleDropdown(page: Page, dropdownTriggerSelector: string, optionSelector: string): Promise<void> {
    console.log(`  Values: selecting dropdown ${dropdownTriggerSelector}...`);

    // 1. Click the dropdown trigger (arrow/button)
    const trigger = page.locator(dropdownTriggerSelector);
    await trigger.waitFor({ state: 'visible', timeout: 10000 });
    await trigger.click();

    // 2. Wait for the option to be visible
    const option = page.locator(optionSelector);
    await option.waitFor({ state: 'visible', timeout: 5000 });

    // 3. Click the option
    await option.click();

    // 4. Wait for dropdown to close ensuring selection is registered
    await page.waitForTimeout(500);
}
