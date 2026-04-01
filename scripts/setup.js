const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function runCommand(command) {
    console.log(`\n🚀 Running: ${command}...`);
    try {
        execSync(command, { stdio: 'inherit' });
    } catch (error) {
        console.error(`\n❌ Error running: ${command}`);
        process.exit(1);
    }
}

async function setup() {
    console.log('\n🛠️ Starting Oracle HCM Automation Setup...');

    // 1. Initial Dependencies Setup
    console.log('\n📦 Step 1: Installing node packages...');
    runCommand('npm install');

    // 2. Playwright Browsers Setup
    console.log('\n🌐 Step 2: Installing Playwright browsers...');
    runCommand('npx playwright install --with-deps');

    // 3. .env Setup
    console.log('\n📝 Step 3: Setting up environment file...');
    const envPath = path.join(__dirname, '..', '.env');
    const envExamplePath = path.join(__dirname, '..', '.env.example');

    if (!fs.existsSync(envPath)) {
        if (fs.existsSync(envExamplePath)) {
            fs.copyFileSync(envExamplePath, envPath);
            console.log('  ✅ Created .env from .env.example. Please update your HCM credentials in it!');
        } else {
            console.warn('  ⚠️ .env.example not found. Please create your .env manually.');
        }
    } else {
        console.log('  ✅ .env file already exists. Skipping...');
    }

    console.log('\n✨ Setup Complete! You can now run the automation with:');
    console.log('   npx playwright test tests/oracle-hcm-hire-employee.spec.ts --headed\n');
}

setup();
