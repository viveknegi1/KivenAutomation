import { test, expect, Page, Locator } from '@playwright/test';
import * as dotenv from 'dotenv';
import { takeScreenshot, waitForPageReady, selectOracleDropdown } from './utils';

import * as testData from './test-data.json';

// Load environment variables
dotenv.config();

// ============================================
// CONFIGURABLE TEST DATA - Pulling from JSON
// ============================================
const TEST_DATA = {
    // Unique name logic: John + Andy {6-Letter Random} TA
    firstName: testData.employee.firstName,
    lastName: `${testData.employee.lastNamePrefix} ${Array.from({length: 6}, () => String.fromCharCode(65 + Math.floor(Math.random() * 26))).join('')} ${testData.employee.lastNameSuffix}`,
    
    // Other details from JSON
    dob: testData.employee.dob,
    gender: testData.employee.gender,
    countryOfBirth: testData.employee.countryOfBirth || 'India',
    
    // Employment details
    legalEmployer: testData.employment.legalEmployer,
    businessUnit: testData.employment.businessUnit,
    position: testData.employment.position,
    assignmentStatus: testData.employment.assignmentStatus,
    action: testData.employment.action,
    actionReason: testData.employment.actionReason,
    workerType: testData.employment.workerType,
    whiteCollar: testData.employment.whiteCollar,
    
    // Compensation
    salaryBasis: testData.compensation.salaryBasis,
    salaryAmount: testData.compensation.salaryAmount,
};

// ============================================
// TEST CONFIGURATION
// ============================================
const CONFIG = {
    loginUrl: 'https://ekiz-test.login.em2.oraclecloud.com/',
    dashboardUrl: 'https://ekiz-test.fa.em2.oraclecloud.com/',
    timeouts: {
        navigation: 30000,
        elementWait: 15000,
        searchResults: 10000,
    },
    retries: {
        searchValidation: 3,
        searchDelay: 5000, // Wait between retries for search indexing
    },
};

// Screenshots directory and helpers are now in utils.ts

/**
 * Improved click helper that handles Oracle's loading overlays and scrolling
 */
async function waitAndClick(page: Page, selector: string | Locator, stepName: string, testName: string): Promise<void> {
    console.log(`  clicking ${stepName}...`);
    const locator = typeof selector === 'string' ? page.locator(selector).first() : selector.first();
    
    // Wait for any glass pane (loading overlay) to disappear
    const glassPane = page.locator('.AFModalGlassPane, input[id*="glass"]').first();
    await glassPane.waitFor({ state: 'hidden', timeout: 30000 }).catch(() => {});

    try {
        // Ensure element is attached before doing anything else
        await locator.waitFor({ state: 'attached', timeout: 15000 });
        await locator.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {
            console.log(`    ⚠️ Scroll to ${stepName} failed or element was unstable`);
        });
        
        await locator.waitFor({ state: 'visible', timeout: 30000 });
        await takeScreenshot(page, `pre_click_${stepName.replace(/\s+/g, '_').toLowerCase()}`, testName);
        
        // Use force click to bypass any transparent overlays
        await locator.click({ force: true, timeout: 20000 });
    } catch (e) {
        console.log(`    📍 Retrying click on ${stepName} due to attachment issue...`);
        await page.waitForTimeout(2000);
        await locator.click({ force: true, timeout: 10000 }).catch(() => {
            console.log(`    ❌ Final attempt to click ${stepName} failed.`);
            throw e;
        });
    }

    await waitForPageReady(page);
    await takeScreenshot(page, `post_click_${stepName.replace(/\s+/g, '_').toLowerCase()}`, testName);
}

// ============================================
// TEST SUITE
// ============================================

