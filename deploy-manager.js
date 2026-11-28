#!/usr/bin/env node

/**
 * ============================================================================
 * 🚀 LIVE PLATFORM CLOUD OPERATIONS & DEPLOYMENT MANAGER
 * Controls Vercel (Frontend) and Railway (Backend & Headless Scraper)
 * ============================================================================
 */

const readline = require('readline');
const { execSync, spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// Color helpers
const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  magenta: '\x1b[35m',
  gray: '\x1b[90m'
};

const ROOT_DIR = __dirname;
const FRONTEND_DIR = path.join(ROOT_DIR, 'livestream-platform', 'xy-cricket');
const BACKEND_DIR = path.join(ROOT_DIR, 'livestream-platform', 'backend');

function clearScreen() {
  process.stdout.write('\x1b[2J\x1b[0f');
}

function prompt(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  return new Promise(resolve => {
    rl.question(question, answer => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function runCommand(cmd, cwd = ROOT_DIR, stdio = 'inherit') {
  try {
    return execSync(cmd, { cwd, stdio, encoding: 'utf8' });
  } catch (err) {
    return null;
  }
}

function isCommandAvailable(cmd) {
  try {
    execSync(`where ${cmd}`, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function printHeader() {
  console.log(`
${c.cyan}${c.bold}================================================================================
           🚀 LIVE PLATFORM CLOUD OPERATIONS MANAGER (Vercel + Railway)         
================================================================================${c.reset}`);
}

async function checkPrerequisites() {
  const vercelOk = isCommandAvailable('vercel');
  const railwayOk = isCommandAvailable('railway');

  console.log(`\n${c.bold}CLI Status Check:${c.reset}`);
  console.log(`  • Vercel CLI:  ${vercelOk ? c.green + '✅ Installed' : c.red + '❌ Not Found'}${c.reset}`);
  console.log(`  • Railway CLI: ${railwayOk ? c.green + '✅ Installed' : c.red + '❌ Not Found'}${c.reset}`);

  if (!vercelOk || !railwayOk) {
    console.log(`\n${c.yellow}⚠️  One or more CLIs are missing.${c.reset}`);
    const ans = await prompt(`Would you like to install them globally now via npm? (y/n): `);
    if (ans.toLowerCase() === 'y') {
      console.log(`\n${c.cyan}Installing Vercel and Railway CLIs globally...${c.reset}`);
      runCommand('npm install -g vercel @railway/cli');
      console.log(`${c.green}✅ Installation finished!${c.reset}`);
    }
  }
}

async function listDeployments() {
  clearScreen();
  printHeader();
  console.log(`\n${c.yellow}📡 Fetching Active Vercel Projects & Deployments...${c.reset}\n`);
  if (isCommandAvailable('vercel')) {
    runCommand('vercel project ls');
  } else {
    console.log(`${c.red}Vercel CLI is not installed.${c.reset}`);
  }

  console.log(`\n${c.yellow}📡 Fetching Railway Service Status...${c.reset}\n`);
  if (isCommandAvailable('railway')) {
    runCommand('railway status', BACKEND_DIR);
  } else {
    console.log(`${c.red}Railway CLI is not installed.${c.reset}`);
  }

  await prompt(`\n${c.gray}Press [Enter] to return to menu...${c.reset}`);
}

async function deployFreshProject() {
  clearScreen();
  printHeader();
  console.log(`\n${c.bold}${c.green}🚀 DEPLOY BRAND NEW FRESH PROJECT (Moving Target)${c.reset}\n`);

  const randomSuffix = Math.random().toString(36).substring(2, 7);
  const defaultName = `xy-game-${randomSuffix}`;
  const projectName = (await prompt(`Enter new project name (default: ${c.cyan}${defaultName}${c.reset}): `)) || defaultName;

  console.log(`\n${c.yellow}Step 1/3: Building Vite Frontend...${c.reset}`);
  runCommand('npm run build', FRONTEND_DIR);

  console.log(`\n${c.yellow}Step 2/3: Deploying Frontend to Vercel as '${projectName}'...${c.reset}`);
  if (isCommandAvailable('vercel')) {
    runCommand(`vercel --name ${projectName} --prod --yes`, FRONTEND_DIR);
    console.log(`\n${c.green}✅ Frontend Deployed! New URL generated on Vercel.${c.reset}`);
  } else {
    console.log(`${c.red}Vercel CLI not installed. Skipping direct push.${c.reset}`);
  }

  console.log(`\n${c.yellow}Step 3/3: Deploying Backend to Railway...${c.reset}`);
  if (isCommandAvailable('railway')) {
    runCommand(`railway up --detach`, BACKEND_DIR);
    console.log(`\n${c.green}✅ Backend container queued for build on Railway!${c.reset}`);
  } else {
    console.log(`${c.red}Railway CLI not installed.${c.reset}`);
  }

  await prompt(`\n${c.gray}Press [Enter] to return to menu...${c.reset}`);
}

async function autoWireConnection() {
  clearScreen();
  printHeader();
  console.log(`\n${c.bold}${c.cyan}🔗 AUTO-WIRE BACKEND API & SOCKETS TO VERCEL${c.reset}\n`);

  console.log(`This configures your Vercel frontend environment variables (VITE_API_URL and VITE_SOCKET_URL)`);
  console.log(`so your frontend connects to the Railway backend.\n`);

  const backendUrl = await prompt(`Enter your Railway Backend URL (e.g. https://my-backend.up.railway.app): `);
  if (!backendUrl) {
    console.log(`${c.red}No URL entered. Aborted.${c.reset}`);
    await prompt(`\nPress [Enter] to return...`);
    return;
  }

  const cleanUrl = backendUrl.replace(/\/+$/, '');

  console.log(`\nInjecting environment variables into Vercel...`);
  if (isCommandAvailable('vercel')) {
    try {
      execSync(`echo ${cleanUrl} | vercel env add VITE_API_URL production`, { cwd: FRONTEND_DIR, stdio: 'inherit' });
      execSync(`echo ${cleanUrl} | vercel env add VITE_SOCKET_URL production`, { cwd: FRONTEND_DIR, stdio: 'inherit' });
      console.log(`\n${c.green}✅ Variables added! Triggering production rebuild...${c.reset}`);
      runCommand(`vercel --prod --yes`, FRONTEND_DIR);
      console.log(`\n${c.green}✅ Frontend re-deployed and connected to: ${cleanUrl}${c.reset}`);
    } catch (e) {
      console.log(`${c.red}Could not set env automatically. Please run vercel login first.${c.reset}`);
    }
  }

  await prompt(`\n${c.gray}Press [Enter] to return to menu...${c.reset}`);
}

async function bindCustomDomain() {
  clearScreen();
  printHeader();
  console.log(`\n${c.bold}${c.magenta}🌐 BIND / ROTATE CUSTOM DOMAIN (Instant Alias Switch)${c.reset}\n`);

  const deploymentUrl = await prompt(`Enter source deployment URL (e.g. xy-game-v12.vercel.app): `);
  const targetDomain = await prompt(`Enter your custom domain or mirror (e.g. play.yourdomain.com): `);

  if (!deploymentUrl || !targetDomain) {
    console.log(`${c.red}Both URLs are required. Aborted.${c.reset}`);
    await prompt(`\nPress [Enter] to return...`);
    return;
  }

  console.log(`\nBinding ${c.cyan}${targetDomain}${c.reset} -> ${c.yellow}${deploymentUrl}${c.reset}...`);
  if (isCommandAvailable('vercel')) {
    runCommand(`vercel alias set ${deploymentUrl} ${targetDomain}`, FRONTEND_DIR);
    console.log(`\n${c.green}✅ Domain alias set! ${targetDomain} is now live.${c.reset}`);
  }

  await prompt(`\n${c.gray}Press [Enter] to return to menu...${c.reset}`);
}

async function nukeDeployments() {
  clearScreen();
  printHeader();
  console.log(`\n${c.bold}${c.red}🧹 NUKE / TERMINATE OLD DEPLOYMENTS${c.reset}\n`);

  console.log(`List of current projects:`);
  if (isCommandAvailable('vercel')) {
    runCommand('vercel project ls');
  }

  const projName = await prompt(`\n${c.yellow}Enter project name to permanently delete (or type 'cancel'): ${c.reset}`);
  if (projName && projName.toLowerCase() !== 'cancel') {
    const confirm = await prompt(`Are you sure you want to permanently delete '${projName}'? (yes/no): `);
    if (confirm.toLowerCase() === 'yes') {
      console.log(`\nNuking project '${projName}'...`);
      runCommand(`vercel remove ${projName} --yes`);
      console.log(`${c.green}✅ Project '${projName}' terminated and erased.${c.reset}`);
    }
  }

  await prompt(`\n${c.gray}Press [Enter] to return to menu...${c.reset}`);
}

async function streamLogs() {
  clearScreen();
  printHeader();
  console.log(`\n${c.cyan}📜 Streaming Live Railway Logs (Ctrl+C to stop)...${c.reset}\n`);

  if (isCommandAvailable('railway')) {
    try {
      execSync('railway logs', { cwd: BACKEND_DIR, stdio: 'inherit' });
    } catch {}
  } else {
    console.log(`${c.red}Railway CLI not installed.${c.reset}`);
  }

  await prompt(`\n${c.gray}Press [Enter] to return to menu...${c.reset}`);
}

async function scraperStatus() {
  clearScreen();
  printHeader();
  console.log(`\n${c.bold}${c.cyan}🏏 HEADLESS CRICKET WORKER & MULTI-TAB ENGINE${c.reset}\n`);
  console.log(`• Mode: Headless Chromium (Puppeteer, zero GUI display required)`);
  console.log(`• Container Location: livestream-platform/backend/Dockerfile`);
  console.log(`• Status: Runs automatically inside your Railway backend container`);
  console.log(`• Multi-Tab Tracking: Scans live match feeds and opens virtual tabs in parallel.\n`);
  
  console.log(`${c.bold}To run worker locally in terminal for testing:${c.reset}`);
  console.log(`  cd livestream-platform/backend`);
  console.log(`  node src/server.js`);

  await prompt(`\n${c.gray}Press [Enter] to return to menu...${c.reset}`);
}

async function mainLoop() {
  while (true) {
    clearScreen();
    printHeader();

    console.log(`  [1] 📋 List All Active Deployments & Live URLs
  [2] 🚀 Deploy Fresh Project (Auto-generate new project name & URL in 60s)
  [3] 🔗 Auto-Wire Connection (Inject Railway API/WSS URL -> Vercel Env)
  [4] 🌐 Bind / Rotate Custom Domain (Point domain to latest build)
  [5] 🧹 Nuke / Terminate Old Deployments (Purge previous URLs & history)
  [6] 📜 Stream Live Backend & Scraper Logs (Real-time Railway logs)
  [7] 🏏 Cricket Scraper Controller (Status & Multi-tab info)
  [8] ⚙️  Check / Install CLI Prerequisites (Vercel & Railway CLIs)
  [9] ❌ Exit\n`);

    const choice = await prompt(`Enter your choice [1-9]: `);

    switch (choice) {
      case '1': await listDeployments(); break;
      case '2': await deployFreshProject(); break;
      case '3': await autoWireConnection(); break;
      case '4': await bindCustomDomain(); break;
      case '5': await nukeDeployments(); break;
      case '6': await streamLogs(); break;
      case '7': await scraperStatus(); break;
      case '8': await checkPrerequisites(); await prompt('\nPress [Enter] to continue...'); break;
      case '9':
        console.log(`\n${c.cyan}Exiting Deployment Manager. Have a great day! 👋${c.reset}\n`);
        process.exit(0);
      default:
        console.log(`${c.red}Invalid choice. Press [Enter] to retry.${c.reset}`);
        await prompt('');
    }
  }
}

mainLoop();
