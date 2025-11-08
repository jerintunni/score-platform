import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Paths
const backendDir = path.resolve(__dirname, "../../backend");
const deploymentsDir = path.join(backendDir, "deployments");
const artifactsDir = path.join(backendDir, "artifacts");
const frontendAbiDir = path.join(__dirname, "../abi");

// Chain ID mapping
const CHAIN_IDS = {
  sepolia: 11155111,
  hardhat: 31337,
  anvil: 31337,
};

// Chain name mapping
const CHAIN_NAMES = {
  11155111: "Sepolia",
  31337: "Hardhat",
};

/**
 * Get all deployment files from hardhat-deploy
 */
function getDeploymentFiles() {
  if (!fs.existsSync(deploymentsDir)) {
    console.warn(`Deployments directory not found: ${deploymentsDir}`);
    return [];
  }

  const deploymentFiles = [];
  const networkDirs = fs.readdirSync(deploymentsDir);

  for (const networkDir of networkDirs) {
    const networkPath = path.join(deploymentsDir, networkDir);
    if (!fs.statSync(networkPath).isDirectory()) continue;

    // Get chain ID from network name or try to read from chainId file
    let chainId = CHAIN_IDS[networkDir];
    const chainIdFile = path.join(networkPath, ".chainId");
    if (fs.existsSync(chainIdFile)) {
      try {
        chainId = parseInt(fs.readFileSync(chainIdFile, "utf8").trim(), 10);
      } catch (e) {
        console.warn(`Failed to read chainId from ${chainIdFile}:`, e.message);
      }
    }

    if (!chainId) {
      console.warn(`Unknown network: ${networkDir}, skipping...`);
      continue;
    }

    // Read all JSON files in the network directory
    const files = fs.readdirSync(networkPath);
    for (const file of files) {
      if (file.endsWith(".json") && !file.startsWith(".")) {
        const contractName = path.basename(file, ".json");
        const deploymentPath = path.join(networkPath, file);
        try {
          const deployment = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
          deploymentFiles.push({
            contractName,
            chainId,
            networkName: networkDir,
            chainName: CHAIN_NAMES[chainId] || networkDir,
            address: deployment.address,
            abi: deployment.abi,
            deploymentPath,
          });
        } catch (e) {
          console.warn(`Failed to parse deployment file ${deploymentPath}:`, e.message);
        }
      }
    }
  }

  return deploymentFiles;
}

/**
 * Get ABI from artifacts if not in deployment file
 */
function getABIFromArtifacts(contractName) {
  const artifactPath = path.join(artifactsDir, "contracts", `${contractName}.sol`, `${contractName}.json`);
  if (fs.existsSync(artifactPath)) {
    try {
      const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
      return artifact.abi;
    } catch (e) {
      console.warn(`Failed to read artifact ${artifactPath}:`, e.message);
    }
  }
  return null;
}

/**
 * Generate ABI and addresses files
 */
function generateAbiFiles() {
  // Ensure abi directory exists
  if (!fs.existsSync(frontendAbiDir)) {
    fs.mkdirSync(frontendAbiDir, { recursive: true });
  }

  const deployments = getDeploymentFiles();
  
  if (deployments.length === 0) {
    console.warn("No deployments found. Creating placeholder files.");
    // Create placeholder files for ScorePlatform
    const placeholderAbi = [];
    const placeholderAddresses = {};
    
    const abiFilePath = path.join(frontendAbiDir, "ScorePlatformABI.ts");
    const abiContent = `// Auto-generated from contract deployment
// Do not edit manually
// No deployments found - this is a placeholder

export const ScorePlatformABI = ${JSON.stringify(placeholderAbi, null, 2)} as const;
`;
    fs.writeFileSync(abiFilePath, abiContent, "utf8");
    console.log(`Generated placeholder: ${abiFilePath}`);
    
    const addressesFilePath = path.join(frontendAbiDir, "ScorePlatformAddresses.ts");
    const addressesContent = `// Auto-generated from contract deployment
// Do not edit manually
// No deployments found - this is a placeholder

export type ScorePlatformAddressEntry = {
  address?: string;
  chainId?: number;
  chainName?: string;
};

export type ScorePlatformAddresses = Record<string, ScorePlatformAddressEntry>;

export const ScorePlatformAddresses: ScorePlatformAddresses = ${JSON.stringify(placeholderAddresses, null, 2)};
`;
    fs.writeFileSync(addressesFilePath, addressesContent, "utf8");
    console.log(`Generated placeholder: ${addressesFilePath}`);
    return;
  }

  // Group by contract name
  const contracts = {};
  for (const deployment of deployments) {
    if (!contracts[deployment.contractName]) {
      contracts[deployment.contractName] = [];
    }
    contracts[deployment.contractName].push(deployment);
  }

  // Generate files for each contract
  for (const [contractName, contractDeployments] of Object.entries(contracts)) {
    // Get ABI from first deployment (they should all be the same)
    let abi = contractDeployments[0].abi;
    if (!abi || abi.length === 0) {
      // Try to get from artifacts
      abi = getABIFromArtifacts(contractName);
      if (!abi) {
        console.warn(`No ABI found for ${contractName}, skipping...`);
        continue;
      }
    }

    // Generate addresses object
    const addresses = {};
    for (const deployment of contractDeployments) {
      if (deployment.address && deployment.address !== "0x0000000000000000000000000000000000000000") {
        addresses[deployment.chainId.toString()] = {
          address: deployment.address,
          chainId: deployment.chainId,
          chainName: deployment.chainName,
        };
      }
    }

    // Write ABI file
    const abiFilePath = path.join(frontendAbiDir, `${contractName}ABI.ts`);
    const abiContent = `// Auto-generated from contract deployment
// Do not edit manually

export const ${contractName}ABI = ${JSON.stringify(abi, null, 2)} as const;
`;
    fs.writeFileSync(abiFilePath, abiContent, "utf8");
    console.log(`Generated: ${abiFilePath}`);

    // Write addresses file
    const addressesFilePath = path.join(frontendAbiDir, `${contractName}Addresses.ts`);
    const addressesContent = `// Auto-generated from contract deployment
// Do not edit manually

export type ${contractName}AddressEntry = {
  address?: string;
  chainId?: number;
  chainName?: string;
};

export type ${contractName}Addresses = Record<string, ${contractName}AddressEntry>;

export const ${contractName}Addresses: ${contractName}Addresses = ${JSON.stringify(addresses, null, 2)};
`;
    fs.writeFileSync(addressesFilePath, addressesContent, "utf8");
    console.log(`Generated: ${addressesFilePath}`);
    console.log(`  Found deployments for chainIds: ${Object.keys(addresses).join(", ")}`);
  }
}

// Run
try {
  generateAbiFiles();
  console.log("ABI generation completed successfully!");
} catch (error) {
  console.error("Error generating ABI files:", error);
  process.exit(1);
}

