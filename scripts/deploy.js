const { ethers } = require("hardhat");

async function main() {
  console.log("Deploying ConfidentialFileTransfer contract...");

  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);
  console.log("Account balance:", (await deployer.provider.getBalance(deployer.address)).toString());

  const ConfidentialFileTransfer = await ethers.getContractFactory("ConfidentialFileTransfer");
  const contract = await ConfidentialFileTransfer.deploy();

  await contract.waitForDeployment();
  const contractAddress = await contract.getAddress();

  console.log("ConfidentialFileTransfer deployed to:", contractAddress);
  console.log("Contract owner:", await contract.owner());

  console.log("\nDeployment completed!");
  console.log("Contract address:", contractAddress);
  console.log("\nVerification command:");
  console.log(`npx hardhat verify --network sepolia ${contractAddress}`);

  return contractAddress;
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });