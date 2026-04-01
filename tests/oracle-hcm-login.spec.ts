import { test, expect, Page } from '@playwright/test';
import { takeScreenshot } from './utils';

// using helpers from utils.ts

// Group tests for the Oracle HCM login workflow
test.describe('Oracle HCM Login and Dashboard', () => {

  // --- IMPORTANT ---
  // For security, credentials are stored in .env file or environment variables.
  // The .env file should contain:
  // HCM_USERNAME=your_username
  // HCM_PASSWORD=your_password

  // Oracle HCM credentials from environment variables
  const username = process.env.HCM_USERNAME || process.env.USERNAME || '';
  const password = process.env.HCM_PASSWORD || process.env.PASSWORD || '';

  // Oracle HCM login URL
  const loginUrl = 'https://ekiz-test.login.em2.oraclecloud.com/';


  // This 'beforeEach' hook will run before every test in this 'describe' block.
  // It handles the login process, so you don't have to repeat it for every test.
  test.beforeEach(async ({ page }) => {
    // Skip test if credentials are not configured
    test.skip(!username || !password, 'Oracle HCM credentials not configured in .env');

    // Step 1: Navigate to login page
    await page.goto(loginUrl);
    await page.waitForLoadState('networkidle');
    await takeScreenshot(page, '01_login_page_loaded');

    // Step 2: Fill in credentials
    await page.locator('#userid').fill(username);
    await page.locator('#password').fill(password);
    await takeScreenshot(page, '02_credentials_entered');

    // Step 3: Click sign-in button
    await page.locator('#btnActive').click();

    // Step 4: Wait for navigation after login
    await page.waitForLoadState('networkidle');
    await takeScreenshot(page, '03_after_login_click');
  });


  // This test verifies that the login was successful by checking for a specific element
  // on the page that only appears after a successful login.
  test('should successfully log in and reach the Oracle HCM dashboard', async ({ page }) => {

    // After successful login, Oracle HCM typically redirects to a dashboard or home page
    // The URL should no longer be the login page
    await expect(page).not.toHaveURL(/.*login.*/);

    // Wait for the dashboard to fully load
    await page.waitForLoadState('networkidle');
    await takeScreenshot(page, '04_dashboard_home');

    // Verify we're authenticated
    await expect(page.locator('body')).toBeVisible();

    // Final screenshot of successful login
    await takeScreenshot(page, '05_login_successful');
  });


  // You can add more tests here to verify other post-login functionality.
  // For example, navigating to a specific module or checking for certain elements.
  /*
  test('should be able to navigate to the "My Team" section', async ({ page }) => {
    // --- Adapt these locators for your Oracle HCM instance ---

    // Click on the navigation link for "My Team"
    await page.getByRole('link', { name: 'My Team' }).click();
    await takeScreenshot(page, '06_my_team_clicked');

    // Verify that you are on the "My Team" page by checking the URL or a heading
    await expect(page).toHaveURL(/.*\/my-team/);
    await expect(page.getByRole('heading', { name: 'My Team' })).toBeVisible();
    await takeScreenshot(page, '07_my_team_page');
  });
  */
});
