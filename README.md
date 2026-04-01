# 🚀 Oracle HCM Hire Automation

This repository contains a high-robustness, cross-platform automation suite for the **"Hire a Candidate"** workflow in Oracle HCM. Built with **Playwright**, it is specifically engineered to handle Oracle's complex JET components, slow-loading backend processes, and dynamic popups.

---

## ✨ Key Features

*   **🛡️ Robust Interaction Pattern**: Custom `waitAndClick` helper that automatically handles Oracle's loading overlays (`.AFModalGlassPane`) and screen "flickers."
*   **🔄 Popup Synchronization**: Specialized logic to handle the *"Apply Selected Position Changes"* modal using both visual detection and keyboard shortcuts (`Alt+Y`).
*   **🔍 High-Certainty Selectors**: Uses specific Oracle ID segments (e.g., `sis1:aidis::btn`) and flexible text-based matching for dropdowns.
*   **📛 Dynamic Naming**: Generates unique, natural-looking surnames (e.g., `Andy RJXZPQ TA`) by combining alphabetic random strings and abbreviations.
*   **⌛ Smart Timeouts**: Predetermined wait states (10–15s) for critical "Continue" and "Submit" actions to allow for backend transaction processing.

---

## 📋 Prerequisites

Before you start, ensure you have **Node.js** installed on your machine:
*   **Windows/Mac**: Download and install from [nodejs.org](https://nodejs.org/) (use the **LTS** version).

---

## 🛠️ Getting Started (One-Time Setup)

Once Node.js is installed, follow these steps to initialize the project:

1.  **Clone/Download** the project to your local machine.
2.  Open your **Terminal** (Mac) or **Command Prompt** (Windows) in the project folder.
3.  **Run the Setup Command**:
    ```bash
    npm run setup
    ```
    *This will install all dependencies, download the necessary browsers, and create your `.env` template.*

4.  **Configure Credentials**:
    Open the `.env` file and enter your Oracle HCM details:
    ```env
    HCM_USERNAME=your_username
    HCM_PASSWORD=your_password
    ```

---

## 🚀 Running the Automation

### Quick Start (Headed Mode)
To run the full hire employee workflow in a visible browser:
```bash
npm run test:hire
```

### Multi-Browser Testing
Oracle HCM can behave differently across browsers. You can target specific ones easily:
*   **Chromium (Chrome/Edge)**: `npx playwright test --project=chromium --headed`
*   **Firefox**: `npx playwright test --project=firefox --headed`
*   **WebKit (Safari)**: `npx playwright test --project=webkit --headed`

---

## 📂 Configuration & Data

### `tests/test-data.json`
Manage all your hiring data in one place. You can update the following fields to change your testing scenario:
*   **Employee**: Name prefix/suffix, DOB, Gender, Country.
*   **Employment**: Legal Employer, Business Unit, Position (junior/senior), Worker Category.
*   **Compensation**: Salary Basis, Amount, Currency.

### `tests/utils.ts`
Contains the **Core Stability Engine**:
*   `waitAndClick()`: Handles scrolling, stabilization, and clicking with retries.
*   `waitForPageReady()`: Detects Oracle's internal loading states.

---

## 🛠️ Debugging & Reports

If a test fails, Playwright provides industry-standard debugging tools:

1.  **Trace Viewer**: To see exactly what happened at the moment of failure:
    ```bash
    npx playwright show-trace test-results/trace.zip
    ```
2.  **HTML Reports**: To view the full test run summary:
    ```bash
    npx playwright show-report
    ```
3.  **Screenshots**: Check the `screenshots/` directory for visual snapshots captured before every major click.

---

## 📜 License
This project is for internal automation and testing purposes.