test.describe('Oracle HCM - Hire Employee Workflow', () => {
    const username = process.env.HCM_USERNAME;
    const password = process.env.HCM_PASSWORD;

    // Skip all tests if credentials are not configured
    test.skip(!username || !password, 'HCM credentials not configured in .env file');

    test.beforeEach(async ({ page }) => {
        // Set longer timeout for Oracle HCM pages
        test.setTimeout(120000);

        // Navigate to login page
        await page.goto(CONFIG.loginUrl);
        await page.waitForLoadState('networkidle');

        // Enter credentials
        await page.fill('#userid', username!);
        await page.fill('#password', password!);

        // Click sign in
        await page.click('#btnActive');

        // Wait for dashboard to load
        await page.waitForURL(/.*fa\.em2\.oraclecloud\.com.*/);
        await waitForPageReady(page);

        console.log('✅ Logged in successfully');
    });

    test('should complete the full hire employee workflow', async ({ page }, testInfo) => {
        // Increase global test timeout for this very slow Oracle flow
        test.setTimeout(300000); // 5 minutes
        const employeeFullName = `${TEST_DATA.firstName} ${TEST_DATA.lastName}`;
        const testName = testInfo.title;

        console.log(`\n🚀 Starting Hire Employee workflow for: ${employeeFullName}\n`);

        // ========================================
        // STEP 1: Navigate to My Client Groups
        // ========================================
        console.log('📍 Step 1: Navigating to My Client Groups');

        // Go to Home first to ensure clean state
        await page.click('a[title="Home"]');
        await waitForPageReady(page);

        // Click "My Client Groups" tab using robust ID selector
        await page.click('a#groupNode_workforce_management');
        await waitForPageReady(page);
        await takeScreenshot(page, '01_my_client_groups', testName);

        // ========================================
        // STEP 2: Click "Hire an Employee"
        // ========================================
        console.log('📍 Step 2: Clicking "Hire an Employee"');

        // Try to find the link in Quick Actions or Apps
        // Use a filter for robust text matching
        const hireLink = page.locator('a').filter({ hasText: 'Hire an Employee' });

        try {
            await hireLink.first().click({ timeout: 5000 });
        } catch (e) {
            console.log('  ⚠️ "Hire an Employee" link not found directly, trying via search...');
            // Fallback: Search for the action if not visible in the icons
            await page.fill('input[id*="GSFsf::content"]', 'Hire an Employee');
            await page.keyboard.press('Enter');
            await page.locator('span').filter({ hasText: 'Hire an Employee' }).first().click();
        }

        await waitForPageReady(page);

        // ========================================
        // STEP 2: Handle Module Checklist (What info do you want to manage?)
        // ========================================
        console.log('📍 Step 2: Handling Checklist Screen');
        
        // Wait for the checklist heading to confirm we are actually on that page
        const checklistHeading = page.getByText('What info do you want to manage?', { exact: false });
        console.log('  waiting for "What info do you want to manage?" to appear...');
        
        try {
            await checklistHeading.waitFor({ state: 'visible', timeout: 20000 });
            console.log('  ✅ Checklist screen detected.');
        } catch (e) {
            console.log('  ⚠️ Checklist heading not found, but looking for Continue button anyway...');
        }

        // Small pause to let the section buttons render
        await page.waitForTimeout(2000);

        // Select required sections (Salary, Managers, etc.)
        const sectionsToSelect = ['Salary', 'Assign Managers', 'Extra Information'];
        for (const name of sectionsToSelect) {
            const locator = page.locator(`button:has-text("${name}"), span:has-text("${name}"), label:has-text("${name}")`).first();
            if (await locator.isVisible({ timeout: 5000 }).catch(() => false)) {
                // Check if already selected (Oracle buttons often change style when selected)
                console.log(`    selecting section: ${name}`);
                await locator.click({ force: true }).catch(() => {});
                await page.waitForTimeout(1000);
            } else {
                console.log(`    ⚠️ Section "${name}" not found on screen`);
            }
        }
        
        // FIND AND CLICK CONTINUE (The real one)
        console.log('  looking for the main "Continue" button...');
        const finalContinue = page.getByRole('button', { name: 'Continue' }).first();
        
        await finalContinue.scrollIntoViewIfNeeded();
        await waitAndClick(page, finalContinue, 'Checklist Continue', testName);

        // Critical: Wait for the next page to actually start loading
        await page.waitForLoadState('networkidle');
        await waitForPageReady(page);
        await takeScreenshot(page, '02_after_checklist_complete', testName);

        // ========================================
        // STEP 3: Fill "When and Why" (Step 1)
        // ========================================
        console.log('📍 Step 3: Filling "When and Why" form');

        // Select Hire Date via Date Picker (as seen in codegen)
        console.log('  selecting Hire Date...');
        await page.getByTitle('Select Date').click();
        await page.getByRole('gridcell', { name: '.' }).first().click(); // Selects today
        await page.waitForTimeout(1000);

        // Select Legal Employer
        console.log(`  selecting Legal Employer: ${TEST_DATA.legalEmployer}`);
        const leBtn = page.locator('[id$="leSis:leIs::btn"]').last();
        await waitAndClick(page, leBtn, 'Legal Employer Dropdown', testName);
        await page.getByText(TEST_DATA.legalEmployer).first().click();
        await waitForPageReady(page);

        // EXTRA: Handle Action and Action Reason mandatory fields from codegen
        console.log('  selecting Action and Reason...');
        
        // Action: Hire an Employee
        const actionBtn = page.locator('[id$="sis1:aidis::btn"]').first();
        await waitAndClick(page, actionBtn, 'Action Dropdown', testName);
        await page.getByText(TEST_DATA.action).first().click();
        await waitForPageReady(page);

        // Action Reason: New Position
        const reasonBtn = page.locator('[id$="sis2:aridis::btn"]').first();
        await waitAndClick(page, reasonBtn, 'Action Reason Dropdown', testName);
        await page.getByText(TEST_DATA.actionReason).first().click();
        await waitForPageReady(page);

        // Click Continue to go to Personal Details
        await waitAndClick(page, page.getByRole('button', { name: 'Continue' }), 'Step 1 Continue', testName);
        await page.waitForTimeout(5000); // Wait for Oracle to process

        // ========================================
        // STEP 4: Fill Personal Details (Step 2)
        // ========================================
        console.log('📍 Step 4: Filling Personal Details');

        // Fill Name
        await page.getByRole('textbox', { name: 'First Name' }).fill(TEST_DATA.firstName);
        await page.getByRole('textbox', { name: 'Last Name' }).fill(TEST_DATA.lastName);

        // Select Gender
        await page.getByRole('combobox', { name: 'Gender' }).click();
        await page.getByRole('option', { name: TEST_DATA.gender, exact: true }).click();

        // Fill DOB
        await page.getByRole('textbox', { name: 'Date of Birth' }).fill(TEST_DATA.dob);
        await page.keyboard.press('Tab');

        // Fill Country of Birth (Refined logic for Oracle JET)
        console.log('  entering Country of Birth...');
        const cobInput = page.getByRole('textbox', { name: 'Country of Birth' });
        await cobInput.fill(TEST_DATA.countryOfBirth);
        
        // Wait for and click the suggestion in the dropdown (more robust than generic div)
        const cobResult = page.locator('.oj-listbox-result-label, [role="option"]').filter({ hasText: TEST_DATA.countryOfBirth }).first();
        try {
            await cobResult.waitFor({ state: 'visible', timeout: 10000 });
            await cobResult.click();
            console.log(`    ✅ Selected: ${TEST_DATA.countryOfBirth}`);
        } catch (e) {
            console.log('  ⚠️ Dropdown suggestion click failed, attempting Enter commit...');
            await page.keyboard.press('Enter');
            await page.waitForTimeout(2000);
        }

        await takeScreenshot(page, '04_all_personal_details_filled', testName);

        // Click Continue to go to Employment Details
        await waitAndClick(page, page.getByRole('button', { name: 'Continue' }), 'Step 2 Continue (Personal Details)', testName);
        await page.waitForTimeout(5000); // 5s wait as requested

        // ========================================
        // STEP 5: Fill Employment Details (Step 3)
        // ========================================
        console.log('📍 Step 5: Filling Employment Details');

        // Select Assignment Status (New field from codegen)
        console.log('  selecting Assignment Status...');
        const asiDropdown = page.locator('[id$="asiSel::drop"]').first();
        await waitAndClick(page, asiDropdown, 'Assignment Status Dropdown', testName);
        await page.getByRole('option', { name: TEST_DATA.assignmentStatus }).click();
        await page.waitForTimeout(1000);

        // Select Business Unit
        console.log('  selecting Business Unit...');
        const buBtn = page.locator('[id$="bidSis:bidSrh::btn"]').first();
        await waitAndClick(page, buBtn, 'Business Unit Dropdown', testName);
        
        const buInput = page.getByRole('textbox', { name: 'Business Unit' });
        await buInput.fill(TEST_DATA.businessUnit);
        
        const buResult = page.locator('.oj-listbox-result-label, [role="option"]').filter({ hasText: TEST_DATA.businessUnit }).first();
        try {
            await buResult.waitFor({ state: 'visible', timeout: 10000 });
            await buResult.click();
        } catch (e) {
            await page.keyboard.press('Enter');
        }
        await waitForPageReady(page);

        // Select Position via specific Search
        console.log(`  searching for Position: ${TEST_DATA.position}...`);
        const posBtn = page.locator('[id$="poSis:pidSrh::btn"]').first();
        await waitAndClick(page, posBtn, 'Position Dropdown', testName);
        
        // Find the input field within the dropdown and type the position name
        const posSearchInput = page.getByRole('textbox', { name: 'Position' });
        if (await posSearchInput.isVisible({ timeout: 3000 }).catch(() => false)) {
            await posSearchInput.fill(TEST_DATA.position);
            await page.waitForTimeout(2000); // Allow results to filter
        }
        
        // Select the resulting match
        const posResult = page.locator('.oj-listbox-result-label, [role="option"]').filter({ hasText: TEST_DATA.position }).first();
        try {
            await posResult.waitFor({ state: 'visible', timeout: 10000 });
            await posResult.click();
            console.log(`    ✅ Selected: ${TEST_DATA.position}`);
        } catch (e) {
            console.log('  ⚠️ Match not found in filtered list, attempting direct Enter commit...');
            await page.keyboard.press('Enter');
        }
        
        // Handle "Apply Selected Position Changes" popup (Exact logic from your codegen)
        console.log('    checking for synchronization popup...');
        const yesButton = page.getByRole('button', { name: 'Yes' });
        
        try {
            // Wait for the popup to appear and click it exactly as recorded
            await yesButton.waitFor({ state: 'visible', timeout: 5000 });
            console.log('      📍 Synchronization popup detected. Clicking Yes...');
            await yesButton.click();
            
            // Allow time for Synchronization to finish
            await page.waitForTimeout(3000);
            await waitForPageReady(page);
        } catch (e) {
            console.log('      ⚠️ "Yes" button not found or already dismissed');
        }

        // Select Worker Category
        console.log('  selecting Worker Category...');
        const ecDropdown = page.locator('[id$="ecSel::drop"]').first();
        await waitAndClick(page, ecDropdown, 'Worker Category Dropdown', testName);
        await page.getByRole('option', { name: TEST_DATA.whiteCollar }).click();
        await page.waitForTimeout(2000);

        await takeScreenshot(page, '05_employment_details_filled', testName);

        // Click Continue to Compensation
        await waitAndClick(page, page.getByRole('button', { name: 'Continue' }), 'Step 3 Continue', testName);
        await page.waitForTimeout(5000); // 5s wait

        await takeScreenshot(page, '05_employment_details_filled');

        // Click Continue to Compensation
        await waitAndClick(page, page.getByRole('button', { name: 'Continue' }), 'Step 3 Continue');

        // Handle possible extra "Continue" if Assign Managers appears
        const nextContinue = page.getByRole('button', { name: 'Continue' });
        if (await nextContinue.isVisible({ timeout: 5000 })) {
            await waitAndClick(page, nextContinue, 'Step 4 Continue (Assign Managers)');
        }

        // ========================================
        // STEP 6: Fill Compensation Details
        // ========================================
        console.log('📍 Step 6: Filling Compensation Details');

        // Select Salary Basis via Search button from codegen
        console.log('  selecting Salary Basis...');
        const sbBtn = page.locator('[id$="poSis:RsbSrh::btn"]').first();
        await waitAndClick(page, sbBtn, 'Salary Basis Search', testName);
        await page.getByText(TEST_DATA.salaryBasis).first().click();
        await page.waitForTimeout(1000);

        // Enter Salary Amount
        const salaryText = page.getByRole('textbox', { name: 'Salary Amount' });
        await salaryText.waitFor({ state: 'visible' });
        await salaryText.fill(TEST_DATA.salaryAmount);
        await page.keyboard.press('Tab');
        await page.waitForTimeout(1000);

        // Select Date via Picker from codegen
        console.log('  selecting Salary Review Date...');
        await page.getByTitle('Select Date').click();
        await page.getByRole('gridcell', { name: '.' }).first().click();
        await page.waitForTimeout(2000);

        // ========================================
        // STEP 7: Submit the Hire
        // ========================================
        console.log('📍 Step 7: Submitting the hire directly');

        // Click Submit button at the top
        const submitBtn = page.getByRole('button', { name: 'Submit' }).first();
        await waitAndClick(page, submitBtn, 'Submit Button', testName);

        // Mandatory 15s wait for background processes as requested
        console.log('  waiting 15s for background submission to complete...');
        await page.waitForTimeout(15000);

        // Handle Confirmation dialog
        const okButton = page.getByRole('button', { name: 'OK' });
        if (await okButton.isVisible({ timeout: 10000 })) {
            await okButton.click();
            await waitForPageReady(page);
        }

        await takeScreenshot(page, '07_after_submit');
        console.log('✅ Hire submitted successfully');

        // ========================================
        // STEP 8: Validate in Person Management
        // ========================================
        console.log('📍 Step 8: Validating in Person Management');

        // Navigate to Person Management
        await waitAndClick(page, page.getByTitle('Person Management'), 'Person Management Navigation', testName);

        let employeeFound = false;
        for (let attempt = 1; attempt <= CONFIG.retries.searchValidation; attempt++) {
            console.log(`  🔍 Search attempt ${attempt}/${CONFIG.retries.searchValidation}`);

            // Fill Name in search
            await page.getByRole('textbox', { name: 'Name' }).fill(employeeFullName);
            await page.getByRole('button', { name: 'Search', exact: true }).click();
            
            await page.waitForTimeout(CONFIG.retries.searchDelay);

            // Check if name (as Link) appears in results
            const resultLink = page.getByRole('link', { name: `${TEST_DATA.lastName}, ${TEST_DATA.firstName}`, exact: false }).first();
            
            if (await resultLink.isVisible()) {
                employeeFound = true;
                await resultLink.click(); // Optional: Click to see employee record
                await takeScreenshot(page, '08_employee_found_person_mgmt', testName);
                console.log(`  ✅ Employee "${employeeFullName}" found in Person Management!`);
                break;
            } else {
                console.log(`  ⏳ Employee not found yet, retrying...`);
                await page.waitForTimeout(CONFIG.retries.searchDelay);
            }
        }

        expect(employeeFound, `Employee "${employeeFullName}" should be found in Person Management`).toBe(true);
        console.log('\n🎉 Hire Employee workflow completed successfully!\n');
    });
});
