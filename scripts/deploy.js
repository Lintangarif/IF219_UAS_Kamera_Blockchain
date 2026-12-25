const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const network = await hre.ethers.provider.getNetwork();

  const PhotoRegistry = await hre.ethers.getContractFactory("PhotoRegistry");
  const contract = await PhotoRegistry.deploy();
  await contract.waitForDeployment();

  const contractAddress = await contract.getAddress();
  const deployTx = contract.deploymentTransaction();
  const receipt = deployTx ? await deployTx.wait() : null;

  const artifact = await hre.artifacts.readArtifact("PhotoRegistry");
  const configOut = {
    contractName: "PhotoRegistry",
    address: contractAddress,
    chainId: Number(network.chainId),
    networkName: hre.network.name,
    deployer: deployer.address,
    txHash: deployTx ? deployTx.hash : null,
    blockNumber: receipt ? receipt.blockNumber : null,
    deployedAt: new Date().toISOString(),
    abi: artifact.abi
  };

  const frontendDir = path.join(__dirname, "..", "frontend");
  fs.mkdirSync(frontendDir, { recursive: true });
  const configPath = path.join(frontendDir, "contract-config.json");
  fs.writeFileSync(configPath, JSON.stringify(configOut, null, 2), "utf8");

  console.log("PhotoRegistry deployed");
  console.log("  Network :", hre.network.name, `(chainId ${network.chainId})`);
  console.log("  Deployer:", deployer.address);
  console.log("  Address :", contractAddress);
  console.log("  TxHash  :", configOut.txHash);
  console.log("  Config  :", configPath);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
